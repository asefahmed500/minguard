'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Send, Shield, Activity, Brain, PhoneOff, Mic, MicOff, Smile, Frown, AlertCircle, Zap, Coffee } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import type { EmotionResult } from '@/lib/services/google-ai.service';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  sentiment?: number;
  emotion?: EmotionResult;
}

interface AgentActivity {
  agentType: string;
  action: string;
  processingTime: number;
}

export function ChatInterface({ userId }: { userId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [callId, setCallId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [crisisDetected, setCrisisDetected] = useState(false);
  const [sentimentScore, setSentimentScore] = useState(0);
  const [agentActivities, setAgentActivities] = useState<AgentActivity[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false); // Toggle for voice responses
  const [currentEmotion, setCurrentEmotion] = useState<EmotionResult | undefined>(undefined);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, currentEmotion]); // Scroll when emotion updates too

  // Initialize Socket.IO
  useEffect(() => {
    const initSocket = async () => {
      try {
        await fetch('/api/socket/io');
        const newSocket = io({ path: '/api/ws' });

        newSocket.on('connect', () => {
          console.log('✅ ChatInterface: Connected to WebSocket');
        });

        newSocket.on('crisis:detected', (data: any) => {
          console.log('🚨 Crisis Alert:', data);
          setCrisisDetected(true);
        });

        newSocket.on('sentiment:update', (data: any) => {
          setSentimentScore(data.sentimentScore);
        });

        newSocket.on('agent:activity', (data: any) => {
          setAgentActivities(prev => [...prev.slice(-4), data.activity]);
        });

        setSocket(newSocket);
      } catch (err) {
        console.warn('⚠️ WebSocket initialization failed:', err);
      }
    };

    initSocket();

    return () => {
      socket?.disconnect();
    };
  }, []);

  const startSession = async () => {
    setLoading(true);
    try {
      const sessionRes = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const sessionData = await sessionRes.json();

      if (sessionData.success) {
        setSessionId(sessionData.data.sessionId);
        if (socket) {
          socket.emit('subscribe:session', sessionData.data.sessionId);
        }
      }
    } catch (error) {
      console.error('Failed to start session:', error);
    } finally {
      setLoading(false);
    }
  };

  const playVoice = async (text: string) => {
    if (!voiceEnabled && !callId) return; // Only play if enabled or in call

    try {
      setIsPlaying(true);
      const response = await fetch('/api/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) throw new Error('Voice synthesis failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.play();
      } else {
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setIsPlaying(false);
        audio.play();
      }
    } catch (error) {
      console.error('Failed to play voice:', error);
      setIsPlaying(false);
    }
  };

  const sendMessage = async (overrideInput?: string) => {
    const textToSend = overrideInput || input;
    if (!textToSend.trim() || !sessionId || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const body = { sessionId, message: userMessage.content };

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (data.success) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.data.response,
          timestamp: new Date(),
          sentiment: data.data.sentiment,
          emotion: data.data.emotion,
        };

        setMessages(prev => [...prev, aiMessage]);
        setCurrentEmotion(data.data.emotion);

        // Update global sentiment
        if (data.data.sentiment !== undefined) {
          setSentimentScore(data.data.sentiment);
        }

        // Play voice response
        if (data.data.response) {
          playVoice(data.data.response);
        }
      } else {
        console.error('API Error:', data.error);
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'I apologize, but I encountered an error. Could you rephrase that?',
          timestamp: new Date(),
        }]);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMoodClick = (mood: string) => {
    const prompt = `I am feeling ${mood}.`;
    sendMessage(prompt);
  };

  if (!sessionId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center space-y-6">
        <div className="bg-blue-100 p-6 rounded-full shadow-lg animate-bounce">
          <Brain className="w-16 h-16 text-blue-600" />
        </div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Welcome to MindGuard
        </h2>
        <p className="text-muted-foreground max-w-md text-lg">
          Your AI companion for emotional well-being.
          <br />Confidential • Empathetic • Always Available
        </p>
        <Button size="lg" onClick={startSession} disabled={loading} className="gap-2 text-lg px-8 py-6 rounded-full shadow-xl hover:shadow-2xl transition-all">
          {loading ? 'Connecting...' : 'Start Session'}
        </Button>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-[700px] w-full max-w-4xl mx-auto rounded-xl overflow-hidden shadow-2xl transition-colors duration-500 ${crisisDetected ? 'bg-red-50 border-4 border-red-500' : 'bg-white'}`}>

      {/* Header */}
      <div className={`p-4 border-b flex items-center justify-between ${crisisDetected ? 'bg-red-100' : 'bg-slate-50'}`}>
        <div className="flex items-center gap-3">
          {crisisDetected ? <Shield className="w-8 h-8 text-red-600 animate-pulse" /> : <Brain className="w-8 h-8 text-blue-600" />}
          <div>
            <h3 className="font-bold text-lg">{crisisDetected ? 'CRISIS MODE ACTIVE' : 'MindGuard'}</h3>
            <p className="text-xs text-muted-foreground">
              {currentEmotion?.primaryEmotion ?
                `Detected Emotion: ${currentEmotion.primaryEmotion.toUpperCase()}` :
                'AI Therapist Active'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Voice Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={voiceEnabled ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}
          >
            {voiceEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>

          {/* Sentiment Indicator */}
          <div className="flex items-center gap-2 text-sm bg-white px-3 py-1 rounded-full shadow-sm border">
            <Activity className={`w-4 h-4 ${sentimentScore < 0 ? 'text-red-500' : 'text-green-500'}`} />
            <span className="font-mono font-bold">{sentimentScore.toFixed(2)}</span>
          </div>

          <Button variant="destructive" size="sm" onClick={() => window.location.reload()}>
            End Session
          </Button>
        </div>
      </div>

      {/* Emotion Suggestion Cards */}
      {currentEmotion && currentEmotion.suggestions.length > 0 && (
        <div className="bg-blue-50/50 p-2 border-b flex gap-2 overflow-x-auto">
          <div className="flex-shrink-0 flex items-center px-4 text-xs font-bold text-blue-600 uppercase tracking-wider">
            Suggested:
          </div>
          {currentEmotion.suggestions.slice(0, 3).map((suggestion, i) => (
            <Card key={i} className="flex-shrink-0 w-64 text-xs bg-white/80 hover:bg-white transition-colors cursor-default">
              <CardContent className="p-2 flex items-center gap-2">
                <Zap className="w-3 h-3 text-yellow-500" />
                {suggestion}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50/50">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl p-4 shadow-sm ${message.role === 'user'
                ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-br-none'
                : 'bg-white border text-gray-800 rounded-bl-none'
                }`}
            >
              <p className="text-base leading-relaxed">{message.content}</p>

              <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10 opacity-70">
                <span className="text-xs">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {message.emotion && (
                  <span className="text-xs bg-black/10 px-2 py-0.5 rounded-full capitalize">
                    {message.emotion.primaryEmotion}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border rounded-2xl rounded-bl-none p-4 shadow-sm flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Mood Quick Selectors (only when idle) */}
      {!loading && (
        <div className="px-4 py-2 flex justify-center gap-2 bg-gray-50/80 backdrop-blur-sm overflow-x-auto">
          <Button variant="outline" size="sm" onClick={() => handleMoodClick('happy')} className="rounded-full gap-1 hover:bg-yellow-50 hover:text-yellow-600 hover:border-yellow-200">
            <Smile className="w-4 h-4" /> Happy
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleMoodClick('sad')} className="rounded-full gap-1 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200">
            <Frown className="w-4 h-4" /> Sad
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleMoodClick('anxious')} className="rounded-full gap-1 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200">
            <AlertCircle className="w-4 h-4" /> Anxious
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleMoodClick('tired')} className="rounded-full gap-1 hover:bg-slate-50 hover:text-slate-600 hover:border-slate-200">
            <Coffee className="w-4 h-4" /> Tired
          </Button>
        </div>
      )}

      {/* Agent Activity Ticker */}
      <div className="bg-slate-900 text-slate-400 text-[10px] p-1 overflow-hidden whitespace-nowrap font-mono selection:bg-slate-800">
        <div className="flex gap-4 px-2">
          {agentActivities.length === 0 && <span className="opacity-50">System Idle. Multi-Agent Grid Online. Model: gemini-1.5-flash (Free Tier)</span>}
          {agentActivities.map((act, i) => (
            <span key={i} className="flex items-center gap-1">
              <span className="text-blue-400">[{act.agentType.toUpperCase()}]</span>
              {act.action} ({act.processingTime}ms)
            </span>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder={crisisDetected ? "Emergency support active. Type here..." : "Type how you're feeling..."}
          className="flex-1 px-4 py-3 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-inner bg-gray-50"
          disabled={loading}
        />
        <Button onClick={() => sendMessage()} disabled={loading || !input.trim()} className="rounded-full w-12 h-12 p-0 shadow-lg hover:scale-105 transition-transform">
          <Send className="w-5 h-5" />
        </Button>
      </div>

      {crisisDetected && (
        <div className="bg-red-600 text-white p-2 text-center text-sm font-bold animate-pulse">
          ⚠️ CRISIS DETECTED - 988 RESOURCES ACTIVATED
        </div>
      )}
    </div>
  );
}
