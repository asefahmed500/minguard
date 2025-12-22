import { NextRequest, NextResponse } from 'next/server';
import type { SessionResponse } from '@/lib/types';
import { getSessionStore } from '@/lib/services/session-store.service';
import { getChatService } from '@/lib/services/chat.service';
import { getTelemetryService } from '@/lib/services/telemetry.service';
import { getUserFriendlyMessage } from '@/lib/utils/helpers';

export async function POST(request: NextRequest) {
  const telemetry = getTelemetryService();

  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required field: userId',
        },
        { status: 400 }
      );
    }

    // Create new session
    const chatService = getChatService();
    const session = await chatService.startSession(userId);

    return NextResponse.json({
      success: true,
      data: {
        sessionId: session.id,
        userId: session.userId,
        startedAt: session.startedAt,
      },
    });

  } catch (error) {
    telemetry.log('error', 'Session creation error', {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: getUserFriendlyMessage('INTERNAL_ERROR'),
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const telemetry = getTelemetryService();

  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('id');

    if (!sessionId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required parameter: id',
        },
        { status: 400 }
      );
    }

    // Get session
    const sessionStore = getSessionStore();
    const session = await sessionStore.get(sessionId);

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          error: getUserFriendlyMessage('SESSION_NOT_FOUND'),
        },
        { status: 404 }
      );
    }

    // Calculate metrics
    const messageCount = session.messages.length;
    const duration = Date.now() - session.startedAt.getTime();

    const sentimentScores = session.messages
      .filter(m => m.sentiment !== undefined)
      .map(m => m.sentiment!);

    const averageSentiment = sentimentScores.length > 0
      ? sentimentScores.reduce((a, b) => a + b, 0) / sentimentScores.length
      : 0;

    const response: SessionResponse = {
      session,
      metrics: {
        messageCount,
        averageSentiment,
        duration,
      },
    };

    return NextResponse.json(response);

  } catch (error) {
    telemetry.log('error', 'Session retrieval error', {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: getUserFriendlyMessage('INTERNAL_ERROR'),
      },
      { status: 500 }
    );
  }
}
