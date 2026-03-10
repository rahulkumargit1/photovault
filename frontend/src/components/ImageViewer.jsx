import { useEffect } from 'react';
import useStore from '../store/useStore';

export default function ImageViewer() {
    const { viewerPhoto, closeViewer } = useStore();

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') closeViewer();
        };
        if (viewerPhoto) {
            window.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
        }
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [viewerPhoto, closeViewer]);

    if (!viewerPhoto) return null;

    return (
        <div className="photo-modal-overlay" onClick={closeViewer}>
            <div
                className="photo-viewer-toolbar"
                onClick={(e) => e.stopPropagation()}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    padding: 'var(--space-md) var(--space-xl)',
                    background: 'linear-gradient(rgba(0,0,0,0.8), transparent)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    color: 'white',
                    zIndex: 1001
                }}
            >
                <div style={{ fontWeight: 500, textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>
                    {viewerPhoto.title || viewerPhoto.filename}
                </div>
                <button
                    className="btn btn-ghost"
                    onClick={closeViewer}
                    style={{ color: 'white', fontSize: '1.5rem', padding: '0 8px' }}
                >
                    ✕
                </button>
            </div>
            <img
                src={viewerPhoto.web_url || viewerPhoto.url}
                alt={viewerPhoto.title || viewerPhoto.filename}
                onClick={(e) => e.stopPropagation()} // Prevent clicking image from closing
            />
        </div>
    );
}
