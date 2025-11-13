import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import type { IncomingMessage } from 'http';
import { parse } from 'url';
import { storage } from './storage';
import cookie from 'cookie';
import connectPg from 'connect-pg-simple';
import session from 'express-session';

interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
  groupId?: number;
  isAlive?: boolean;
}

// Session verification helper
async function verifySession(request: IncomingMessage): Promise<string | null> {
  const cookies = cookie.parse(request.headers.cookie || '');
  const sessionId = cookies['connect.sid'];
  
  if (!sessionId) {
    return null;
  }

  // Remove the 's:' prefix and signature from the session ID
  const sid = sessionId.startsWith('s:') ? sessionId.slice(2).split('.')[0] : sessionId;

  return new Promise((resolve) => {
    const pgStore = connectPg(session);
    const sessionStore = new pgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      tableName: "sessions",
    });

    sessionStore.get(sid, (err, sessionData: any) => {
      if (err || !sessionData) {
        resolve(null);
        return;
      }

      // Extract user ID from session passport data
      const userId = sessionData?.passport?.user?.claims?.sub;
      resolve(userId || null);
    });
  });
}

export class MessageWebSocketServer {
  private wss: WebSocketServer;
  private groupConnections: Map<number, Set<AuthenticatedWebSocket>> = new Map();

  constructor(server: Server) {
    this.wss = new WebSocketServer({ noServer: true });

    // Handle upgrade requests
    server.on('upgrade', (request: IncomingMessage, socket, head) => {
      const pathname = parse(request.url || '').pathname;
      
      if (pathname?.startsWith('/ws/groups/')) {
        this.wss.handleUpgrade(request, socket, head, (ws) => {
          this.wss.emit('connection', ws, request);
        });
      } else {
        socket.destroy();
      }
    });

    this.wss.on('connection', async (ws: AuthenticatedWebSocket, request: IncomingMessage) => {
      const pathname = parse(request.url || '').pathname;
      const groupIdMatch = pathname?.match(/\/ws\/groups\/(\d+)/);
      
      if (!groupIdMatch) {
        console.log('WebSocket rejected: invalid path');
        ws.close();
        return;
      }

      const groupId = parseInt(groupIdMatch[1]);

      // Authenticate the user
      const userId = await verifySession(request);
      if (!userId) {
        console.log('WebSocket rejected: not authenticated');
        ws.close();
        return;
      }

      // Verify user is creator or member of the group
      const group = await storage.getGroup(groupId);
      if (!group) {
        console.log('WebSocket rejected: group not found');
        ws.close();
        return;
      }

      const isCreator = group.createdById === userId;
      const isMember = await storage.isUserGroupMember(groupId, userId);

      if (!isCreator && !isMember) {
        console.log('WebSocket rejected: not authorized for group');
        ws.close();
        return;
      }

      // Connection authorized - set up the socket
      ws.userId = userId;
      ws.groupId = groupId;
      ws.isAlive = true;

      // Add to group connections
      if (!this.groupConnections.has(groupId)) {
        this.groupConnections.set(groupId, new Set());
      }
      this.groupConnections.get(groupId)!.add(ws);

      console.log(`WebSocket client ${userId} connected to group ${groupId}`);

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('close', () => {
        console.log(`WebSocket client ${userId} disconnected from group ${groupId}`);
        const connections = this.groupConnections.get(groupId);
        if (connections) {
          connections.delete(ws);
          if (connections.size === 0) {
            this.groupConnections.delete(groupId);
          }
        }
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
    });

    // Heartbeat to detect broken connections
    const interval = setInterval(() => {
      this.wss.clients.forEach((ws: AuthenticatedWebSocket) => {
        if (ws.isAlive === false) {
          return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    this.wss.on('close', () => {
      clearInterval(interval);
    });
  }

  // Broadcast a new message to all clients in a group
  broadcastMessage(groupId: number, message: any) {
    const connections = this.groupConnections.get(groupId);
    if (!connections) return;

    const payload = JSON.stringify({
      type: 'new_message',
      data: message,
    });

    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    });
  }

  // Broadcast a message update to all clients in a group
  broadcastMessageUpdate(groupId: number, message: any) {
    const connections = this.groupConnections.get(groupId);
    if (!connections) return;

    const payload = JSON.stringify({
      type: 'message_updated',
      data: message,
    });

    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    });
  }

  // Broadcast a message deletion to all clients in a group
  broadcastMessageDeletion(groupId: number, messageId: number) {
    const connections = this.groupConnections.get(groupId);
    if (!connections) return;

    const payload = JSON.stringify({
      type: 'message_deleted',
      data: { messageId },
    });

    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    });
  }

  // Broadcast a payment update to all clients in a group
  broadcastPaymentUpdate(groupId: number, paymentData: any) {
    const connections = this.groupConnections.get(groupId);
    if (!connections) return;

    const payload = JSON.stringify({
      type: 'payment_update',
      data: paymentData,
    });

    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    });
  }

  // Broadcast a payout notification to all clients in a group
  broadcastPayoutNotification(groupId: number, payoutData: any) {
    const connections = this.groupConnections.get(groupId);
    if (!connections) return;

    const payload = JSON.stringify({
      type: 'payout_notification',
      data: payoutData,
    });

    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    });
  }

  // Broadcast a cycle completion to all clients in a group
  broadcastCycleComplete(groupId: number, cycleData: any) {
    const connections = this.groupConnections.get(groupId);
    if (!connections) return;

    const payload = JSON.stringify({
      type: 'cycle_complete',
      data: cycleData,
    });

    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    });
  }
}

export let wsServer: MessageWebSocketServer;

export function setupWebSocketServer(server: Server) {
  wsServer = new MessageWebSocketServer(server);
  return wsServer;
}
