'use client';

/**
 * Face Emotion Detector Component
 * Real-time webcam-based emotion detection with minimal UI
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
    loadFaceApi,
    loadModels,
    detectEmotionFromVideo,
    requestCameraPermission,
    stopCameraStream,
    getEmotionEmoji,
    getEmotionColor,
    getEmotionDescription,
    isFaceDetectionSupported,
    setSimulationMode,
    setSimulatedEmotion,
    type FaceEmotion,
    type EmotionDetection,
} from '@/lib/services/face-emotion.service';
import { Camera, CameraOff, Loader2, Beaker, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FaceEmotionDetectorProps {
    onEmotionDetected?: (emotion: FaceEmotion, confidence: number) => void;
    compact?: boolean;
    autoStart?: boolean;
    showPreview?: boolean;
}

export function FaceEmotionDetector({
    onEmotionDetected,
    compact = false,
    autoStart = false,
    showPreview = false
}: FaceEmotionDetectorProps) {
    const [isActive, setIsActive] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [detection, setDetection] = useState<EmotionDetection | null>(null);
    const [modelsReady, setModelsReady] = useState(false);

    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const lastDetectionTimeRef = useRef<number>(Date.now());
    const recoveryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Simulation state
    const [isSimulating, setIsSimulating] = useState(false);
    const [simEmotion, setSimEmotion] = useState<FaceEmotion>('neutral');

    // Handle Simulation Toggle
    useEffect(() => {
        setSimulationMode(isSimulating);
        if (isSimulating) {
            setSimulatedEmotion(simEmotion);
            if (!isActive) startCamera(); // "Start" the camera (simulation)
        }
    }, [isSimulating, simEmotion, isActive]);

    // Check support
    const isSupported = typeof window !== 'undefined' && isFaceDetectionSupported();

    // Load models on mount
    useEffect(() => {
        async function initModels() {
            const apiLoaded = await loadFaceApi();
            if (apiLoaded) {
                const modelsLoaded = await loadModels('/models');
                setModelsReady(modelsLoaded);

                if (autoStart && modelsLoaded) {
                    startCamera();
                }
            }
        }

        if (isSupported) {
            initModels();
        }

        return () => {
            stopCamera();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Start camera
    const startCamera = useCallback(async () => {
        // Validation: If NOT simulating, require models
        if (!isSimulating && !modelsReady) {
            setError('Models not loaded yet');
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const stream = await requestCameraPermission();

            if (!stream) {
                setError('Camera permission denied');
                setIsLoading(false);
                return;
            }

            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
            }

            setIsActive(true);
            setIsLoading(false);

            // Start detection loop with robustness check
            intervalRef.current = setInterval(async () => {
                if (videoRef.current && videoRef.current.readyState === 4 || isSimulating) {
                    const result = await detectEmotionFromVideo(videoRef.current as HTMLVideoElement); // Type cast for sim

                    if (result) {
                        setDetection(result);

                        if (result.faceDetected) {
                            lastDetectionTimeRef.current = Date.now();
                            if (onEmotionDetected) {
                                onEmotionDetected(result.emotion, result.confidence);
                            }
                        }
                    }
                }

                // Robustness: Check for stalled tracking
                if (isActive && !isSimulating && (Date.now() - lastDetectionTimeRef.current > 5000)) {
                    // Tracking lost for 5s
                    // Could trigger auto-recovery here
                }
            }, 500); // 2 FPS for performance

        } catch (err) {
            console.error('Camera start error:', err);
            setError('Failed to start camera');
            setIsLoading(false);
        }
    }, [modelsReady, onEmotionDetected]);

    // Stop camera
    const stopCamera = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }

        if (streamRef.current) {
            stopCameraStream(streamRef.current);
            streamRef.current = null;
        }

        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }

        setIsActive(false);
        setDetection(null);
    }, []);

    // Toggle camera
    const toggleCamera = useCallback(() => {
        if (isActive) {
            stopCamera();
        } else {
            startCamera();
        }
    }, [isActive, startCamera, stopCamera]);

    if (!isSupported) {
        return (
            <div className="text-sm text-gray-500 flex items-center gap-2">
                <CameraOff className="h-4 w-4" />
                <span>Face detection not supported in this browser</span>
            </div>
        );
    }

    if (compact) {
        return (
            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    variant={isActive ? "destructive" : "outline"}
                    onClick={toggleCamera}
                    disabled={isLoading || !modelsReady}
                    className="flex items-center gap-2"
                >
                    {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isActive ? (
                        <CameraOff className="h-4 w-4" />
                    ) : (
                        <Camera className="h-4 w-4" />
                    )}
                    {isActive ? 'Stop' : 'Face'}
                </Button>

                {isActive && detection?.faceDetected && (
                    <div
                        className="flex items-center gap-1 px-2 py-1 rounded-full text-sm"
                        style={{
                            backgroundColor: `${getEmotionColor(detection.emotion)}20`,
                            color: getEmotionColor(detection.emotion)
                        }}
                    >
                        <span>{getEmotionEmoji(detection.emotion)}</span>
                        <span className="capitalize">{detection.emotion}</span>
                    </div>
                )}

                {/* Hidden/Visible video for detection */}
                <video
                    ref={videoRef}
                    className={showPreview ? "w-24 h-24 rounded-lg object-cover border border-red-200 shadow-sm" : "hidden"}
                    width={showPreview ? 96 : 320}
                    height={showPreview ? 96 : 240}
                    muted
                    playsInline
                />
            </div>
        );
    }

    return (
        <div className="rounded-lg border border-gray-200 p-4 bg-white">
            <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium flex items-center gap-2">
                    <Camera className="h-5 w-5" />
                    Face Emotion Detection
                </h3>

                <div className="flex gap-2">
                    {/* Simulation Toggle (Dev Tool) */}
                    <Button
                        size="icon"
                        variant={isSimulating ? "default" : "ghost"}
                        onClick={() => setIsSimulating(!isSimulating)}
                        title="Toggle Simulation Mode"
                        className="h-8 w-8"
                    >
                        <Beaker className="h-4 w-4" />
                    </Button>

                    <Button
                        size="sm"
                        variant={isActive ? "destructive" : "default"}
                        onClick={toggleCamera}
                        disabled={isLoading || (!modelsReady && !isSimulating)}
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                Loading...
                            </>
                        ) : isActive ? (
                            <>
                                <CameraOff className="h-4 w-4 mr-2" />
                                Stop Camera
                            </>
                        ) : (
                            <>
                                <Camera className="h-4 w-4 mr-2" />
                                Start Camera
                            </>
                        )}
                    </Button>
                </div>
            </div>

            {/* Simulation Controls */}
            {isSimulating && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-100 rounded-lg animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center gap-2 mb-2 text-blue-700 font-semibold text-xs uppercase tracking-wide">
                        <Beaker className="h-3 w-3" /> Simulation Mode Active
                    </div>
                    <div className="flex gap-2 flex-wrap">
                        {(['neutral', 'happy', 'sad', 'anxious', 'angry'] as FaceEmotion[]).map((emo) => (
                            <Button
                                key={emo}
                                size="sm"
                                variant={simEmotion === emo ? "default" : "outline"}
                                onClick={() => setSimEmotion(emo)}
                                className={`text-xs h-7 ${simEmotion === emo ? 'bg-blue-600 hover:bg-blue-700' : 'bg-white'}`}
                            >
                                {emo}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            {error && (
                <div className="text-red-500 text-sm mb-3">
                    {error}
                </div>
            )}

            {!modelsReady && !error && !isSimulating && (
                <div className="text-gray-500 text-sm flex items-center gap-2 mb-3">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading face detection models...
                </div>
            )}

            <div className="relative">
                <video
                    ref={videoRef}
                    className={`w-full max-w-sm rounded-lg bg-gray-100 ${isActive ? '' : 'hidden'}`}
                    width={320}
                    height={240}
                    muted
                    playsInline
                />

                {isActive && (
                    <div className="absolute bottom-2 left-2 right-2">
                        {detection?.faceDetected ? (
                            <div
                                className="flex items-center justify-between px-3 py-2 rounded-lg backdrop-blur-sm transition-all duration-300"
                                style={{
                                    backgroundColor: `${getEmotionColor(detection.emotion)}90`
                                }}
                            >
                                <div className="flex items-center gap-2 text-white">
                                    <span className="text-2xl">{getEmotionEmoji(detection.emotion)}</span>
                                    <div>
                                        <div className="font-medium capitalize">{detection.emotion}</div>
                                        <div className="text-xs opacity-80 flex items-center gap-1">
                                            {(detection.confidence * 100).toFixed(0)}% confidence
                                            {detection.confidence > 0.8 && <span className="text-green-200">● High Accuracy</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="px-3 py-2 rounded-lg bg-gray-800/70 text-white text-sm text-center flex items-center justify-center gap-2">
                                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                                <span>Looking for face...</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Tracking Lost Warning */}
                {isActive && !isSimulating && !detection?.faceDetected && (
                    <div className="absolute top-2 right-2">
                        <div className="flex items-center gap-1 px-2 py-1 bg-red-500/80 text-white text-[10px] uppercase font-bold rounded-full animate-pulse">
                            <RefreshCw className="h-3 w-3 animate-spin" /> Tracking Lost
                        </div>
                    </div>
                )}

                {!isActive && modelsReady && (
                    <div className="h-48 flex items-center justify-center text-gray-400 border-2 border-dashed rounded-lg bg-gray-50">
                        <div className="text-center">
                            <Camera className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">Click &quot;Start Camera&quot; to enable face detection</p>
                            <p className="text-xs text-gray-300 mt-1">Privacy First: No video leaves your device</p>
                        </div>
                    </div>
                )}
            </div>

            {isActive && detection?.faceDetected && (
                <div className="mt-3 text-sm text-gray-600 flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${detection.confidence > 0.7 ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                    {getEmotionDescription(detection.emotion)}
                </div>
            )}

            {/* Debug Info for Pro Mode */}
            {isActive && (
                <div className="mt-2 pt-2 border-t border-gray-100 text-[10px] font-mono text-gray-400 flex justify-between">
                    <span>Model: TinyFaceDetector (Optimized)</span>
                    <span>FPS: ~2.0</span>
                </div>
            )}

            <div className="mt-3 text-xs text-gray-400 flex items-center gap-1">
                🔒 Face detection runs entirely in your browser - no video is sent to servers
            </div>
        </div>
    );
}

export default FaceEmotionDetector;
