import { NextRequest, NextResponse } from 'next/server';

const EMOTION_SERVICE_URL = process.env.EMOTION_SERVICE_URL || 'http://localhost:8000';

/**
 * Proxy endpoint for the Python emotion detection service.
 * Falls back to a neutral response if the service is unavailable.
 */
export async function POST(request: NextRequest) {
    try {
        const contentType = request.headers.get('content-type') || '';

        // Determine the analysis type from the URL
        const url = new URL(request.url);
        const analysisType = url.searchParams.get('type') || 'face';

        let targetEndpoint = `${EMOTION_SERVICE_URL}/analyze/${analysisType}`;

        // Forward the request to Python service
        const response = await fetch(targetEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': contentType,
            },
            body: await request.arrayBuffer(),
        });

        if (!response.ok) {
            throw new Error(`Service returned ${response.status}`);
        }

        const data = await response.json();
        return NextResponse.json(data);

    } catch (error) {
        console.warn('⚠️ Emotion service unavailable, using fallback:', error);

        // Return fallback response
        return NextResponse.json({
            emotion: 'neutral',
            confidence: 0.0,
            fallback: true,
            error: 'Python emotion service unavailable. Using client-side detection.',
        });
    }
}

/**
 * Health check for the emotion service.
 */
export async function GET() {
    try {
        const response = await fetch(`${EMOTION_SERVICE_URL}/health`, {
            method: 'GET',
        });

        if (!response.ok) {
            throw new Error(`Service returned ${response.status}`);
        }

        const data = await response.json();
        return NextResponse.json({
            status: 'connected',
            service: data,
        });

    } catch (error) {
        return NextResponse.json({
            status: 'disconnected',
            fallback_available: true,
            error: 'Python emotion service not reachable',
        });
    }
}
