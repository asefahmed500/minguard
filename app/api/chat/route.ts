import { NextRequest, NextResponse } from 'next/server';
import type { ChatRequest, ChatAPIResponse } from '@/lib/types';
import { getChatService } from '@/lib/services/chat.service';
import { getTelemetryService } from '@/lib/services/telemetry.service';
import { getUserFriendlyMessage } from '@/lib/utils/helpers';

export async function POST(request: NextRequest) {
  const telemetry = getTelemetryService();
  const span = telemetry.startTrace('api.chat.POST');
  const startTime = Date.now();

  try {
    const body: ChatRequest = await request.json();
    const { sessionId, message } = body;

    // Validate input
    if (!sessionId || !message) {
      return NextResponse.json<ChatAPIResponse>(
        {
          success: false,
          error: 'Missing required fields: sessionId and message',
        },
        { status: 400 }
      );
    }

    // Get chat service and send message
    const chatService = getChatService();
    const response = await chatService.sendMessage(sessionId, message);

    // Emit latency metric
    const latency = Date.now() - startTime;
    telemetry.recordHistogram('response.latency', latency, {
      endpoint: 'chat',
    });

    span.finish();

    // Return response
    return NextResponse.json<ChatAPIResponse>({
      success: true,
      data: {
        response: response.message,
        crisisDetected: response.crisisDetected,
        sessionStatus: 'active',
        // @ts-ignore - Extending the response type dynamically
        emotion: response.emotion,
        sentiment: response.sentiment,
        modelUsed: response.modelUsed
      },
    });

  } catch (error) {
    span.finish();

    const errorMessage = error instanceof Error ? error.message : String(error);

    telemetry.log('error', 'Chat API error', {
      error: errorMessage,
    });

    // Determine error code
    let errorCode = 'INTERNAL_ERROR';
    let statusCode = 500;

    if (errorMessage.includes('Session not found')) {
      errorCode = 'SESSION_NOT_FOUND';
      statusCode = 404;
    } else if (errorMessage.includes('Vertex AI')) {
      errorCode = 'VERTEX_AI_UNAVAILABLE';
      statusCode = 503;
    }

    return NextResponse.json<ChatAPIResponse>(
      {
        success: false,
        error: getUserFriendlyMessage(errorCode),
      },
      { status: statusCode }
    );
  }
}
