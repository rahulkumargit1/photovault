import { useNavigate } from 'react-router-dom';
import { useDashboardStats } from '../hooks/usePhotos';

export default function Dashboard() {
  const { data: stats, isLoading } = useDashboardStats();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="page-enter">
        <div className="page-header">
          <h1>Dashboard</h1>
          <p>System overview</p>
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="stat-card"><div className="skeleton" style={{ height: 80 }} /></div>
          ))}
        </div>
      </div>
    );
  }

  const totals = stats?.totals || {};
  const recentPhotos = stats?.recent_photos || [];

  return (
    <div className="page-enter">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-md)' }}>
        <div>
          <h1>Dashboard</h1>
          <p>System overview and recent activity</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/upload')}>
          ⬆ Upload Photos
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 'var(--space-2xl)' }}>
        <div className="stat-card">
          <div className="stat-card-value">{totals.photos || 0}</div>
          <div className="stat-card-label">Total Photos</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-value">{totals.albums || 0}</div>
          <div className="stat-card-label">Albums</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-value">{totals.faces || 0}</div>
          <div className="stat-card-label">Faces Detected</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-value">{totals.storage_formatted || '0 B'}</div>
          <div className="stat-card-label">Storage Used</div>
        </div>
      </div>

      {/* Recent Uploads */}
      <div className="card">
        <h2 style={{ marginBottom: 'var(--space-lg)' }}>Recent Uploads</h2>
        {recentPhotos.length > 0 ? (
          <div className="masonry-grid">
            {recentPhotos.map((photo) => (
              <div key={photo.id} className="photo-card" onClick={() => navigate(`/photos/${photo.id}`)}>
                <img src={photo.thumb_url || photo.web_url} alt={photo.title || photo.filename} />
                <div className="photo-card-overlay">
                  <div className="photo-card-title">{photo.title || photo.filename}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📷</div>
            <h3>No photos yet</h3>
            <p>Upload your first photos to get started.</p>
            <button className="btn btn-primary" style={{ marginTop: 'var(--space-lg)' }} onClick={() => navigate('/upload')}>
              Upload Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
