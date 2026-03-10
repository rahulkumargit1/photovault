const sharp = require('sharp');

/**
 * Create a 300px thumbnail (progressive JPEG)
 */
async function createThumbnail(buffer) {
  return sharp(buffer)
    .rotate() // auto-rotate based on EXIF
    .resize(300, 300, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 80, progressive: true })
    .toBuffer();
}

/**
 * Create a 1200px web-optimized version (progressive JPEG)
 */
async function createWebVersion(buffer) {
  return sharp(buffer)
    .rotate()
    .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85, progressive: true })
    .toBuffer();
}

/**
 * Convert HEIC/HEIF/TIFF to JPEG
 */
async function convertToJpeg(buffer) {
  return sharp(buffer)
    .rotate()
    .jpeg({ quality: 90, progressive: true })
    .toBuffer();
}

/**
 * Get image metadata (dimensions, etc.)
 */
async function getMetadata(buffer) {
  return sharp(buffer).metadata();
}

/**
 * Extract dominant color from image
 */
async function getDominantColor(buffer) {
  const { dominant } = await sharp(buffer)
    .resize(50, 50, { fit: 'cover' })
    .stats();
  
  const toHex = (val) => Math.round(val).toString(16).padStart(2, '0');
  return `#${toHex(dominant.r)}${toHex(dominant.g)}${toHex(dominant.b)}`;
}

/**
 * Estimate image sharpness (used for aesthetic score)
 * Higher entropy = more detail/sharpness
 */
async function estimateSharpness(buffer) {
  const { entropy } = await sharp(buffer)
    .resize(300, 300, { fit: 'inside' })
    .greyscale()
    .stats();
  // Normalize entropy (typically 3-8) to 0-100 scale
  return Math.min(100, Math.max(0, ((entropy - 3) / 5) * 100));
}

module.exports = {
  createThumbnail,
  createWebVersion,
  convertToJpeg,
  getMetadata,
  getDominantColor,
  estimateSharpness,
};
