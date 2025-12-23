'use client';

import { useState, useRef, useCallback } from 'react';

export interface AudioRecorderState {
    isRecording: boolean;
    audioBlob: Blob | null;
    audioUrl: string | null;
    duration: number;
    error: string | null;
}

export interface UseAudioRecorderReturn extends AudioRecorderState {
    startRecording: () => Promise<void>;
    stopRecording: () => Promise<Blob | null>;
    clearRecording: () => void;
}

/**
 * React hook for recording audio from the microphone.
 * Used for voice emotion analysis.
 */
export function useAudioRecorder(): UseAudioRecorderReturn {
    const [state, setState] = useState<AudioRecorderState>({
        isRecording: false,
        audioBlob: null,
        audioUrl: null,
        duration: 0,
        error: null,
    });

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const startTimeRef = useRef<number>(0);
    const streamRef = useRef<MediaStream | null>(null);

    const startRecording = useCallback(async () => {
        try {
            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 16000,
                },
            });

            streamRef.current = stream;
            chunksRef.current = [];
            startTimeRef.current = Date.now();

            // Create MediaRecorder with preferred format
            const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : 'audio/webm';

            const mediaRecorder = new MediaRecorder(stream, { mimeType });
            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunksRef.current.push(event.data);
                }
            };

            mediaRecorder.start(100); // Collect data every 100ms

            setState((prev) => ({
                ...prev,
                isRecording: true,
                error: null,
                audioBlob: null,
                audioUrl: null,
            }));
        } catch (error) {
            console.error('Failed to start recording:', error);
            setState((prev) => ({
                ...prev,
                error: 'Microphone access denied or unavailable',
            }));
        }
    }, []);

    const stopRecording = useCallback(async (): Promise<Blob | null> => {
        return new Promise((resolve) => {
            const mediaRecorder = mediaRecorderRef.current;

            if (!mediaRecorder || mediaRecorder.state === 'inactive') {
                resolve(null);
                return;
            }

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunksRef.current, {
                    type: mediaRecorder.mimeType,
                });

                const url = URL.createObjectURL(blob);
                const duration = (Date.now() - startTimeRef.current) / 1000;

                setState((prev) => ({
                    ...prev,
                    isRecording: false,
                    audioBlob: blob,
                    audioUrl: url,
                    duration,
                }));

                // Stop all tracks
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach((track) => track.stop());
                    streamRef.current = null;
                }

                resolve(blob);
            };

            mediaRecorder.stop();
        });
    }, []);

    const clearRecording = useCallback(() => {
        if (state.audioUrl) {
            URL.revokeObjectURL(state.audioUrl);
        }

        setState({
            isRecording: false,
            audioBlob: null,
            audioUrl: null,
            duration: 0,
            error: null,
        });

        chunksRef.current = [];
    }, [state.audioUrl]);

    return {
        ...state,
        startRecording,
        stopRecording,
        clearRecording,
    };
}
