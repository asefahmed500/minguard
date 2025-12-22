import type { NextApiRequest, NextApiResponse } from 'next';
import type { Server as HTTPServer } from 'http';
import type { Socket as NetSocket } from 'net';
import { Server as SocketIOServer } from 'socket.io';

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
 * Internal API to emit WebSocket events
 * This endpoint is called by other API routes to emit events
 * since Socket.IO server is only accessible in Pages Router context
 */
export default function handler(
    req: NextApiRequest,
    res: NextApiResponseWithSocket
) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const io = res.socket?.server?.io;

    if (!io) {
        console.warn('⚠️ Socket.IO not initialized - call /api/socket/io first');
        return res.status(503).json({ error: 'Socket.IO not initialized' });
    }

    const { event, room, data } = req.body;

    if (!event || !data) {
        return res.status(400).json({ error: 'event and data are required' });
    }

    try {
        const payload = {
            type: event,
            data,
            timestamp: new Date(),
        };

        // Always broadcast to ALL clients to ensure delivery
        io.emit(event, payload);
        console.log(`📡 Broadcast ${event} to all ${io.engine.clientsCount} clients`);

        // Also emit to specific room if provided
        if (room) {
            io.to(room).emit(event, payload);
            console.log(`📡 Also emitted ${event} to room ${room}`);
        }

        res.status(200).json({ success: true, event, room, clientCount: io.engine.clientsCount });
    } catch (error) {
        console.error('❌ Failed to emit event:', error);
        res.status(500).json({ error: 'Failed to emit event' });
    }
}
