import PhotoCard from './PhotoCard';

export default function MasonryGrid({ photos = [], showSelect = false }) {
  if (!photos.length) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📷</div>
        <h3>No photos yet</h3>
        <p>Upload your first photos to see them here.</p>
      </div>
    );
  }

  return (
    <div className="masonry-grid stagger-children">
      {photos.map((photo) => (
        <PhotoCard key={photo.id} photo={photo} showSelect={showSelect} />
      ))}
    </div>
  );
}
