/**
 * Face Emotion Detection Service
 * Uses face-api.js for real-time emotion detection from webcam
 * Runs entirely client-side for privacy
 */

// Note: This file is designed for client-side use only
// It dynamically imports face-api.js to avoid server-side issues

export type FaceEmotion =
    | 'happy'
    | 'sad'
    | 'angry'
    | 'fearful'
    | 'disgusted'
    | 'surprised'
    | 'neutral';

export interface EmotionDetection {
    emotion: FaceEmotion;
    confidence: number;
    allEmotions: Record<FaceEmotion, number>;
    faceDetected: boolean;
    timestamp: Date;
}

export interface FaceDetectionConfig {
    scoreThreshold: number;
    inputSize: number;
    refreshIntervalMs: number;
}

const DEFAULT_CONFIG: FaceDetectionConfig = {
    scoreThreshold: 0.5,
    inputSize: 320, // Smaller = faster, but SSD MobileNet is robust even at small sizes
    refreshIntervalMs: 500, // 2 FPS for performance
};

// Simulation state
let isSimulationMode = false;
let simulatedEmotion: FaceEmotion = 'neutral';

let faceApiLoaded = false;
let faceapi: typeof import('face-api.js') | null = null;
let modelsLoaded = false;

/**
 * Load face-api.js dynamically (client-side only)
 */
export async function loadFaceApi(): Promise<boolean> {
    if (typeof window === 'undefined') {
        console.warn('Face API can only be loaded in browser');
        return false;
    }

    if (faceApiLoaded && faceapi) {
        return true;
    }

    try {
        // Dynamic import for client-side only
        faceapi = await import('face-api.js');
        faceApiLoaded = true;
        return true;
    } catch (error) {
        console.error('Failed to load face-api.js:', error);
        return false;
    }
}

/**
 * Load face detection models
 */
export async function loadModels(modelPath: string = '/models'): Promise<boolean> {
    if (!faceapi) {
        const loaded = await loadFaceApi();
        if (!loaded) return false;
    }

    if (modelsLoaded) {
        return true;
    }

    try {
        await Promise.all([
            // Revert to TinyFaceDetector as SSD models are missing from public/models
            faceapi!.nets.tinyFaceDetector.loadFromUri(modelPath),
            faceapi!.nets.faceExpressionNet.loadFromUri(modelPath),
        ]);
        modelsLoaded = true;
        console.log('Face detection models loaded (TinyFaceDetector)');
        return true;
    } catch (error) {
        console.error('Failed to load face detection models:', error);
        return false;
    }
}

/**
 * Detect emotions from a video element
 */
export async function detectEmotionFromVideo(
    video: HTMLVideoElement,
    config: Partial<FaceDetectionConfig> = {}
): Promise<EmotionDetection | null> {
    if (!faceapi || !modelsLoaded) {
        console.warn('Face API or models not loaded');
        return null;
    }

    const mergedConfig = { ...DEFAULT_CONFIG, ...config };

    // Check for simulation mode first
    if (isSimulationMode) {
        return {
            emotion: simulatedEmotion,
            confidence: 0.99,
            allEmotions: {
                happy: simulatedEmotion === 'happy' ? 0.99 : 0.01,
                sad: simulatedEmotion === 'sad' ? 0.99 : 0.01,
                angry: simulatedEmotion === 'angry' ? 0.99 : 0.01,
                fearful: simulatedEmotion === 'fearful' ? 0.99 : 0.01,
                disgusted: simulatedEmotion === 'disgusted' ? 0.99 : 0.01,
                surprised: simulatedEmotion === 'surprised' ? 0.99 : 0.01,
                neutral: simulatedEmotion === 'neutral' ? 0.99 : 0.01,
            },
            faceDetected: true,
            timestamp: new Date(),
        };
    }

    try {
        // Use TinyFaceDetector as SSD models are missing
        const detection = await faceapi
            .detectSingleFace(
                video,
                new faceapi.TinyFaceDetectorOptions({
                    scoreThreshold: mergedConfig.scoreThreshold,
                    inputSize: mergedConfig.inputSize,
                })
            )
            .withFaceExpressions();

        if (!detection) {
            return {
                emotion: 'neutral',
                confidence: 0,
                allEmotions: {
                    happy: 0, sad: 0, angry: 0, fearful: 0,
                    disgusted: 0, surprised: 0, neutral: 0,
                },
                faceDetected: false,
                timestamp: new Date(),
            };
        }

        const expressions = detection.expressions;

        // Find the dominant emotion
        const allEmotions: Record<FaceEmotion, number> = {
            happy: expressions.happy || 0,
            sad: expressions.sad || 0,
            angry: expressions.angry || 0,
            fearful: expressions.fearful || 0,
            disgusted: expressions.disgusted || 0,
            surprised: expressions.surprised || 0,
            neutral: expressions.neutral || 0,
        };

        const dominantEmotion = (Object.entries(allEmotions) as [FaceEmotion, number][])
            .reduce((a, b) => a[1] > b[1] ? a : b);

        return {
            emotion: dominantEmotion[0],
            confidence: dominantEmotion[1],
            allEmotions,
            faceDetected: true,
            timestamp: new Date(),
        };
    } catch (error) {
        console.error('Face detection error:', error);
        return null;
    }
}

/**
 * Map face emotion to therapy-relevant description
 */
export function getEmotionDescription(emotion: FaceEmotion): string {
    const descriptions: Record<FaceEmotion, string> = {
        happy: 'You appear to be in a positive mood',
        sad: 'You seem to be feeling down',
        angry: 'You appear frustrated or upset',
        fearful: 'You seem anxious or worried',
        disgusted: 'You appear uncomfortable',
        surprised: 'You seem taken aback',
        neutral: 'Your expression appears calm',
    };
    return descriptions[emotion];
}

/**
 * Get emotion emoji
 */
export function getEmotionEmoji(emotion: FaceEmotion): string {
    const emojis: Record<FaceEmotion, string> = {
        happy: '😊',
        sad: '😢',
        angry: '😠',
        fearful: '😨',
        disgusted: '😖',
        surprised: '😮',
        neutral: '😐',
    };
    return emojis[emotion];
}

/**
 * Emotion to color mapping for UI
 */
export function getEmotionColor(emotion: FaceEmotion): string {
    const colors: Record<FaceEmotion, string> = {
        happy: '#22c55e', // green
        sad: '#3b82f6', // blue
        angry: '#ef4444', // red
        fearful: '#a855f7', // purple
        disgusted: '#eab308', // yellow
        surprised: '#f97316', // orange
        neutral: '#6b7280', // gray
    };
    return colors[emotion];
}

/**
 * Check if face detection is supported
 */
export function isFaceDetectionSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

/**
 * Request camera permissions
 */
export async function requestCameraPermission(): Promise<MediaStream | null> {
    if (!isFaceDetectionSupported()) {
        console.warn('Face detection not supported in this browser');
        return null;
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 320 },
                height: { ideal: 240 },
                facingMode: 'user',
            },
        });
        return stream;
    } catch (error) {
        console.error('Camera permission denied:', error);
        return null;
    }
}

/**
 * Stop camera stream
 */
export function stopCameraStream(stream: MediaStream): void {
    stream.getTracks().forEach(track => track.stop());
}

/**
 * Enable/Disable simulation mode
 */
export function setSimulationMode(enabled: boolean): void {
    isSimulationMode = enabled;
}

/**
 * Set the simulated emotion
 */
export function setSimulatedEmotion(emotion: FaceEmotion): void {
    simulatedEmotion = emotion;
}
