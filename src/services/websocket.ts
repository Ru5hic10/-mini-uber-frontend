import SockJS from 'sockjs-client';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';

// WebSocket service for real-time ride updates
// Connects to ride-service WebSocket endpoint on port 8083
const WS_ENABLED = true;
const WS_URL = '/ws'; // Proxied to ride-service:8083/ws

export type RideUpdateMessage = {
  status: 'ACCEPTED' | 'STARTED' | 'COMPLETED' | 'CANCELLED' | 'DRIVER_ARRIVED' | 'PAYMENT_COMPLETED' | 'PAYMENT_FAILED';
  rideId: number;
  driverId?: number;
  driverName?: string;
  driverRating?: number;
  vehicleType?: string;
  vehicleNumber?: string;
  amount?: number;
  timestamp: string;
};

export type LocationUpdateMessage = {
  driverId: number;
  latitude: number;
  longitude: number;
  heading?: number;
  timestamp: string;
};

type MessageHandler = (message: RideUpdateMessage | LocationUpdateMessage) => void;

class WebSocketService {
  private client: Client | null = null;
  private subscriptions: Map<string, StompSubscription> = new Map();
  private messageHandlers: Map<string, MessageHandler[]> = new Map();
  private connected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private connecting: boolean = false;

  constructor() {
    // Don't auto-connect - connect only when needed
  }

  connect() {
    // WebSocket disabled - using polling instead
    if (!WS_ENABLED) {
      console.log('[WebSocket] Disabled - using polling for updates');
      return;
    }
    if (this.connecting) {
      console.log('[WebSocket] Already connecting...');
      return;
    }
    if (this.client?.connected) {
      console.log('[WebSocket] Already connected');
      return;
    }

    this.connecting = true;
    console.log('[WebSocket] Connecting to', WS_URL);

    this.client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      connectHeaders: {},
      debug: (str) => {
        if (import.meta.env.DEV) {
          console.log('[STOMP]', str);
        }
      },
      reconnectDelay: 10000, // Increase delay
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    this.client.onConnect = () => {
      console.log('[WebSocket] Connected');
      this.connected = true;
      this.connecting = false;
      this.reconnectAttempts = 0;
      // Re-subscribe to any existing topics
      this.resubscribeAll();
    };

    this.client.onDisconnect = () => {
      console.log('[WebSocket] Disconnected');
      this.connected = false;
      this.connecting = false;
    };

    this.client.onStompError = (frame) => {
      console.error('[WebSocket] STOMP error:', frame.headers.message);
      this.connected = false;
      this.connecting = false;
    };

    this.client.onWebSocketError = (event) => {
      console.error('[WebSocket] Connection error:', event);
      this.connecting = false;
      this.reconnectAttempts++;
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.warn('[WebSocket] Max reconnect attempts reached. Stopping reconnection.');
        // Stop reconnection attempts
        if (this.client) {
          this.client.deactivate();
        }
      }
    };

