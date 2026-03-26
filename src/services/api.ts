import api, { setAuthToken } from './api-client';
import { MOCK_MODE } from '../config';
import {
  DriverLocationPayload,
  LoginResponse,
  NearbyDriversQuery,
  PaymentIntentPayload,
  PaymentRecord,
  Ride,
  RideRequest
} from '../types';

// Mock data for development without backend
const mockRides: Ride[] = [];
let mockRideCounter = 1;

export async function login(email: string, password: string, userType: 'RIDER' | 'DRIVER' = 'RIDER'): Promise<LoginResponse> {
  if (MOCK_MODE) {
    // Mock login - accept any credentials
    const mockToken = 'mock_jwt_token_' + Date.now();
    const mockUserId = 'user_' + email.split('@')[0];
    setAuthToken(mockToken);
    return { token: mockToken, userId: mockUserId, role: userType.toLowerCase() as 'rider' | 'driver', raw: { email, role: userType.toLowerCase() } };
  }
  // Send userType to backend so it knows if user is logging in as RIDER or DRIVER
  const res = await api.post('/api/auth/login', { email, password, userType });
  const data = res.data || {};
  // Handle the actual API response format
  const token = data.accessToken || data.access_token || data.token || data.jwt || null;
  const userId = data.user?.id?.toString() || data.userId || data.id || null;
  const userRole = data.user?.userType?.toLowerCase() || data.role || userType.toLowerCase();
  if (token) setAuthToken(token);
  return { token, userId, role: userRole as 'rider' | 'driver', raw: data };
}

export async function register(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: string;
}): Promise<{ id?: string; raw: unknown }> {
  if (MOCK_MODE) {
    return { id: 'user_' + payload.email.split('@')[0], raw: payload };
  }
  const res = await api.post('/api/auth/register', payload);
  return { id: res.data?.id, raw: res.data };
}

// Helper function to map backend ride response to frontend Ride type
function mapBackendRideToFrontend(data: Record<string, unknown>): Ride {
  return {
    id: String(data.id ?? ''),
    riderId: String(data.riderId ?? ''),
    driverId: data.driverId ? String(data.driverId) : undefined,
    driverName: data.driverName as string | undefined,
    driverPhone: data.driverPhone as string | undefined,
    driverRating: data.driverRating as number | undefined,
    riderName: data.riderName as string | undefined,
    riderPhone: data.riderPhone as string | undefined,
    vehicleType: data.vehicleType as string | undefined,
    vehicleNumber: data.vehicleNumber as string | undefined,
    vehicleModel: data.vehicleModel as string | undefined,
    pickup: (data.pickupLocation || data.pickup || '') as string,
    destination: (data.dropoffLocation || data.destination || '') as string,
    pickupLocation: data.pickupLocation as string | undefined,
    dropoffLocation: data.dropoffLocation as string | undefined,
    pickupLatitude: data.pickupLatitude as number | undefined,
    pickupLongitude: data.pickupLongitude as number | undefined,
    destinationLatitude: data.dropoffLatitude as number | undefined,
    destinationLongitude: data.dropoffLongitude as number | undefined,
    status: data.status as string,
    fare: (data.price || data.fare) as number | undefined,
    estimatedFare: data.price as number | undefined,
    distance: data.distance as number | undefined,
    duration: (data.estimatedDuration || data.duration) as number | undefined,
    createdAt: (data.createdAt || new Date().toISOString()) as string,
    acceptedAt: data.acceptedAt as string | undefined,
    startedAt: data.startTime as string | undefined,
    completedAt: data.endTime as string | undefined,
  };
}

export async function requestRide(payload: RideRequest): Promise<Ride> {
  if (MOCK_MODE) {
    const mockRide: Ride = {
      id: 'ride_' + mockRideCounter++,
      riderId: payload.riderId,
      pickup: payload.pickup,
      destination: payload.destination,
      status: 'REQUESTED',
      fare: Math.floor(Math.random() * 160) + 40, // Base fare ₹40 + up to ₹160 for distance
      createdAt: new Date().toISOString()
    };
    mockRides.push(mockRide);
    // Simulate driver accepting after 3 seconds
    setTimeout(() => {
      mockRide.status = 'ACCEPTED';
      mockRide.driverId = 'driver_mock_1';
    }, 3000);
    return mockRide;
  }
  // Map frontend field names to backend expected field names
  const backendPayload = {
    riderId: Number(payload.riderId),
    pickupLocation: payload.pickup,
    pickupLatitude: payload.pickupLatitude,
    pickupLongitude: payload.pickupLongitude,
    dropoffLocation: payload.destination,
    dropoffLatitude: payload.destinationLatitude,
    dropoffLongitude: payload.destinationLongitude
  };
  const res = await api.post('/api/rides', backendPayload);
  return mapBackendRideToFrontend(res.data);
}

