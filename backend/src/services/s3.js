const { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.AWS_S3_BUCKET;

/**
 * Upload a buffer to S3
 */
async function uploadToS3(buffer, key, contentType = 'image/jpeg') {
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  });
  await s3Client.send(command);
  return key;
}

/**
 * Delete an object from S3
 */
async function deleteFromS3(key) {
  const command = new DeleteObjectCommand({
    Bucket: BUCKET,
    Key: key,
  });
  await s3Client.send(command);
}

/**
 * Get a presigned URL for an S3 object (expires in 1 hour)
 */
async function getPresignedUrl(key, expiresIn = 3600) {
  if (!key) return null;
  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
  });
  return getSignedUrl(s3Client, command, { expiresIn });
}

/**
 * Delete all photo versions from S3
 */
async function deletePhotoFiles(originalKey, thumbKey, webKey) {
  const promises = [];
  if (originalKey) promises.push(deleteFromS3(originalKey));
  if (thumbKey) promises.push(deleteFromS3(thumbKey));
  if (webKey) promises.push(deleteFromS3(webKey));
  await Promise.all(promises);
}

module.exports = {
  s3Client,
  uploadToS3,
  deleteFromS3,
  getPresignedUrl,
  deletePhotoFiles,
  BUCKET,
};
