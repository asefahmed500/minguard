import { NextRequest, NextResponse } from 'next/server';
import { getVoiceCallService } from '@/lib/services/voice-call.service';
import { getWebSocketService } from '@/lib/services/websocket.service';

/**
 * POST /api/voice/process
 * Process voice or text input during a call
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { callId, text, audioData } = body;

        if (!callId) {
            return NextResponse.json(
                { error: 'callId is required' },
                { status: 400 }
            );
        }

        if (!text && !audioData) {
            return NextResponse.json(
                { error: 'Either text or audioData is required' },
                { status: 400 }
            );
        }

        const voiceCallService = getVoiceCallService();
        const wsService = getWebSocketService();

        let result;

        if (audioData) {
            // Process audio input
            const buffer = Buffer.from(audioData, 'base64');
            result = await voiceCallService.processVoiceInput(callId, buffer);
        } else {
            // Process text input
            result = await voiceCallService.processTextInput(callId, text);
        }

        // Get updated call
        const call = voiceCallService.getCall(callId);

        // Redundant emits removed. VoiceCallService handles these via emitCallEvent.


        // Return response with audio
        return NextResponse.json({
            success: true,
            data: {
                transcript: audioData ? (result as any).transcript : text,
                response: result.response,
                audioResponse: result.audioResponse ? result.audioResponse.toString('base64') : null,
                metadata: call?.metadata,
            },
        });
    } catch (error) {
        console.error('❌ Voice processing failed:', error);
        return NextResponse.json(
            {
                error: 'Voice processing failed',
                details: error instanceof Error ? error.message : String(error),
                stack: error instanceof Error ? error.stack : undefined
            },
            { status: 500 }
        );
    }
}
