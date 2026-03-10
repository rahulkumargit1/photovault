const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/stats/dashboard
router.get('/dashboard', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    // Total photos
    const photosCount = await pool.query('SELECT COUNT(*) FROM photos WHERE user_id = $1', [userId]);

    // Total albums
    const albumsCount = await pool.query('SELECT COUNT(*) FROM albums WHERE user_id = $1', [userId]);

    // Total unique faces
    const facesCount = await pool.query(
      `SELECT COUNT(DISTINCT COALESCE(f.rekognition_face_id, f.id::text)) 
       FROM faces f JOIN photos p ON p.id = f.photo_id WHERE p.user_id = $1`,
      [userId]
    );

    // Storage used
    const storageUsed = await pool.query(
      'SELECT COALESCE(SUM(size_bytes), 0) as total FROM photos WHERE user_id = $1',
      [userId]
    );

    // Processing queue
    const processingCount = await pool.query(
      `SELECT COUNT(*) FROM jobs j 
       JOIN photos p ON p.id = j.photo_id 
       WHERE p.user_id = $1 AND j.status IN ('pending', 'processing')`,
      [userId]
    );

    // Recently uploaded (last 12)
    const recentPhotos = await pool.query(
      `SELECT id, title, thumb_key, uploaded_at, face_count, aesthetic_score, dominant_color
       FROM photos WHERE user_id = $1 
       ORDER BY uploaded_at DESC LIMIT 12`,
      [userId]
    );

    const { getPresignedUrl } = require('../services/s3');
    const recentWithUrls = await Promise.all(
      recentPhotos.rows.map(async (photo) => ({
        ...photo,
        thumb_url: await getPresignedUrl(photo.thumb_key),
      }))
    );

    // Top tags
    const topTags = await pool.query(
      `SELECT t.label, COUNT(*) as count
       FROM tags t JOIN photos p ON p.id = t.photo_id
       WHERE p.user_id = $1 AND t.source = 'rekognition' AND t.category != 'moderation'
       GROUP BY t.label ORDER BY count DESC LIMIT 20`,
      [userId]
    );

    // Camera breakdown
    const cameras = await pool.query(
      `SELECT camera_model, COUNT(*) as count 
       FROM photos 
       WHERE user_id = $1 AND camera_model IS NOT NULL
       GROUP BY camera_model ORDER BY count DESC LIMIT 10`,
      [userId]
    );

    // Recent activity — last 7 days uploads
    const weeklyUploads = await pool.query(
      `SELECT DATE(uploaded_at) as date, COUNT(*) as count
       FROM photos WHERE user_id = $1 AND uploaded_at >= NOW() - INTERVAL '7 days'
       GROUP BY DATE(uploaded_at) ORDER BY date`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        totals: {
          photos: parseInt(photosCount.rows[0].count),
          albums: parseInt(albumsCount.rows[0].count),
          faces: parseInt(facesCount.rows[0].count),
          storage_bytes: parseInt(storageUsed.rows[0].total),
          storage_formatted: formatBytes(parseInt(storageUsed.rows[0].total)),
        },
        processing: {
          queue_count: parseInt(processingCount.rows[0].count),
        },
        recent_photos: recentWithUrls,
        top_tags: topTags.rows,
        cameras: cameras.rows,
        weekly_uploads: weeklyUploads.rows,
      },
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard stats.' });
  }
});

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

module.exports = router;
