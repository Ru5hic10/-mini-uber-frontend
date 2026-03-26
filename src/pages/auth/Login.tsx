import { FormEvent, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { login } from '../../services/api';
import toast from '../../utils/toast';
import '../../styles/auth.css';

export default function Login() {
  const navigate = useNavigate();
  const { auth, setAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'RIDER' | 'DRIVER'>('RIDER');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (auth.token) {
      navigate(auth.role === 'driver' ? '/driver' : '/home');
    }
  }, [auth.token, auth.role, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Validate inputs
    if (!email.trim()) {
      toast.error('Please enter your email address');
      setLoading(false);
      return;
    }
    if (!password) {
      toast.error('Please enter your password');
      setLoading(false);
      return;
    }

    try {
      // Pass the selected role to the login API
      const result = await login(email, password, role);
      if (!result.token) {
        throw new Error('Invalid credentials');
      }
      // Use the role from API response
      const userRole = (result.role?.toLowerCase() || role.toLowerCase()) as 'rider' | 'driver';
      setAuth({ 
        token: result.token, 
        userId: result.userId || email.split('@')[0], 
        role: userRole
      });
      toast.auth.loginSuccess();
      navigate(userRole === 'driver' ? '/driver' : '/home');
    } catch (err) {
      toast.auth.loginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-logo">
          <span className="auth-logo-icon">🚕</span>
          <span className="auth-logo-text">Mini Uber</span>
        </div>

        <div className="auth-content">
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">Sign in to continue your journey</p>

          <form onSubmit={handleSubmit} className="auth-form">
            {/* Role Selector */}
            <div className="role-selector">
              <div 
                className={`role-option ${role === 'RIDER' ? 'selected' : ''}`}
                onClick={() => setRole('RIDER')}
              >
                <div className="role-option-icon">🧑</div>
                <div className="role-option-title">Rider</div>
                <div className="role-option-desc">Book rides</div>
              </div>
              <div 
                className={`role-option ${role === 'DRIVER' ? 'selected' : ''}`}
                onClick={() => setRole('DRIVER')}
              >
                <div className="role-option-icon">🚗</div>
                <div className="role-option-title">Driver</div>
                <div className="role-option-desc">Earn money</div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="form-input-icon">
                <span className="icon">✉️</span>
                <input
                  type="email"
                  className="form-input"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="form-input-icon">
                <span className="icon">🔒</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button 
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              className="auth-btn auth-btn-primary"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            <div className="auth-divider">
              <div className="auth-divider-line"></div>
              <span className="auth-divider-text">or continue with</span>
              <div className="auth-divider-line"></div>
            </div>

            <div className="social-buttons">
              <button type="button" className="social-btn">
                <span className="social-btn-icon">G</span>
                Google
              </button>
              <button type="button" className="social-btn">
                <span className="social-btn-icon">f</span>
                Facebook
              </button>
            </div>

            <div className="auth-footer">
              Don't have an account? <Link to="/register">Sign up</Link>
            </div>
          </form>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-branding">
          <div className="auth-branding-icon">🚕</div>
          <h2 className="auth-branding-title">Mini Uber</h2>
          <p className="auth-branding-text">
            Your reliable ride-sharing companion. Fast, safe, and affordable transportation at your fingertips.
          </p>

          <div className="auth-features">
            <div className="auth-feature">
              <div className="auth-feature-icon">⚡</div>
              <span className="auth-feature-text">Quick rides in minutes</span>
            </div>
            <div className="auth-feature">
              <div className="auth-feature-icon">💰</div>
              <span className="auth-feature-text">Affordable pricing</span>
            </div>
            <div className="auth-feature">
              <div className="auth-feature-icon">🛡️</div>
              <span className="auth-feature-text">Safe & secure journeys</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
