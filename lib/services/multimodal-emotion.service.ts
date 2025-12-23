/**
 * Multimodal Emotion Service
 * Client-side service for calling the Python emotion detection API
 * with automatic fallback to face-api.js
 */

export interface EmotionResult {
    emotion: string;
    confidence: number;
    allEmotions?: Record<string, number>;
    faceDetected?: boolean;
    fallback?: boolean;
    error?: string;
}

export interface FaceRegion {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface MultiFaceResult {
    faces: Array<{
        face_id: number;
        emotion: string;
        confidence: number;
        allEmotions?: Record<string, number>;
        region?: FaceRegion;
    }>;
    face_count: number;
    face_detected: boolean;
    primary_emotion: string;
    fallback?: boolean;
    error?: string;
}

export interface VoiceEmotionResult extends EmotionResult {
    audioFeatures?: {
        rmsEnergy?: number;
        pitchMean?: number;
        tempo?: number;
        brightness?: number;
        durationSeconds?: number;
    };
    method?: string;
}

export interface MultimodalResult {
    face?: EmotionResult;
    voice?: VoiceEmotionResult;
    fused?: EmotionResult & { source?: string };
}

const API_BASE = '/api/emotion';

/**
 * Analyze face emotion from an image frame.
 * Returns multiple faces if detect_all is true.
 */
export async function analyzeFaceEmotion(imageData: string | Blob, detectAll: boolean = true): Promise<MultiFaceResult> {
    try {
        let body: FormData | string;
        let contentType: string;

        if (typeof imageData === 'string') {
            // Base64 image
            body = JSON.stringify({ image_base64: imageData, detect_all: detectAll });
            contentType = 'application/json';
        } else {
            // Blob
            const formData = new FormData();
            formData.append('file', imageData, 'frame.jpg');
            body = formData;
            contentType = ''; // Let browser set it
        }

        const response = await fetch(`${API_BASE}?type=face`, {
            method: 'POST',
            headers: contentType ? { 'Content-Type': contentType } : {},
            body,
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.warn('Face emotion API failed, using fallback:', error);
        return {
            faces: [],
            face_count: 0,
            face_detected: false,
            primary_emotion: 'neutral',
            fallback: true,
            error: String(error),
        };
    }
}

/**
 * Analyze voice emotion from audio data.
 */
export async function analyzeVoiceEmotion(audioBlob: Blob): Promise<VoiceEmotionResult> {
    try {
        const formData = new FormData();
        formData.append('file', audioBlob, 'recording.webm');

        const response = await fetch(`${API_BASE}?type=voice`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.warn('Voice emotion API failed:', error);
        return {
            emotion: 'neutral',
            confidence: 0,
            fallback: true,
            error: String(error),
        };
    }
}

/**
 * Analyze both face and voice for fused emotion detection.
 */
export async function analyzeMultimodal(
    faceImage?: string | Blob,
    audioBlob?: Blob
): Promise<MultimodalResult> {
    try {
        const formData = new FormData();

        if (faceImage) {
            if (typeof faceImage === 'string') {
                formData.append('face_base64', faceImage);
            } else {
                formData.append('face_image', faceImage, 'frame.jpg');
            }
        }

        if (audioBlob) {
            formData.append('voice_audio', audioBlob, 'recording.webm');
        }

        const response = await fetch(`${API_BASE}?type=multimodal`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.warn('Multimodal emotion API failed:', error);
        return {
            fused: {
                emotion: 'neutral',
                confidence: 0,
                fallback: true,
                error: String(error),
            },
        };
    }
}

/**
 * Check if the emotion service is available.
 */
export async function checkEmotionServiceHealth(): Promise<boolean> {
    try {
        const response = await fetch(API_BASE, { method: 'GET' });
        const data = await response.json();
        return data.status === 'connected';
    } catch {
        return false;
    }
}
