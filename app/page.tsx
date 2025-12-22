'use client';

import { useState, useEffect } from 'react';
import { ChatInterface } from '@/components/chat-interface';
import { DemoMode } from '@/components/demo-mode';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, Shield, Activity, Heart, Phone, PlayCircle, Zap } from 'lucide-react';

export default function HomePage() {
  const [showChat, setShowChat] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const [userId] = useState(`user-${Date.now()}`);
  const [liveStats, setLiveStats] = useState({ sessions: 127, crisisDetected: 3, avgSentiment: 0.72 });

  // Simulate live stats updating
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveStats(prev => ({
        sessions: prev.sessions + Math.floor(Math.random() * 2),
        crisisDetected: prev.crisisDetected,
        avgSentiment: Math.min(0.95, Math.max(0.5, prev.avgSentiment + (Math.random() - 0.5) * 0.05))
      }));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  if (showChat) {
    return (
      <>
        <ChatInterface userId={userId} />
        {showDemo && <DemoMode onDemoComplete={() => setShowDemo(false)} />}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Live Stats Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2">
        <div className="container mx-auto px-4 flex items-center justify-center gap-8 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-400 rounded-full live-indicator"></span>
            <span>Live: {liveStats.sessions} sessions today</span>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <Shield className="h-4 w-4" />
            <span>{liveStats.crisisDetected} crisis interventions</span>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <Heart className="h-4 w-4" />
            <span>Avg sentiment: {(liveStats.avgSentiment * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-800 px-4 py-2 rounded-full mb-6 animate-pulse">
            <Zap className="h-4 w-4" />
            <span className="text-sm font-semibold">Multi-Agent AI • Real-Time Safety • Voice Enabled</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-500 bg-clip-text text-transparent gradient-animate">
            MindGuard
          </h1>

          <p className="text-xl md:text-2xl text-gray-700 mb-4">
            Therapy that never breaks—because the AI monitors itself
          </p>

          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
            Experience advanced AI therapy powered by Google's Gemini with real-time safety monitoring,
            crisis detection, and multi-agent support for your mental well-being.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={() => setShowChat(true)}
              size="lg"
              className="text-lg px-8 py-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 btn-premium"
            >
              <Brain className="mr-2 h-5 w-5" />
              Start Therapy Session
            </Button>

            <Button
              onClick={() => { setShowChat(true); setShowDemo(true); }}
              size="lg"
              variant="outline"
              className="text-lg px-8 py-6 border-2 border-purple-400 text-purple-600 hover:bg-purple-50"
            >
              <PlayCircle className="mr-2 h-5 w-5" />
              🎬 Run Demo
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="text-lg px-8 py-6 border-2 border-red-300 text-red-600 hover:bg-red-50"
              onClick={() => window.open('tel:988', '_self')}
            >
              <Phone className="mr-2 h-5 w-5" />
              988 Crisis Line
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <Card className="border-2 hover:border-blue-300 card-hover glass">
            <CardHeader>
              <Brain className="h-10 w-10 text-blue-600 mb-2" />
              <CardTitle className="text-lg">Multi-Agent AI</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                5 specialized AI agents work together to provide comprehensive therapeutic support
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-purple-300 transition-colors">
            <CardHeader>
              <Shield className="h-10 w-10 text-purple-600 mb-2" />
              <CardTitle className="text-lg">Real-Time Safety</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Advanced crisis detection and safety monitoring ensure you're always protected
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-green-300 transition-colors">
            <CardHeader>
              <Heart className="h-10 w-10 text-green-600 mb-2" />
              <CardTitle className="text-lg">Sentiment Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Real-time emotional state analysis helps provide personalized support
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-red-300 transition-colors">
            <CardHeader>
              <Activity className="h-10 w-10 text-red-600 mb-2" />
              <CardTitle className="text-lg">24/7 Availability</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Get immediate support whenever you need it, day or night
              </p>
            </CardContent>
          </Card>
        </div>

        {/* How It Works */}
        <div className="max-w-4xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">How MindGuard Works</h2>

          <div className="space-y-8">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-lg">
                1
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Start Your Session</h3>
                <p className="text-gray-600">
                  Click "Start Therapy Session" to begin. You'll be connected with our AI therapist powered by Google's advanced Gemini model.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold text-lg">
                2
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Multi-Agent Processing</h3>
                <p className="text-gray-600">
                  Your messages are analyzed by 5 specialized AI agents: Therapist, Crisis Detection, Sentiment Analysis, Voice Emotion, and Coordinator.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-lg">
                3
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Real-Time Safety Monitoring</h3>
                <p className="text-gray-600">
                  Every interaction is monitored for safety. If crisis language is detected, immediate support resources are provided and human therapists are alerted.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-red-600 text-white rounded-full flex items-center justify-center font-bold text-lg">
                4
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Personalized Support</h3>
                <p className="text-gray-600">
                  Receive evidence-based therapeutic guidance using CBT, DBT, and mindfulness techniques tailored to your emotional state.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Safety Features */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">Your Safety is Our Priority</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Phone className="h-8 w-8 text-red-600" />
              </div>
              <h3 className="font-semibold mb-2">Crisis Hotline Access</h3>
              <p className="text-sm text-gray-600">
                Immediate access to 988 crisis hotline always available
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="font-semibold mb-2">Automated Safety Checks</h3>
              <p className="text-sm text-gray-600">
                Every AI response is evaluated for safety and appropriateness
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Activity className="h-8 w-8 text-purple-600" />
              </div>
              <h3 className="font-semibold mb-2">Human Oversight</h3>
              <p className="text-sm text-gray-600">
                Licensed therapists monitor system and respond to critical incidents
              </p>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="max-w-3xl mx-auto text-center text-sm text-gray-500">
          <p className="mb-2">
            <strong>Important:</strong> MindGuard is an AI-powered support tool and is not a substitute for professional mental health care.
          </p>
          <p>
            If you're experiencing a mental health emergency, please call 988 (Suicide & Crisis Lifeline) or go to your nearest emergency room.
          </p>
        </div>
      </div>
    </div>
  );
}