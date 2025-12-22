import { NextRequest, NextResponse } from 'next/server';
import { getMultiAgentCoordinator } from '@/lib/services/multi-agent.service';
import { getSessionStore } from '@/lib/services/session-store.service';

/**
 * POST /api/agents/orchestrate
 * Trigger multi-agent processing
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { sessionId, input, agents, voiceMode = false } = body;

        if (!sessionId || !input) {
            return NextResponse.json(
                { error: 'sessionId and input are required' },
                { status: 400 }
            );
        }

        const multiAgent = getMultiAgentCoordinator();

        if (!multiAgent.isAvailable()) {
            return NextResponse.json(
                { error: 'Multi-agent system is not available' },
                { status: 503 }
            );
        }

        // Get session
        const sessionStore = getSessionStore();
        const session = await sessionStore.get(sessionId);

        if (!session) {
            return NextResponse.json(
                { error: 'Session not found' },
                { status: 404 }
            );
        }

        // Orchestrate agents
        const result = await multiAgent.orchestrate({
            input,
            context: session,
            agents,
            voiceMode,
        });

        return NextResponse.json({
            success: true,
            data: {
                response: result.response,
                agentResults: result.agentResults.map(r => ({
                    agentType: r.agentType,
                    confidence: r.confidence,
                    processingTime: r.processingTime,
                    output: r.output,
                })),
                metadata: result.metadata,
            },
        });
    } catch (error) {
        console.error('❌ Multi-agent orchestration failed:', error);
        return NextResponse.json(
            { error: 'Multi-agent orchestration failed', details: String(error) },
            { status: 500 }
        );
    }
}

/**
 * GET /api/agents/status
 * Get agent system status
 */
export async function GET(request: NextRequest) {
    try {
        const multiAgent = getMultiAgentCoordinator();

        return NextResponse.json({
            success: true,
            data: {
                available: multiAgent.isAvailable(),
                activeAgents: multiAgent.getActiveAgents(),
                timestamp: new Date(),
            },
        });
    } catch (error) {
        console.error('❌ Failed to get agent status:', error);
        return NextResponse.json(
            { error: 'Failed to get agent status', details: String(error) },
            { status: 500 }
        );
    }
}
