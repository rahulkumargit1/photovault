import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLogin } from '../hooks/useAuth';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const loginMutation = useLogin();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await loginMutation.mutateAsync({ email, password });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid credentials.');
    }
  };

  const loading = loginMutation.isPending;

  return (
    <div className="login-page">
      <div className="login-card animate-fade-in-up">
        <div className="login-brand">
          <h1>Photo<span>Vault</span></h1>
        </div>
        <h1>Sign In</h1>
        <p className="subtitle">
          Authorized personnel only. Contact your administrator for access.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Email Address</label>
            <input className="input" type="email" placeholder="you@agency.gov" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          </div>
          <div className="input-group">
            <label className="input-label">Password</label>
            <input className="input" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          </div>

          {error && (
            <p style={{ color: 'var(--danger)', fontSize: '0.875rem', marginBottom: 'var(--space-md)', textAlign: 'center' }}>
              {error}
            </p>
          )}

          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
