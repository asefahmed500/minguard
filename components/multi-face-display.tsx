'use client';

/**
 * Multi-Face Emotion Display Component
 * Shows emotion data for multiple detected faces in a group setting.
 */

import { Users, User } from 'lucide-react';
import { type MultiFaceResult } from '@/lib/services/multimodal-emotion.service';

const EMOTION_COLORS: Record<string, string> = {
    happy: '#22c55e',
    sad: '#3b82f6',
    angry: '#ef4444',
    fearful: '#f59e0b',
    surprised: '#8b5cf6',
    disgusted: '#84cc16',
    neutral: '#6b7280',
};

const EMOTION_EMOJI: Record<string, string> = {
    happy: '😊',
    sad: '😢',
    angry: '😠',
    fearful: '😰',
    surprised: '😮',
    disgusted: '🤢',
    neutral: '😐',
};

interface MultiFaceDisplayProps {
    result: MultiFaceResult | null;
    compact?: boolean;
}

export function MultiFaceDisplay({ result, compact = false }: MultiFaceDisplayProps) {
    if (!result || !result.face_detected || result.faces.length === 0) {
        return null;
    }

    const { faces, face_count } = result;

    // Calculate group mood summary
    const emotionCounts: Record<string, number> = {};
    faces.forEach((face) => {
        emotionCounts[face.emotion] = (emotionCounts[face.emotion] || 0) + 1;
    });
    const dominantGroupEmotion = Object.entries(emotionCounts).reduce(
        (a, b) => (b[1] > a[1] ? b : a),
        ['neutral', 0]
    )[0];

    if (compact) {
        return (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-50 rounded-full border border-purple-100">
                <Users className="h-3.5 w-3.5 text-purple-600" />
                <span className="text-xs font-medium text-purple-700">
                    {face_count} face{face_count > 1 ? 's' : ''}
                </span>
                <div className="flex -space-x-1">
                    {faces.slice(0, 5).map((face) => (
                        <span
                            key={face.face_id}
                            className="text-sm"
                            title={`Face ${face.face_id}: ${face.emotion} (${(face.confidence * 100).toFixed(0)}%)`}
                        >
                            {EMOTION_EMOJI[face.emotion] || '😐'}
                        </span>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-lg border border-purple-200 bg-purple-50/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="font-medium flex items-center gap-2 text-purple-800">
                    <Users className="h-5 w-5" />
                    Group Emotion Analysis
                </h3>
                <span className="text-sm text-purple-600">
                    {face_count} participant{face_count > 1 ? 's' : ''} detected
                </span>
            </div>

            {/* Group summary */}
            <div
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-white"
                style={{ backgroundColor: EMOTION_COLORS[dominantGroupEmotion] || '#6b7280' }}
            >
                <span className="text-2xl">{EMOTION_EMOJI[dominantGroupEmotion]}</span>
                <div>
                    <div className="font-medium capitalize">
                        Group Mood: {dominantGroupEmotion}
                    </div>
                    <div className="text-xs opacity-80">
                        {emotionCounts[dominantGroupEmotion]} of {face_count} showing this emotion
                    </div>
                </div>
            </div>

            {/* Individual faces */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {faces.map((face) => (
                    <div
                        key={face.face_id}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-purple-100"
                    >
                        <span className="text-lg">{EMOTION_EMOJI[face.emotion] || '😐'}</span>
                        <div className="flex-1 min-w-0">
                            <div className="text-xs font-medium text-gray-700 capitalize truncate">
                                Participant {face.face_id}
                            </div>
                            <div className="text-[10px] text-gray-500 flex items-center gap-1">
                                <span
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{ backgroundColor: EMOTION_COLORS[face.emotion] }}
                                />
                                {face.emotion} ({(face.confidence * 100).toFixed(0)}%)
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default MultiFaceDisplay;
