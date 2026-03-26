import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { Ride } from '../../types';
import { getRiderRides } from '../../services/api';
import './rider.css';

export default function RiderHome() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const [recentRides, setRecentRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRides: 0,
    totalSpent: 0,
    savedLocations: 3
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const rides = await getRiderRides(auth.userId!);
        setRecentRides(rides.slice(0, 3));
        setStats({
          totalRides: rides.length,
          totalSpent: rides.reduce((sum, r) => sum + (r.fare || 0), 0),
          savedLocations: 3
        });
      } catch (err) {
        console.error('Failed to fetch rides:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [auth.userId]);

  const quickLocations = [
    { icon: '🏠', name: 'Home', address: '123 Main Street' },
    { icon: '💼', name: 'Work', address: '456 Business Ave' },
    { icon: '🏋️', name: 'Gym', address: '789 Fitness Blvd' },
  ];

  return (
    <Layout title="Welcome back!" subtitle="Where would you like to go?">
      {/* Quick Book Section */}
      <div className="quick-book-section">
        <div className="search-box" onClick={() => navigate('/book-ride')}>
          <span className="search-icon">🔍</span>
          <span className="search-placeholder">Where to?</span>
          <button className="search-now-btn">Now ▼</button>
        </div>
      </div>

      {/* Quick Locations */}
      <div className="section">
        <h2 className="section-title">Saved Places</h2>
        <div className="quick-locations">
          {quickLocations.map((loc, index) => (
            <div 
              key={index} 
              className="quick-location-card"
              onClick={() => navigate('/book-ride', { state: { destination: loc.address } })}
            >
              <span className="location-icon">{loc.icon}</span>
              <div className="location-info">
                <span className="location-name">{loc.name}</span>
                <span className="location-address">{loc.address}</span>
              </div>
            </div>
          ))}
          <div className="quick-location-card add-new">
            <span className="location-icon">➕</span>
            <span className="location-name">Add Place</span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon blue">🚗</div>
          </div>
          <div className="stat-card-value">{stats.totalRides}</div>
          <div className="stat-card-label">Total Rides</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon green">💰</div>
          </div>
          <div className="stat-card-value">₹{stats.totalSpent.toFixed(0)}</div>
          <div className="stat-card-label">Total Spent</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon purple">📍</div>
          </div>
          <div className="stat-card-value">{stats.savedLocations}</div>
          <div className="stat-card-label">Saved Places</div>
        </div>
      </div>

      {/* Recent Rides */}
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">Recent Trips</h2>
          <button className="see-all-btn" onClick={() => navigate('/my-rides')}>
            See All →
          </button>
        </div>
        
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading your rides...</p>
          </div>
        ) : recentRides.length > 0 ? (
          <div className="rides-list">
            {recentRides.map((ride) => (
              <div key={ride.id} className="ride-card-horizontal">
                <div className="ride-icon">🚗</div>
                <div className="ride-details">
                  <div className="ride-route">
                    <span className="ride-from">{ride.pickup}</span>
                    <span className="ride-arrow">→</span>
                    <span className="ride-to">{ride.destination}</span>
                  </div>
                  <div className="ride-meta">
                    <span className={`ride-status status-${ride.status.toLowerCase()}`}>
                      {ride.status}
                    </span>
                    <span className="ride-date">
                      {new Date(ride.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="ride-fare">
                  ₹{ride.fare || '--'}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">🚗</div>
            <div className="empty-state-title">No rides yet</div>
            <div className="empty-state-text">Book your first ride to get started!</div>
            <button className="btn-primary" onClick={() => navigate('/book-ride')}>
              Book a Ride
            </button>
          </div>
        )}
      </div>

      {/* Promotions */}
      <div className="section">
        <h2 className="section-title">Promotions</h2>
        <div className="promo-cards">
          <div className="promo-card">
            <div className="promo-badge">50% OFF</div>
            <h3>First Ride Discount</h3>
            <p>Use code FIRST50 on your first ride</p>
          </div>
          <div className="promo-card promo-green">
            <div className="promo-badge">₹100 OFF</div>
            <h3>Refer a Friend</h3>
            <p>Get ₹100 when your friend takes their first ride</p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
