const {
  RekognitionClient,
  CreateCollectionCommand,
  DetectFacesCommand,
  IndexFacesCommand,
  SearchFacesCommand,
  DetectLabelsCommand,
  DetectModerationLabelsCommand,
  CompareFacesCommand,
} = require('@aws-sdk/client-rekognition');

const rekClient = new RekognitionClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.AWS_S3_BUCKET;
const COLLECTION_ID = process.env.AWS_REKOGNITION_COLLECTION_ID || 'photovault-faces';

/**
 * Create a Rekognition face collection (idempotent)
 */
async function createCollection(collectionId = COLLECTION_ID) {
  try {
    const command = new CreateCollectionCommand({ CollectionId: collectionId });
    const result = await rekClient.send(command);
    console.log(`✓ Rekognition collection "${collectionId}" created (status: ${result.StatusCode})`);
    return result;
  } catch (err) {
    if (err.name === 'ResourceAlreadyExistsException') {
      console.log(`⊘ Rekognition collection "${collectionId}" already exists`);
      return null;
    }
    throw err;
  }
}

/**
 * Detect faces in an image — returns full face detail
 */
async function detectFaces(s3Key) {
  const command = new DetectFacesCommand({
    Image: { S3Object: { Bucket: BUCKET, Name: s3Key } },
    Attributes: ['ALL'],
  });
  const result = await rekClient.send(command);
  return (result.FaceDetails || []).map((face) => ({
    boundingBox: face.BoundingBox,
    confidence: face.Confidence,
    ageRange: face.AgeRange,
    gender: face.Gender ? { value: face.Gender.Value, confidence: face.Gender.Confidence } : null,
    smile: face.Smile ? { value: face.Smile.Value, confidence: face.Smile.Confidence } : null,
    eyesOpen: face.EyesOpen ? face.EyesOpen.Value : null,
    emotions: (face.Emotions || []).map((e) => ({ type: e.Type, confidence: e.Confidence })),
  }));
}

/**
 * Index a face into the collection for future searching
 */
async function indexFace(s3Key, externalImageId) {
  const command = new IndexFacesCommand({
    CollectionId: COLLECTION_ID,
    Image: { S3Object: { Bucket: BUCKET, Name: s3Key } },
    ExternalImageId: externalImageId,
    MaxFaces: 10,
    QualityFilter: 'AUTO',
    DetectionAttributes: ['ALL'],
  });
  const result = await rekClient.send(command);
  return (result.FaceRecords || []).map((record) => ({
    faceId: record.Face.FaceId,
    boundingBox: record.Face.BoundingBox,
    confidence: record.Face.Confidence,
    imageId: record.Face.ImageId,
  }));
}

/**
 * Search for similar faces in the collection by face ID
 */
async function searchSimilarFaces(faceId, maxFaces = 20, threshold = 80) {
  const command = new SearchFacesCommand({
    CollectionId: COLLECTION_ID,
    FaceId: faceId,
    MaxFaces: maxFaces,
    FaceMatchThreshold: threshold,
  });
  const result = await rekClient.send(command);
  return (result.FaceMatches || []).map((match) => ({
    faceId: match.Face.FaceId,
    similarity: match.Similarity,
    externalImageId: match.Face.ExternalImageId,
  }));
}

/**
 * Detect labels/objects in an image (up to 50 labels)
 */
async function detectLabels(s3Key, maxLabels = 50) {
  const command = new DetectLabelsCommand({
    Image: { S3Object: { Bucket: BUCKET, Name: s3Key } },
    MaxLabels: maxLabels,
    MinConfidence: 50,
  });
  const result = await rekClient.send(command);
  return (result.Labels || []).map((label) => ({
    label: label.Name,
    confidence: label.Confidence,
    categories: (label.Categories || []).map((c) => c.Name),
    parentLabels: (label.Parents || []).map((p) => p.Name),
  }));
}

/**
 * Detect moderation labels (explicit/suggestive content)
 */
async function detectModeration(s3Key) {
  const command = new DetectModerationLabelsCommand({
    Image: { S3Object: { Bucket: BUCKET, Name: s3Key } },
    MinConfidence: 60,
  });
  const result = await rekClient.send(command);
  return (result.ModerationLabels || []).map((label) => ({
    label: label.Name,
    confidence: label.Confidence,
    parentName: label.ParentName,
  }));
}

/**
 * Compare faces between two images
 */
async function compareFaces(sourceKey, targetKey, threshold = 80) {
  const command = new CompareFacesCommand({
    SourceImage: { S3Object: { Bucket: BUCKET, Name: sourceKey } },
    TargetImage: { S3Object: { Bucket: BUCKET, Name: targetKey } },
    SimilarityThreshold: threshold,
  });
  const result = await rekClient.send(command);
  return (result.FaceMatches || []).map((match) => ({
    similarity: match.Similarity,
    boundingBox: match.Face.BoundingBox,
    confidence: match.Face.Confidence,
  }));
}

module.exports = {
  createCollection,
  detectFaces,
  indexFace,
  searchSimilarFaces,
  detectLabels,
  detectModeration,
  compareFaces,
  COLLECTION_ID,
};
