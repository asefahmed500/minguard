/**
 * LangChain Chat API Endpoint
 * Processes messages through the MindGuard LangGraph pipeline
 */

import { NextRequest, NextResponse } from 'next/server';
import { runMindGuardPipeline } from '@/lib/langchain';
import { getTelemetryService } from '@/lib/services/telemetry.service';
import { v4 as uuidv4 } from 'uuid';

export interface LangChainChatRequest {
    message: string;
    session_id?: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    face_emotion?: string;
    islamic_mode?: boolean;
}

export interface LangChainChatResponse {
    response: string;
    session_id: string;
    emotion: string;
    risk_level: string;
    agent_path: string[];
    requires_human_intervention: boolean;
    face_emotion_used: boolean;
    timestamp: string;
}

export async function POST(request: NextRequest) {
    const telemetry = getTelemetryService();
    const startTime = Date.now();

    try {
        const body: LangChainChatRequest = await request.json();

        // Validate input
        if (!body.message || typeof body.message !== 'string') {
            return NextResponse.json(
                { error: 'Message is required and must be a string' },
                { status: 400 }
            );
        }

        // Generate or use provided session ID
        const sessionId = body.session_id || uuidv4();

        // Run through LangGraph pipeline
        const result = await runMindGuardPipeline(
            sessionId,
            body.message,
            body.history || [],
            body.face_emotion
        );

        // Log telemetry
        const processingTime = Date.now() - startTime;
        telemetry.log('info', 'LangChain chat processed', {
            sessionId,
            riskLevel: result.risk_level,
            agentPath: result.agent_path,
            processingTimeMs: processingTime,
            faceEmotionProvided: !!body.face_emotion,
        });

        // Track metrics
        telemetry.incrementCounter('langchain.chat.processed', {
            risk_level: result.risk_level,
        });

        if (result.requires_human_intervention) {
            telemetry.incrementCounter('langchain.crisis.detected');
        }

        // Build response
        const response: LangChainChatResponse = {
            response: result.response,
            session_id: sessionId,
            emotion: result.combined_emotion || result.text_emotion,
            risk_level: result.risk_level,
            agent_path: result.agent_path,
            requires_human_intervention: result.requires_human_intervention,
            face_emotion_used: !!body.face_emotion,
            timestamp: new Date().toISOString(),
        };

        return NextResponse.json(response);

    } catch (error) {
        console.error('LangChain chat error:', error);

        telemetry.log('error', 'LangChain chat failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });

        // Return a safe fallback response
        return NextResponse.json({
            response: "I'm here to listen and support you. If you're in crisis, please call 988 (Suicide & Crisis Lifeline) immediately.",
            session_id: uuidv4(),
            emotion: 'unknown',
            risk_level: 'low',
            agent_path: ['error_handler'],
            requires_human_intervention: false,
            face_emotion_used: false,
            timestamp: new Date().toISOString(),
        });
    }
}

export async function GET() {
    return NextResponse.json({
        status: 'ok',
        service: 'langchain-chat',
        features: [
            'risk_classification',
            'emotional_validation',
            'cbt_support',
            'crisis_escalation',
            'face_emotion_integration',
        ],
    });
}
