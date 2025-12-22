import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

/**
 * ElevenLabs Service - Handles text-to-speech synthesis
 * Uses the official ElevenLabs Node.js SDK
 */
export class ElevenLabsService {
    private client: ElevenLabsClient | null = null;
    private voiceId: string;

    constructor() {
        this.voiceId = process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM"; // Default: Rachel
        const apiKey = process.env.ELEVENLABS_API_KEY;

        if (apiKey && apiKey !== 'your_api_key_here') {
            this.client = new ElevenLabsClient({ apiKey });
        }
    }

    /**
     * Convert text to speech
     * @param text - The text to convert
     * @returns A Promise that resolves to a Buffer or Readable stream, or null
     */
    async generateSpeech(text: string): Promise<Buffer | null> {
        if (!this.client) {
            console.warn('⚠️  ElevenLabs API key not configured. Using mock audio.');
            return this.getMockAudio();
        }

        try {
            console.log('🎙️ Generating speech for text:', text.substring(0, 50) + '...');

            const response = await this.client.textToSpeech.convert(this.voiceId, {
                text,
                modelId: "eleven_multilingual_v2",
                outputFormat: "mp3_44100_128",
            });

            // Handle both Node streams and Web streams
            let audioBuffer: Buffer;

            if ((response as any).getReader) {
                // Web ReadableStream
                const reader = (response as any).getReader();
                const chunks: Uint8Array[] = [];
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    chunks.push(value);
                }
                audioBuffer = Buffer.concat(chunks.map(c => Buffer.from(c)));
            } else if ((response as any)[Symbol.asyncIterator]) {
                // Async iterable (Node Readable)
                const chunks: Buffer[] = [];
                for await (const chunk of (response as any)) {
                    chunks.push(Buffer.from(chunk));
                }
                audioBuffer = Buffer.concat(chunks);
            } else {
                // Fallback for direct data
                audioBuffer = Buffer.from(response as any);
            }

            console.log('✅ Speech synthesis successful, buffer size:', audioBuffer.length);
            return audioBuffer;
        } catch (error) {
            console.error('❌ ElevenLabs Synthesis Error:', error);
            if (error instanceof Error) {
                console.error('   Error message:', error.message);
                if (error.message.includes('401') || error.message.includes('activity')) {
                    console.warn('   💡 Tip: This might be due to ElevenLabs tier restrictions or suspicious activity detection.');
                }
            }
            console.warn('⚠️  Falling back to mock audio due to error.');
            return this.getMockAudio();
        }
    }

    /**
     * Generate a silent/mock MP3 buffer for testing without API costs
     */
    private getMockAudio(): Buffer {
        // Minimal valid MP3 frame (silence)
        // This allows the frontend to receive "audio" and play it (silently) without crashing
        const mockMp3Base64 = "SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4LjI5LjEwMAAAAAAAAAAAAAAA//uQZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWgAAAA0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==";
        return Buffer.from(mockMp3Base64, 'base64');
    }

    /**
     * Check if the service is available
     */
    isAvailable(): boolean {
        return this.client !== null;
    }
}

// Singleton instance
let elevenLabsInstance: ElevenLabsService | null = null;

export function getElevenLabsService(): ElevenLabsService {
    if (!elevenLabsInstance) {
        elevenLabsInstance = new ElevenLabsService();
    }
    return elevenLabsInstance;
}
