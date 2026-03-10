import { NavLink, useNavigate } from 'react-router-dom';
import useStore from '../../store/useStore';

export default function Sidebar() {
  const { sidebarOpen, closeSidebar, user, logout } = useStore();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const navItems = [
    { path: '/', label: 'Dashboard', icon: '◈' },
    { path: '/library', label: 'Library', icon: '▦' },
    { path: '/upload', label: 'Upload', icon: '⬆' },
    { path: '/albums', label: 'Albums', icon: '◫' },
  ];

  if (isAdmin) {
    navItems.push({ path: '/admin', label: 'Manage Users', icon: '⛨' });
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <h1>Photo<span>Vault</span></h1>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-title">Navigation</div>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={closeSidebar}
            >
              <span style={{ fontSize: '1rem', width: 20, textAlign: 'center' }}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', marginBottom: 'var(--space-md)' }}>
            <div className="topbar-avatar" style={{ width: 32, height: 32, fontSize: '0.75rem' }}>
              {user?.name?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div>
              <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>{user?.name || 'User'}</div>
              <div style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.5)' }}>
                {user?.role === 'admin' ? 'Administrator' : 'User'}
              </div>
            </div>
          </div>
          <button className="btn btn-outline" style={{ width: '100%', color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.15)' }} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />
      <button className="mobile-menu-btn" onClick={() => useStore.getState().toggleSidebar()}>
        {sidebarOpen ? '✕' : '☰'}
      </button>
    </>
  );
}
