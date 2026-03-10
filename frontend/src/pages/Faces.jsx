import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';
import useStore from '../store/useStore';

export default function Faces() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const addToast = useStore((s) => s.addToast);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');

  const { data: faces, isLoading } = useQuery({
    queryKey: ['faces'],
    queryFn: async () => {
      const { data } = await api.get('/faces');
      return data.data;
    },
  });

  const nameMutation = useMutation({
    mutationFn: async ({ id, person_name }) => {
      const { data } = await api.patch(`/faces/${id}`, { person_name });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faces'] });
      addToast('Person named!', 'success');
      setEditingId(null);
    },
    onError: () => addToast('Failed to save name', 'error'),
  });

  const handleSaveName = (id) => {
    if (!editName.trim()) return;
    nameMutation.mutate({ id, person_name: editName.trim() });
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>People</h1>
        <p>Faces detected in your photos by AI</p>
      </div>

      {isLoading ? (
        <div className="faces-grid stagger-children">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 200, borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      ) : !faces?.length ? (
        <div className="empty-state">
          <div className="empty-state-icon">☺</div>
          <h3>No faces detected yet</h3>
          <p>Upload photos with people to see face detection results here.</p>
        </div>
      ) : (
        <div className="faces-grid stagger-children">
          {faces.map((face, idx) => (
            <div key={face.id} className="face-card">
              <div className="face-card-avatar">
                {face.thumb_url ? (
                  <img src={face.thumb_url} alt={face.person_name || 'Unknown'} />
                ) : (
                  '☺'
                )}
              </div>

              {editingId === face.id ? (
                <div style={{ display: 'flex', gap: 4, marginTop: 'var(--space-sm)' }}>
                  <input
                    className="input"
                    style={{ fontSize: '0.8125rem', padding: '4px 8px' }}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveName(face.id)}
                    autoFocus
                    placeholder="Type name..."
                  />
                  <button className="btn btn-gold btn-sm" style={{ padding: '4px 8px' }} onClick={() => handleSaveName(face.id)}>✓</button>
                </div>
              ) : (
                <div
                  className="face-card-name"
                  style={{ cursor: 'pointer' }}
                  onClick={() => { setEditingId(face.id); setEditName(face.person_name || ''); }}
                >
                  {face.person_name || `Unknown Person ${idx + 1}`}
                  <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginLeft: 4 }}>✎</span>
                </div>
              )}

              <div className="face-card-count">
                {face.photo_count || 1} photo{(face.photo_count || 1) !== 1 ? 's' : ''}
              </div>

              {face.gender && (
                <div className="text-xs text-muted" style={{ marginTop: 4 }}>
                  {face.gender} · {face.age_range?.Low || '?'}-{face.age_range?.High || '?'} yrs
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
