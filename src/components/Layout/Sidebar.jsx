import React from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../contexts/AuthContext';
import { LayoutDashboard, Calendar, LogOut } from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();
  const { logout, user } = useAuth();

  const menuItems = [
    {
      icon: LayoutDashboard,
      label: 'Dashboard',
      path: '/'
    },
    {
      icon: Calendar,
      label: 'Events',
      path: '/events'
    }
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header" style={{ padding: '0 2rem 2rem' }}>
        <h2 style={{ color: 'var(--text-primary)' }}>Event Manager</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Welcome, {user?.name}
        </p>
      </div>
      
      <nav>
        <ul className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <li key={item.path} className="sidebar-item">
                <Link
                  to={item.path}
                  className={`sidebar-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={20} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      
      <div style={{ padding: '2rem' }}>
        <button
          onClick={logout}
          className="btn btn-secondary"
          style={{ width: '100%', justifyContent: 'center' }}
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;