export async function getRide(rideId: string): Promise<Ride> {
  if (MOCK_MODE) {
    const ride = mockRides.find(r => r.id === rideId);
    if (ride) return ride;
    return { id: rideId, riderId: '', pickup: '', destination: '', status: 'REQUESTED', createdAt: new Date().toISOString() };
  }
  const res = await api.get(`/api/rides/${rideId}`);
  return mapBackendRideToFrontend(res.data);
}

// Alias for getRide - used by ActiveRide page
export const getRideById = getRide;

export async function acceptRide(rideId: string, driverId: string): Promise<Ride> {
  if (MOCK_MODE) {
    const ride = mockRides.find(r => r.id === rideId);
    if (ride) {
      ride.status = 'ACCEPTED';
      ride.driverId = driverId;
      return ride;
    }
    return { id: rideId, riderId: '', driverId, pickup: '', destination: '', status: 'ACCEPTED', createdAt: new Date().toISOString() };
  }
  const res = await api.put(`/api/rides/${rideId}/accept/${driverId}`);
  return mapBackendRideToFrontend(res.data);
}

export async function completeRide(rideId: string): Promise<Ride> {
  if (MOCK_MODE) {
    const ride = mockRides.find(r => r.id === rideId);
    if (ride) {
      ride.status = 'COMPLETED';
      return ride;
    }
    return { id: rideId, riderId: '', pickup: '', destination: '', status: 'COMPLETED', createdAt: new Date().toISOString() };
  }
  const res = await api.put(`/api/rides/${rideId}/complete`);
  return mapBackendRideToFrontend(res.data);
}

export async function rateDriver(rideId: string, rating: number, comment?: string) {
  if (MOCK_MODE) {
    return { success: true, rating, comment };
  }
  const res = await api.put(`/api/rides/${rideId}/rate-driver`, { rating, comment });
  return res.data;
}

export async function rateRider(rideId: string, rating: number, comment?: string) {
  if (MOCK_MODE) {
    return { success: true, rating, comment };
  }
  const res = await api.put(`/api/rides/${rideId}/rate-rider`, { rating, comment });
  return res.data;
}

export async function updateDriverLocation(payload: DriverLocationPayload) {
  if (MOCK_MODE) {
    return { success: true, ...payload };
  }
  const res = await api.post('/api/locations/update', payload);
  return res.data;
}

export async function getNearbyDrivers(query: NearbyDriversQuery) {
  if (MOCK_MODE) {
    // Return mock nearby drivers
    return [
      { driverId: 'driver_1', distanceKm: 0.5, name: 'John D.', rating: 4.8, vehicleType: 'Sedan' },
      { driverId: 'driver_2', distanceKm: 1.2, name: 'Sarah M.', rating: 4.9, vehicleType: 'SUV' },
      { driverId: 'driver_3', distanceKm: 2.1, name: 'Mike R.', rating: 4.7, vehicleType: 'Hatchback' }
    ];
  }
  const params = {
    latitude: query.latitude,
    longitude: query.longitude,
    radiusKm: query.radiusKm ?? 3
  };
  const res = await api.get('/api/locations/drivers/nearby', { params });
  const locations = res.data as Array<{ driverId: number; latitude: number; longitude: number }>;
  
  // Enrich with driver details from driver-service
  const enrichedDrivers = await Promise.all(
    locations.map(async (loc) => {
      try {
        const driverRes = await api.get(`/api/drivers/${loc.driverId}`);
        const driver = driverRes.data;
        // Calculate distance from pickup
        const distance = calculateDistance(
          query.latitude, query.longitude,
          loc.latitude, loc.longitude
        );
        return {
          driverId: String(loc.driverId),
          name: driver.name || 'Driver',
          rating: driver.rating || 4.5,
          vehicleType: driver.vehicleType || 'Sedan',
          vehicleNumber: driver.vehicleNumber,
          distanceKm: Math.round(distance * 10) / 10,
          estimatedArrival: Math.max(2, Math.round(distance * 3)), // ~3 min per km
          latitude: loc.latitude,
          longitude: loc.longitude
        };
      } catch {
        // Return basic info if driver fetch fails
        return {
          driverId: String(loc.driverId),
          name: 'Driver',
          rating: 4.5,
          vehicleType: 'Sedan',
          distanceKm: 1.0,
          estimatedArrival: 3,
          latitude: loc.latitude,
          longitude: loc.longitude
        };
      }
    })
  );
  
  return enrichedDrivers;
}

