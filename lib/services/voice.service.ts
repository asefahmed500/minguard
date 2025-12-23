import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';

export class VoiceService {
  private client: ElevenLabsClient | null = null;
  private voiceId: string;

  constructor() {
    this.voiceId = process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
    this.initializeElevenLabs();
  }

  private initializeElevenLabs(): void {
    const apiKey = process.env.ELEVENLABS_API_KEY;

    if (!apiKey || apiKey === 'your_api_key_here') {
      console.warn('⚠️  ELEVENLABS_API_KEY not configured - using mock audio');
      return;
    }

    try {
      this.client = new ElevenLabsClient({
        apiKey,
      });
      console.log('✅ ElevenLabs Voice initialized');
    } catch (error) {
      console.error('Failed to initialize ElevenLabs:', error);
    }
  }

  async textToSpeech(text: string): Promise<Buffer> {
    if (!this.client) {
      console.warn('⚠️  ElevenLabs not available, using mock audio');
      return this.getMockAudio();
    }

    try {
      console.log('🎙️ Generating speech for:', text.substring(0, 50) + '...');

      const audio = await this.client.textToSpeech.convert(this.voiceId, {
        text,
        modelId: 'eleven_turbo_v2_5',
        voiceSettings: {
          stability: 0.5,
          similarityBoost: 0.75,
        },
      });

      // Handle both Web ReadableStream and Node stream
      if ((audio as any).getReader) {
        const chunks: Uint8Array[] = [];
        const reader = (audio as any).getReader();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) chunks.push(value);
        }

        const buffer = Buffer.concat(chunks.map(chunk => Buffer.from(chunk)));
        console.log('✅ Speech synthesis successful, buffer size:', buffer.length);
        return buffer;
      } else if ((audio as any)[Symbol.asyncIterator]) {
        // Async iterable (Node Readable)
        const chunks: Buffer[] = [];
        for await (const chunk of (audio as any)) {
          chunks.push(Buffer.from(chunk));
        }
        const buffer = Buffer.concat(chunks);
        console.log('✅ Speech synthesis successful, buffer size:', buffer.length);
        return buffer;
      } else {
        // Direct buffer
        console.log('✅ Speech synthesis successful');
        return Buffer.from(audio as any);
      }
    } catch (error) {
      console.error('❌ Text-to-speech failed:', error);
      console.warn('⚠️  Falling back to mock audio');
      return this.getMockAudio();
    }
  }

  /**
   * Generate a silent/mock MP3 buffer for testing without API costs
   */
  private getMockAudio(): Buffer {
    // Minimal valid MP3 frame (silence)
    const mockMp3Base64 = "SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4LjI5LjEwMAAAAAAAAAAAAAAA//uQZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWgAAAA0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==";
    return Buffer.from(mockMp3Base64, 'base64');
  }

  isAvailable(): boolean {
    // Always return true since we have mock fallback
    return true;
  }
}

let voiceServiceInstance: VoiceService | null = null;

export function getVoiceService(): VoiceService {
  if (!voiceServiceInstance) {
    voiceServiceInstance = new VoiceService();
  }
  return voiceServiceInstance;
}