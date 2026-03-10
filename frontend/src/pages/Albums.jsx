import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAlbums, useCreateAlbum, useDeleteAlbum } from '../hooks/useAlbums';
import useStore from '../store/useStore';

export default function Albums() {
  const { data: albums, isLoading } = useAlbums();
  const createAlbum = useCreateAlbum();
  const deleteAlbum = useDeleteAlbum();
  const navigate = useNavigate();
  const addToast = useStore((s) => s.addToast);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await createAlbum.mutateAsync({ name: name.trim(), description: description.trim() || undefined });
      addToast('Album created', 'success');
      setShowCreate(false);
      setName('');
      setDescription('');
    } catch (err) {
      addToast('Failed to create album', 'error');
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this album? Photos will not be deleted.')) return;
    try {
      await deleteAlbum.mutateAsync(id);
      addToast('Album deleted', 'success');
    } catch (err) {
      addToast('Failed to delete album', 'error');
    }
  };

  return (
    <div className="page-enter">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Albums</h1>
          <p>Organize photos into collections</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
          + New Album
        </button>
      </div>

      {showCreate && (
        <form className="card animate-fade-in" style={{ marginBottom: 'var(--space-xl)', maxWidth: 500 }} onSubmit={handleCreate}>
          <div className="input-group">
            <label className="input-label">Album Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Field Operations Q3" required autoFocus />
          </div>
          <div className="input-group">
            <label className="input-label">Description (optional)</label>
            <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A short description..." />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <button type="submit" className="btn btn-primary" disabled={createAlbum.isPending}>Create</button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="albums-grid">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="skeleton" style={{ aspectRatio: '4/3', borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      ) : !albums?.length ? (
        <div className="empty-state">
          <div className="empty-state-icon">◫</div>
          <h3>No albums yet</h3>
          <p>Create your first album to organize photos.</p>
        </div>
      ) : (
        <div className="albums-grid">
          {albums.map((album) => (
            <div key={album.id} className="album-card" onClick={() => navigate(`/albums/${album.id}`)}>
              {album.cover_url ? (
                <img src={album.cover_url} alt={album.name} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', color: 'var(--gray-400)' }}>◫</div>
              )}
              <div className="album-card-overlay">
                <div className="album-card-name">{album.name}</div>
                <div className="album-card-count">{album.photo_count || 0} photos</div>
              </div>
              <div className="photo-card-actions" style={{ opacity: 1 }}>
                <button title="Delete" onClick={(e) => handleDelete(e, album.id)} style={{ color: 'white' }}>✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
