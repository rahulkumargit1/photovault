export default function PhotoModal({ photo, onClose }) {
  if (!photo) return null;

  return (
    <div className="lightbox-backdrop" onClick={onClose}>
      <img
        className="lightbox-image"
        src={photo.web_url || photo.original_url || photo.thumb_url}
        alt={photo.title || 'Photo'}
        onClick={(e) => e.stopPropagation()}
      />
      <button className="lightbox-close" onClick={onClose}>✕</button>
      {!photo.allow_download && (
        <div className="watermark">PhotoVault</div>
      )}
    </div>
  );
}
