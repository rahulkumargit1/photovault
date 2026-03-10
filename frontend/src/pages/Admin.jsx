import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';
import useStore from '../store/useStore';

export default function Admin() {
  const queryClient = useQueryClient();
  const addToast = useStore((s) => s.addToast);
  const currentUser = useStore((s) => s.user);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user' });

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => {
      const { data } = await api.get('/auth/users');
      return data.data;
    },
  });

  const createUser = useMutation({
    mutationFn: async (userData) => {
      const { data } = await api.post('/auth/users', userData);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      addToast('User created successfully', 'success');
      setShowCreate(false);
      setForm({ name: '', email: '', password: '', role: 'user' });
    },
    onError: (err) => {
      addToast(err.response?.data?.error || 'Failed to create user', 'error');
    },
  });

  const deleteUser = useMutation({
    mutationFn: async (id) => {
      const { data } = await api.delete(`/auth/users/${id}`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      addToast('User deleted', 'success');
    },
    onError: (err) => {
      addToast(err.response?.data?.error || 'Failed to delete user', 'error');
    },
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) return;
    createUser.mutate(form);
  };

  const handleDelete = (id, name) => {
    if (!window.confirm(`Delete user "${name}"? This will also delete all their photos.`)) return;
    deleteUser.mutate(id);
  };

  return (
    <div className="page-enter">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>User Management</h1>
          <p>Create and manage user accounts</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
          + Create User
        </button>
      </div>

      {showCreate && (
        <form className="card animate-fade-in" style={{ marginBottom: 'var(--space-xl)', maxWidth: 600 }} onSubmit={handleCreate}>
          <h3 style={{ marginBottom: 'var(--space-lg)' }}>New User Account</h3>
          <div className="input-group">
            <label className="input-label">Full Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Jane Smith" required autoFocus />
          </div>
          <div className="input-group">
            <label className="input-label">Email Address</label>
            <input className="input" type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} placeholder="jane@agency.gov" required />
          </div>
          <div className="input-group">
            <label className="input-label">Password</label>
            <input className="input" type="password" value={form.password} onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Minimum 6 characters" required minLength={6} />
          </div>
          <div className="input-group">
            <label className="input-label">Role</label>
            <select className="input" value={form.role} onChange={(e) => setForm(f => ({ ...f, role: e.target.value }))}>
              <option value="user">User</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <button type="submit" className="btn btn-primary" disabled={createUser.isPending}>
              {createUser.isPending ? 'Creating...' : 'Create Account'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="spinner-center"><div className="spinner" /></div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(users || []).map((u) => (
              <tr key={u.id}>
                <td style={{ fontWeight: 500 }}>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <span className={`badge ${u.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                    {u.role || 'user'}
                  </span>
                </td>
                <td>{new Date(u.created_at).toLocaleDateString()}</td>
                <td>
                  {u.id !== currentUser?.id ? (
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(u.id, u.name)}>
                      Delete
                    </button>
                  ) : (
                    <span className="text-xs text-muted">(you)</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
