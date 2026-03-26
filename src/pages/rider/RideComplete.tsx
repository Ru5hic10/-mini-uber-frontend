import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { Ride } from '../../types';
import { rateDriver } from '../../services/api';
import PaymentForm from '../../components/payment/PaymentForm';
import toast from '../../utils/toast';
import './rider.css';

export default function RideComplete() {
  const location = useLocation();
  const navigate = useNavigate();
  const { auth } = useAuth();
  
  const stateData = location.state as { ride?: Ride; paymentCompleted?: boolean; paymentId?: string } | undefined;
  const ride = stateData?.ride;
  const alreadyPaid = stateData?.paymentCompleted || false;
  const existingPaymentId = stateData?.paymentId || null;
  
  // Step: 'payment' | 'rating' | 'success'
  // Start on rating step if already paid during ride
  const [step, setStep] = useState<'payment' | 'rating' | 'success'>(alreadyPaid ? 'rating' : 'payment');
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [paymentId, setPaymentId] = useState<string | null>(existingPaymentId);

  if (!ride) {
    return (
      <Layout title="Ride Complete" subtitle="No ride details">
        <div className="empty-state">
          <div className="empty-state-icon">❓</div>
          <div className="empty-state-title">No ride found</div>
          <button className="btn-primary" onClick={() => navigate('/home')}>
            Go Home
          </button>
        </div>
      </Layout>
    );
  }

  const handlePaymentSuccess = (id: string) => {
    setPaymentId(id);
    setStep('rating');
    toast.payment.success();
  };

  const handlePaymentCancel = () => {
    // Allow skipping payment for now (e.g., cash payment)
    setStep('rating');
  };

  const handleSubmitRating = async () => {
    if (rating === 0) {
      toast.showWarning('Please select a rating');
      return;
    }
    
    setLoading(true);
    
    try {
      await rateDriver(String(ride.id), rating, feedback);
      setStep('success');
      toast.showSuccess('Thank you for your feedback!');
    } catch (err) {
      console.error('Failed to submit rating:', err);
      toast.showError('Failed to submit rating. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkipRating = () => {
    navigate('/home');
  };

  const formatDistance = (distance: number | string | undefined) => {
    if (!distance) return '--';
    const num = typeof distance === 'string' ? parseFloat(distance) : distance;
    return num.toFixed(2);
  };

  const formatDuration = (duration: number | string | undefined) => {
    if (!duration) return '--';
    const num = typeof duration === 'string' ? parseFloat(duration) : duration;
    return Math.round(num);
  };

  const fareAmount = ride.fare || ride.estimatedFare || 40; // Minimum fare ₹40

  // Success state after rating is submitted
  if (step === 'success') {
    return (
      <Layout title="Thank You!" subtitle="Payment & Rating Complete">
        <div className="ride-complete-success">
          <div className="success-animation">
            <span className="success-icon">🎉</span>
          </div>
          <h2>Thanks for riding with us!</h2>
          <p>Your payment was successful and rating has been submitted.</p>
          
          <div className="ride-summary-card">
            <div className="summary-header">
              <span className="summary-icon">✅</span>
              <span>Ride & Payment Complete</span>
            </div>
            <div className="summary-details">
              <div className="summary-row">
                <span>Fare Paid</span>
                <span className="summary-value">₹{fareAmount}</span>
              </div>
              <div className="summary-row">
                <span>Distance</span>
                <span className="summary-value">{formatDistance(ride.distance)} km</span>
              </div>
              <div className="summary-row">
                <span>Your Rating</span>
                <span className="summary-value">{'⭐'.repeat(rating)}</span>
              </div>
              {paymentId && (
                <div className="summary-row">
                  <span>Payment ID</span>
                  <span className="summary-value" style={{ fontSize: '11px' }}>{paymentId.slice(0, 20)}...</span>
                </div>
              )}
            </div>
          </div>
          
          <button className="btn-primary large" onClick={() => navigate('/home')}>
            Book Another Ride
          </button>
        </div>
      </Layout>
    );
  }

  // Payment step
  if (step === 'payment') {
    return (
      <Layout title="Complete Payment" subtitle="Pay for your ride">
        <div className="ride-complete-container">
          {/* Ride Summary Card */}
          <div className="content-card">
            <div className="content-card-header">
              <h3 className="content-card-title">🚗 Ride Summary</h3>
            </div>
            <div className="content-card-body">
              <div className="ride-route-summary">
                <div className="route-visual">
                  <div className="route-dot-small green"></div>
                  <div className="route-line-small"></div>
                  <div className="route-dot-small black"></div>
                </div>
                <div className="route-text">
                  <div className="route-point-text">
                    <span className="route-label">From</span>
                    <span className="route-value">{ride.pickup || ride.pickupLocation}</span>
                  </div>
                  <div className="route-point-text">
                    <span className="route-label">To</span>
                    <span className="route-value">{ride.destination || ride.dropoffLocation}</span>
                  </div>
                </div>
              </div>
              
              <div className="ride-stats-row">
                <div className="ride-stat-item">
                  <span className="stat-icon">💰</span>
                  <span className="stat-value">₹{fareAmount}</span>
                  <span className="stat-label">Fare</span>
                </div>
                <div className="ride-stat-item">
                  <span className="stat-icon">📏</span>
                  <span className="stat-value">{formatDistance(ride.distance)} km</span>
                  <span className="stat-label">Distance</span>
                </div>
                <div className="ride-stat-item">
                  <span className="stat-icon">⏱️</span>
                  <span className="stat-value">{formatDuration(ride.duration)} min</span>
                  <span className="stat-label">Duration</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Form Card */}
          <div className="content-card">
            <div className="content-card-header">
              <h3 className="content-card-title">💳 Payment</h3>
            </div>
            <div className="content-card-body" style={{ padding: 0 }}>
              <PaymentForm
                rideId={String(ride.id)}
                amount={fareAmount}
                riderId={auth.userId || ''}
                driverId={ride.driverId}
                onSuccess={handlePaymentSuccess}
                onCancel={handlePaymentCancel}
              />
            </div>
          </div>

          {/* Cash Payment Option */}
          <div className="content-card">
            <div className="content-card-body">
              <button 
                className="btn-secondary large" 
                onClick={handlePaymentCancel}
                style={{ width: '100%' }}
              >
                💵 Pay Cash Instead
              </button>
              <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '12px', marginTop: '8px' }}>
                Pay the driver directly in cash
              </p>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // Rating step
  return (
    <Layout title="Rate Your Ride" subtitle="Share your experience">
      <div className="ride-complete-container">
        {/* Payment Success Banner */}
        {paymentId && (
          <div className="content-card" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white' }}>
            <div className="content-card-body" style={{ textAlign: 'center', padding: '16px' }}>
              <span style={{ fontSize: '24px' }}>✅</span>
              <h3 style={{ margin: '8px 0 4px', fontSize: '16px' }}>Payment Successful!</h3>
              <p style={{ margin: 0, fontSize: '13px', opacity: 0.9 }}>₹{fareAmount} paid securely via Stripe</p>
            </div>
          </div>
        )}

        {/* Ride Summary */}
        <div className="content-card">
          <div className="content-card-header">
            <h3 className="content-card-title">🚗 Ride Summary</h3>
          </div>
          <div className="content-card-body">
            <div className="ride-route-summary">
              <div className="route-visual">
                <div className="route-dot-small green"></div>
                <div className="route-line-small"></div>
                <div className="route-dot-small black"></div>
              </div>
              <div className="route-text">
                <div className="route-point-text">
                  <span className="route-label">From</span>
                  <span className="route-value">{ride.pickup || ride.pickupLocation}</span>
                </div>
                <div className="route-point-text">
                  <span className="route-label">To</span>
                  <span className="route-value">{ride.destination || ride.dropoffLocation}</span>
                </div>
              </div>
            </div>
            
            <div className="ride-stats-row">
              <div className="ride-stat-item">
                <span className="stat-icon">💰</span>
                <span className="stat-value">₹{fareAmount}</span>
                <span className="stat-label">Fare</span>
              </div>
              <div className="ride-stat-item">
                <span className="stat-icon">📏</span>
                <span className="stat-value">{formatDistance(ride.distance)} km</span>
                <span className="stat-label">Distance</span>
              </div>
              <div className="ride-stat-item">
                <span className="stat-icon">⏱️</span>
                <span className="stat-value">{formatDuration(ride.duration)} min</span>
                <span className="stat-label">Duration</span>
              </div>
            </div>
          </div>
        </div>

        {/* Driver Info */}
        <div className="content-card">
          <div className="content-card-body">
            <div className="driver-info-large">
              <div className="driver-avatar-large">
                🧑‍✈️
              </div>
              <div className="driver-details-large">
                <span className="driver-name-large">{ride.driverName || `Driver`}</span>
                <span className="driver-vehicle">{ride.vehicleType} • {ride.vehicleNumber || ride.vehicleModel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Rating Section */}
        <div className="content-card rating-card">
          <div className="content-card-header">
            <h3 className="content-card-title">⭐ Rate Your Driver</h3>
          </div>
          <div className="content-card-body">
            <div className="rating-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  className={`star-btn ${star <= (hoveredRating || rating) ? 'active' : ''}`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                >
                  ⭐
                </button>
              ))}
            </div>
            
            <div className="rating-label">
              {rating === 0 && 'Tap to rate'}
              {rating === 1 && 'Poor 😞'}
              {rating === 2 && 'Fair 😐'}
              {rating === 3 && 'Good 🙂'}
              {rating === 4 && 'Great 😊'}
              {rating === 5 && 'Excellent! 🤩'}
            </div>

            <textarea
              className="feedback-input"
              placeholder="Add a comment (optional)"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={3}
            />

            <div className="rating-actions">
              <button 
                className="btn-primary large"
                onClick={handleSubmitRating}
                disabled={loading}
              >
                {loading ? 'Submitting...' : 'Submit Rating'}
              </button>
              <button 
                className="btn-secondary"
                onClick={handleSkipRating}
              >
                Skip for now
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
