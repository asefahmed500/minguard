import { NextRequest, NextResponse } from 'next/server';
import { getElevenLabsService } from '@/lib/services/elevenlabs.service';

/**
 * API Route: /api/voice
 * Generates speech from text using ElevenLabs
 */
export async function POST(request: NextRequest) {
    try {
        const { text } = await request.json();

        if (!text) {
            return NextResponse.json({ error: 'Text is required' }, { status: 400 });
        }

        const elevenLabs = getElevenLabsService();
        if (!elevenLabs.isAvailable()) {
            return NextResponse.json(
                { error: 'ElevenLabs is not configured' },
                { status: 503 }
            );
        }

        const audioData = await elevenLabs.generateSpeech(text);
        if (!audioData) {
            return NextResponse.json(
                { error: 'Speech generation failed' },
                { status: 500 }
            );
        }

        // Return the audio data as an MP3
        return new Response(audioData as any, {
            headers: {
                'Content-Type': 'audio/mpeg',
                'Cache-Control': 'public, max-age=3600',
            },
        });
    } catch (error) {
        console.error('API Voice Error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
