import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { getUser, getDriver } from '../../services/api';
import './profile.css';

export default function Profile() {
  const { auth, logout } = useAuth();
  const isDriver = auth.role === 'driver';
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    rating: 0,
    totalRides: 0,
    memberSince: '',
    // Driver fields
    licenseNumber: '',
    vehicleType: '',
    vehicleNumber: '',
    vehicleModel: ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        if (isDriver) {
          const driver = await getDriver(auth.userId!);
          setProfile({
            name: driver.name || 'Driver',
            email: driver.email || '',
            phone: driver.phone || '',
            rating: driver.rating || 4.8,
            totalRides: driver.totalRides || 0,
            memberSince: driver.createdAt || '2024-01-01',
            licenseNumber: driver.licenseNumber || '',
            vehicleType: driver.vehicleType || '',
            vehicleNumber: driver.vehicleNumber || '',
            vehicleModel: driver.vehicleModel || ''
          });
        } else {
          const user = await getUser(auth.userId!);
          setProfile({
            name: user.name || 'User',
            email: user.email || '',
            phone: user.phone || '',
            rating: user.rating || 4.9,
            totalRides: 0,
            memberSince: user.createdAt || '2024-01-01',
            licenseNumber: '',
            vehicleType: '',
            vehicleNumber: '',
            vehicleModel: ''
          });
        }
      } catch (err) {
        console.error('Failed to fetch profile:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [auth.userId, isDriver]);

  if (loading) {
    return (
      <Layout title="Profile" subtitle="Manage your account">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading profile...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Profile" subtitle="Manage your account">
      {/* Profile Header */}
      <div className="profile-header-card">
        <div className="profile-avatar-large">
          {profile.name.charAt(0).toUpperCase()}
        </div>
        <div className="profile-header-info">
          <h2 className="profile-name">{profile.name}</h2>
          <p className="profile-email">{profile.email}</p>
          <div className="profile-badges">
            <span className="profile-badge">
              ⭐ {profile.rating.toFixed(1)} Rating
            </span>
            <span className="profile-badge">
              🚗 {profile.totalRides} Rides
            </span>
            <span className="profile-badge">
              📅 Member since {new Date(profile.memberSince).getFullYear()}
            </span>
          </div>
        </div>
        <button className="edit-profile-btn" onClick={() => setEditing(!editing)}>
          {editing ? 'Cancel' : '✏️ Edit Profile'}
        </button>
      </div>

      {/* Personal Information */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">👤 Personal Information</h3>
        </div>
        <div className="content-card-body">
          <div className="profile-form">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  disabled={!editing}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={profile.email}
                  disabled
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  disabled={!editing}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Type</label>
                <input
                  type="text"
                  className="form-input"
                  value={isDriver ? 'Driver' : 'Rider'}
                  disabled
                />
              </div>
            </div>
            {editing && (
              <button className="btn-primary" style={{ marginTop: '16px' }}>
                Save Changes
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Vehicle Information (Driver only) */}
      {isDriver && (
        <div className="content-card">
          <div className="content-card-header">
            <h3 className="content-card-title">🚗 Vehicle Information</h3>
          </div>
          <div className="content-card-body">
            <div className="profile-form">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">License Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profile.licenseNumber}
                    disabled={!editing}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Type</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profile.vehicleType}
                    disabled={!editing}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Vehicle Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profile.vehicleNumber}
                    disabled={!editing}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Model</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profile.vehicleModel}
                    disabled={!editing}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Saved Places (Rider only) */}
      {!isDriver && (
        <div className="content-card">
          <div className="content-card-header">
            <h3 className="content-card-title">📍 Saved Places</h3>
          </div>
          <div className="content-card-body">
            <div className="saved-places-list">
              <div className="saved-place-item">
                <span className="place-icon">🏠</span>
                <div className="place-info">
                  <div className="place-name">Home</div>
                  <div className="place-address">123 Main Street, City</div>
                </div>
                <button className="place-edit-btn">Edit</button>
              </div>
              <div className="saved-place-item">
                <span className="place-icon">💼</span>
                <div className="place-info">
                  <div className="place-name">Work</div>
                  <div className="place-address">456 Business Ave, City</div>
                </div>
                <button className="place-edit-btn">Edit</button>
              </div>
              <button className="add-place-btn">
                <span>➕</span> Add New Place
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Security */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">🔒 Security</h3>
        </div>
        <div className="content-card-body">
          <div className="security-options">
            <div className="security-option">
              <div className="security-info">
                <div className="security-title">Password</div>
                <div className="security-desc">Last changed 30 days ago</div>
              </div>
              <button className="btn-secondary">Change</button>
            </div>
            <div className="security-option">
              <div className="security-info">
                <div className="security-title">Two-Factor Authentication</div>
                <div className="security-desc">Add extra security to your account</div>
              </div>
              <button className="btn-secondary">Enable</button>
            </div>
          </div>
        </div>
      </div>

      {/* Logout */}
      <div className="logout-section">
        <button className="btn-danger" onClick={logout}>
          🚪 Sign Out
        </button>
      </div>
    </Layout>
  );
}
