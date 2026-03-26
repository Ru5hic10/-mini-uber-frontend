import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useAuth } from './context/AuthContext';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Rider Pages
import RiderHome from './pages/rider/RiderHome';
import BookRide from './pages/rider/BookRide';
import MyRides from './pages/rider/MyRides';
import RideComplete from './pages/rider/RideComplete';

// Driver Pages
import DriverDashboard from './pages/driver/DriverDashboard';
import AvailableRides from './pages/driver/AvailableRides';
import Earnings from './pages/driver/Earnings';
import ActiveRide from './pages/driver/ActiveRide';
import DriverMyRides from './pages/driver/DriverMyRides';

// Common Pages
import Profile from './pages/common/Profile';
import Payments from './pages/common/Payments';

function ProtectedRoute({ children, requiredRole }: { children: React.ReactNode; requiredRole?: 'rider' | 'driver' }) {
  const { auth } = useAuth();
  if (!auth.token) {
    return <Navigate to="/login" />;
  }
  // Optional role check
  if (requiredRole && auth.role !== requiredRole) {
    return <Navigate to={auth.role === 'driver' ? '/driver' : '/home'} />;
  }
  return <>{children}</>;
}

function RoleBasedRedirect() {
  const { auth } = useAuth();
  if (!auth.token) {
    return <Navigate to="/login" />;
  }
  return auth.role === 'driver' ? <Navigate to="/driver" /> : <Navigate to="/home" />;
}

export default function App() {
  return (
    <>
    <Routes>
      {/* Auth Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Rider Routes */}
      <Route
        path="/home"
        element={
          <ProtectedRoute requiredRole="rider">
            <RiderHome />
          </ProtectedRoute>
        }
      />
      <Route
        path="/book-ride"
        element={
          <ProtectedRoute requiredRole="rider">
            <BookRide />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-rides"
        element={
          <ProtectedRoute requiredRole="rider">
            <MyRides />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ride-complete"
        element={
          <ProtectedRoute requiredRole="rider">
            <RideComplete />
          </ProtectedRoute>
        }
      />

      {/* Driver Routes */}
      <Route
        path="/driver"
        element={
          <ProtectedRoute requiredRole="driver">
            <DriverDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/driver/rides"
        element={
          <ProtectedRoute requiredRole="driver">
            <AvailableRides />
          </ProtectedRoute>
        }
      />
      <Route
        path="/driver/earnings"
        element={
          <ProtectedRoute requiredRole="driver">
            <Earnings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/driver/active-ride/:rideId"
        element={
          <ProtectedRoute requiredRole="driver">
            <ActiveRide />
          </ProtectedRoute>
        }
      />
      <Route
        path="/driver/my-rides"
        element={
          <ProtectedRoute requiredRole="driver">
            <DriverMyRides />
          </ProtectedRoute>
        }
      />
      <Route
        path="/driver/accept-ride/:rideId"
        element={
          <ProtectedRoute requiredRole="driver">
            <ActiveRide />
          </ProtectedRoute>
        }
      />

      {/* Common Routes */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/payments"
        element={
          <ProtectedRoute>
            <Payments />
          </ProtectedRoute>
        }
      />

      {/* Redirects */}
      <Route path="/" element={<RoleBasedRedirect />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
    
    {/* Toast Container for notifications */}
    <ToastContainer
      position="top-right"
      autoClose={4000}
      hideProgressBar={false}
      newestOnTop
      closeOnClick
      rtl={false}
      pauseOnFocusLoss
      draggable
      pauseOnHover
      theme="colored"
    />
    </>
  );
}
