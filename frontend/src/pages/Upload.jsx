import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUploadPhotos } from '../hooks/usePhotos';
import { useAlbums, useCreateAlbum } from '../hooks/useAlbums';
import UploadZone from '../components/UploadZone';
import UploadPreview from '../components/UploadPreview';
import useStore from '../store/useStore';

export default function Upload() {
  const [files, setFiles] = useState([]);
  const [albumId, setAlbumId] = useState('');
  const [newAlbumName, setNewAlbumName] = useState('');
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();
  const uploadMutation = useUploadPhotos();
  const { data: albums } = useAlbums();
  const createAlbum = useCreateAlbum();
  const addToast = useStore((s) => s.addToast);

  // Prevent accidental navigation when uploading or files are queued
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (files.length > 0 || uploading) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [files.length, uploading]);

  const handleFilesSelected = (newFiles) => {
    setFiles((prev) => [...prev, ...newFiles].slice(0, 20));
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    setProgress(0);

    try {
      let targetAlbumId = albumId;
      if (newAlbumName.trim()) {
        const album = await createAlbum.mutateAsync({ name: newAlbumName.trim() });
        targetAlbumId = album.id;
      }

      await uploadMutation.mutateAsync({
        files,
        albumId: targetAlbumId || undefined,
        onProgress: setProgress,
      });

      addToast(`${files.length} photo${files.length > 1 ? 's' : ''} uploaded successfully`, 'success');
      setFiles([]);
      setProgress(0);
      navigate('/library');
    } catch (err) {
      addToast(err.response?.data?.error || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>Upload Photos</h1>
        <p>Add new photos to the database</p>
      </div>

      <UploadZone onFilesSelected={handleFilesSelected} />

      {files.length > 0 && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: 'var(--space-xl) 0 var(--space-md)' }}>
            <h3>{files.length} file{files.length > 1 ? 's' : ''} ready</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => setFiles([])}>Clear All</button>
          </div>

          {/* Album selector */}
          <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-md)' }}>
              <div>
                <label className="input-label">Add to Existing Album</label>
                <select className="input" value={albumId} onChange={(e) => { setAlbumId(e.target.value); setNewAlbumName(''); }}>
                  <option value="">No album</option>
                  {(albums || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Or Create New Album</label>
                <input className="input" placeholder="New album name..." value={newAlbumName} onChange={(e) => { setNewAlbumName(e.target.value); setAlbumId(''); }} />
              </div>
            </div>
          </div>

          {/* Preview grid */}
          <div className="upload-previews">
            {files.map((file, i) => (
              <UploadPreview key={i} file={file} onRemove={() => removeFile(i)} />
            ))}
          </div>

          {/* Upload progress */}
          {uploading && (
            <div style={{ margin: 'var(--space-lg) 0' }}>
              <div className="progress-bar">
                <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-sm text-muted" style={{ textAlign: 'center', marginTop: 'var(--space-sm)' }}>
                Uploading... {progress}%
              </p>
            </div>
          )}

          <div style={{ marginTop: 'var(--space-xl)', textAlign: 'center' }}>
            <button className="btn btn-primary btn-lg" onClick={handleUpload} disabled={uploading}>
              {uploading ? `Uploading ${progress}%...` : `Upload ${files.length} Photo${files.length > 1 ? 's' : ''}`}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
