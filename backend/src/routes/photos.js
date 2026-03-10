const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadToS3, getPresignedUrl, deletePhotoFiles } = require('../services/s3');
const { createThumbnail, createWebVersion, convertToJpeg, getMetadata, getDominantColor } = require('../services/thumbnail');
const { addProcessingJob } = require('../services/queue');

const router = express.Router();

// Helper: attach presigned URLs to photo objects
async function attachUrls(photos) {
  return Promise.all(
    photos.map(async (photo) => ({
      ...photo,
      thumb_url: await getPresignedUrl(photo.thumb_key),
      web_url: await getPresignedUrl(photo.web_key),
      original_url: await getPresignedUrl(photo.original_key),
    }))
  );
}

// GET /api/photos — paginated list with filtering
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 30, sort = 'uploaded_at', order = 'DESC', album, tag, face, dateFrom, dateTo, camera, search, hasfaces, flagged, scoreMin, scoreMax } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [req.user.id];
    let paramIdx = 2;
    let conditions = ['p.user_id = $1'];

    if (album) { conditions.push(`p.album_id = $${paramIdx++}`); params.push(parseInt(album)); }
    if (dateFrom) { conditions.push(`p.uploaded_at >= $${paramIdx++}`); params.push(dateFrom); }
    if (dateTo) { conditions.push(`p.uploaded_at <= $${paramIdx++}`); params.push(dateTo); }
    if (camera) { conditions.push(`p.camera_model ILIKE $${paramIdx++}`); params.push(`%${camera}%`); }
    if (hasfaces === 'true') { conditions.push(`p.face_count > 0`); }
    if (flagged === 'true') { conditions.push(`p.is_flagged = TRUE`); }
    if (scoreMin) { conditions.push(`p.aesthetic_score >= $${paramIdx++}`); params.push(parseFloat(scoreMin)); }
    if (scoreMax) { conditions.push(`p.aesthetic_score <= $${paramIdx++}`); params.push(parseFloat(scoreMax)); }

    if (tag) {
      conditions.push(`EXISTS (SELECT 1 FROM tags t WHERE t.photo_id = p.id AND t.label ILIKE $${paramIdx++})`);
      params.push(`%${tag}%`);
    }
    if (face) {
      conditions.push(`EXISTS (SELECT 1 FROM faces f WHERE f.photo_id = p.id AND f.person_name ILIKE $${paramIdx++})`);
      params.push(`%${face}%`);
    }
    if (search) {
      conditions.push(`(p.title ILIKE $${paramIdx} OR p.description ILIKE $${paramIdx} OR EXISTS (SELECT 1 FROM tags t WHERE t.photo_id = p.id AND t.label ILIKE $${paramIdx}))`);
      params.push(`%${search}%`);
      paramIdx++;
    }

    const allowedSort = ['uploaded_at', 'taken_at', 'aesthetic_score', 'size_bytes', 'title'];
    const sortCol = allowedSort.includes(sort) ? sort : 'uploaded_at';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const where = conditions.join(' AND ');

    const countResult = await pool.query(`SELECT COUNT(*) FROM photos p WHERE ${where}`, params);
    const total = parseInt(countResult.rows[0].count);

    params.push(parseInt(limit), offset);
    const result = await pool.query(
      `SELECT p.*, 
              COALESCE(json_agg(DISTINCT jsonb_build_object('label', t.label, 'confidence', t.confidence)) FILTER (WHERE t.id IS NOT NULL), '[]') as tags
       FROM photos p
       LEFT JOIN tags t ON t.photo_id = p.id AND t.source = 'rekognition' AND t.category != 'moderation'
       WHERE ${where}
       GROUP BY p.id
       ORDER BY p.${sortCol} ${sortOrder}
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      params
    );

    const photos = await attachUrls(result.rows);

    res.json({
      success: true,
      data: {
        photos,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
      },
    });
  } catch (err) {
    console.error('List photos error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch photos.' });
  }
});

// POST /api/photos/upload — multi-file upload
router.post('/upload', auth, upload.array('photos', 20), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, error: 'No files provided.' });
    }

    const results = [];

    for (const file of req.files) {
      const photoId = uuidv4();
      const ext = file.originalname.split('.').pop().toLowerCase();
      const isHeic = ['heic', 'heif'].includes(ext);

      // Convert HEIC to JPEG if needed
      let imageBuffer = file.buffer;
      if (isHeic) {
        imageBuffer = await convertToJpeg(file.buffer);
      }

      // 1. Upload original to S3
      const originalKey = `photos/originals/${photoId}.${isHeic ? 'jpg' : ext}`;
      await uploadToS3(isHeic ? imageBuffer : file.buffer, originalKey, file.mimetype);

      // 2. Create and upload thumbnail (300px)
      const thumbBuffer = await createThumbnail(imageBuffer);
      const thumbKey = `photos/thumbs/${photoId}.jpg`;
      await uploadToS3(thumbBuffer, thumbKey, 'image/jpeg');

      // 3. Create and upload web version (1200px)
      const webBuffer = await createWebVersion(imageBuffer);
      const webKey = `photos/web/${photoId}.jpg`;
      await uploadToS3(webBuffer, webKey, 'image/jpeg');

      // 4. Get metadata
      const metadata = await getMetadata(imageBuffer);
      let exifData = {};
      try {
        if (metadata.exif) {
          const exifReader = require('exif-reader');
          exifData = exifReader(metadata.exif) || {};
        }
      } catch (exifErr) {
        // EXIF parsing failed — not critical
      }

      // 5. Extract dominant color
      let dominantColor = '#8B7355';
      try {
        dominantColor = await getDominantColor(imageBuffer);
      } catch (colorErr) {
        // use default
      }

      // Parse EXIF fields
      const exifImage = exifData.Image || exifData.image || {};
      const exifExif = exifData.Exif || exifData.exif || {};
      const exifGps = exifData.GPSInfo || exifData.gps || {};

      const title = req.body.title || file.originalname.replace(/\.[^.]+$/, '');
      const albumId = req.body.album_id ? parseInt(req.body.album_id) : null;

      // 6. Insert photo row
      const insertResult = await pool.query(
        `INSERT INTO photos (id, user_id, filename, original_key, thumb_key, web_key, title,
          size_bytes, width, height, camera_make, camera_model, lens, focal_length, iso,
          aperture, shutter_speed, gps_lat, gps_lng, album_id, dominant_color, is_processed)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,FALSE)
         RETURNING *`,
        [
          photoId, req.user.id, file.originalname, originalKey, thumbKey, webKey, title,
          file.size, metadata.width, metadata.height,
          exifImage.Make || null, exifImage.Model || null,
          exifExif.LensModel || null, exifExif.FocalLength ? `${exifExif.FocalLength}mm` : null,
          exifExif.ISO || exifExif.ISOSpeedRatings || null,
          exifExif.FNumber ? `f/${exifExif.FNumber}` : null,
          exifExif.ExposureTime ? `${exifExif.ExposureTime}s` : null,
          exifGps.GPSLatitude || null, exifGps.GPSLongitude || null,
          albumId, dominantColor,
        ]
      );

      // 7. Create a job record
      await pool.query(
        `INSERT INTO jobs (photo_id, job_type, status) VALUES ($1, 'ml_analysis', 'pending')`,
        [photoId]
      );

      // 8. Push to BullMQ queue
      await addProcessingJob(photoId, originalKey, req.user.id);

      // 9. If album, increment photo_count
      if (albumId) {
        await pool.query(`UPDATE albums SET photo_count = photo_count + 1 WHERE id = $1`, [albumId]);
      }

      results.push(insertResult.rows[0]);
    }

    res.status(201).json({ success: true, data: results });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ success: false, error: 'Upload failed: ' + err.message });
  }
});

// GET /api/photos/search?q=
router.get('/search', auth, async (req, res) => {
  try {
    const { q, page = 1, limit = 30 } = req.query;
    if (!q) return res.status(400).json({ success: false, error: 'Search query is required.' });

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const searchTerm = `%${q}%`;

    const result = await pool.query(
      `SELECT DISTINCT p.* FROM photos p
       LEFT JOIN tags t ON t.photo_id = p.id
       LEFT JOIN faces f ON f.photo_id = p.id
       WHERE p.user_id = $1 AND (
         p.title ILIKE $2 OR
         p.description ILIKE $2 OR
         t.label ILIKE $2 OR
         f.person_name ILIKE $2 OR
         p.camera_model ILIKE $2
       )
       ORDER BY p.uploaded_at DESC
       LIMIT $3 OFFSET $4`,
      [req.user.id, searchTerm, parseInt(limit), offset]
    );

    const photos = await attachUrls(result.rows);
    res.json({ success: true, data: photos });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ success: false, error: 'Search failed.' });
  }
});

// GET /api/photos/filter
router.get('/filter', auth, async (req, res) => {
  // The main GET / endpoint already handles all filters, redirect
  req.query.search = req.query.q;
  return router.handle(req, res);
});

// GET /api/photos/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*,
              COALESCE(json_agg(DISTINCT jsonb_build_object('id', t.id, 'label', t.label, 'confidence', t.confidence, 'source', t.source, 'category', t.category)) FILTER (WHERE t.id IS NOT NULL), '[]') as tags,
              COALESCE(json_agg(DISTINCT jsonb_build_object('id', f.id, 'person_name', f.person_name, 'bounding_box', f.bounding_box, 'confidence', f.confidence, 'emotions', f.emotions, 'age_range', f.age_range, 'gender', f.gender, 'smile_confidence', f.smile_confidence, 'eyes_open', f.eyes_open, 'rekognition_face_id', f.rekognition_face_id)) FILTER (WHERE f.id IS NOT NULL), '[]') as faces
       FROM photos p
       LEFT JOIN tags t ON t.photo_id = p.id
       LEFT JOIN faces f ON f.photo_id = p.id
       WHERE p.id = $1 AND p.user_id = $2
       GROUP BY p.id`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Photo not found.' });
    }

    const photo = result.rows[0];
    photo.thumb_url = await getPresignedUrl(photo.thumb_key);
    photo.web_url = await getPresignedUrl(photo.web_key);
    photo.original_url = await getPresignedUrl(photo.original_key);

    res.json({ success: true, data: photo });
  } catch (err) {
    console.error('Get photo error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch photo.' });
  }
});

