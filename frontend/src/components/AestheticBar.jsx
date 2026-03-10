import { useEffect, useState } from 'react';

export default function AestheticBar({ score = 0, label = true }) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setWidth(Math.min(100, Math.max(0, score))), 100);
    return () => clearTimeout(timer);
  }, [score]);

  const getColor = (s) => {
    if (s >= 75) return 'var(--gold)';
    if (s >= 50) return 'var(--olive)';
    return 'var(--charcoal-40)';
  };

  return (
    <div>
      <div className="aesthetic-bar">
        <div
          className="aesthetic-bar-fill"
          style={{
            width: `${width}%`,
            background: `linear-gradient(90deg, var(--olive), ${getColor(score)})`,
          }}
        />
      </div>
      {label && (
        <div className="aesthetic-bar-label">
          Aesthetic Score: {Math.round(score)}/100
        </div>
      )}
    </div>
  );
}
