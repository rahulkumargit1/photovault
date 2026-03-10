import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usePhoto, useUpdatePhoto, useDeletePhoto } from '../hooks/usePhotos';
import TagChip from '../components/TagChip';
import ShareModal from '../components/ShareModal';
import PhotoModal from '../components/PhotoModal';
import useStore from '../store/useStore';

export default function PhotoDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: photo, isLoading } = usePhoto(id);
  const updateMutation = useUpdatePhoto();
  const deleteMutation = useDeletePhoto();
  const addToast = useStore((s) => s.addToast);
  const [showShare, setShowShare] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState('');

  if (isLoading) {
    return (
      <div className="page-enter detail-layout">
        <div className="skeleton" style={{ aspectRatio: '4/3' }} />
        <div>
          <div className="skeleton skeleton-text" />
          <div className="skeleton skeleton-text short" />
        </div>
      </div>
    );
  }

  if (!photo) {
    return (
      <div className="page-enter empty-state">
        <h3>Photo not found</h3>
        <button className="btn btn-outline" onClick={() => navigate('/library')}>Back to Library</button>
      </div>
    );
  }

  const tags = Array.isArray(photo.tags) ? photo.tags.filter(t => !t.label?.startsWith('moderation:')) : [];
  const formattedDate = photo.uploaded_at ? new Date(photo.uploaded_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '';

  const handleSaveTitle = async () => {
    try {
      await updateMutation.mutateAsync({ id: photo.id, title: editTitle });
      setEditingTitle(false);
      addToast('Title updated', 'success');
    } catch { addToast('Failed to update', 'error'); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this photo permanently?')) return;
    try {
      await deleteMutation.mutateAsync(photo.id);
      addToast('Photo deleted', 'success');
      navigate('/library');
    } catch { addToast('Failed to delete', 'error'); }
  };

  return (
    <div className="page-enter">
      <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 'var(--space-md)' }}>
        ← Back
      </button>

      <div className="detail-layout">
        {/* Image */}
        <div>
          <div className="detail-image-wrapper">
            <img className="detail-image" src={photo.web_url || photo.original_url} alt={photo.title} onClick={() => setShowLightbox(true)} />
          </div>
        </div>

        {/* Info Panel */}
        <div className="detail-panel">
          {/* Title */}
          <div className="detail-section">
            {editingTitle ? (
              <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                <input className="input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} autoFocus />
                <button className="btn btn-primary btn-sm" onClick={handleSaveTitle}>Save</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingTitle(false)}>✕</button>
              </div>
            ) : (
              <h2 style={{ cursor: 'pointer' }} onClick={() => { setEditTitle(photo.title || ''); setEditingTitle(true); }}>
                {photo.title || 'Untitled'} <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>✎</span>
              </h2>
            )}
            <p className="text-sm text-muted">{formattedDate}</p>
          </div>

          {/* Actions */}
          <div className="detail-section" style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-sm" onClick={() => setShowShare(true)}>↗ Share</button>
            <a className="btn btn-outline btn-sm" href={photo.original_url} target="_blank" rel="noopener noreferrer">⤓ Download</a>
            <button className="btn btn-danger btn-sm" onClick={handleDelete}>✕ Delete</button>
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <div className="detail-section">
              <div className="detail-section-title">Tags ({tags.length})</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-xs)' }}>
                {tags.map((tag, i) => (
                  <TagChip key={i} label={tag.label} confidence={tag.confidence} />
                ))}
              </div>
            </div>
          )}

          {/* Camera Details */}
          <div className="detail-section">
            <div className="detail-section-title">Details</div>
            {photo.camera_model && <div className="detail-meta-row"><span className="detail-meta-label">Camera</span><span className="detail-meta-value">{photo.camera_make} {photo.camera_model}</span></div>}
            {photo.iso && <div className="detail-meta-row"><span className="detail-meta-label">ISO</span><span className="detail-meta-value">{photo.iso}</span></div>}
            {photo.aperture && <div className="detail-meta-row"><span className="detail-meta-label">Aperture</span><span className="detail-meta-value">{photo.aperture}</span></div>}
            {photo.shutter_speed && <div className="detail-meta-row"><span className="detail-meta-label">Shutter</span><span className="detail-meta-value">{photo.shutter_speed}</span></div>}
            {photo.width && <div className="detail-meta-row"><span className="detail-meta-label">Dimensions</span><span className="detail-meta-value">{photo.width} × {photo.height}</span></div>}
            {photo.size_bytes && <div className="detail-meta-row"><span className="detail-meta-label">Size</span><span className="detail-meta-value">{(photo.size_bytes / 1048576).toFixed(1)} MB</span></div>}
            <div className="detail-meta-row"><span className="detail-meta-label">Processed</span><span className="detail-meta-value">{photo.is_processed ? '✓ Yes' : 'Pending'}</span></div>
          </div>
        </div>
      </div>

      {showShare && <ShareModal photoId={photo.id} onClose={() => setShowShare(false)} />}
      {showLightbox && <PhotoModal photo={photo} onClose={() => setShowLightbox(false)} />}
    </div>
  );
}
