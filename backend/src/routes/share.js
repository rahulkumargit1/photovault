const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { getPresignedUrl } = require('../services/s3');

const router = express.Router();

// POST /api/share — create share link
router.post('/', auth, async (req, res) => {
  try {
    const { photo_id, album_id, password, expires_in_hours, allow_download = false } = req.body;

    if (!photo_id && !album_id) {
      return res.status(400).json({ success: false, error: 'photo_id or album_id is required.' });
    }

    // Verify ownership
    if (photo_id) {
      const photo = await pool.query('SELECT id FROM photos WHERE id = $1 AND user_id = $2', [photo_id, req.user.id]);
      if (photo.rows.length === 0) return res.status(404).json({ success: false, error: 'Photo not found.' });
    }
    if (album_id) {
      const album = await pool.query('SELECT id FROM albums WHERE id = $1 AND user_id = $2', [album_id, req.user.id]);
      if (album.rows.length === 0) return res.status(404).json({ success: false, error: 'Album not found.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    let passwordHash = null;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      passwordHash = await bcrypt.hash(password, salt);
    }

    let expiresAt = null;
    if (expires_in_hours) {
      expiresAt = new Date(Date.now() + parseInt(expires_in_hours) * 3600 * 1000);
    }

    const result = await pool.query(
      `INSERT INTO share_links (photo_id, album_id, token, password_hash, expires_at, allow_download)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [photo_id || null, album_id || null, token, passwordHash, expiresAt, allow_download]
    );

    const shareLink = result.rows[0];
    shareLink.url = `${process.env.FRONTEND_URL}/share/${token}`;

    res.status(201).json({ success: true, data: shareLink });
  } catch (err) {
    console.error('Create share link error:', err);
    res.status(500).json({ success: false, error: 'Failed to create share link.' });
  }
});

// GET /api/share/:token — PUBLIC — view shared content
router.get('/:token', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM share_links WHERE token = $1',
      [req.params.token]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Share link not found.' });
    }

    const share = result.rows[0];

    // Check if active
    if (!share.is_active) {
      return res.status(410).json({ success: false, error: 'This share link has been revoked.' });
    }

    // Check expiry
    if (share.expires_at && new Date(share.expires_at) < new Date()) {
      return res.status(410).json({ success: false, error: 'This share link has expired.' });
    }

    // Check password
    if (share.password_hash) {
      const password = req.headers['x-share-password'] || req.query.password;
      if (!password) {
        return res.status(401).json({ success: false, error: 'Password required.', requires_password: true });
      }
      const valid = await bcrypt.compare(password, share.password_hash);
      if (!valid) {
        return res.status(401).json({ success: false, error: 'Invalid password.', requires_password: true });
      }
    }

    // Increment view count
    await pool.query('UPDATE share_links SET view_count = view_count + 1 WHERE id = $1', [share.id]);

    let data = { share: { ...share, password_hash: undefined } };

    if (share.photo_id) {
      const photoResult = await pool.query(
        `SELECT p.*, 
                COALESCE(json_agg(DISTINCT jsonb_build_object('label', t.label, 'confidence', t.confidence)) FILTER (WHERE t.id IS NOT NULL), '[]') as tags
         FROM photos p
         LEFT JOIN tags t ON t.photo_id = p.id AND t.source = 'rekognition'
         WHERE p.id = $1
         GROUP BY p.id`,
        [share.photo_id]
      );

      if (photoResult.rows.length > 0) {
        const photo = photoResult.rows[0];
        photo.web_url = await getPresignedUrl(photo.web_key);
        photo.thumb_url = await getPresignedUrl(photo.thumb_key);
        if (share.allow_download) {
          photo.original_url = await getPresignedUrl(photo.original_key);
        }
        data.photo = photo;
      }
    }

    if (share.album_id) {
      const albumResult = await pool.query('SELECT * FROM albums WHERE id = $1', [share.album_id]);
      const photosResult = await pool.query(
        'SELECT * FROM photos WHERE album_id = $1 ORDER BY uploaded_at DESC',
        [share.album_id]
      );

      const photos = await Promise.all(
        photosResult.rows.map(async (photo) => ({
          ...photo,
          web_url: await getPresignedUrl(photo.web_key),
          thumb_url: await getPresignedUrl(photo.thumb_key),
          original_url: share.allow_download ? await getPresignedUrl(photo.original_key) : null,
        }))
      );

      data.album = albumResult.rows[0];
      data.photos = photos;
    }

    res.json({ success: true, data });
  } catch (err) {
    console.error('View share link error:', err);
    res.status(500).json({ success: false, error: 'Failed to load shared content.' });
  }
});

// DELETE /api/share/:token — revoke share link
router.delete('/:token', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE share_links SET is_active = FALSE 
       WHERE token = $1 AND (
         photo_id IN (SELECT id FROM photos WHERE user_id = $2) OR
         album_id IN (SELECT id FROM albums WHERE user_id = $2)
       ) RETURNING *`,
      [req.params.token, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Share link not found.' });
    }

    res.json({ success: true, data: { message: 'Share link revoked.' } });
  } catch (err) {
    console.error('Revoke share link error:', err);
    res.status(500).json({ success: false, error: 'Failed to revoke share link.' });
  }
});

module.exports = router;
