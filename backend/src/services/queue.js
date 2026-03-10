const { Queue } = require('bullmq');
require('dotenv').config();

const connection = {
  host: new URL(process.env.REDIS_URL || 'redis://localhost:6379').hostname,
  port: parseInt(new URL(process.env.REDIS_URL || 'redis://localhost:6379').port) || 6379,
};

const photoQueue = new Queue('photo-processing', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: { age: 86400, count: 200 },
    removeOnFail: { age: 604800, count: 500 },
  },
});

/**
 * Add a photo processing job to the queue
 */
async function addProcessingJob(photoId, s3Key, userId) {
  const job = await photoQueue.add('process-photo', {
    photoId,
    s3Key,
    userId,
  });
  return job.id;
}

module.exports = {
  photoQueue,
  addProcessingJob,
  connection,
};
