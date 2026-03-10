import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import MasonryGrid from '../components/MasonryGrid';
import PhotoModal from '../components/PhotoModal';
import Footer from '../components/Footer';

export default function Share() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);

  const fetchShare = async (pw) => {
    setLoading(true);
    try {
      const headers = pw ? { 'x-share-password': pw } : {};
      const res = await axios.get(`/api/share/${token}`, { headers });
      setData(res.data.data);
      setNeedsPassword(false);
      setError('');
    } catch (err) {
      const r = err.response;
      if (r?.status === 401 && r?.data?.requires_password) {
        setNeedsPassword(true);
        if (pw) setError('Invalid password.');
      } else if (r?.status === 410) {
        setError(r.data.error || 'This link has expired.');
      } else {
        setError('Link not found or unavailable.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchShare(); }, [token]);

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    fetchShare(password);
  };

  if (loading) {
    return <div className="share-page"><div className="spinner-center"><div className="spinner" /></div></div>;
  }

  if (error && !needsPassword) {
    return (
      <div className="share-page">
        <div className="share-page-header"><div className="share-page-brand">Photo<span>Vault</span></div></div>
        <div className="share-expired"><h2>{error}</h2><p className="text-muted" style={{ marginTop: 'var(--space-md)' }}>This share link is no longer available.</p></div>
        <Footer />
      </div>
    );
  }

  if (needsPassword) {
    return (
      <div className="share-page">
        <div className="share-page-header"><div className="share-page-brand">Photo<span>Vault</span></div></div>
        <form className="share-password-form" onSubmit={handlePasswordSubmit}>
          <h2 style={{ marginBottom: 'var(--space-md)' }}>🔒 Password Required</h2>
          <p className="text-muted" style={{ marginBottom: 'var(--space-lg)' }}>Enter the password to view this content.</p>
          {error && <p style={{ color: 'var(--danger)', marginBottom: 'var(--space-md)', fontSize: '0.875rem' }}>{error}</p>}
          <input className="input" type="password" placeholder="Enter password..." value={password} onChange={(e) => setPassword(e.target.value)} autoFocus style={{ marginBottom: 'var(--space-md)' }} />
          <button className="btn btn-gold" style={{ width: '100%' }} type="submit">Unlock</button>
        </form>
        <Footer />
      </div>
    );
  }

  const share = data?.share || {};
  const photo = data?.photo;
  const album = data?.album;
  const photos = data?.photos || [];

  return (
    <div className="share-page">
      <div className="share-page-header">
        <div className="share-page-brand">Photo<span>Vault</span></div>
        {album && <h1 style={{ marginTop: 'var(--space-md)' }}>{album.name}</h1>}
      </div>

      {photo && (
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div style={{ position: 'relative', borderRadius: 'var(--radius-lg)', overflow: 'hidden', cursor: 'pointer' }} onClick={() => setLightbox(photo)}>
            <img src={photo.web_url} alt={photo.title} style={{ width: '100%', display: 'block' }} />
            {!share.allow_download && <div className="watermark">PhotoVault</div>}
          </div>
          {photo.title && <h2 style={{ textAlign: 'center', marginTop: 'var(--space-lg)' }}>{photo.title}</h2>}
          {share.allow_download && photo.original_url && (
            <div style={{ textAlign: 'center', marginTop: 'var(--space-md)' }}>
              <a className="btn btn-gold" href={photo.original_url} target="_blank" rel="noopener noreferrer">⤓ Download Original</a>
            </div>
          )}
        </div>
      )}

      {photos.length > 0 && (
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <MasonryGrid photos={photos} />
        </div>
      )}

      <Footer />
      {lightbox && <PhotoModal photo={{ ...lightbox, allow_download: share.allow_download }} onClose={() => setLightbox(null)} />}
    </div>
  );
}
