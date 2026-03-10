const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { getPresignedUrl } = require('../services/s3');

const router = express.Router();

// GET /api/albums
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*, 
              p.thumb_key as cover_thumb_key
       FROM albums a
       LEFT JOIN photos p ON p.id = a.cover_photo_id
       WHERE a.user_id = $1
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );

    const albums = await Promise.all(
      result.rows.map(async (album) => ({
        ...album,
        cover_url: album.cover_thumb_key ? await getPresignedUrl(album.cover_thumb_key) : null,
      }))
    );

    res.json({ success: true, data: albums });
  } catch (err) {
    console.error('List albums error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch albums.' });
  }
});

// POST /api/albums
router.post('/', auth, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ success: false, error: 'Album name is required.' });

    const result = await pool.query(
      'INSERT INTO albums (user_id, name, description) VALUES ($1, $2, $3) RETURNING *',
      [req.user.id, name, description || null]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('Create album error:', err);
    res.status(500).json({ success: false, error: 'Failed to create album.' });
  }
});

// GET /api/albums/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const albumResult = await pool.query(
      'SELECT * FROM albums WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (albumResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Album not found.' });
    }

    const photosResult = await pool.query(
      `SELECT p.*,
              COALESCE(json_agg(DISTINCT jsonb_build_object('label', t.label, 'confidence', t.confidence)) FILTER (WHERE t.id IS NOT NULL), '[]') as tags
       FROM photos p
       LEFT JOIN tags t ON t.photo_id = p.id AND t.source = 'rekognition' AND t.category != 'moderation'
       WHERE p.album_id = $1 AND p.user_id = $2
       GROUP BY p.id
       ORDER BY p.uploaded_at DESC`,
      [req.params.id, req.user.id]
    );

    const photos = await Promise.all(
      photosResult.rows.map(async (photo) => ({
        ...photo,
        thumb_url: await getPresignedUrl(photo.thumb_key),
        web_url: await getPresignedUrl(photo.web_key),
      }))
    );

    res.json({
      success: true,
      data: { album: albumResult.rows[0], photos },
    });
  } catch (err) {
    console.error('Get album error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch album.' });
  }
});

// PATCH /api/albums/:id
router.patch('/:id', auth, async (req, res) => {
  try {
    const { name, description, cover_photo_id } = req.body;
    const updates = [];
    const params = [req.params.id, req.user.id];
    let idx = 3;

    if (name !== undefined) { updates.push(`name = $${idx++}`); params.push(name); }
    if (description !== undefined) { updates.push(`description = $${idx++}`); params.push(description); }
    if (cover_photo_id !== undefined) { updates.push(`cover_photo_id = $${idx++}`); params.push(cover_photo_id); }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update.' });
    }

    const result = await pool.query(
      `UPDATE albums SET ${updates.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Album not found.' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('Update album error:', err);
    res.status(500).json({ success: false, error: 'Failed to update album.' });
  }
});

// DELETE /api/albums/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    // Unlink photos from album
    await pool.query('UPDATE photos SET album_id = NULL WHERE album_id = $1 AND user_id = $2', [req.params.id, req.user.id]);

    const result = await pool.query(
      'DELETE FROM albums WHERE id = $1 AND user_id = $2 RETURNING *',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Album not found.' });
    }

    res.json({ success: true, data: { message: 'Album deleted.' } });
  } catch (err) {
    console.error('Delete album error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete album.' });
  }
});

// POST /api/albums/:id/photos — add photos to album
router.post('/:id/photos', auth, async (req, res) => {
  try {
    const { photo_ids } = req.body;
    if (!photo_ids || !Array.isArray(photo_ids)) {
      return res.status(400).json({ success: false, error: 'photo_ids array is required.' });
    }

    // Verify album ownership
    const album = await pool.query('SELECT id FROM albums WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (album.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Album not found.' });
    }

    const result = await pool.query(
      'UPDATE photos SET album_id = $1 WHERE id = ANY($2::uuid[]) AND user_id = $3 RETURNING id',
      [req.params.id, photo_ids, req.user.id]
    );

    // Update photo count
    const countResult = await pool.query('SELECT COUNT(*) FROM photos WHERE album_id = $1', [req.params.id]);
    await pool.query('UPDATE albums SET photo_count = $1 WHERE id = $2', [parseInt(countResult.rows[0].count), req.params.id]);

    // Set cover if none
    const albumData = await pool.query('SELECT cover_photo_id FROM albums WHERE id = $1', [req.params.id]);
    if (!albumData.rows[0].cover_photo_id && photo_ids.length > 0) {
      await pool.query('UPDATE albums SET cover_photo_id = $1 WHERE id = $2', [photo_ids[0], req.params.id]);
    }

    res.json({ success: true, data: { added: result.rowCount } });
  } catch (err) {
    console.error('Add photos to album error:', err);
    res.status(500).json({ success: false, error: 'Failed to add photos.' });
  }
});

// DELETE /api/albums/:id/photos/:photoId — remove photo from album
router.delete('/:id/photos/:photoId', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE photos SET album_id = NULL WHERE id = $1 AND album_id = $2 AND user_id = $3 RETURNING id',
      [req.params.photoId, req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Photo not found in album.' });
    }

    await pool.query('UPDATE albums SET photo_count = GREATEST(0, photo_count - 1) WHERE id = $1', [req.params.id]);

    res.json({ success: true, data: { message: 'Photo removed from album.' } });
  } catch (err) {
    console.error('Remove photo from album error:', err);
    res.status(500).json({ success: false, error: 'Failed to remove photo.' });
  }
});

module.exports = router;
