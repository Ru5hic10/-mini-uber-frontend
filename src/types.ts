// ============================================
// MINI UBER - TYPE DEFINITIONS
// ============================================

// Auth Types
export type UserRole = 'rider' | 'driver' | 'RIDER' | 'DRIVER';

export type LoginResponse = {
  token: string | null;
  userId: string | null;
  role?: 'rider' | 'driver';
  raw: unknown;
};

export type RegisterRequest = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: UserRole;
  // Driver specific fields
  licenseNumber?: string;
  vehicleType?: string;
  vehicleNumber?: string;
  vehicleModel?: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  rating?: number;
  createdAt?: string;
};

// Driver Types
export type Driver = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  licenseNumber: string;
  vehicleType: string;
  vehicleNumber: string;
  vehicleModel?: string;
  isAvailable: boolean;
  isOnline: boolean;
  rating: number;
  totalRides: number;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
};

export type DriverEarnings = {
  totalEarnings: number;
  todayEarnings: number;
  weeklyEarnings: number;
  monthlyEarnings: number;
  ridesCompleted: number;
  todayRides: number;
  rating: number;
};

export type NearbyDriver = {
  driverId: string;
  name: string;
  distanceKm: number;
  rating: number;
  vehicleType: string;
  vehicleNumber?: string;
  estimatedArrival?: number; // minutes
};

// Ride Types
export type RideStatus = 
  | 'REQUESTED' 
  | 'ACCEPTED' 
  | 'DRIVER_ARRIVED'
  | 'IN_PROGRESS' 
  | 'COMPLETED' 
  | 'CANCELLED';

export type RideRequest = {
  riderId: string;
  pickup: string;
  destination: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  destinationLatitude?: number;
  destinationLongitude?: number;
};

export type Ride = {
  id: string;
  riderId: string;
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  driverRating?: number;
  riderName?: string;
  riderPhone?: string;
  riderRating?: number;
  vehicleType?: string;
  vehicleNumber?: string;
  vehicleModel?: string;
  pickup: string;
  destination: string;
  pickupLocation?: string;
  dropoffLocation?: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  destinationLatitude?: number;
  destinationLongitude?: number;
  status: RideStatus | string;
  paymentStatus?: 'PENDING' | 'COMPLETED' | 'FAILED';
  fare?: number;
  estimatedFare?: number;
  distance?: number;
  duration?: number;
  rating?: number;
  driverRatingGiven?: number;
  riderRatingGiven?: number;
  createdAt: string;
  acceptedAt?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
};

export type RideRating = {
  rating: number;
  feedback?: string;
};

// Location Types
export type Location = {
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
};

export type DriverLocationPayload = {
  driverId: string;
  latitude: number;
  longitude: number;
};

export type NearbyDriversQuery = {
  latitude: number;
  longitude: number;
  radiusKm?: number;
};

// Payment Types
export type PaymentMethod = 'CARD' | 'CASH' | 'WALLET' | 'STRIPE_CARD';

export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export type PaymentIntentPayload = {
  userId: string;
  amount: number;
  currency?: string;
  rideId?: string;
  driverId?: string;
  paymentMethod?: PaymentMethod;
};

export type PaymentRecord = {
  id: string;
  rideId?: string;
  oderId?: string
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  createdAt: string;
  completedAt?: string;
  date?: string;
};

// Notification Types
export type NotificationType = 'RIDE_REQUEST' | 'RIDE_ACCEPTED' | 'DRIVER_ARRIVED' | 'RIDE_STARTED' | 'RIDE_COMPLETED' | 'PAYMENT' | 'PROMO';

export type Notification = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
};

// UI State Types
export type ToastType = 'success' | 'error' | 'warning' | 'info';

export type Toast = {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
};
