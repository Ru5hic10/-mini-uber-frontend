import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { createPaymentIntent, confirmPayment } from '../../services/api';
import toast from '../../utils/toast';
import './payment.css';

const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';

// Initialize Stripe
const stripePromise = STRIPE_PUBLISHABLE_KEY ? loadStripe(STRIPE_PUBLISHABLE_KEY) : null;

interface PaymentFormProps {
  rideId: string;
  amount: number;
  riderId: string;
  driverId?: string;
  onSuccess: (paymentId: string) => void;
  onCancel: () => void;
}

const cardElementOptions = {
  style: {
    base: {
      fontSize: '16px',
      color: '#1a1a1a',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      '::placeholder': {
        color: '#9ca3af',
      },
    },
    invalid: {
      color: '#ef4444',
      iconColor: '#ef4444'
    }
  },
  hidePostalCode: true
};

function CheckoutForm({ rideId, amount, riderId, driverId, onSuccess, onCancel }: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Create payment method
      const { error: methodError, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
      });

      if (methodError) {
        setError(methodError.message || 'Payment failed');
        setLoading(false);
        return;
      }

      const amountInPaisa = Math.round(amount * 100);

      // Create payment intent on backend
      const intentResult = await createPaymentIntent({
        userId: riderId,
        rideId,
        driverId,
        amount: amountInPaisa, // Convert to paisa
      });

      // Confirm payment on backend with Stripe
      const confirmResult = await confirmPayment(
        intentResult.intentId || intentResult.id,
        paymentMethod.id,
        rideId,
        amountInPaisa
      );

      if (confirmResult.status === 'succeeded' || confirmResult.status === 'COMPLETED') {
        toast.payment.success();
        onSuccess(confirmResult.chargeId || confirmResult.paymentId || confirmResult.id);
      } else {
        throw new Error('Payment confirmation failed');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Payment failed';
      setError(errorMessage);
      toast.payment.failed(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="payment-form">
      <div className="payment-amount">
        <span className="amount-label">Amount to pay</span>
        <span className="amount-value">₹{amount.toFixed(2)}</span>
      </div>

      <div className="card-element-wrapper">
        <label className="form-label">Card Details</label>
        <div className="card-element-container">
          <CardElement options={cardElementOptions} />
        </div>
      </div>

      {error && (
        <div className="payment-error">
          <span>⚠️</span> {error}
        </div>
      )}

      <div className="payment-actions">
        <button
          type="submit"
          className="btn-primary large"
          disabled={!stripe || loading}
        >
          {loading ? 'Processing...' : `Pay ₹${amount.toFixed(2)}`}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={loading}
        >
          Cancel
        </button>
      </div>

      <div className="payment-secure">
        <span>🔒</span> Secured by Stripe
      </div>
    </form>
  );
}

export default function PaymentForm(props: PaymentFormProps) {
  if (!STRIPE_PUBLISHABLE_KEY || !stripePromise) {
    return (
      <div className="payment-not-configured">
        <div className="payment-icon">💳</div>
        <h3>Payment Not Configured</h3>
        <p>Add VITE_STRIPE_PUBLISHABLE_KEY to .env to enable payments</p>
        <div className="payment-actions">
          <button className="btn-primary" onClick={() => props.onSuccess('mock_payment')}>
            Simulate Payment (Dev)
          </button>
          <button className="btn-secondary" onClick={props.onCancel}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise}>
      <CheckoutForm {...props} />
    </Elements>
  );
}

// Payment Modal Component
interface PaymentModalProps extends PaymentFormProps {
  isOpen: boolean;
}

export function PaymentModal({ isOpen, ...props }: PaymentModalProps) {
  if (!isOpen) return null;

  return (
    <div className="payment-modal-overlay">
      <div className="payment-modal">
        <div className="payment-modal-header">
          <h2>Complete Payment</h2>
          <button className="close-btn" onClick={props.onCancel}>×</button>
        </div>
        <PaymentForm {...props} />
      </div>
    </div>
  );
}