// PATCH /api/photos/:id
router.patch('/:id', auth, async (req, res) => {
  try {
    const { title, description, album_id } = req.body;
    const updates = [];
    const params = [req.params.id, req.user.id];
    let idx = 3;

    if (title !== undefined) { updates.push(`title = $${idx++}`); params.push(title); }
    if (description !== undefined) { updates.push(`description = $${idx++}`); params.push(description); }
    if (album_id !== undefined) { updates.push(`album_id = $${idx++}`); params.push(album_id); }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update.' });
    }

    const result = await pool.query(
      `UPDATE photos SET ${updates.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Photo not found.' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('Update photo error:', err);
    res.status(500).json({ success: false, error: 'Failed to update photo.' });
  }
});

// DELETE /api/photos/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM photos WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Photo not found.' });
    }

    const photo = result.rows[0];

    // Delete from S3
    await deletePhotoFiles(photo.original_key, photo.thumb_key, photo.web_key);

    // Delete from DB (cascades to tags, faces, jobs)
    await pool.query('DELETE FROM photos WHERE id = $1', [req.params.id]);

    // Update album count
    if (photo.album_id) {
      await pool.query('UPDATE albums SET photo_count = GREATEST(0, photo_count - 1) WHERE id = $1', [photo.album_id]);
    }

    res.json({ success: true, data: { message: 'Photo deleted.' } });
  } catch (err) {
    console.error('Delete photo error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete photo.' });
  }
});

// GET /api/photos/:id/similar
router.get('/:id/similar', auth, async (req, res) => {
  try {
    // Find faces in this photo and search for similar
    const facesResult = await pool.query(
      'SELECT rekognition_face_id FROM faces WHERE photo_id = $1 AND rekognition_face_id IS NOT NULL LIMIT 1',
      [req.params.id]
    );

    if (facesResult.rows.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const { searchSimilarFaces } = require('../services/rekognition');
    const matches = await searchSimilarFaces(facesResult.rows[0].rekognition_face_id);
    const photoIds = [...new Set(matches.map(m => m.externalImageId))].filter(id => id !== req.params.id);

    if (photoIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const result = await pool.query(
      `SELECT * FROM photos WHERE id = ANY($1::uuid[]) AND user_id = $2`,
      [photoIds, req.user.id]
    );

    const photos = await attachUrls(result.rows);
    res.json({ success: true, data: photos });
  } catch (err) {
    console.error('Similar photos error:', err);
    res.status(500).json({ success: false, error: 'Failed to find similar photos.' });
  }
});

module.exports = router;
