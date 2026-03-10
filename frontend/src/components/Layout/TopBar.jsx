import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../../store/useStore';

export default function TopBar() {
  const [showDropdown, setShowDropdown] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useStore();

  return (
    <header className="topbar">
      <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        Image Database Management System
      </div>

      <div className="topbar-actions">
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/upload')}>
          ⬆ Upload
        </button>

        <div className="dropdown">
          <div
            className="topbar-avatar"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            {user?.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          {showDropdown && (
            <div className="dropdown-menu" onMouseLeave={() => setShowDropdown(false)}>
              <div style={{ padding: 'var(--space-sm) var(--space-md)', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{user?.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user?.role === 'admin' ? 'Administrator' : 'User'}</div>
              </div>
              <button className="dropdown-item" onClick={() => { setShowDropdown(false); navigate('/'); }}>
                Dashboard
              </button>
              {user?.role === 'admin' && (
                <button className="dropdown-item" onClick={() => { setShowDropdown(false); navigate('/admin'); }}>
                  Manage Users
                </button>
              )}
              <div className="dropdown-divider" />
              <button className="dropdown-item" style={{ color: 'var(--danger)' }} onClick={() => { logout(); navigate('/login'); }}>
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
