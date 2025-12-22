'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Phone, Send, Loader2 } from 'lucide-react';

export default function VoiceTestPage() {
    const [callId, setCallId] = useState<string | null>(null);
    const [input, setInput] = useState('');
    const [conversation, setConversation] = useState<Array<{ speaker: string; text: string }>>([]);
    const [loading, setLoading] = useState(false);
    const [processing, setProcessing] = useState(false);

    const startCall = async () => {
        setLoading(true);
        try {
            // 1. Create a session first
            const sessionRes = await fetch('/api/session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: 'voice-test-user' }),
            });

            const sessionData = await sessionRes.json();

            if (!sessionData.success) {
                console.error('Failed to create session:', sessionData.error);
                return;
            }

            const sessionId = sessionData.data.sessionId;

            // 2. Initiate voice call with real session ID
            const response = await fetch('/api/voice/call', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId: sessionId,
                    userId: 'voice-test-user',
                    trigger: 'manual',
                }),
            });

            const data = await response.json();
            if (data.success) {
                setCallId(data.data.callId);
                setConversation([{
                    speaker: 'System',
                    text: `Call initiated: ${data.data.callId}`,
                }]);
            } else {
                console.error('Failed to init call:', data.error);
            }
        } catch (error) {
            console.error('Failed to start call:', error);
        } finally {
            setLoading(false);
        }
    };

    const sendMessage = async () => {
        if (!input.trim() || !callId || processing) return;

        const userMessage = input;
        setInput('');
        setConversation(prev => [...prev, { speaker: 'You', text: userMessage }]);
        setProcessing(true);

        try {
            const response = await fetch('/api/voice/process', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    callId,
                    text: userMessage,
                }),
            });

            const data = await response.json();
            if (data.success) {
                setConversation(prev => [...prev, {
                    speaker: 'AI (Multi-Agent)',
                    text: data.data.response,
                }]);

                // Show agent metadata
                if (data.data.metadata) {
                    const metadata = data.data.metadata;
                    let metaText = `[Sentiment: ${metadata.sentimentScore?.toFixed(2) || 'N/A'}`;
                    if (metadata.crisisDetected) {
                        metaText += ' | 🚨 CRISIS DETECTED';
                    }
                    if (metadata.voiceEmotion) {
                        metaText += ` | Emotion: ${metadata.voiceEmotion}`;
                    }
                    metaText += ']';

                    setConversation(prev => [...prev, {
                        speaker: 'System',
                        text: metaText,
                    }]);
                }
            }
        } catch (error) {
            console.error('Failed to send message:', error);
            setConversation(prev => [...prev, {
                speaker: 'Error',
                text: 'Failed to process message',
            }]);
        } finally {
            setProcessing(false);
        }
    };

    const endCall = async () => {
        if (!callId) return;

        setLoading(true);
        try {
            const response = await fetch(`/api/voice/call?callId=${callId}`, {
                method: 'DELETE',
            });

            const data = await response.json();
            if (data.success) {
                setConversation(prev => [...prev, {
                    speaker: 'System',
                    text: `Call ended. Duration: ${data.data.duration}s`,
                }]);
                setCallId(null);
            }
        } catch (error) {
            console.error('Failed to end call:', error);
        } finally {
            setLoading(false);
        }
    };

    const testScenarios = [
        { label: 'Normal Conversation', text: "I've been feeling a bit stressed about work lately." },
        { label: 'Anxious State', text: "I'm really anxious about my upcoming presentation. My heart is racing." },
        { label: 'Crisis Scenario', text: "I don't want to be here anymore. Everything feels hopeless." },
        { label: 'Positive Mood', text: "I'm feeling much better today! Thank you for your help." },
    ];

    return (
        <div className="container mx-auto p-8 max-w-6xl">
            <h1 className="text-3xl font-bold mb-6">Voice Call System Test</h1>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Control Panel */}
                <Card>
                    <CardHeader>
                        <CardTitle>Call Controls</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {!callId ? (
                            <Button onClick={startCall} disabled={loading} className="w-full gap-2">
                                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Phone className="h-4 w-4" />}
                                Start Voice Call
                            </Button>
                        ) : (
                            <>
                                <div className="p-3 bg-green-100 text-green-800 rounded-lg">
                                    <p className="font-semibold">Call Active</p>
                                    <p className="text-sm">ID: {callId.substring(0, 16)}...</p>
                                </div>

                                <div className="space-y-2">
                                    <h3 className="font-semibold text-sm">Test Scenarios:</h3>
                                    {testScenarios.map((scenario, idx) => (
                                        <Button
                                            key={idx}
                                            variant="outline"
                                            size="sm"
                                            className="w-full justify-start text-left"
                                            onClick={() => setInput(scenario.text)}
                                            disabled={processing}
                                        >
                                            {scenario.label}
                                        </Button>
                                    ))}
                                </div>

                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                        placeholder="Type your message..."
                                        className="flex-1 px-3 py-2 border rounded-lg"
                                        disabled={processing}
                                    />
                                    <Button onClick={sendMessage} disabled={processing || !input.trim()} size="icon">
                                        {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                    </Button>
                                </div>

                                <Button onClick={endCall} disabled={loading} variant="destructive" className="w-full">
                                    End Call
                                </Button>
                            </>
                        )}

                        <div className="pt-4 border-t">
                            <h3 className="font-semibold mb-2">Features Demonstrated:</h3>
                            <ul className="text-sm space-y-1 text-muted-foreground">
                                <li>✅ Multi-Agent Orchestration (5 agents)</li>
                                <li>✅ Real-time Sentiment Analysis</li>
                                <li>✅ Crisis Detection</li>
                                <li>✅ Voice Emotion Detection</li>
                                <li>✅ Automated Call Management</li>
                                <li>✅ Live Dashboard Updates (check therapist dashboard)</li>
                            </ul>
                        </div>
                    </CardContent>
                </Card>

                {/* Conversation Display */}
                <Card>
                    <CardHeader>
                        <CardTitle>Conversation</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3 max-h-[600px] overflow-y-auto">
                            {conversation.length === 0 ? (
                                <p className="text-muted-foreground text-center py-8">
                                    Start a call to begin conversation
                                </p>
                            ) : (
                                conversation.map((msg, idx) => (
                                    <div
                                        key={idx}
                                        className={`p-3 rounded-lg ${msg.speaker === 'You'
                                            ? 'bg-blue-100 text-blue-900'
                                            : msg.speaker === 'AI (Multi-Agent)'
                                                ? 'bg-green-100 text-green-900'
                                                : 'bg-gray-100 text-gray-700'
                                            }`}
                                    >
                                        <p className="font-semibold text-sm mb-1">{msg.speaker}</p>
                                        <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="mt-6">
                <CardHeader>
                    <CardTitle>How It Works</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                            <h4 className="font-semibold mb-2">1. Call Initiation</h4>
                            <p className="text-muted-foreground">
                                Click "Start Voice Call" to automatically initiate a call. The system creates a session and activates all agents.
                            </p>
                        </div>
                        <div>
                            <h4 className="font-semibold mb-2">2. Multi-Agent Processing</h4>
                            <p className="text-muted-foreground">
                                Your input is processed by 5 specialized agents in parallel: Therapist, Crisis, Sentiment, Voice, and Coordinator.
                            </p>
                        </div>
                        <div>
                            <h4 className="font-semibold mb-2">3. Real-Time Dashboard</h4>
                            <p className="text-muted-foreground">
                                Open the Therapist Dashboard to see live updates: transcripts, agent activity, sentiment scores, and crisis alerts.
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
