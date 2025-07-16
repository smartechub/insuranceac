import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { authenticate } from './middleware/auth';
import { IncomingMessage } from 'http';
import { parse } from 'url';
import jwt from 'jsonwebtoken';

export interface NotificationMessage {
  type: 'policy_created' | 'policy_updated' | 'policy_deleted' | 'claim_created' | 'claim_updated' | 'claim_deleted' | 'user_created' | 'user_updated' | 'user_deleted' | 'audit_log' | 'import_complete' | 'system_message';
  data: any;
  timestamp: Date;
  userId?: number;
  title: string;
  message: string;
  priority?: 'low' | 'medium' | 'high';
}

interface AuthenticatedWebSocket extends WebSocket {
  userId?: number;
  userRole?: string;
  isAuthenticated?: boolean;
}

class WebSocketManager {
  private wss: WebSocketServer | null = null;
  private clients: Map<number, AuthenticatedWebSocket[]> = new Map();
  private allClients: AuthenticatedWebSocket[] = [];

  public setupWebSocket(server: Server): void {
    this.wss = new WebSocketServer({ 
      server,
      path: '/ws',
      verifyClient: (info) => {
        // Basic verification - we'll authenticate after connection
        return true;
      }
    });

    this.wss.on('connection', (ws: AuthenticatedWebSocket, req: IncomingMessage) => {
      console.log('New WebSocket connection');
      
      // Add to all clients initially
      this.allClients.push(ws);
      
      // Handle authentication
      ws.on('message', (message: string) => {
        try {
          const data = JSON.parse(message);
          
          if (data.type === 'auth' && data.token) {
            this.authenticateClient(ws, data.token);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        console.log('WebSocket connection closed');
        this.removeClient(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.removeClient(ws);
      });

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'connection',
        message: 'Connected to Insurance Tracker notifications',
        timestamp: new Date().toISOString()
      }));
    });
  }

  private authenticateClient(ws: AuthenticatedWebSocket, token: string): void {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
      
      ws.userId = decoded.userId;
      ws.userRole = decoded.role;
      ws.isAuthenticated = true;

      // Add to user-specific clients
      if (!this.clients.has(decoded.userId)) {
        this.clients.set(decoded.userId, []);
      }
      this.clients.get(decoded.userId)?.push(ws);

      // Send authentication success
      ws.send(JSON.stringify({
        type: 'auth_success',
        message: 'Authentication successful',
        userId: decoded.userId,
        timestamp: new Date().toISOString()
      }));

      console.log(`WebSocket client authenticated: User ${decoded.userId}`);
    } catch (error) {
      console.error('WebSocket authentication failed:', error);
      ws.send(JSON.stringify({
        type: 'auth_error',
        message: 'Authentication failed',
        timestamp: new Date().toISOString()
      }));
      ws.close();
    }
  }

  private removeClient(ws: AuthenticatedWebSocket): void {
    // Remove from all clients
    const allIndex = this.allClients.indexOf(ws);
    if (allIndex !== -1) {
      this.allClients.splice(allIndex, 1);
    }

    // Remove from user-specific clients
    if (ws.userId && this.clients.has(ws.userId)) {
      const userClients = this.clients.get(ws.userId)!;
      const userIndex = userClients.indexOf(ws);
      if (userIndex !== -1) {
        userClients.splice(userIndex, 1);
      }
      
      // Remove user entry if no clients left
      if (userClients.length === 0) {
        this.clients.delete(ws.userId);
      }
    }
  }

  public sendNotificationToUser(userId: number, notification: NotificationMessage): void {
    const userClients = this.clients.get(userId);
    if (userClients) {
      const message = JSON.stringify({
        ...notification,
        timestamp: notification.timestamp.toISOString()
      });

      userClients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });
    }
  }

  public sendNotificationToAll(notification: NotificationMessage): void {
    const message = JSON.stringify({
      ...notification,
      timestamp: notification.timestamp.toISOString()
    });

    this.allClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN && client.isAuthenticated) {
        client.send(message);
      }
    });
  }

  public sendNotificationToRole(role: string, notification: NotificationMessage): void {
    const message = JSON.stringify({
      ...notification,
      timestamp: notification.timestamp.toISOString()
    });

    this.allClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN && client.isAuthenticated && client.userRole === role) {
        client.send(message);
      }
    });
  }

  public getConnectedUsers(): number[] {
    return Array.from(this.clients.keys());
  }

  public getUserConnectionCount(userId: number): number {
    return this.clients.get(userId)?.length || 0;
  }
}

