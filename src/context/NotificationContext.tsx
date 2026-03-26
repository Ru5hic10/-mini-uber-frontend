import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { useAuth } from './AuthContext';
import websocketService from '../services/websocket';
import toast from '../utils/toast';

export interface Notification {
  id: string;
  type: 'ride_request' | 'ride_accepted' | 'ride_started' | 'ride_completed' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  data?: Record<string, unknown>;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  removeNotification: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const { auth } = useAuth();

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      timestamp: new Date(),
      read: false,
    };
    setNotifications(prev => [newNotification, ...prev].slice(0, 50)); // Keep max 50 notifications

    // Also show a toast for every notification if not already handled
    if (notification.type === 'ride_request') {
      toast.info(notification.title);
    }
  }, []);

  useEffect(() => {
    if (!auth.userId || auth.role !== 'driver') return;

    console.log('[NotificationContext] Subscribing to driver notifications for:', auth.userId);

    // Subscribe to personal notifications (targeted to this driver)
    const unsubscribe1 = websocketService.subscribeToDriverNotifications(auth.userId, (msg: any) => {
      console.log('[NotificationContext] Received personal driver notification:', msg);

      // Parse message if it's a string (STOMP usually sends strings)
      const data = typeof msg === 'string' ? JSON.parse(msg) : msg;

      if (data.rideId) {
        addNotification({
          type: 'ride_request',
          title: '🔔 New Ride Request!',
          message: `New trip from ${data.pickupLocation || 'nearby'} to ${data.dropoffLocation || 'destination'}`,
          data: { rideId: data.rideId }
        });
      } else {
        addNotification({
          type: 'info',
          title: 'System Notification',
          message: data.message || 'You have a new update',
        });
      }
    });

    // Subscribe to broadcast notifications (sent to ALL drivers)
    // This is the topic that receives ride request updates via Kafka -> WebSocket
    const unsubscribe2 = websocketService.subscribeToDriverBroadcast((msg: any) => {
      console.log('[NotificationContext] Received broadcast notification:', msg);

      const data = typeof msg === 'string' ? JSON.parse(msg) : msg;

      if (data.rideId) {
        addNotification({
          type: 'ride_request',
          title: '🔔 New Ride Request!',
          message: `New trip from ${data.pickupLocation || 'nearby'} to ${data.dropoffLocation || 'destination'} - ₹${data.estimatedFare || 'N/A'}`,
          data: { rideId: data.rideId }
        });
      }
    });

    return () => {
      console.log('[NotificationContext] Unsubscribing from driver notifications');
      unsubscribe1();
      unsubscribe2();
    };
  }, [auth.userId, auth.role, addNotification]);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAsRead,
        markAllAsRead,
        clearNotifications,
        removeNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
