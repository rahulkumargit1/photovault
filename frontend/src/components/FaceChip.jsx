export default function FaceChip({ face, onClick }) {
  const initials = face.person_name
    ? face.person_name.split(' ').map(n => n[0]).join('').toUpperCase()
    : '?';

  return (
    <div className="face-chip" onClick={onClick} title={face.person_name || 'Unknown Person'}>
      <div className="face-chip-avatar">
        {face.thumb_url ? (
          <img src={face.thumb_url} alt={face.person_name || 'Face'} />
        ) : (
          initials
        )}
      </div>
      <span className="face-chip-name">
        {face.person_name || 'Unknown'}
      </span>
    </div>
  );
}
