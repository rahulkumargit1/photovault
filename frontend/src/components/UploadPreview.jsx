import { useState, useEffect } from 'react';

export default function UploadPreview({ file, onRemove }) {
    const [objectUrl, setObjectUrl] = useState(null);

    useEffect(() => {
        // Generate object URL only once per file when it mounts
        const url = URL.createObjectURL(file);
        setObjectUrl(url);

        // Cleanup when component unmounts to prevent memory leaks
        return () => {
            URL.revokeObjectURL(url);
        };
    }, [file]);

    const formatSize = (bytes) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / 1048576).toFixed(1)} MB`;
    };

    return (
        <div className="upload-preview-card">
            <img className="upload-preview-image" src={objectUrl || ''} alt={file.name} loading="lazy" />
            <div className="upload-preview-info">
                <div className="upload-preview-name" title={file.name}>{file.name.replace(/\.[^.]+$/, '')}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="upload-preview-size">{formatSize(file.size)}</span>
                    <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '2px 6px', fontSize: '0.75rem', color: 'var(--danger)' }}
                        onClick={onRemove}
                    >
                        ✕
                    </button>
                </div>
            </div>
        </div>
    );
}
