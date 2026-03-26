import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { PaymentRecord, Ride } from '../../types';
import { getPaymentHistory, createPaymentIntent, confirmPayment } from '../../services/api';
import { PaymentModal } from '../../components/payment/PaymentForm';
import toast from '../../utils/toast';
import './payments.css';

export default function Payments() {
  const { auth } = useAuth();
  const location = useLocation();
  const rideFromState = (location.state as { ride?: Ride })?.ride;
  
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddCard, setShowAddCard] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [pendingRide, setPendingRide] = useState<Ride | null>(rideFromState || null);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const data = await getPaymentHistory(auth.userId!);
        setPayments(data);
      } catch (err) {
        console.error('Failed to fetch payments:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPayments();
  }, [auth.userId]);

  const savedCards = [
    { id: '1', type: 'visa', last4: '4242', expiry: '12/26', isDefault: true },
    { id: '2', type: 'mastercard', last4: '8888', expiry: '06/25', isDefault: false }
  ];

  const totalSpent = payments.reduce((sum, p) => sum + p.amount, 0);

  const handlePaymentSuccess = (paymentId: string) => {
    setShowPaymentModal(false);
    setPendingRide(null);
    toast.payment.success();
    // Refresh payment history
    if (auth.userId) {
      getPaymentHistory(auth.userId).then(setPayments);
    }
  };

  return (
    <Layout title="Payments" subtitle="Manage your payment methods and history">
      {/* Pending Payment Banner */}
      {pendingRide && (
        <div className="content-card" style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', marginBottom: '20px' }}>
          <div className="content-card-body">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: 0, color: '#92400e' }}>💳 Payment Required</h3>
                <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#a16207' }}>
                  Complete payment for Ride #{pendingRide.id}
                </p>
              </div>
              <button className="btn-primary" onClick={() => setShowPaymentModal(true)}>
                Pay ₹{pendingRide.fare || pendingRide.estimatedFare || 0}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Summary */}
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon green">💰</div>
          </div>
          <div className="stat-card-value">₹{totalSpent}</div>
          <div className="stat-card-label">Total Spent</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon blue">🧾</div>
          </div>
          <div className="stat-card-value">{payments.length}</div>
          <div className="stat-card-label">Transactions</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon purple">💳</div>
          </div>
          <div className="stat-card-value">{savedCards.length}</div>
          <div className="stat-card-label">Saved Cards</div>
        </div>
      </div>

      {/* Payment Methods */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">💳 Payment Methods</h3>
          <button className="add-card-btn" onClick={() => setShowAddCard(true)}>
            + Add Card
          </button>
        </div>
        <div className="content-card-body">
          <div className="payment-methods-list">
            {savedCards.map((card) => (
              <div key={card.id} className={`payment-card ${card.isDefault ? 'default' : ''}`}>
                <div className="card-icon">
                  {card.type === 'visa' ? '💳' : '💳'}
                </div>
                <div className="card-info">
                  <div className="card-name">
                    {card.type.charAt(0).toUpperCase() + card.type.slice(1)} •••• {card.last4}
                  </div>
                  <div className="card-expiry">Expires {card.expiry}</div>
                </div>
                {card.isDefault && <span className="default-badge">Default</span>}
                <button className="card-menu-btn">⋮</button>
              </div>
            ))}
            
            {/* Other Payment Options */}
            <div className="payment-card">
              <div className="card-icon">💵</div>
              <div className="card-info">
                <div className="card-name">Cash</div>
                <div className="card-expiry">Pay in cash after ride</div>
              </div>
            </div>
            
            <div className="payment-card">
              <div className="card-icon">📱</div>
              <div className="card-info">
                <div className="card-name">UPI</div>
                <div className="card-expiry">Pay using any UPI app</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Wallet Balance */}
      <div className="content-card wallet-card">
        <div className="wallet-header">
          <div className="wallet-icon">👛</div>
          <div className="wallet-info">
            <div className="wallet-label">Mini Uber Wallet</div>
            <div className="wallet-balance">₹500.00</div>
          </div>
        </div>
        <div className="wallet-actions">
          <button className="btn-primary">Add Money</button>
          <button className="btn-secondary">View History</button>
        </div>
      </div>

      {/* Transaction History */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">📜 Transaction History</h3>
        </div>
        <div className="content-card-body">
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading transactions...</p>
            </div>
          ) : payments.length > 0 ? (
            <div className="transactions-list">
              {payments.map((payment) => (
                <div key={payment.id} className="transaction-item">
                  <div className="transaction-icon">
                    {payment.status === 'COMPLETED' ? '✅' : payment.status === 'REFUNDED' ? '↩️' : '⏳'}
                  </div>
                  <div className="transaction-info">
                    <div className="transaction-title">
                      Ride Payment {payment.rideId ? `#${payment.rideId.slice(-6)}` : ''}
                    </div>
                    <div className="transaction-date">
                      {new Date(payment.createdAt || payment.date || '').toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                  <div className="transaction-amount">
                    <span className={`amount ${payment.status === 'REFUNDED' ? 'refund' : ''}`}>
                      {payment.status === 'REFUNDED' ? '+' : '-'}₹{payment.amount}
                    </span>
                    <span className={`status status-${payment.status.toLowerCase()}`}>
                      {payment.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">💳</div>
              <div className="empty-state-title">No transactions yet</div>
              <div className="empty-state-text">Your payment history will appear here</div>
            </div>
          )}
        </div>
      </div>

      {/* Promo Codes */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">🎁 Promo Codes</h3>
        </div>
        <div className="content-card-body">
          <div className="promo-input-group">
            <input
              type="text"
              className="form-input"
              placeholder="Enter promo code"
            />
            <button className="btn-primary">Apply</button>
          </div>
          <div className="active-promos">
            <div className="promo-item">
              <div className="promo-code">FIRST50</div>
              <div className="promo-details">
                <div className="promo-title">50% off first ride</div>
                <div className="promo-expires">Expires Jan 31, 2026</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Card Modal */}
      {showAddCard && (
        <div className="modal-overlay" onClick={() => setShowAddCard(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Payment Card</h3>
              <button className="modal-close" onClick={() => setShowAddCard(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ textAlign: 'center', color: '#6b7280', marginBottom: '16px' }}>
                Cards are securely stored by Stripe. You'll be prompted to enter card details when making a payment.
              </p>
              <button className="btn-secondary w-full" onClick={() => setShowAddCard(false)}>
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {pendingRide && (
        <PaymentModal
          isOpen={showPaymentModal}
          rideId={String(pendingRide.id)}
          amount={pendingRide.fare || pendingRide.estimatedFare || 0}
          riderId={auth.userId || ''}
          driverId={pendingRide.driverId}
          onSuccess={handlePaymentSuccess}
          onCancel={() => setShowPaymentModal(false)}
        />
      )}
    </Layout>
  );
}
