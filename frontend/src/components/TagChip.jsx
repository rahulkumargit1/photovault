export default function TagChip({ label, confidence, onRemove, small = false }) {
  return (
    <span className="tag-chip" style={small ? { fontSize: '0.625rem', padding: '1px 7px' } : {}}>
      {label}
      {confidence && <span style={{ opacity: 0.6 }}> {Math.round(confidence)}%</span>}
      {onRemove && (
        <span className="tag-chip-remove" onClick={(e) => { e.stopPropagation(); onRemove(); }}>
          ×
        </span>
      )}
    </span>
  );
}
