import { Server as SocketIOServer } from 'socket.io';
import type { Server as HTTPServer } from 'http';
import type { VoiceCall, TranscriptSegment, AgentActivity } from './voice-call.service';

/**
 * WebSocket Event Types
 */
export type WSEventType =
    | 'call:initiated'
    | 'call:started'
    | 'call:ended'
    | 'transcript:update'
    | 'agent:activity'
    | 'crisis:detected'
    | 'sentiment:update'
    | 'connection:established';

/**
 * WebSocket Event
 */
export interface WSEvent {
    type: WSEventType;
    data: any;
    timestamp: Date;
}

/**
 * WebSocket Service
 * Manages real-time communication with dashboard clients
 */
export class WebSocketService {
    private io: SocketIOServer | null = null;
    private connectedClients: Set<string> = new Set();

    constructor() {
        // Try to get io from global (set by custom server)
        if (typeof global !== 'undefined' && (global as any).io) {
            this.io = (global as any).io;
            console.log('✅ WebSocketService: Using global.io from custom server');
        }
    }

    /**
     * Initialize WebSocket server
     */
    initialize(httpServer: HTTPServer): void {
        this.io = new SocketIOServer(httpServer, {
            cors: {
                origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
                methods: ['GET', 'POST'],
            },
            path: '/api/ws',
        });

        this.setupEventHandlers();

        console.log('✅ WebSocket service initialized');
    }

    /**
     * Setup event handlers
     */
    private setupEventHandlers(): void {
        if (!this.io) return;

        this.io.on('connection', (socket) => {
            const clientId = socket.id;
            this.connectedClients.add(clientId);

            console.log(`🔌 Client connected: ${clientId}`);
            console.log(`   Total clients: ${this.connectedClients.size}`);

            // Send connection confirmation
            socket.emit('connection:established', {
                clientId,
                timestamp: new Date(),
            });

            // Handle client disconnect
            socket.on('disconnect', () => {
                this.connectedClients.delete(clientId);
                console.log(`🔌 Client disconnected: ${clientId}`);
                console.log(`   Total clients: ${this.connectedClients.size}`);
            });

            // Handle client subscriptions
            socket.on('subscribe:session', (sessionId: string) => {
                socket.join(`session:${sessionId}`);
                console.log(`📡 Client ${clientId} subscribed to session ${sessionId}`);
            });

            socket.on('subscribe:dashboard', () => {
                socket.join('dashboard');
                console.log(`📡 Client ${clientId} subscribed to dashboard`);
            });
        });
    }

    /**
     * Broadcast event to all clients
     */
    broadcast(event: WSEventType, data: any): void {
        if (!this.io) {
            console.warn('⚠️  WebSocket not initialized, cannot broadcast');
            return;
        }

        const wsEvent: WSEvent = {
            type: event,
            data,
            timestamp: new Date(),
        };

        this.io.emit(event, wsEvent);
        console.log(`📡 Broadcast: ${event} to ${this.connectedClients.size} clients`);
    }

    /**
     * Emit event to specific room
     */
    emitToRoom(room: string, event: WSEventType, data: any): void {
        if (this.io) {
            const wsEvent: WSEvent = {
                type: event,
                data,
                timestamp: new Date(),
            };
            this.io.to(room).emit(event, wsEvent);
            console.log(`📡 Emit to room '${room}': ${event}`);
        } else {
            // Fallback to internal emit API
            this.emitViaAPI(room, event, data);
        }
    }

    /**
     * Emit via internal API (for App Router routes)
     */
    private async emitViaAPI(room: string, event: WSEventType, data: any): Promise<void> {
        try {
            const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
            const response = await fetch(`${baseUrl}/api/socket/emit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ event, room, data }),
            });
            if (!response.ok) {
                console.warn(`⚠️ Internal emit API failed: ${response.status}`);
            } else {
                console.log(`📡 Emitted ${event} via internal API to ${room}`);
            }
        } catch (error) {
            console.error('❌ Failed to emit via internal API:', error);
        }
    }

    /**
     * Emit call initiated event
     */
    emitCallInitiated(call: VoiceCall): void {
        this.broadcast('call:initiated', {
            callId: call.id,
            sessionId: call.sessionId,
            userId: call.userId,
            trigger: call.trigger,
            status: call.status,
            startedAt: call.startedAt,
        });

        this.emitToRoom('dashboard', 'call:initiated', call);
    }

    /**
     * Emit call started event
     */
    emitCallStarted(call: VoiceCall): void {
        const data = {
            callId: call.id,
            sessionId: call.sessionId,
            status: call.status,
        };
        this.emitToRoom(`session:${call.sessionId}`, 'call:started', data);
        this.emitToRoom('dashboard', 'call:started', data);
    }

    /**
     * Emit call ended event
     */
    emitCallEnded(call: VoiceCall): void {
        this.broadcast('call:ended', {
            callId: call.id,
            status: call.status,
            duration: call.duration,
            endedAt: call.endedAt,
            metadata: call.metadata,
        });

        this.emitToRoom(`call:${call.id}`, 'call:ended', call);
        this.emitToRoom('dashboard', 'call:ended', call);
    }

    /**
     * Emit transcript update
     */
    emitTranscriptUpdate(callId: string, segment: TranscriptSegment): void {
        this.emitToRoom(`call:${callId}`, 'transcript:update', {
            callId,
            segment,
        });

        this.emitToRoom('dashboard', 'transcript:update', {
            callId,
            segment,
        });
    }

    /**
     * Emit agent activity
     */
    emitAgentActivity(callId: string, activity: AgentActivity): void {
        this.emitToRoom(`call:${callId}`, 'agent:activity', {
            callId,
            activity,
        });

        this.emitToRoom('dashboard', 'agent:activity', {
            callId,
            activity,
        });
    }

    /**
     * Emit crisis detected
     */
    emitCrisisDetected(callId: string, sessionId: string, data: any): void {
        const payload = {
            callId,
            sessionId,
            ...data,
            priority: 'critical',
        };
        this.emitToRoom(`session:${sessionId}`, 'crisis:detected', payload);
        this.emitToRoom('dashboard', 'crisis:detected', payload);
    }

    /**
     * Emit sentiment update
     */
    emitSentimentUpdate(callId: string, sessionId: string, sentimentScore: number): void {
        const payload = {
            callId,
            sessionId,
            sentimentScore,
            timestamp: new Date(),
        };

        // Emit to session room (where clients subscribe)
        this.emitToRoom(`session:${sessionId}`, 'sentiment:update', payload);
        this.emitToRoom('dashboard', 'sentiment:update', payload);
    }

    /**
     * Get connected clients count
     */
    getConnectedClientsCount(): number {
        return this.connectedClients.size;
    }

    /**
     * Check if service is available
     * Always returns true since we have HTTP fallback for event emission
     */
    isAvailable(): boolean {
        return true;
    }
}

// Singleton instance using globalThis for Next.js dev mode persistence
const globalForWS = globalThis as unknown as {
    websocketInstance: WebSocketService | undefined;
};

export function getWebSocketService(): WebSocketService {
    if (!globalForWS.websocketInstance) {
        globalForWS.websocketInstance = new WebSocketService();
    }
    return globalForWS.websocketInstance;
}
