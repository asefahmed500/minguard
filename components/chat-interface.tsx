'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Send, Shield, Activity, Brain, PhoneOff, Mic, MicOff, Smile, Frown, AlertCircle, Zap, Coffee, Camera, CameraOff, ArrowUp, Download, FileSpreadsheet, CheckCircle2, LayoutDashboard } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import type { EmotionResult } from '@/lib/services/google-ai.service';
import { FaceEmotionDetector } from './face-emotion-detector';
import type { FaceEmotion } from '@/lib/services/face-emotion.service';
import { ReportService, type SessionReportData } from '@/lib/services/report-service';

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
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState<EmotionResult | undefined>(undefined);

  // Face detection state
  const [faceEmotionEnabled, setFaceEmotionEnabled] = useState(false);
  const [currentFaceEmotion, setCurrentFaceEmotion] = useState<FaceEmotion | null>(null);
  const [faceEmotionConfidence, setFaceEmotionConfidence] = useState(0);
  const [riskLevel, setRiskLevel] = useState<'low' | 'medium' | 'high' | 'crisis'>('low');
  const [agentPath, setAgentPath] = useState<string[]>([]);
  const [useLangChain, setUseLangChain] = useState(true); // Use new LangChain API
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [sessionSummary, setSessionSummary] = useState<{ summary: string; suggestions: string[]; assessment: string } | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  // Conversation history for LangChain
  const historyRef = useRef<Array<{ role: 'user' | 'assistant'; content: string }>>([]);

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

    // Add to history for LangChain
    historyRef.current.push({ role: 'user', content: textToSend });

    try {
      let data: any;

      if (useLangChain) {
        // Use new LangChain API with face emotion
        const response = await fetch('/api/langchain-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: userMessage.content,
            session_id: sessionId,
            history: historyRef.current.slice(-10), // Last 10 messages
            face_emotion: currentFaceEmotion || undefined,
          }),
        });

        data = await response.json();

        if (data.response) {
          const aiMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: data.response,
            timestamp: new Date(),
          };

          setMessages(prev => [...prev, aiMessage]);
          historyRef.current.push({ role: 'assistant', content: data.response });

          // Update risk level and agent path
          setRiskLevel(data.risk_level || 'low');
          setAgentPath(data.agent_path || []);

          // Check for crisis
          if (data.risk_level === 'crisis' || data.requires_human_intervention) {
            setCrisisDetected(true);
          }

          // Update agent activities display
          if (data.agent_path && data.agent_path.length > 0) {
            const activities = data.agent_path.map((agent: string) => ({
              agentType: agent,
              action: 'processed',
              processingTime: 0,
            }));
            setAgentActivities(activities);
          }

          // Play voice if enabled
          if (voiceEnabled && data.response) {
            playVoice(data.response);
          }
        }
      } else {
        // Fall back to existing chat API
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, message: userMessage.content }),
        });

        data = await response.json();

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

          if (data.data.sentiment !== undefined) {
            setSentimentScore(data.data.sentiment);
          }

          if (voiceEnabled && data.data.response) {
            playVoice(data.data.response);
          }
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'I apologize, but I encountered an error. Please try again or call 988 if you need immediate support.',
        timestamp: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  // Face emotion detection handler
  const handleFaceEmotionDetected = useCallback((emotion: FaceEmotion, confidence: number) => {
    setCurrentFaceEmotion(emotion);
    setFaceEmotionConfidence(confidence);
  }, []);

  const completeSession = async () => {
    setSessionCompleted(true);
    setGeneratingReport(true);
    try {
      const resp = await fetch('/api/session-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, userId })
      });
      const data = await resp.json();
      if (data.success) {
        setSessionSummary(data.report);
      }
    } catch (err) {
      console.error('Failed to generate summary:', err);
    } finally {
      setGeneratingReport(false);
    }
  };

  const downloadReport = (format: 'pdf' | 'excel') => {
    if (!sessionSummary) return;

    const reportData: SessionReportData = {
      sessionId: sessionId || 'unknown',
      startTime: messages[0]?.timestamp || new Date(),
      endTime: new Date(),
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
        timestamp: m.timestamp
      })),
      emotions: [currentFaceEmotion || 'neutral'],
      riskLevel: riskLevel,
      summary: sessionSummary.summary,
      suggestions: sessionSummary.suggestions
    };

    if (format === 'pdf') {
      ReportService.generatePDF(reportData);
    } else {
      ReportService.generateExcel(reportData);
    }
  };

  const handleMoodClick = (mood: string) => {
    const prompt = `I am feeling ${mood}.`;
    sendMessage(prompt);
  };

  if (!sessionId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] p-8 text-center space-y-8 animate-in fade-in duration-700">
        <div className="relative">
          <div className="absolute inset-0 bg-red-100 rounded-full blur-xl animate-pulse"></div>
          <div className="bg-white p-6 rounded-3xl shadow-xl relative z-10 border border-neutral-100">
            <Brain className="w-16 h-16 text-red-600" />
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="text-4xl font-bold text-neutral-900 tracking-tight">
            Welcome to MindGuard
          </h2>
          <p className="text-neutral-500 max-w-md mx-auto text-lg leading-relaxed">
            Your professional AI companion. <br />
            Confidential. Secure. Always here.
          </p>
        </div>
        <Button
          size="lg"
          onClick={startSession}
          disabled={loading}
          className="h-14 px-10 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-xl shadow-red-600/20 hover:shadow-red-600/30 transition-all duration-300 text-lg group"
        >
          {loading ? 'Connecting Securely...' : 'Start Session'}
          {!loading && <ArrowUp className="ml-2 w-5 h-5 rotate-90 group-hover:translate-x-1 transition-transform" />}
        </Button>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-[750px] w-full max-w-5xl mx-auto rounded-[2rem] overflow-hidden shadow-2xl transition-all duration-500 border ${crisisDetected ? 'bg-red-50 border-red-500 shadow-red-500/20' : 'bg-white border-neutral-200'}`}>

      {/* Header */}
      <div className={`px-6 py-4 border-b flex items-center justify-between backdrop-blur-md sticky top-0 z-50 ${crisisDetected ? 'bg-red-100' : 'bg-white/80'}`}>
        <div className="flex items-center gap-4">
          <div className={`p-2.5 rounded-xl ${crisisDetected ? 'bg-red-200' : 'bg-red-50'}`}>
            {crisisDetected ? <Shield className="w-6 h-6 text-red-600 animate-pulse" /> : <Brain className="w-6 h-6 text-red-600" />}
          </div>
          <div>
            <h3 className="font-bold text-lg text-neutral-900 leading-tight">{crisisDetected ? 'CRISIS MODE ACTIVE' : 'MindGuard AI'}</h3>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
              <p className="text-xs font-medium text-neutral-500 uppercase tracking-wide">
                {currentEmotion?.primaryEmotion ?
                  `Detected: ${currentEmotion.primaryEmotion}` :
                  'Online'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Face Emotion Toggle */}
          <FaceEmotionDetector
            onEmotionDetected={handleFaceEmotionDetected}
            compact={true}
            showPreview={true}
          />

          {/* Risk Level Indicator */}
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors duration-300 ${riskLevel === 'crisis' ? 'bg-red-600 text-white border-red-600 animate-pulse' :
            riskLevel === 'high' ? 'bg-orange-100 text-orange-700 border-orange-200' :
              riskLevel === 'medium' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
            <Shield className="w-3.5 h-3.5" />
            {riskLevel.toUpperCase()}
          </div>

          {/* Voice Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={`rounded-full w-10 h-10 transition-colors ${voiceEnabled ? 'bg-red-50 text-red-600' : 'text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100'}`}
          >
            {voiceEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>

          {/* Sentiment Indicator */}
          <div className="hidden sm:flex items-center gap-2 text-xs bg-neutral-50 px-3 py-1.5 rounded-full border border-neutral-200 font-medium text-neutral-600">
            <Activity className={`w-3.5 h-3.5 ${sentimentScore < 0 ? 'text-red-500' : 'text-emerald-500'}`} />
            <span className="font-mono">{sentimentScore.toFixed(2)}</span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={completeSession}
            className="text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-full px-4"
          >
            Complete Session
          </Button>
        </div>
      </div>

      {/* Emotion Suggestion Cards */}
      {currentEmotion && currentEmotion.suggestions.length > 0 && (
        <div className="bg-neutral-50 border-b border-neutral-100 p-2 flex gap-2 overflow-x-auto scrollbar-hide">
          <div className="flex-shrink-0 flex items-center px-4 text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
            Suggested Actions
          </div>
          {currentEmotion.suggestions.slice(0, 3).map((suggestion, i) => (
            <Card key={i} className="flex-shrink-0 w-64 text-xs bg-white border-neutral-200 shadow-sm hover:shadow-md transition-all cursor-default">
              <CardContent className="p-2.5 flex items-start gap-2.5">
                <div className="mt-0.5"><Zap className="w-3.5 h-3.5 text-red-500" /></div>
                <span className="text-neutral-600 leading-snug">{suggestion}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-neutral-50" id="chat-container">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-[1.5rem] p-5 shadow-sm transition-all duration-300 ${message.role === 'user'
                ? 'bg-red-600 text-white rounded-br-none shadow-red-200'
                : 'bg-white border border-neutral-200 text-neutral-800 rounded-bl-none shadow-neutral-100'
                }`}
            >
              <p className="text-[15px] leading-7 font-normal">{message.content}</p>

              <div className={`flex items-center justify-between mt-3 pt-3 border-t ${message.role === 'user' ? 'border-white/20' : 'border-neutral-100'}`}>
                <span className={`text-[10px] font-medium tracking-wide ${message.role === 'user' ? 'text-white/70' : 'text-neutral-400'}`}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {message.emotion && (
                  <span className="text-[10px] bg-neutral-100 text-neutral-500 px-2 py-0.5 rounded-full capitalize font-medium border border-neutral-200 ml-2">
                    {message.emotion.primaryEmotion}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start animate-in fade-in duration-300">
            <div className="bg-white border border-neutral-200 rounded-[1.5rem] rounded-bl-none p-5 shadow-sm flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Agent Activity Ticker */}
      <div className="bg-white border-t border-neutral-100 text-[10px] py-1.5 px-4 overflow-hidden relative">
        <div className="flex gap-6 items-center">
          <span className="text-neutral-400 font-bold tracking-wider">SYSTEM STATUS</span>
          {agentActivities.length === 0 && <span className="text-neutral-300">Idle • Ready for Input</span>}
          {agentActivities.map((act, i) => (
            <span key={i} className="flex items-center gap-1.5 bg-neutral-50 px-2 py-0.5 rounded-md border border-neutral-100 animate-in fade-in slide-in-from-right-4">
              <span className="w-1 h-1 rounded-full bg-red-500"></span>
              <span className="text-neutral-600 font-semibold">{act.agentType.toUpperCase()}</span>
              <span className="text-neutral-400">{act.action}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-neutral-100">

        {/* Mood Quick Selectors */}
        {!loading && (messages.length > 0) && (
          <div className="flex gap-2 mb-3 overflow-x-auto pb-1 scrollbar-hide">
            {[
              { id: 'happy', icon: Smile, label: 'Happy' },
              { id: 'anxious', icon: AlertCircle, label: 'Anxious' },
              { id: 'sad', icon: Frown, label: 'Sad' },
              { id: 'tired', icon: Coffee, label: 'Tired' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => handleMoodClick(id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-neutral-500 bg-neutral-50 border border-neutral-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all whitespace-nowrap"
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-2 relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder={crisisDetected ? "Emergency protocol active. Type here for help..." : "Type how you're feeling..."}
            className="flex-1 pl-6 pr-14 py-4 rounded-full border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-red-100 focus:border-red-400 bg-neutral-50 placeholder:text-neutral-400 text-neutral-800 transition-all shadow-inner"
            disabled={loading}
          />
          <Button
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            className="absolute right-2 top-2 rounded-full w-10 h-10 p-0 bg-red-600 hover:bg-red-700 text-white shadow-md hover:shadow-lg transition-all hover:scale-105"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {crisisDetected && (
        <div className="bg-red-600 text-white p-2.5 text-center text-xs font-bold tracking-widest animate-pulse flex items-center justify-center gap-2">
          <Shield className="w-4 h-4" />
          EMERGENCY PROTOCOL ACTIVE • 988 RESOURCES DEPLOYED
        </div>
      )}

      {sessionCompleted && (
        <div className="absolute inset-0 z-[100] bg-white animate-in slide-in-from-bottom duration-500 flex flex-col items-center justify-center p-8 overflow-y-auto">
          <div className="max-w-3xl w-full space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold text-neutral-900">Session Summary</h2>
                <p className="text-neutral-500">Your session has been completed securely.</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => window.location.href = '/dashboard'} variant="outline" className="rounded-full gap-2">
                  <LayoutDashboard className="w-4 h-4" /> Go to Dashboard
                </Button>
                <Button onClick={() => window.location.reload()} className="bg-red-600 hover:bg-red-700 text-white rounded-full">
                  New Session
                </Button>
              </div>
            </div>

            {generatingReport ? (
              <div className="h-64 flex flex-col items-center justify-center gap-4">
                <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-neutral-500 font-medium">Analyzing session context and generating report...</p>
              </div>
            ) : sessionSummary ? (
              <div className="space-y-6">
                <Card className="border-red-100 bg-red-50/30">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2 text-red-700">
                      <Brain className="w-5 h-5" /> AI Perspective
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-neutral-700 leading-relaxed italic">&quot;{sessionSummary.summary}&quot;</p>
                  </CardContent>
                </Card>

                <div className="grid md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-500" /> Key Suggestions
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {sessionSummary.suggestions.map((s, i) => (
                          <li key={i} className="text-sm text-neutral-600 flex gap-2">
                            <span className="text-red-500">•</span> {s}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Download Report</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Button
                        onClick={() => downloadReport('pdf')}
                        className="w-full flex items-center justify-center gap-2 h-12 bg-neutral-900 hover:bg-black text-white rounded-xl transition-all"
                      >
                        <Download className="w-5 h-5" /> Download PDF Report
                      </Button>
                      <Button
                        onClick={() => downloadReport('excel')}
                        variant="outline"
                        className="w-full flex items-center justify-center gap-2 h-12 rounded-xl transition-all border-neutral-200"
                      >
                        <FileSpreadsheet className="w-5 h-5" /> Download Excel Data
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                <div className="pt-8 border-t border-neutral-100 text-center text-xs text-neutral-400">
                  MindGuard AI Report • HIPAA Compliant Storage • Secure Session ID: {sessionId}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-red-500 border border-red-100 rounded-3xl bg-red-50">
                Failed to load session summary. You can still download the raw session data.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
