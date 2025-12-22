import type { NextApiRequest, NextApiResponse } from 'next';
import type { Server as HTTPServer } from 'http';
import type { Socket as NetSocket } from 'net';
import { Server as SocketIOServer } from 'socket.io';
import { getWebSocketService } from '@/lib/services/websocket.service';

interface SocketServer extends HTTPServer {
    io?: SocketIOServer;
}

interface SocketWithIO extends NetSocket {
    server: SocketServer;
}

interface NextApiResponseWithSocket extends NextApiResponse {
    socket: SocketWithIO;
}

/**
 * Socket.IO initialization endpoint
 * This endpoint must be called to initialize the WebSocket server
 * before any real-time events can be emitted
 */
export default function handler(
    req: NextApiRequest,
    res: NextApiResponseWithSocket
) {
    if (!res.socket?.server?.io) {
        console.log('🔌 Initializing Socket.IO server...');

        const io = new SocketIOServer(res.socket.server as any, {
            path: '/api/ws',
            addTrailingSlash: false,
            cors: {
                origin: '*',
                methods: ['GET', 'POST'],
            },
        });

        // Store on server for persistence
        res.socket.server.io = io;

        // Initialize WebSocket service with the server
        const wsService = getWebSocketService();

        // Setup event handlers
        io.on('connection', (socket) => {
            const clientId = socket.id;
            console.log(`🔌 Client connected: ${clientId}`);

            socket.emit('connection:established', {
                clientId,
                timestamp: new Date(),
            });

            socket.on('subscribe:session', (sessionId: string) => {
                socket.join(`session:${sessionId}`);
                console.log(`📡 Client ${clientId} subscribed to session:${sessionId}`);
            });

            socket.on('subscribe:dashboard', () => {
                socket.join('dashboard');
                console.log(`📡 Client ${clientId} subscribed to dashboard`);
            });

            socket.on('disconnect', () => {
                console.log(`🔌 Client disconnected: ${clientId}`);
            });
        });

        // Store io instance in WebSocketService for emissions
        (wsService as any).io = io;

        // Also store in globalThis for cross-context access
        (globalThis as any).socketIO = io;

        console.log('✅ Socket.IO server initialized');
    } else {
        console.log('🔌 Socket.IO already initialized');
    }

    res.end();
}
