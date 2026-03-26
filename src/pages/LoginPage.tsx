import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login } from '../services/api';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import Card from '../components/ui/Card';
import toast from '../utils/toast';
import '../components/styles/auth.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'rider' | 'driver'>('rider');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(email, password);
      if (!result.token || !result.userId) {
        throw new Error('Invalid credentials');
      }
      setAuth({ token: result.token, userId: result.userId, role });
      toast.auth.loginSuccess();
      navigate(role === 'driver' ? '/driver-dashboard' : '/rides');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      setError(errorMessage);
      toast.auth.loginError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-logo">
        <div className="logo">🚕</div>
        <h1>Mini Uber</h1>
      </div>

      <Card title="Login">
        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="error-banner">{error}</div>}

          <div className="role-selector">
            <button
              type="button"
              className={`role-btn ${role === 'rider' ? 'active' : ''}`}
              onClick={() => setRole('rider')}
            >
              🧑 Rider
            </button>
            <button
              type="button"
              className={`role-btn ${role === 'driver' ? 'active' : ''}`}
              onClick={() => setRole('driver')}
            >
              🚗 Driver
            </button>
          </div>

          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />

          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />

          <Button block variant="primary" type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>

          <div className="divider">Or</div>

          <Button
            block
            variant="outline"
            type="button"
            onClick={() => navigate('/register')}
          >
            Create Account
          </Button>
        </form>
      </Card>

      <div className="test-creds">
        <p><strong>Test Credentials:</strong></p>
        <code>rider1@example.com / password123</code>
        <code>driver1@example.com / password123</code>
      </div>
    </div>
  );
}
