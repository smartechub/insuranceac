import { useState, useEffect, useRef, useCallback } from 'react';
import { getAuthState } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';

export interface NotificationMessage {
  type: 'policy_created' | 'policy_updated' | 'policy_deleted' | 'claim_created' | 'claim_updated' | 'claim_deleted' | 'user_created' | 'user_updated' | 'user_deleted' | 'audit_log' | 'import_complete' | 'system_message' | 'connection' | 'auth_success' | 'auth_error';
  data?: any;
  timestamp: string;
  userId?: number;
  title?: string;
  message?: string;
  priority?: 'low' | 'medium' | 'high';
}

export interface WebSocketHook {
  isConnected: boolean;
  notifications: NotificationMessage[];
  unreadCount: number;
  sendMessage: (message: any) => void;
  markAsRead: (index: number) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
}

export const useWebSocket = (): WebSocketHook => {
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState<NotificationMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const connect = useCallback(() => {
    const { token, isAuthenticated } = getAuthState();
    
    if (!isAuthenticated || !token) {
      console.log('Not authenticated, cannot connect to WebSocket');
      return;
    }

    try {
      // Use the current window location to build WebSocket URL
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/ws`;
      
      console.log('Connecting to WebSocket:', wsUrl);
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        
        // Send authentication token
        wsRef.current?.send(JSON.stringify({
          type: 'auth',
          token: token
        }));

        // Clear any existing reconnection timeout
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
      };

      wsRef.current.onmessage = (event) => {
        try {
          const notification: NotificationMessage = JSON.parse(event.data);
          console.log('Received notification:', notification);
          
          // Handle different notification types
          switch (notification.type) {
            case 'connection':
              console.log('Connection established:', notification.message);
              break;
              
            case 'auth_success':
              console.log('Authentication successful');
              break;
              
            case 'auth_error':
              console.error('Authentication failed:', notification.message);
              setIsConnected(false);
              break;
              
            case 'policy_created':
            case 'policy_updated':
            case 'policy_deleted':
            case 'claim_created':
            case 'claim_updated':
            case 'claim_deleted':
            case 'user_created':
            case 'user_updated':
            case 'user_deleted':
            case 'import_complete':
            case 'system_message':
              // Add to notifications and show toast
              setNotifications(prev => [notification, ...prev]);
              setUnreadCount(prev => prev + 1);
              
              // Show toast notification
              toast({
                title: notification.title || 'Notification',
                description: notification.message || 'New update available',
                variant: notification.priority === 'high' ? 'destructive' : 'default',
              });
              break;
              
            default:
              console.log('Unknown notification type:', notification.type);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      wsRef.current.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason);
        setIsConnected(false);
        
        // Only attempt to reconnect if the connection was not closed intentionally
        if (event.code !== 1000 && getAuthState().isAuthenticated) {
          console.log('Attempting to reconnect in 5 seconds...');
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, 5000);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
      };

    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
      setIsConnected(false);
    }
  }, [toast]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close(1000, 'Disconnecting');
      wsRef.current = null;
    }
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    setIsConnected(false);
  }, []);

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket is not connected');
    }
  }, []);

  const markAsRead = useCallback((index: number) => {
    setNotifications(prev => prev.filter((_, i) => i !== index));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  // Effect to handle connection lifecycle
  useEffect(() => {
    const { isAuthenticated } = getAuthState();
    
    if (isAuthenticated) {
      connect();
    }

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  // Effect to handle authentication state changes
  useEffect(() => {
    const handleStorageChange = () => {
      const { isAuthenticated } = getAuthState();
      
      if (isAuthenticated && !isConnected) {
        connect();
      } else if (!isAuthenticated && isConnected) {
        disconnect();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [connect, disconnect, isConnected]);

  return {
    isConnected,
    notifications,
    unreadCount,
    sendMessage,
    markAsRead,
    markAllAsRead,
    clearNotifications,
  };
};