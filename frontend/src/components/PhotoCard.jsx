import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import TagChip from './TagChip';

export default function PhotoCard({ photo, showSelect = false }) {
  const navigate = useNavigate();
  const { selectMode, selectedPhotos, togglePhotoSelection, openViewer } = useStore();

  const isSelected = selectedPhotos.includes(photo.id);

  const handleClick = () => {
    if (selectMode) {
      togglePhotoSelection(photo.id);
    } else {
      openViewer(photo);
    }
  };

  const handleShare = (e) => {
    e.stopPropagation();
    // Share modal would be triggered here
  };

  const tags = Array.isArray(photo.tags) ? photo.tags.slice(0, 3) : [];
  const formattedDate = photo.uploaded_at
    ? new Date(photo.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '';

  return (
    <div className="photo-card animate-fade-in-scale" onClick={handleClick}>
      {(selectMode || showSelect) && (
        <div
          className={`photo-card-select ${isSelected ? 'selected' : ''}`}
          onClick={(e) => { e.stopPropagation(); togglePhotoSelection(photo.id); }}
        >
          {isSelected && '✓'}
        </div>
      )}

      <div className="photo-card-badges">
        {photo.face_count > 0 && (
          <span className="photo-card-badge badge-faces">
            ☺ {photo.face_count}
          </span>
        )}
        {photo.aesthetic_score > 0 && (
          <span className="photo-card-badge badge-score">
            ★ {Math.round(photo.aesthetic_score)}
          </span>
        )}
      </div>

      <img
        className="photo-card-image"
        src={photo.thumb_url || photo.web_url || '/placeholder.jpg'}
        alt={photo.title || 'Photo'}
        loading="lazy"
        onError={(e) => { e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjRThFMEQ0Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOEE4QThBIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gUHJldmlldzwvdGV4dD48L3N2Zz4='; }}
      />

      <div className="photo-card-overlay">
        <div className="photo-card-title">{photo.title || 'Untitled'}</div>
        <div className="photo-card-date">{formattedDate}</div>
        {tags.length > 0 && (
          <div className="photo-card-tags">
            {tags.map((tag, i) => (
              <TagChip key={i} label={tag.label || tag} small />
            ))}
          </div>
        )}
      </div>

      <div className="photo-card-actions">
        <button title="Share" onClick={handleShare}>↗</button>
        <button title="View" onClick={(e) => { e.stopPropagation(); navigate(`/photos/${photo.id}`); }}>⊙</button>
      </div>
    </div>
  );
}