// Helper function to calculate distance between two points using Haversine formula
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function getDriverLocation(driverId: string) {
  if (MOCK_MODE) {
    return { latitude: 40.7128, longitude: -74.0060, updatedAt: new Date().toISOString() };
  }
  const res = await api.get(`/api/locations/driver/${driverId}`);
  return res.data as { latitude: number; longitude: number; updatedAt?: string };
}

export async function getDriverEarnings(driverId: string) {
  if (MOCK_MODE) {
    return { totalEarnings: 1250.50, todayEarnings: 350, weeklyEarnings: 2100, monthlyEarnings: 8500, ridesCompleted: 42, todayRides: 5, rating: 4.8 };
  }
  // Get driver info for rating, and fetch rides for earnings calculation
  try {
    const [driverRes, ridesRes] = await Promise.all([
      api.get(`/api/drivers/${driverId}`),
      api.get(`/api/rides/driver/${driverId}`)
    ]);
    const driver = driverRes.data;
    const rides = ridesRes.data || [];
    
    // Calculate earnings from completed rides
    const completedRides = rides.filter((r: any) => r.status === 'COMPLETED');
    const today = new Date().toDateString();
    const todayRides = completedRides.filter((r: any) => new Date(r.endTime || r.createdAt).toDateString() === today);
    
    const totalEarnings = completedRides.reduce((sum: number, r: any) => sum + (r.price || r.fare || 0), 0);
    const todayEarnings = todayRides.reduce((sum: number, r: any) => sum + (r.price || r.fare || 0), 0);
    
    return {
      totalEarnings,
      todayEarnings,
      weeklyEarnings: totalEarnings * 0.3, // Approximate
      monthlyEarnings: totalEarnings,
      ridesCompleted: completedRides.length,
      todayRides: todayRides.length,
      rating: driver.rating || 5.0
    };
  } catch (err) {
    console.warn('Failed to fetch earnings, using defaults:', err);
    return { totalEarnings: 0, todayEarnings: 0, weeklyEarnings: 0, monthlyEarnings: 0, ridesCompleted: 0, todayRides: 0, rating: 5.0 };
  }
}

export async function getDriver(driverId: string) {
  if (MOCK_MODE) {
    return { id: driverId, name: 'Mock Driver', email: 'driver@test.com', rating: 4.8, vehicleType: 'Sedan' };
  }
  const res = await api.get(`/api/drivers/${driverId}`);
  return res.data;
}

export async function getUser(userId: string) {
  if (MOCK_MODE) {
    return { id: userId, name: 'Mock User', email: 'user@test.com' };
  }
  const res = await api.get(`/api/users/${userId}`);
  return res.data;
}

export async function createPaymentIntent(payload: PaymentIntentPayload) {
  if (MOCK_MODE) {
    return { 
      id: 'pi_mock_' + Date.now(), 
      intentId: 'pi_mock_' + Date.now(),
      amount: payload.amount, 
      status: 'pending' 
    };
  }
  // Use the create-intent endpoint which connects to Stripe
  const res = await api.post('/api/payments/create-intent', {
    rideId: payload.rideId ? parseInt(payload.rideId) : null,
    riderId: payload.userId ? parseInt(payload.userId) : null,
    driverId: payload.driverId ? parseInt(payload.driverId) : null,
    amount: payload.amount, // Amount in paisa (smallest currency unit)
    currency: payload.currency ?? 'inr'
  });
  return res.data;
}

export async function confirmPayment(intentId: string, paymentMethodId?: string, rideId?: string, amount?: number) {
  if (MOCK_MODE) {
    return { 
      id: intentId, 
      chargeId: 'ch_mock_' + Date.now(),
      status: 'succeeded', 
      confirmedAt: new Date().toISOString() 
    };
  }
  const res = await api.post('/api/payments/confirm', { 
    intentId, 
    paymentMethodId,
    rideId,
    amount
  });
  return res.data;
}

export async function refundPayment(paymentId: string, amount?: number) {
  if (MOCK_MODE) {
    return { id: paymentId, status: 'refunded', amount };
  }
  const res = await api.post('/api/payments/refund', { paymentId, amount });
  return res.data;
}

