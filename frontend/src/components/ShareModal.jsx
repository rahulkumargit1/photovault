import { useState } from 'react';
import api from '../api/client';
import useStore from '../store/useStore';

export default function ShareModal({ photoId, albumId, onClose }) {
  const [password, setPassword] = useState('');
  const [expiresHours, setExpiresHours] = useState('');
  const [allowDownload, setAllowDownload] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const addToast = useStore((s) => s.addToast);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const { data } = await api.post('/share', {
        photo_id: photoId || undefined,
        album_id: albumId || undefined,
        password: password || undefined,
        expires_in_hours: expiresHours ? parseInt(expiresHours) : undefined,
        allow_download: allowDownload,
      });
      setShareUrl(data.data.url || `${window.location.origin}/share/${data.data.token}`);
      addToast('Share link created!', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to create link', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal animate-fade-in-scale" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Share {albumId ? 'Album' : 'Photo'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {shareUrl ? (
            <div>
              <label className="input-label">Share Link</label>
              <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                <input className="input" value={shareUrl} readOnly style={{ flex: 1 }} />
                <button className="btn btn-gold" onClick={handleCopy}>
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-sm text-muted" style={{ marginTop: 'var(--space-md)' }}>
                Anyone with this link can view the {albumId ? 'album' : 'photo'}.
                {password && ' Password protected.'}
                {expiresHours && ` Expires in ${expiresHours} hours.`}
              </p>
            </div>
          ) : (
            <>
              <div className="input-group">
                <label className="input-label">Password Protection (optional)</label>
                <input
                  className="input"
                  type="password"
                  placeholder="Leave empty for no password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="input-group">
                <label className="input-label">Expires After (hours, optional)</label>
                <input
                  className="input"
                  type="number"
                  placeholder="e.g., 24, 48, 168"
                  value={expiresHours}
                  onChange={(e) => setExpiresHours(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', marginBottom: 'var(--space-lg)' }}>
                <input
                  type="checkbox"
                  id="allowDownload"
                  checked={allowDownload}
                  onChange={(e) => setAllowDownload(e.target.checked)}
                  style={{ accentColor: 'var(--gold)' }}
                />
                <label htmlFor="allowDownload" className="text-sm">Allow downloading original photos</label>
              </div>
            </>
          )}
        </div>

        {!shareUrl && (
          <div className="modal-footer">
            <button className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn btn-gold" onClick={handleCreate} disabled={loading}>
              {loading ? 'Creating...' : 'Create Share Link'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
