import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { Ride } from '../../types';
import { getRideById, startRide, completeRide, cancelRide, updateDriverAvailability } from '../../services/api';
import websocketService, { RideUpdateMessage } from '../../services/websocket';
import toast from '../../utils/toast';
import './driver.css';

export default function ActiveRide() {
  const { rideId } = useParams<{ rideId: string }>();
  const navigate = useNavigate();
  const { auth } = useAuth();
  const [ride, setRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    const fetchRide = async () => {
      if (!rideId) return;
      try {
        const data = await getRideById(rideId);
        setRide(data);
      } catch (err) {
        console.error('Failed to fetch ride:', err);
        toast.ride.error('Failed to load ride details');
      } finally {
        setLoading(false);
      }
    };
    fetchRide();

    // Subscribe to real-time updates via WebSocket
    let unsubscribe: (() => void) | undefined;
    if (rideId) {
      console.log('[ActiveRide] Subscribing to ride updates for ride:', rideId);
      unsubscribe = websocketService.subscribeToRide(rideId, (msg: RideUpdateMessage) => {
        console.log('[ActiveRide] Received WebSocket update:', msg);

        // Handle payment status updates
        if (msg.status === 'PAYMENT_COMPLETED') {
          setRide(current => current ? { ...current, paymentStatus: 'COMPLETED' } : null);
          toast.ride.info('Payment confirmed! You can now complete the ride.');
        } else if (msg.status === 'PAYMENT_FAILED') {
          setRide(current => current ? { ...current, paymentStatus: 'FAILED' } : null);
          toast.ride.error('Payment failed. Please ask rider to try again.');
        } else {
          // General ride status update
          fetchRide();
        }
      });
    }

    // Poll for ride updates every 5 seconds as fallback
    const interval = setInterval(fetchRide, 5000);
    return () => {
      clearInterval(interval);
      if (unsubscribe) unsubscribe();
    };
  }, [rideId]);

  const handleStartRide = async () => {
    if (!rideId) return;
    setActionLoading('start');
    try {
      const updatedRide = await startRide(rideId);
      setRide(updatedRide);
      toast.driver.rideStarted();
    } catch (err) {
      toast.ride.error('Failed to start ride');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCompleteRide = async () => {
    if (!rideId) return;

    // Check if payment is completed before allowing ride completion
    if (ride?.paymentStatus !== 'COMPLETED') {
      toast.showWarning('Rider must complete payment before you can finish the ride. Please wait for payment.');
      return;
    }

    setActionLoading('complete');
    try {
      const updatedRide = await completeRide(rideId);
      setRide(updatedRide);
      toast.driver.rideCompleted();

      // Keep driver online after completing ride
      if (auth.userId) {
        try {
          await updateDriverAvailability(auth.userId, true);
          console.log('Driver availability set to online after ride completion');
        } catch (err) {
          console.error('Failed to update driver availability:', err);
        }
      }

      // Redirect to dashboard after a short delay
      setTimeout(() => navigate('/driver'), 2000);
    } catch (err) {
      toast.ride.error('Failed to complete ride');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancelRide = async () => {
    if (!rideId) return;
    if (!window.confirm('Are you sure you want to cancel this ride?')) return;
    setActionLoading('cancel');
    try {
      await cancelRide(rideId);
      toast.ride.cancelled();
      navigate('/driver');
    } catch (err) {
      toast.ride.error('Failed to cancel ride');
    } finally {
      setActionLoading(null);
    }
  };

  // Format distance to 2 decimal places
  const formatDistance = (distance: number | string | undefined) => {
    if (!distance) return '--';
    const num = typeof distance === 'string' ? parseFloat(distance) : distance;
    return num.toFixed(2);
  };

  // Format duration as whole minutes
  const formatDuration = (duration: number | string | undefined) => {
    if (!duration) return '--';
    const num = typeof duration === 'string' ? parseFloat(duration) : duration;
    return Math.round(num);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACCEPTED': return '#3b82f6';
      case 'STARTED': return '#22c55e';
      case 'COMPLETED': return '#10b981';
      case 'CANCELLED': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ACCEPTED': return '✓';
      case 'STARTED': return '🚗';
      case 'COMPLETED': return '✅';
      case 'CANCELLED': return '❌';
      default: return '⏳';
    }
  };

  if (loading) {
    return (
      <Layout title="Active Ride" subtitle="Loading...">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading ride details...</p>
        </div>
      </Layout>
    );
  }

  if (!ride) {
    return (
      <Layout title="Active Ride" subtitle="Ride not found">
        <div className="empty-state">
          <div className="empty-state-icon">❓</div>
          <div className="empty-state-title">Ride not found</div>
          <button className="btn-primary" onClick={() => navigate('/driver')}>
            Back to Dashboard
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Active Ride" subtitle={`Ride #${ride.id}`}>
      {/* Status Banner */}
      <div
        className="status-banner"
        style={{ backgroundColor: getStatusColor(ride.status) }}
      >
        <span className="status-icon">{getStatusIcon(ride.status)}</span>
        <span className="status-text">Ride {ride.status}</span>
      </div>

      {/* Ride Info Card */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">📍 Trip Details</h3>
        </div>
        <div className="content-card-body">
          {/* Route Info */}
          <div className="route-display">
            <div className="route-point-large">
              <div className="route-marker green">
                <span>A</span>
              </div>
              <div className="route-info">
                <span className="route-label">Pickup</span>
                <span className="route-address">{ride.pickup || ride.pickupLocation || 'Not specified'}</span>
              </div>
            </div>

            <div className="route-line-vertical"></div>

            <div className="route-point-large">
              <div className="route-marker black">
                <span>B</span>
              </div>
              <div className="route-info">
                <span className="route-label">Dropoff</span>
                <span className="route-address">{ride.destination || ride.dropoffLocation || 'Not specified'}</span>
              </div>
            </div>
          </div>

          {/* Fare & Distance */}
          <div className="ride-stats-grid">
            <div className="ride-stat">
              <span className="ride-stat-icon">💰</span>
              <div className="ride-stat-info">
                <span className="ride-stat-value">₹{ride.fare || ride.estimatedFare || '--'}</span>
                <span className="ride-stat-label">Fare</span>
              </div>
            </div>
            <div className="ride-stat">
              <span className="ride-stat-icon">📏</span>
              <div className="ride-stat-info">
                <span className="ride-stat-value">{formatDistance(ride.distance)} km</span>
                <span className="ride-stat-label">Distance</span>
              </div>
            </div>
            <div className="ride-stat">
              <span className="ride-stat-icon">⏱️</span>
              <div className="ride-stat-info">
                <span className="ride-stat-value">{formatDuration(ride.duration)} min</span>
                <span className="ride-stat-label">Est. Duration</span>
              </div>
            </div>
            <div className="ride-stat">
              <span className="ride-stat-icon">🚗</span>
              <div className="ride-stat-info">
                <span className="ride-stat-value">{ride.vehicleType || 'Standard'}</span>
                <span className="ride-stat-label">Vehicle</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rider Info */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">👤 Rider Information</h3>
        </div>
        <div className="content-card-body">
          <div className="rider-info">
            <div className="rider-avatar">
              👤
            </div>
            <div className="rider-details">
              <span className="rider-name">{ride.riderName || `Rider #${ride.riderId}`}</span>
              <span className="rider-rating">⭐ {ride.riderRating || '4.8'} rating</span>
            </div>
            {ride.riderPhone && (
              <a href={`tel:${ride.riderPhone}`} className="call-btn">📞 Call</a>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="action-buttons">
        {ride.status === 'ACCEPTED' && (
          <>
            <button
              className="btn-primary large"
              onClick={handleStartRide}
              disabled={actionLoading === 'start'}
            >
              {actionLoading === 'start' ? 'Starting...' : '🚗 Start Ride'}
            </button>
            <button
              className="btn-danger"
              onClick={handleCancelRide}
              disabled={actionLoading === 'cancel'}
            >
              {actionLoading === 'cancel' ? 'Cancelling...' : 'Cancel Ride'}
            </button>
          </>
        )}

        {ride.status === 'STARTED' && (
          <>
            {ride.paymentStatus !== 'COMPLETED' && (
              <div className="payment-waiting-notice" style={{
                background: '#fff3cd',
                border: '1px solid #ffc107',
                borderRadius: '8px',
                padding: '12px 16px',
                marginBottom: '16px',
                textAlign: 'center',
                color: '#856404'
              }}>
                ⏳ Waiting for rider to complete payment...
              </div>
            )}
            <button
              className={`btn-success large ${ride.paymentStatus !== 'COMPLETED' ? 'btn-disabled' : ''}`}
              onClick={handleCompleteRide}
              disabled={actionLoading === 'complete' || ride.paymentStatus !== 'COMPLETED'}
              style={{
                opacity: ride.paymentStatus !== 'COMPLETED' ? 0.6 : 1,
                cursor: ride.paymentStatus !== 'COMPLETED' ? 'not-allowed' : 'pointer'
              }}
            >
              {actionLoading === 'complete' ? 'Completing...' : ride.paymentStatus === 'COMPLETED' ? '✅ Complete Ride' : '🔒 Waiting for Payment'}
            </button>
            <button
              className="btn-danger"
              onClick={handleCancelRide}
              disabled={actionLoading === 'cancel'}
            >
              {actionLoading === 'cancel' ? 'Cancelling...' : 'Cancel Ride'}
            </button>
          </>
        )}

        {ride.status === 'COMPLETED' && (
          <div className="completion-message">
            <span className="completion-icon">🎉</span>
            <span>Ride completed successfully!</span>
            <button className="btn-primary" onClick={() => navigate('/driver')}>
              Back to Dashboard
            </button>
          </div>
        )}

        {ride.status === 'CANCELLED' && (
          <div className="cancellation-message">
            <span className="cancellation-icon">❌</span>
            <span>This ride has been cancelled</span>
            <button className="btn-primary" onClick={() => navigate('/driver')}>
              Back to Dashboard
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
