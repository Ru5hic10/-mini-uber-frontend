import { toast, ToastOptions } from 'react-toastify';

// Default toast configuration
const defaultOptions: ToastOptions = {
  position: 'top-right',
  autoClose: 4000,
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
};

// User-friendly error messages mapping
const errorMessages: Record<string, string> = {
  // Authentication errors
  'Invalid credentials': 'Incorrect email or password. Please try again.',
  'User not found': 'No account found with this email. Please register first.',
  'Email already exists': 'This email is already registered. Try logging in instead.',
  'Invalid email or password': 'The email or password you entered is incorrect.',
  'Unauthorized': 'Please log in to continue.',
  'Token expired': 'Your session has expired. Please log in again.',
  'Access denied': 'You don\'t have permission to access this resource.',
  
  // Registration errors
  'Email already registered': 'This email is already in use. Try a different one.',
  'License number already registered': 'This license number is already registered.',
  'Password too weak': 'Please use a stronger password with at least 8 characters.',
  'Invalid email format': 'Please enter a valid email address.',
  
  // Ride errors
  'Ride not found': 'This ride is no longer available.',
  'Ride already accepted': 'This ride has already been taken by another driver.',
  'Ride cannot be cancelled': 'This ride cannot be cancelled at this stage.',
  'No drivers available': 'No drivers are available in your area. Please try again later.',
  'Driver not found': 'Driver information is not available.',
  
  // Driver errors
  'Driver not verified': 'Your account is pending verification.',
  'Driver already offline': 'You are already offline.',
  
  // Network errors
  'Network Error': 'Unable to connect to server. Please check your internet connection.',
  'timeout': 'Request timed out. Please try again.',
  'Failed to fetch': 'Connection failed. Please check your internet.',
  
  // Generic
  'Something went wrong': 'Something went wrong. Please try again.',
};

// Transform technical errors to user-friendly messages
function getUserFriendlyMessage(error: string): string {
  // Check for exact matches first
  if (errorMessages[error]) {
    return errorMessages[error];
  }
  
  // Check for partial matches
  for (const [key, value] of Object.entries(errorMessages)) {
    if (error.toLowerCase().includes(key.toLowerCase())) {
      return value;
    }
  }
  
  // Check for common patterns
  if (error.includes('500') || error.includes('Internal Server')) {
    return 'Server error. Our team has been notified. Please try again later.';
  }
  if (error.includes('404') || error.includes('Not Found')) {
    return 'The requested resource was not found.';
  }
  if (error.includes('401') || error.includes('403')) {
    return 'Please log in to continue.';
  }
  if (error.includes('400') || error.includes('Bad Request')) {
    return 'Invalid request. Please check your input and try again.';
  }
  
  // Return original if no mapping found, but clean it up
  return error.length > 100 ? 'An error occurred. Please try again.' : error;
}

// Toast functions
export const showSuccess = (message: string, options?: ToastOptions) => {
  toast.success(message, { ...defaultOptions, ...options });
};

export const showError = (error: string | Error, options?: ToastOptions) => {
  const errorMsg = error instanceof Error ? error.message : error;
  const friendlyMessage = getUserFriendlyMessage(errorMsg);
  toast.error(friendlyMessage, { ...defaultOptions, ...options });
};

export const showWarning = (message: string, options?: ToastOptions) => {
  toast.warning(message, { ...defaultOptions, ...options });
};

export const showInfo = (message: string, options?: ToastOptions) => {
  toast.info(message, { ...defaultOptions, ...options });
};

// Specific toast helpers for common scenarios
export const toastAuth = {
  loginSuccess: () => showSuccess('Welcome back! 👋'),
  loginError: (error: string) => showError(error),
  logoutSuccess: () => showInfo('You have been logged out.'),
  registerSuccess: () => showSuccess('Account created successfully! 🎉'),
  registerError: (error: string) => showError(error),
};

export const toastRide = {
  requested: () => showSuccess('Ride requested! Looking for a driver... 🚗'),
  created: () => showSuccess('Ride requested! Looking for a driver... 🚗'),
  accepted: () => showSuccess('A driver has accepted your ride! 🎉'),
  started: () => showInfo('Your ride has started. Enjoy your trip! 🚀'),
  startedForRider: () => showInfo('Your ride has started. Enjoy your trip! 🚀'),
  completed: () => showSuccess('Ride completed! Thanks for riding with us. ⭐'),
  cancelled: () => showWarning('Your ride has been cancelled.'),
  ratingSubmitted: () => showSuccess('Thanks for your rating! ⭐'),
  error: (error: string) => showError(error),
};

export const toastDriver = {
  online: () => showSuccess('You are now online and accepting rides! 🟢'),
  offline: () => showInfo('You are now offline.'),
  rideAccepted: () => showSuccess('Ride accepted! Navigate to pickup location. 📍'),
  rideStarted: () => showInfo('Ride started. Drive safely! 🚗'),
  rideCompleted: () => showSuccess('Ride completed! Great job! 💰'),
  error: (error: string) => showError(error),
};

export const toastPayment = {
  success: () => showSuccess('Payment successful! 💳'),
  failed: (error: string) => showError(error),
  refunded: () => showInfo('Your payment has been refunded.'),
};

export default {
  success: showSuccess,
  error: showError,
  warning: showWarning,
  info: showInfo,
  showSuccess,
  showError,
  showWarning,
  showInfo,
  auth: toastAuth,
  ride: toastRide,
  driver: toastDriver,
  payment: toastPayment,
};
