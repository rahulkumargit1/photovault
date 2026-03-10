const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { getPresignedUrl } = require('../services/s3');

const router = express.Router();

// GET /api/faces — all unique face clusters
router.get('/', auth, async (req, res) => {
  try {
    // Get distinct faces grouped by rekognition_face_id or person_name
    const result = await pool.query(
      `SELECT 
        f.id,
        f.person_name,
        f.rekognition_face_id,
        f.bounding_box,
        f.confidence,
        f.gender,
        f.age_range,
        p.thumb_key,
        p.id as photo_id,
        COUNT(DISTINCT f2.photo_id) as photo_count
       FROM faces f
       JOIN photos p ON p.id = f.photo_id
       LEFT JOIN faces f2 ON (
         f2.rekognition_face_id IS NOT NULL 
         AND f2.rekognition_face_id = f.rekognition_face_id
       )
       WHERE p.user_id = $1
       GROUP BY f.id, f.person_name, f.rekognition_face_id, f.bounding_box, 
                f.confidence, f.gender, f.age_range, p.thumb_key, p.id
       ORDER BY photo_count DESC, f.confidence DESC`,
      [req.user.id]
    );

    // Deduplicate by rekognition_face_id, keeping the best one
    const seen = new Map();
    const uniqueFaces = [];
    
    for (const face of result.rows) {
      const key = face.rekognition_face_id || `face-${face.id}`;
      if (!seen.has(key)) {
        seen.set(key, true);
        face.thumb_url = await getPresignedUrl(face.thumb_key);
        uniqueFaces.push(face);
      }
    }

    res.json({ success: true, data: uniqueFaces });
  } catch (err) {
    console.error('List faces error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch faces.' });
  }
});

// PATCH /api/faces/:id — set person name
router.patch('/:id', auth, async (req, res) => {
  try {
    const { person_name } = req.body;
    if (!person_name) {
      return res.status(400).json({ success: false, error: 'person_name is required.' });
    }

    // Get the face and its rekognition ID
    const faceResult = await pool.query(
      `SELECT f.*, p.user_id FROM faces f JOIN photos p ON p.id = f.photo_id WHERE f.id = $1`,
      [req.params.id]
    );

    if (faceResult.rows.length === 0 || faceResult.rows[0].user_id !== req.user.id) {
      return res.status(404).json({ success: false, error: 'Face not found.' });
    }

    const face = faceResult.rows[0];

    // Update this face
    await pool.query('UPDATE faces SET person_name = $1 WHERE id = $2', [person_name, req.params.id]);

    // Also update all faces with the same rekognition_face_id
    if (face.rekognition_face_id) {
      await pool.query(
        `UPDATE faces SET person_name = $1 
         WHERE rekognition_face_id = $2 
         AND photo_id IN (SELECT id FROM photos WHERE user_id = $3)`,
        [person_name, face.rekognition_face_id, req.user.id]
      );
    }

    res.json({ success: true, data: { message: `Face named "${person_name}".` } });
  } catch (err) {
    console.error('Name face error:', err);
    res.status(500).json({ success: false, error: 'Failed to name face.' });
  }
});

// GET /api/faces/:id/photos — all photos with this face
router.get('/:id/photos', auth, async (req, res) => {
  try {
    const faceResult = await pool.query(
      `SELECT f.rekognition_face_id, f.person_name FROM faces f 
       JOIN photos p ON p.id = f.photo_id 
       WHERE f.id = $1 AND p.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (faceResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Face not found.' });
    }

    const face = faceResult.rows[0];
    let photos;

    if (face.rekognition_face_id) {
      // Find all photos with matching rekognition_face_id
      const result = await pool.query(
        `SELECT DISTINCT p.* FROM photos p
         JOIN faces f ON f.photo_id = p.id
         WHERE f.rekognition_face_id = $1 AND p.user_id = $2
         ORDER BY p.uploaded_at DESC`,
        [face.rekognition_face_id, req.user.id]
      );
      photos = result.rows;
    } else if (face.person_name) {
      const result = await pool.query(
        `SELECT DISTINCT p.* FROM photos p
         JOIN faces f ON f.photo_id = p.id
         WHERE f.person_name = $1 AND p.user_id = $2
         ORDER BY p.uploaded_at DESC`,
        [face.person_name, req.user.id]
      );
      photos = result.rows;
    } else {
      photos = [];
    }

    // Attach URLs
    photos = await Promise.all(
      photos.map(async (photo) => ({
        ...photo,
        thumb_url: await getPresignedUrl(photo.thumb_key),
        web_url: await getPresignedUrl(photo.web_key),
      }))
    );

    res.json({ success: true, data: { face, photos } });
  } catch (err) {
    console.error('Face photos error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch face photos.' });
  }
});

module.exports = router;
