import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePhotos, useDeletePhoto } from '../hooks/usePhotos';
import { useAlbums } from '../hooks/useAlbums';
import useStore from '../store/useStore';

export default function Library() {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('uploaded_at');
  const [order, setOrder] = useState('DESC');
  const [filters, setFilters] = useState({});
  const { selectMode, selectedPhotos, toggleSelectMode, clearSelection, addToast } = useStore();
  const deleteMutation = useDeletePhoto();
  const navigate = useNavigate();

  const queryParams = { page, limit: 30, sort, order, ...filters };
  const { data, isLoading } = usePhotos(queryParams);
  const { data: albums } = useAlbums();

  const photos = data?.photos || [];
  const pagination = data?.pagination || {};

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedPhotos.length} photos? This cannot be undone.`)) return;
    for (const id of selectedPhotos) {
      try { await deleteMutation.mutateAsync(id); } catch (e) { /* continue */ }
    }
    clearSelection();
    addToast(`${selectedPhotos.length} photos deleted`, 'success');
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>Library</h1>
        <p>All photos in the database</p>
      </div>

      <div className="library-layout">
        {/* Filters */}
        <div className="filter-sidebar">
          <div className="filter-section">
            <div className="filter-title">Sort By</div>
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} style={{ marginBottom: 'var(--space-sm)' }}>
              <option value="uploaded_at">Date Uploaded</option>
              <option value="taken_at">Date Taken</option>
              <option value="size_bytes">File Size</option>
              <option value="title">Title</option>
            </select>
            <select className="input" value={order} onChange={(e) => setOrder(e.target.value)}>
              <option value="DESC">Newest First</option>
              <option value="ASC">Oldest First</option>
            </select>
          </div>

          <div className="filter-section">
            <div className="filter-title">Album</div>
            <select className="input" value={filters.album || ''} onChange={(e) => setFilters(f => ({ ...f, album: e.target.value || undefined }))}>
              <option value="">All Albums</option>
              {(albums || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>

          <div className="filter-section">
            <div className="filter-title">Tag</div>
            <input className="input" placeholder="Filter by tag..." value={filters.tag || ''} onChange={(e) => setFilters(f => ({ ...f, tag: e.target.value || undefined }))} />
          </div>

          <button className="btn btn-outline btn-sm" style={{ width: '100%' }} onClick={() => setFilters({})}>
            Clear Filters
          </button>
        </div>

        {/* Content */}
        <div className="library-content">
          <div className="library-toolbar">
            <div style={{ display: 'flex', gap: 'var(--space-sm)', alignItems: 'center' }}>
              <button className={`btn ${selectMode ? 'btn-primary' : 'btn-outline'} btn-sm`} onClick={toggleSelectMode}>
                {selectMode ? `✓ ${selectedPhotos.length} selected` : '☐ Select'}
              </button>
              {selectMode && selectedPhotos.length > 0 && (
                <>
                  <button className="btn btn-danger btn-sm" onClick={handleBulkDelete}>
                    Delete ({selectedPhotos.length})
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={clearSelection}>Cancel</button>
                </>
              )}
            </div>
            <span className="text-sm text-muted">
              {pagination.total || 0} photos
            </span>
          </div>

          {isLoading ? (
            <div className="masonry-grid">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="skeleton skeleton-card" />
              ))}
            </div>
          ) : photos.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📷</div>
              <h3>No photos found</h3>
              <p>Upload photos or adjust your filters.</p>
            </div>
          ) : (
            <div className="masonry-grid">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className={`photo-card ${selectMode && selectedPhotos.includes(photo.id) ? 'selected' : ''}`}
                  onClick={() => {
                    if (selectMode) {
                      useStore.getState().togglePhotoSelection(photo.id);
                    } else {
                      useStore.getState().openViewer(photo);
                    }
                  }}
                >
                  {selectMode && (
                    <div className="photo-card-select">
                      <input type="checkbox" checked={selectedPhotos.includes(photo.id)} readOnly />
                    </div>
                  )}
                  <img src={photo.thumb_url || photo.web_url} alt={photo.title || photo.filename} />
                  <div className="photo-card-overlay">
                    <div className="photo-card-title">{photo.title || photo.filename}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-sm)', marginTop: 'var(--space-2xl)' }}>
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                ← Previous
              </button>
              <span className="text-sm" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                Page {page} of {pagination.pages}
              </span>
              <button className="btn btn-outline btn-sm" disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)}>
                Next →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