    this.client.activate();
  }

  disconnect() {
    if (this.client) {
      this.client.deactivate();
      this.client = null;
      this.connected = false;
      this.subscriptions.clear();
    }
  }

  private resubscribeAll() {
    // Re-subscribe to all topics after reconnection
    this.messageHandlers.forEach((handlers, topic) => {
      if (handlers.length > 0) {
        this.subscribeToTopic(topic, handlers[0]);
      }
    });
  }

  private subscribeToTopic(topic: string, handler: MessageHandler) {
    if (!this.client?.connected) {
      console.warn('[WebSocket] Not connected, cannot subscribe to', topic);
      return;
    }

    if (this.subscriptions.has(topic)) {
      console.log('[WebSocket] Already subscribed to', topic);
      return;
    }

    const subscription = this.client.subscribe(topic, (message: IMessage) => {
      try {
        const data = JSON.parse(message.body);
        console.log('[WebSocket] Received message on', topic, data);
        const handlers = this.messageHandlers.get(topic) || [];
        handlers.forEach(h => h(data));
      } catch (e) {
        console.error('[WebSocket] Failed to parse message:', e);
      }
    });

    this.subscriptions.set(topic, subscription);
    console.log('[WebSocket] Subscribed to', topic);
  }

  // Subscribe to ride status updates
  subscribeToRide(rideId: string | number, handler: (msg: RideUpdateMessage) => void) {
    const topic = `/topic/ride/${rideId}/status`;

    if (!this.messageHandlers.has(topic)) {
      this.messageHandlers.set(topic, []);
    }
    this.messageHandlers.get(topic)!.push(handler as MessageHandler);

    // Auto-connect when subscribing
    if (!this.connected && !this.connecting) {
      this.connect();
    }

    if (this.connected) {
      this.subscribeToTopic(topic, handler as MessageHandler);
    }

    // Return unsubscribe function
    return () => {
      const handlers = this.messageHandlers.get(topic) || [];
      const index = handlers.indexOf(handler as MessageHandler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
      if (handlers.length === 0) {
        const sub = this.subscriptions.get(topic);
        if (sub) {
          sub.unsubscribe();
          this.subscriptions.delete(topic);
        }
        this.messageHandlers.delete(topic);
      }
    };
  }

  // Subscribe to driver location updates for a ride
  subscribeToDriverLocation(rideId: string | number, handler: (msg: LocationUpdateMessage) => void) {
    const topic = `/topic/ride/${rideId}/location`;

    if (!this.messageHandlers.has(topic)) {
      this.messageHandlers.set(topic, []);
    }
    this.messageHandlers.get(topic)!.push(handler as MessageHandler);

    // Auto-connect when subscribing
    if (!this.connected && !this.connecting) {
      this.connect();
    }

    if (this.connected) {
      this.subscribeToTopic(topic, handler as MessageHandler);
    }

    return () => {
      const handlers = this.messageHandlers.get(topic) || [];
      const index = handlers.indexOf(handler as MessageHandler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
      if (handlers.length === 0) {
        const sub = this.subscriptions.get(topic);
        if (sub) {
          sub.unsubscribe();
          this.subscriptions.delete(topic);
        }
        this.messageHandlers.delete(topic);
      }
    };
  }

  // Subscribe to notifications for a driver (ride requests, etc.)
  subscribeToDriverNotifications(driverId: string | number, handler: (msg: any) => void) {
    const topic = `/topic/driver/${driverId}/notifications`;

    if (!this.messageHandlers.has(topic)) {
      this.messageHandlers.set(topic, []);
    }
    this.messageHandlers.get(topic)!.push(handler as MessageHandler);

    // Auto-connect when subscribing
    if (!this.connected && !this.connecting) {
      this.connect();
    }

    if (this.connected) {
      this.subscribeToTopic(topic, handler as MessageHandler);
    }

    return () => {
      const handlers = this.messageHandlers.get(topic) || [];
      const index = handlers.indexOf(handler as MessageHandler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
      if (handlers.length === 0) {
        const sub = this.subscriptions.get(topic);
        if (sub) {
          sub.unsubscribe();
          this.subscriptions.delete(topic);
        }
        this.messageHandlers.delete(topic);
      }
    };
  }

  /**
   * Subscribe to broadcast notifications for all drivers (new ride requests)
   * This subscribes to /topic/drivers/notifications which receives ride request updates
   * 
   * Architecture: RideService -> Kafka -> DriverNotificationListener -> WebSocket -> Here
   */
  subscribeToDriverBroadcast(handler: (msg: any) => void) {
    const topic = `/topic/drivers/notifications`;

    if (!this.messageHandlers.has(topic)) {
      this.messageHandlers.set(topic, []);
    }
    this.messageHandlers.get(topic)!.push(handler as MessageHandler);

    // Auto-connect when subscribing
    if (!this.connected && !this.connecting) {
      this.connect();
    }

    if (this.connected) {
      this.subscribeToTopic(topic, handler as MessageHandler);
    }

    return () => {
      const handlers = this.messageHandlers.get(topic) || [];
      const index = handlers.indexOf(handler as MessageHandler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
      if (handlers.length === 0) {
        const sub = this.subscriptions.get(topic);
        if (sub) {
          sub.unsubscribe();
          this.subscriptions.delete(topic);
        }
        this.messageHandlers.delete(topic);
      }
    };
  }

  isConnected() {
    return this.connected;
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();
export default websocketService;
