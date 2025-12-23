'use client';

/**
 * Voice Emotion Recorder Component
 * Provides a button to record voice and analyze emotion.
 */

import { useState, useCallback, useEffect } from 'react';
import { Mic, MicOff, Loader2, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAudioRecorder } from '@/lib/hooks/use-audio-recorder';
import { analyzeVoiceEmotion, type VoiceEmotionResult } from '@/lib/services/multimodal-emotion.service';

interface VoiceEmotionRecorderProps {
    onEmotionDetected?: (result: VoiceEmotionResult) => void;
    compact?: boolean;
    autoAnalyze?: boolean;
    maxDuration?: number; // Max recording duration in seconds
}

export function VoiceEmotionRecorder({
    onEmotionDetected,
    compact = true,
    autoAnalyze = true,
    maxDuration = 10,
}: VoiceEmotionRecorderProps) {
    const {
        isRecording,
        audioBlob,
        duration,
        startRecording,
        stopRecording,
        clearRecording,
        error: recorderError,
    } = useAudioRecorder();

    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [lastResult, setLastResult] = useState<VoiceEmotionResult | null>(null);

    // Auto-stop after max duration
    useEffect(() => {
        if (isRecording && duration >= maxDuration) {
            handleStopRecording();
        }
    }, [isRecording, duration, maxDuration]);

    // Auto-analyze when recording stops
    useEffect(() => {
        if (audioBlob && autoAnalyze) {
            analyzeRecording(audioBlob);
        }
    }, [audioBlob, autoAnalyze]);

    const handleStartRecording = useCallback(async () => {
        clearRecording();
        setLastResult(null);
        await startRecording();
    }, [startRecording, clearRecording]);

    const handleStopRecording = useCallback(async () => {
        await stopRecording();
    }, [stopRecording]);

    const analyzeRecording = async (blob: Blob) => {
        setIsAnalyzing(true);
        try {
            const result = await analyzeVoiceEmotion(blob);
            setLastResult(result);
            if (onEmotionDetected) {
                onEmotionDetected(result);
            }
        } catch (error) {
            console.error('Voice analysis failed:', error);
            setLastResult({
                emotion: 'neutral',
                confidence: 0,
                fallback: true,
                error: String(error),
            });
        } finally {
            setIsAnalyzing(false);
        }
    };

    const toggleRecording = useCallback(() => {
        if (isRecording) {
            handleStopRecording();
        } else {
            handleStartRecording();
        }
    }, [isRecording, handleStartRecording, handleStopRecording]);

    if (compact) {
        return (
            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    variant={isRecording ? 'destructive' : 'outline'}
                    onClick={toggleRecording}
                    disabled={isAnalyzing}
                    className="flex items-center gap-2"
                >
                    {isAnalyzing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isRecording ? (
                        <>
                            <MicOff className="h-4 w-4" />
                            <span className="text-xs">{duration.toFixed(1)}s</span>
                        </>
                    ) : (
                        <Mic className="h-4 w-4" />
                    )}
                </Button>

                {lastResult && lastResult.emotion !== 'neutral' && (
                    <div className="flex items-center gap-1 px-2 py-1 rounded-full text-sm bg-purple-50 text-purple-700 border border-purple-100">
                        <Volume2 className="h-3 w-3" />
                        <span className="capitalize">{lastResult.emotion}</span>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="rounded-lg border border-gray-200 p-4 bg-white">
            <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium flex items-center gap-2">
                    <Mic className="h-5 w-5" />
                    Voice Emotion Analysis
                </h3>

                <Button
                    size="sm"
                    variant={isRecording ? 'destructive' : 'default'}
                    onClick={toggleRecording}
                    disabled={isAnalyzing}
                >
                    {isAnalyzing ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Analyzing...
                        </>
                    ) : isRecording ? (
                        <>
                            <MicOff className="h-4 w-4 mr-2" />
                            Stop ({duration.toFixed(1)}s)
                        </>
                    ) : (
                        <>
                            <Mic className="h-4 w-4 mr-2" />
                            Record Voice
                        </>
                    )}
                </Button>
            </div>

            {recorderError && (
                <div className="text-red-500 text-sm mb-3">{recorderError}</div>
            )}

            {isRecording && (
                <div className="flex items-center gap-2 mb-3 p-3 bg-red-50 rounded-lg border border-red-100">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-red-700 font-medium">Recording...</span>
                    <span className="text-red-500 text-sm ml-auto">
                        {duration.toFixed(1)}s / {maxDuration}s
                    </span>
                </div>
            )}

            {lastResult && (
                <div className="p-3 bg-purple-50 rounded-lg border border-purple-100">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-purple-700 font-medium capitalize flex items-center gap-2">
                            <Volume2 className="h-4 w-4" />
                            {lastResult.emotion}
                        </span>
                        <span className="text-purple-500 text-sm">
                            {(lastResult.confidence * 100).toFixed(0)}% confidence
                        </span>
                    </div>

                    {lastResult.audioFeatures && (
                        <div className="text-xs text-purple-600 grid grid-cols-3 gap-2 mt-2">
                            <div>Energy: {lastResult.audioFeatures.rmsEnergy?.toFixed(3)}</div>
                            <div>Pitch: {lastResult.audioFeatures.pitchMean?.toFixed(0)} Hz</div>
                            <div>Tempo: {lastResult.audioFeatures.tempo?.toFixed(0)} BPM</div>
                        </div>
                    )}
                </div>
            )}

            <div className="mt-3 text-xs text-gray-400">
                🎙️ Speak naturally for {maxDuration} seconds to analyze voice emotion
            </div>
        </div>
    );
}

export default VoiceEmotionRecorder;
