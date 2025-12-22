import { NextRequest, NextResponse } from 'next/server';
import { getVoiceService } from '@/lib/services/voice.service';
import { getTelemetryService } from '@/lib/services/telemetry.service';

export async function POST(request: NextRequest) {
  const telemetry = getTelemetryService();

  try {
    const { text } = await request.json();

    if (!text) {
      return NextResponse.json(
        { success: false, error: 'Missing text parameter' },
        { status: 400 }
      );
    }

    const voiceService = getVoiceService();

    // VoiceService now always returns audio (real or mock fallback)
    const audioBuffer = await voiceService.textToSpeech(text);

    telemetry.emitMetric('voice.tts.success', 1);

    return new NextResponse(audioBuffer as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length.toString(),
      },
    });
  } catch (error) {
    telemetry.log('error', 'Voice TTS error', {
      error: String(error),
    });

    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}