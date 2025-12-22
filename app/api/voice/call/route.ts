import { NextRequest, NextResponse } from 'next/server';
import { getVoiceCallService } from '@/lib/services/voice-call.service';
import { getWebSocketService } from '@/lib/services/websocket.service';

/**
 * POST /api/voice/call
 * Initiate a new voice call
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { sessionId, userId, trigger = 'manual', priority = 'medium' } = body;

        if (!sessionId || !userId) {
            return NextResponse.json(
                { error: 'sessionId and userId are required' },
                { status: 400 }
            );
        }

        const voiceCallService = getVoiceCallService();

        if (!voiceCallService.isAvailable()) {
            return NextResponse.json(
                { error: 'Voice call service is not available' },
                { status: 503 }
            );
        }

        // Initiate call
        const call = await voiceCallService.initiateCall({
            sessionId,
            userId,
            trigger,
            priority,
        });

        // Notify via WebSocket
        const wsService = getWebSocketService();
        if (wsService.isAvailable()) {
            wsService.emitCallInitiated(call);
        }

        return NextResponse.json({
            success: true,
            data: {
                callId: call.id,
                status: call.status,
                startedAt: call.startedAt,
                trigger: call.trigger,
            },
        });
    } catch (error) {
        console.error('❌ Voice call initiation failed:', error);
        return NextResponse.json(
            { error: 'Failed to initiate voice call', details: String(error) },
            { status: 500 }
        );
    }
}

/**
 * GET /api/voice/call?callId=xxx
 * Get call status
 */
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const callId = searchParams.get('callId');

        if (!callId) {
            // Return all active calls
            const voiceCallService = getVoiceCallService();
            const activeCalls = voiceCallService.getActiveCalls();

            return NextResponse.json({
                success: true,
                data: {
                    activeCalls: activeCalls.map(call => ({
                        id: call.id,
                        sessionId: call.sessionId,
                        userId: call.userId,
                        status: call.status,
                        trigger: call.trigger,
                        startedAt: call.startedAt,
                        duration: call.duration,
                        metadata: call.metadata,
                    })),
                    count: activeCalls.length,
                },
            });
        }

        // Get specific call
        const voiceCallService = getVoiceCallService();
        const call = voiceCallService.getCall(callId);

        if (!call) {
            return NextResponse.json(
                { error: 'Call not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: call,
        });
    } catch (error) {
        console.error('❌ Failed to get call status:', error);
        return NextResponse.json(
            { error: 'Failed to get call status', details: String(error) },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/voice/call?callId=xxx
 * End a call
 */
export async function DELETE(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const callId = searchParams.get('callId');

        if (!callId) {
            return NextResponse.json(
                { error: 'callId is required' },
                { status: 400 }
            );
        }

        const voiceCallService = getVoiceCallService();
        const call = await voiceCallService.endCall(callId);

        // Notify via WebSocket
        const wsService = getWebSocketService();
        if (wsService.isAvailable()) {
            wsService.emitCallEnded(call);
        }

        return NextResponse.json({
            success: true,
            data: {
                callId: call.id,
                status: call.status,
                duration: call.duration,
                endedAt: call.endedAt,
            },
        });
    } catch (error) {
        console.error('❌ Failed to end call:', error);
        return NextResponse.json(
            { error: 'Failed to end call', details: String(error) },
            { status: 500 }
        );
    }
}