export async function getPaymentHistory(userId: string): Promise<PaymentRecord[]> {
  if (MOCK_MODE) {
    return [
      { id: 'pay_1', amount: 150, status: 'COMPLETED', createdAt: '2024-01-10T10:30:00Z', rideId: 'ride_42' },
      { id: 'pay_2', amount: 75, status: 'COMPLETED', createdAt: '2024-01-09T14:15:00Z', rideId: 'ride_41' },
      { id: 'pay_3', amount: 200, status: 'REFUNDED', createdAt: '2024-01-08T09:45:00Z', rideId: 'ride_40' },
      { id: 'pay_4', amount: 125, status: 'COMPLETED', createdAt: '2024-01-07T16:20:00Z', rideId: 'ride_39' }
    ] as PaymentRecord[];
  }
  const res = await api.get(`/api/payments/user/${userId}`);
  return res.data as PaymentRecord[];
}

// Additional API functions for the new pages

export async function getRiderRides(riderId: string): Promise<Ride[]> {
  if (MOCK_MODE) {
    return [
      {
        id: 'ride_1',
        riderId,
        driverId: 'driver_1',
        pickup: '123 Main St, Downtown',
        destination: 'Airport Terminal 2',
        status: 'COMPLETED',
        fare: 450,
        distance: 15.2,
        duration: 28,
        rating: 5,
        createdAt: '2024-01-10T10:30:00Z',
        completedAt: '2024-01-10T11:05:00Z',
        driverName: 'John D.',
        vehicleNumber: 'MH01AB1234'
      },
      {
        id: 'ride_2',
        riderId,
        driverId: 'driver_2',
        pickup: 'Office Complex, IT Park',
        destination: 'Central Mall',
        status: 'COMPLETED',
        fare: 180,
        distance: 6.5,
        duration: 18,
        rating: 4,
        createdAt: '2024-01-09T18:00:00Z',
        completedAt: '2024-01-09T18:22:00Z',
        driverName: 'Sarah M.',
        vehicleNumber: 'MH02CD5678'
      },
      {
        id: 'ride_3',
        riderId,
        pickup: 'Home',
        destination: 'Railway Station',
        status: 'CANCELLED',
        fare: 0,
        createdAt: '2024-01-08T08:00:00Z'
      }
    ] as Ride[];
  }
  const res = await api.get(`/api/rides/rider/${riderId}`);
  return (res.data as Record<string, unknown>[]).map(mapBackendRideToFrontend);
}

export async function getDriverRides(driverId: string): Promise<Ride[]> {
  if (MOCK_MODE) {
    return [
      {
        id: 'ride_101',
        riderId: 'rider_1',
        driverId,
        pickup: 'Green Park Metro',
        destination: 'Cyber Hub',
        status: 'COMPLETED',
        fare: 320,
        distance: 12.5,
        duration: 25,
        rating: 5,
        createdAt: '2024-01-10T09:00:00Z',
        completedAt: '2024-01-10T09:30:00Z',
        riderName: 'Alice W.'
      },
      {
        id: 'ride_102',
        riderId: 'rider_2',
        driverId,
        pickup: 'MG Road',
        destination: 'Sector 15',
        status: 'COMPLETED',
        fare: 180,
        distance: 5.8,
        duration: 15,
        rating: 4,
        createdAt: '2024-01-10T11:30:00Z',
        completedAt: '2024-01-10T11:48:00Z',
        riderName: 'Bob J.'
      }
    ] as Ride[];
  }
  const res = await api.get(`/api/rides/driver/${driverId}`);
  return (res.data as Record<string, unknown>[]).map(mapBackendRideToFrontend);
}

export async function getAvailableRides(): Promise<Ride[]> {
  if (MOCK_MODE) {
    return [
      {
        id: 'avail_1',
        riderId: 'rider_5',
        pickup: 'Connaught Place',
        destination: 'Saket Metro',
        status: 'REQUESTED',
        fare: 250,
        distance: 8.5,
        createdAt: new Date().toISOString(),
        riderName: 'Emma K.',
        riderRating: 4.8
      },
      {
        id: 'avail_2',
        riderId: 'rider_6',
        pickup: 'India Gate',
        destination: 'Nehru Place',
        status: 'REQUESTED',
        fare: 180,
        distance: 6.2,
        createdAt: new Date(Date.now() - 60000).toISOString(),
        riderName: 'Michael P.',
        riderRating: 4.5
      },
      {
        id: 'avail_3',
        riderId: 'rider_7',
        pickup: 'Lajpat Nagar',
        destination: 'Greater Kailash',
        status: 'REQUESTED',
        fare: 120,
        distance: 3.5,
        createdAt: new Date(Date.now() - 120000).toISOString(),
        riderName: 'Sarah L.',
        riderRating: 4.9
      }
    ] as Ride[];
  }
  const res = await api.get('/api/rides/available');
  return (res.data as Record<string, unknown>[]).map(mapBackendRideToFrontend);
}

