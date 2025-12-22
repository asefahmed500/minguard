'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Phone, PhoneOff, Activity, Brain, Heart, Mic } from 'lucide-react';
import { io, Socket } from 'socket.io-client';

interface VoiceCall {
    id: string;
    sessionId: string;
    userId: string;
    status: 'initiated' | 'ringing' | 'active' | 'ended';
    trigger: string;
    startedAt: Date;
    endedAt?: Date;
    duration?: number;
    transcriptSegments: TranscriptSegment[];
    agentActivities: AgentActivity[];
    metadata: {
        crisisDetected: boolean;
        sentimentScore: number;
        interventionPoints: number;
        voiceEmotion?: string;
    };
}

interface TranscriptSegment {
    id: string;
    speaker: 'user' | 'ai';
    text: string;
    timestamp: Date;
    confidence: number;
    sentiment?: number;
    emotion?: string;
}

interface AgentActivity {
    id: string;
    agentType: string;
    action: string;
    timestamp: Date;
    result: any;
    processingTime: number;
}

export function VoiceCallDashboard() {
    const [activeCalls, setActiveCalls] = useState<VoiceCall[]>([]);
    const [selectedCall, setSelectedCall] = useState<VoiceCall | null>(null);
    const [socket, setSocket] = useState<Socket | null>(null);
    const [loading, setLoading] = useState(true);

    // Initialize WebSocket connection
    useEffect(() => {
        const initSocket = async () => {
            // Ensure Socket.IO server is running
            await fetch('/api/socket/io');

            const newSocket = io({
                path: '/api/ws',
            });

            newSocket.on('connect', () => {
                console.log('✅ Connected to WebSocket');
                newSocket.emit('subscribe:dashboard');
            });

            // Listen for call events
            newSocket.on('call:initiated', (event: any) => {
                console.log('📞 Call initiated:', event.data);
                fetchActiveCalls();
            });

            newSocket.on('call:started', (event: any) => {
                console.log('🎙️ Call started:', event.data);
                fetchActiveCalls();
            });

            newSocket.on('call:ended', (event: any) => {
                console.log('📴 Call ended:', event.data);
                fetchActiveCalls();
                if (selectedCall?.id === event.data.callId) {
                    setSelectedCall(null);
                }
            });

            newSocket.on('transcript:update', (event: any) => {
                console.log('💬 Transcript update:', event.data);
                updateCallTranscript(event.data.callId, event.data.segment);
            });

            newSocket.on('agent:activity', (event: any) => {
                console.log('🤖 Agent activity:', event.data);
                updateCallAgentActivity(event.data.callId, event.data.activity);
            });

            newSocket.on('crisis:detected', (event: any) => {
                console.log('🚨 Crisis detected:', event.data);
                fetchActiveCalls();
            });

            newSocket.on('sentiment:update', (event: any) => {
                console.log('❤️ Sentiment update:', event.data);
                updateCallSentiment(event.data.callId, event.data.sentimentScore);
            });

            setSocket(newSocket);
        };

        initSocket();

        return () => {
            if (socket) {
                socket.close();
            }
        };
    }, []);

    // Fetch active calls
    useEffect(() => {
        fetchActiveCalls();
        const interval = setInterval(fetchActiveCalls, 10000); // Refresh every 10s
        return () => clearInterval(interval);
    }, []);

    const fetchActiveCalls = async () => {
        try {
            const response = await fetch('/api/voice/call');
            const data = await response.json();

            if (data.success) {
                setActiveCalls(data.data.activeCalls || []);
            }
            setLoading(false);
        } catch (error) {
            console.error('Failed to fetch active calls:', error);
            setLoading(false);
        }
    };

    const updateCallTranscript = (callId: string, segment: TranscriptSegment) => {
        setActiveCalls(prev => prev.map(call => {
            if (call.id === callId) {
                return {
                    ...call,
                    transcriptSegments: [...(call.transcriptSegments || []), segment],
                };
            }
            return call;
        }));

        if (selectedCall?.id === callId) {
            setSelectedCall(prev => prev ? {
                ...prev,
                transcriptSegments: [...(prev.transcriptSegments || []), segment],
            } : null);
        }
    };

    const updateCallAgentActivity = (callId: string, activity: AgentActivity) => {
        setActiveCalls(prev => prev.map(call => {
            if (call.id === callId) {
                return {
                    ...call,
                    agentActivities: [...(call.agentActivities || []), activity],
                };
            }
            return call;
        }));

        if (selectedCall?.id === callId) {
            setSelectedCall(prev => prev ? {
                ...prev,
                agentActivities: [...(prev.agentActivities || []), activity],
            } : null);
        }
    };

    const updateCallSentiment = (callId: string, sentimentScore: number) => {
        setActiveCalls(prev => prev.map(call => {
            if (call.id === callId) {
                return {
                    ...call,
                    metadata: {
                        ...call.metadata,
                        sentimentScore,
                    },
                };
            }
            return call;
        }));

        if (selectedCall?.id === callId) {
            setSelectedCall(prev => prev ? {
                ...prev,
                metadata: {
                    ...prev.metadata,
                    sentimentScore,
                },
            } : null);
        }
    };

    const initiateTestCall = async () => {
        try {
            const response = await fetch('/api/voice/call', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId: 'test-session-' + Date.now(),
                    userId: 'test-user',
                    trigger: 'manual',
                }),
            });

            const data = await response.json();
            if (data.success) {
                console.log('✅ Test call initiated:', data.data.callId);
            }
        } catch (error) {
            console.error('Failed to initiate test call:', error);
        }
    };

    const endCall = async (callId: string) => {
        try {
            const response = await fetch(`/api/voice/call?callId=${callId}`, {
                method: 'DELETE',
            });

            const data = await response.json();
            if (data.success) {
                console.log('✅ Call ended:', callId);
            }
        } catch (error) {
            console.error('Failed to end call:', error);
        }
    };

    const getSentimentColor = (score: number) => {
        if (score > 0.3) return 'text-green-500';
        if (score < -0.3) return 'text-red-500';
        return 'text-yellow-500';
    };

    const getSentimentLabel = (score: number) => {
        if (score > 0.5) return 'Positive';
        if (score > 0.1) return 'Slightly Positive';
        if (score > -0.1) return 'Neutral';
        if (score > -0.5) return 'Slightly Negative';
        return 'Negative';
    };

    if (loading) {
        return <div className="p-8">Loading voice calls...</div>;
    }

    return (
        <div className="p-8 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Voice Call Dashboard</h1>
                <Button onClick={initiateTestCall} className="gap-2">
                    <Phone className="h-4 w-4" />
                    Initiate Test Call
                </Button>
            </div>

            {/* Active Calls Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                            <Phone className="h-4 w-4" />
                            Active Calls
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">{activeCalls.length}</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                            <Activity className="h-4 w-4" />
                            Crisis Alerts
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold text-red-500">
                            {activeCalls.filter(c => c.metadata.crisisDetected).length}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                            <Brain className="h-4 w-4" />
                            Multi-Agent Active
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold text-blue-500">
                            {activeCalls.length > 0 ? 'Yes' : 'No'}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                            <Heart className="h-4 w-4" />
                            Avg Sentiment
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">
                            {activeCalls.length > 0
                                ? (activeCalls.reduce((sum, c) => sum + c.metadata.sentimentScore, 0) / activeCalls.length).toFixed(2)
                                : '0.00'}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Active Calls List */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Calls List */}
                <Card>
                    <CardHeader>
                        <CardTitle>Active Calls</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {activeCalls.length === 0 ? (
                            <p className="text-muted-foreground text-center py-8">
                                No active calls. Click "Initiate Test Call" to start.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {activeCalls.map((call) => (
                                    <div
                                        key={call.id}
                                        className={`border rounded-lg p-4 cursor-pointer transition-colors ${selectedCall?.id === call.id ? 'bg-muted' : 'hover:bg-muted/50'
                                            }`}
                                        onClick={() => setSelectedCall(call)}
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Mic className={`h-4 w-4 ${call.status === 'active' ? 'animate-pulse text-green-500' : ''}`} />
                                                    <span className="font-semibold">Call {call.id.substring(0, 8)}</span>
                                                    {call.metadata.crisisDetected && (
                                                        <span className="px-2 py-1 rounded text-xs font-semibold bg-red-500 text-white">
                                                            CRISIS
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-sm space-y-1">
                                                    <p>Status: <span className="font-medium">{call.status}</span></p>
                                                    <p>Trigger: <span className="font-medium">{call.trigger}</span></p>
                                                    <p>Sentiment: <span className={`font-medium ${getSentimentColor(call.metadata.sentimentScore)}`}>
                                                        {getSentimentLabel(call.metadata.sentimentScore)} ({call.metadata.sentimentScore.toFixed(2)})
                                                    </span></p>
                                                    {call.metadata.voiceEmotion && (
                                                        <p>Emotion: <span className="font-medium">{call.metadata.voiceEmotion}</span></p>
                                                    )}
                                                </div>
                                            </div>
                                            <Button
                                                variant="destructive"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    endCall(call.id);
                                                }}
                                            >
                                                <PhoneOff className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Call Details */}
                <Card>
                    <CardHeader>
                        <CardTitle>
                            {selectedCall ? `Call Details: ${selectedCall.id.substring(0, 8)}` : 'Select a call'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {!selectedCall ? (
                            <p className="text-muted-foreground text-center py-8">
                                Select a call to view details
                            </p>
                        ) : (
                            <div className="space-y-4">
                                {/* Transcript */}
                                <div>
                                    <h3 className="font-semibold mb-2">Live Transcript</h3>
                                    <div className="border rounded-lg p-3 max-h-64 overflow-y-auto space-y-2">
                                        {(!selectedCall.transcriptSegments || selectedCall.transcriptSegments.length === 0) ? (
                                            <p className="text-sm text-muted-foreground">No transcript yet...</p>
                                        ) : (
                                            selectedCall.transcriptSegments.map((segment) => (
                                                <div
                                                    key={segment.id}
                                                    className={`text-sm ${segment.speaker === 'user' ? 'text-blue-600' : 'text-green-600'
                                                        }`}
                                                >
                                                    <span className="font-semibold">
                                                        {segment.speaker === 'user' ? 'User' : 'AI'}:
                                                    </span>{' '}
                                                    {segment.text}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>

                                {/* Agent Activity */}
                                <div>
                                    <h3 className="font-semibold mb-2">Agent Activity</h3>
                                    <div className="border rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                                        {(!selectedCall.agentActivities || selectedCall.agentActivities.length === 0) ? (
                                            <p className="text-sm text-muted-foreground">No agent activity yet...</p>
                                        ) : (
                                            selectedCall.agentActivities.slice(-10).map((activity) => (
                                                <div key={activity.id} className="text-xs border-b pb-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-semibold">{activity.agentType}</span>
                                                        <span className="text-muted-foreground">{activity.processingTime}ms</span>
                                                    </div>
                                                    <p className="text-muted-foreground">{activity.action}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
