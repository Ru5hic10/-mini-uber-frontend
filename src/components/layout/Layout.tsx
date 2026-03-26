import { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import NotificationPanel from '../ui/NotificationPanel';
import toast from '../../utils/toast';
import '../../styles/layout.css';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

export default function Layout({ children, title, subtitle }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { auth, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const isDriver = auth.role === 'driver';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  // Check if we can go back (not on home/dashboard page)
  const homePath = isDriver ? '/driver' : '/home';
  const canGoBack = location.pathname !== homePath;

  const handleLogout = () => {
    logout();
    toast.auth.logoutSuccess();
    navigate('/login');
  };

  const handleBack = () => {
    // Try to go back in history, or go to home
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate(homePath);
    }
  };

  const riderNavItems = [
    { path: '/home', icon: '🏠', label: 'Home' },
    { path: '/book-ride', icon: '🚗', label: 'Book a Ride' },
    { path: '/my-rides', icon: '📋', label: 'My Rides' },
    { path: '/payments', icon: '💳', label: 'Payments' },
    { path: '/profile', icon: '👤', label: 'Profile' },
  ];

  const driverNavItems = [
    { path: '/driver', icon: '🏠', label: 'Dashboard' },
    { path: '/driver/rides', icon: '🚗', label: 'Available Rides' },
    { path: '/driver/my-rides', icon: '📋', label: 'My Rides' },
    { path: '/driver/earnings', icon: '💰', label: 'Earnings' },
    { path: '/payments', icon: '💳', label: 'Payments' },
    { path: '/profile', icon: '👤', label: 'Profile' },
  ];

  const navItems = isDriver ? driverNavItems : riderNavItems;

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="sidebar-overlay" 
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            zIndex: 99
          }}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <span className="sidebar-logo-icon">🚕</span>
            <span>Mini Uber</span>
          </div>
          {/* Close button for mobile */}
          <button 
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            style={{
              display: 'none',
              background: 'transparent',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '8px'
            }}
          >
            ✕
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Menu</div>
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="nav-item-icon">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Support</div>
            <NavLink to="/help" className="nav-item" onClick={() => setSidebarOpen(false)}>
              <span className="nav-item-icon">❓</span>
              <span>Help Center</span>
            </NavLink>
            <NavLink to="/settings" className="nav-item" onClick={() => setSidebarOpen(false)}>
              <span className="nav-item-icon">⚙️</span>
              <span>Settings</span>
            </NavLink>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              {auth.userId?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="user-info">
              <div className="user-name">{auth.userId || 'User'}</div>
              <div className="user-role">{isDriver ? 'Driver' : 'Rider'}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="top-header">
          <div className="header-left">
            {/* Back button for mobile - shows when not on home */}
            {canGoBack && (
              <button 
                className="mobile-back-btn"
                onClick={handleBack}
                title="Go back"
              >
                ←
              </button>
            )}
            {/* Menu button for mobile */}
            <button 
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              title="Menu"
            >
              ☰
            </button>
            <div>
              <h1 className="page-title">{title}</h1>
              {subtitle && <p className="page-subtitle">{subtitle}</p>}
            </div>
          </div>
          <div className="header-right">
            <button 
              className="header-btn" 
              title="Notifications"
              onClick={() => setNotificationOpen(true)}
            >
              🔔
              {unreadCount > 0 && (
                <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </button>
            <button className="header-btn" onClick={handleLogout} title="Logout">
              🚪
            </button>
          </div>
        </header>

        {/* Notification Panel */}
        <NotificationPanel 
          isOpen={notificationOpen} 
          onClose={() => setNotificationOpen(false)} 
        />

        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}
