import { useParams, useNavigate } from 'react-router-dom';
import { useAlbum } from '../hooks/useAlbums';
import MasonryGrid from '../components/MasonryGrid';

export default function AlbumDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useAlbum(id);

  if (isLoading) {
    return (
      <div className="page-enter">
        <div className="skeleton" style={{ height: 40, width: 200, marginBottom: 'var(--space-lg)' }} />
        <div className="masonry-grid">
          {[...Array(8)].map((_, i) => <div key={i} className="skeleton skeleton-card" style={{ marginBottom: 'var(--space-md)' }} />)}
        </div>
      </div>
    );
  }

  const album = data?.album || {};
  const photos = data?.photos || [];

  return (
    <div className="page-enter">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/albums')} style={{ marginBottom: 'var(--space-sm)' }}>
            ← Back to Albums
          </button>
          <h1>{album.name || 'Album'}</h1>
          {album.description && <p>{album.description}</p>}
          <p className="text-sm text-muted" style={{ marginTop: 'var(--space-xs)' }}>
            {photos.length} photos
          </p>
        </div>
      </div>

      <MasonryGrid photos={photos} />
    </div>
  );
}