export const wsManager = new WebSocketManager();

// Helper functions for sending notifications
export const sendNotification = {
  toUser: (userId: number, notification: Omit<NotificationMessage, 'timestamp'>) => {
    wsManager.sendNotificationToUser(userId, {
      ...notification,
      timestamp: new Date()
    });
  },

  toAll: (notification: Omit<NotificationMessage, 'timestamp'>) => {
    wsManager.sendNotificationToAll({
      ...notification,
      timestamp: new Date()
    });
  },

  toRole: (role: string, notification: Omit<NotificationMessage, 'timestamp'>) => {
    wsManager.sendNotificationToRole(role, {
      ...notification,
      timestamp: new Date()
    });
  },

  // Specific notification types
  policyCreated: (policyData: any, createdBy: number) => {
    sendNotification.toAll({
      type: 'policy_created',
      title: 'New Policy Created',
      message: `New life insurance policy created for ${policyData.clientName}`,
      data: policyData,
      userId: createdBy,
      priority: 'medium'
    });
  },

  policyUpdated: (policyData: any, updatedBy: number) => {
    sendNotification.toAll({
      type: 'policy_updated',
      title: 'Policy Updated',
      message: `Life insurance policy updated for ${policyData.clientName}`,
      data: policyData,
      userId: updatedBy,
      priority: 'medium'
    });
  },

  policyDeleted: (policyData: any, deletedBy: number) => {
    sendNotification.toAll({
      type: 'policy_deleted',
      title: 'Policy Deleted',
      message: `Life insurance policy deleted for ${policyData.clientName}`,
      data: policyData,
      userId: deletedBy,
      priority: 'high'
    });
  },

  claimCreated: (claimData: any, createdBy: number) => {
    sendNotification.toAll({
      type: 'claim_created',
      title: 'New Claim Created',
      message: `New hospicase claim created for ${claimData.clientName}`,
      data: claimData,
      userId: createdBy,
      priority: 'medium'
    });
  },

  claimUpdated: (claimData: any, updatedBy: number) => {
    sendNotification.toAll({
      type: 'claim_updated',
      title: 'Claim Updated',
      message: `Hospicase claim updated for ${claimData.clientName}`,
      data: claimData,
      userId: updatedBy,
      priority: 'medium'
    });
  },

  claimDeleted: (claimData: any, deletedBy: number) => {
    sendNotification.toAll({
      type: 'claim_deleted',
      title: 'Claim Deleted',
      message: `Hospicase claim deleted for ${claimData.clientName}`,
      data: claimData,
      userId: deletedBy,
      priority: 'high'
    });
  },

  userCreated: (userData: any, createdBy: number) => {
    sendNotification.toRole('admin', {
      type: 'user_created',
      title: 'New User Created',
      message: `New user created: ${userData.name} (${userData.email})`,
      data: userData,
      userId: createdBy,
      priority: 'low'
    });
  },

  userUpdated: (userData: any, updatedBy: number) => {
    sendNotification.toRole('admin', {
      type: 'user_updated',
      title: 'User Updated',
      message: `User updated: ${userData.name} (${userData.email})`,
      data: userData,
      userId: updatedBy,
      priority: 'low'
    });
  },

  userDeleted: (userData: any, deletedBy: number) => {
    sendNotification.toRole('admin', {
      type: 'user_deleted',
      title: 'User Deleted',
      message: `User deleted: ${userData.name} (${userData.email})`,
      data: userData,
      userId: deletedBy,
      priority: 'medium'
    });
  },

  importComplete: (importData: any, importedBy: number) => {
    sendNotification.toAll({
      type: 'import_complete',
      title: 'Data Import Complete',
      message: `Data import completed: ${importData.recordsProcessed} records processed`,
      data: importData,
      userId: importedBy,
      priority: 'medium'
    });
  },

  systemMessage: (message: string, priority: 'low' | 'medium' | 'high' = 'medium') => {
    sendNotification.toAll({
      type: 'system_message',
      title: 'System Notification',
      message: message,
      data: null,
      priority
    });
  }
};