export async function cancelRide(rideId: string, reason?: string): Promise<Ride> {
  if (MOCK_MODE) {
    const ride = mockRides.find(r => r.id === rideId);
    if (ride) {
      ride.status = 'CANCELLED';
      return ride;
    }
    return { id: rideId, riderId: '', pickup: '', destination: '', status: 'CANCELLED', createdAt: new Date().toISOString() };
  }
  const res = await api.put(`/api/rides/${rideId}/cancel`, { reason });
  return mapBackendRideToFrontend(res.data);
}

export async function startRide(rideId: string): Promise<Ride> {
  if (MOCK_MODE) {
    const ride = mockRides.find(r => r.id === rideId);
    if (ride) {
      ride.status = 'IN_PROGRESS';
      return ride;
    }
    return { id: rideId, riderId: '', pickup: '', destination: '', status: 'IN_PROGRESS', createdAt: new Date().toISOString() };
  }
  const res = await api.put(`/api/rides/${rideId}/start`);
  return mapBackendRideToFrontend(res.data);
}

export async function updateDriverAvailability(driverId: string, isAvailable: boolean) {
  if (MOCK_MODE) {
    return { driverId, isAvailable, updatedAt: new Date().toISOString() };
  }
  // Backend expects 'available' not 'isAvailable'
  const res = await api.put(`/api/drivers/${driverId}/availability`, { available: isAvailable });
  return res.data;
}

export async function getDriverWeeklyEarnings(driverId: string) {
  if (MOCK_MODE) {
    return {
      totalEarnings: 8500,
      ridesCompleted: 45,
      rating: 4.8,
      dailyData: [
        { day: 'Mon', earnings: 1200 },
        { day: 'Tue', earnings: 1450 },
        { day: 'Wed', earnings: 980 },
        { day: 'Thu', earnings: 1320 },
        { day: 'Fri', earnings: 1680 },
        { day: 'Sat', earnings: 1100 },
        { day: 'Sun', earnings: 770 }
      ]
    };
  }
  const res = await api.get(`/api/drivers/${driverId}/earnings/weekly`);
  return res.data;
}

export async function getDriverMonthlyEarnings(driverId: string) {
  if (MOCK_MODE) {
    return {
      totalEarnings: 32500,
      ridesCompleted: 180,
      tips: 2100,
      bonuses: 1500,
      rating: 4.8
    };
  }
  const res = await api.get(`/api/drivers/${driverId}/earnings/monthly`);
  return res.data;
}

export async function updateUserProfile(userId: string, data: {
  name?: string;
  email?: string;
  phone?: string;
}) {
  if (MOCK_MODE) {
    return { id: userId, ...data, updatedAt: new Date().toISOString() };
  }
  const res = await api.put(`/api/users/${userId}`, data);
  return res.data;
}

export async function updateDriverProfile(driverId: string, data: {
  name?: string;
  phone?: string;
  vehicleType?: string;
  vehicleNumber?: string;
  vehicleColor?: string;
}) {
  if (MOCK_MODE) {
    return { id: driverId, ...data, updatedAt: new Date().toISOString() };
  }
  const res = await api.put(`/api/drivers/${driverId}`, data);
  return res.data;
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  if (MOCK_MODE) {
    return { success: true, message: 'Password changed successfully' };
  }
  const res = await api.put(`/api/auth/change-password`, { userId, currentPassword, newPassword });
  return res.data;
}

export async function logout() {
  if (MOCK_MODE) {
    setAuthToken(null);
    return { success: true };
  }
  try {
    await api.post('/api/auth/logout');
  } catch (err) {
    // Ignore logout errors
  }
  setAuthToken(null);
  return { success: true };
}

export async function updateRidePaymentStatus(rideId: string, status: string): Promise<Ride> {
  if (MOCK_MODE) {
    const ride = mockRides.find(r => r.id === rideId);
    if (ride) {
        const allowedStatuses = ["COMPLETED", "PENDING", "FAILED"];
        ride.paymentStatus = allowedStatuses.includes(status) ? status as typeof ride.paymentStatus : undefined;
      return ride;
    }
      const allowedStatuses = ["COMPLETED", "PENDING", "FAILED"];
      return { id: rideId, paymentStatus: allowedStatuses.includes(status) ? status as "COMPLETED" | "PENDING" | "FAILED" : undefined } as Ride;
  }
  const res = await api.put(`/api/rides/${rideId}/payment-status?status=${status}`);
  return mapBackendRideToFrontend(res.data);
}
