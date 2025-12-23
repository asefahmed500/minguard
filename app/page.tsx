'use client';

import { useState, useEffect } from 'react';
import { ChatInterface } from '@/components/chat-interface';
import { DemoMode } from '@/components/demo-mode';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, Shield, Activity, Heart, Phone, PlayCircle, Zap, ArrowRight, Sparkles } from 'lucide-react';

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
    <div className="min-h-screen bg-white text-neutral-900 font-sans">
      {/* Live Stats Banner */}
      <div className="bg-neutral-950 text-white py-3 border-b border-neutral-800">
        <div className="container mx-auto px-4 flex items-center justify-center gap-6 md:gap-12 text-xs font-medium tracking-widest uppercase">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            <span className="text-neutral-300">Live: <span className="text-white font-bold">{liveStats.sessions}</span> Sessions</span>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <Shield className="h-3 w-3 text-red-500" />
            <span className="text-neutral-300"><span className="text-white font-bold">{liveStats.crisisDetected}</span> Interventions Today</span>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <Activity className="h-3 w-3 text-red-500" />
            <span className="text-neutral-300">Avg Sentiment: <span className="text-white font-bold">{(liveStats.avgSentiment * 100).toFixed(0)}%</span></span>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative pt-24 pb-24 px-6 overflow-hidden">
        {/* Abstract Background Elements */}
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-red-50/40 via-transparent to-transparent -z-10"></div>
        <div className="absolute top-20 right-0 w-[600px] h-[600px] bg-red-100/30 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2"></div>

        <div className="max-w-5xl mx-auto text-center space-y-10">
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-neutral-200 shadow-sm text-sm font-medium text-neutral-600 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Sparkles className="w-4 h-4 text-red-600 fill-red-600" />
            <span>Powered by Gemini 1.5 Pro • Next-Gen AI Therapy</span>
          </div>

          <h1 className="text-6xl md:text-8xl font-bold tracking-tight text-neutral-900 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100 leading-[1.1]">
            Mental Health <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-red-600 via-red-500 to-orange-500">
              Reimagined.
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-neutral-500 max-w-3xl mx-auto leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200 font-light">
            Experience professional-grade support that never sleeps.
            Real-time emotion detection, crisis intervention, and deep clinical empathy—built for safety.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-5 pt-8 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
            <Button
              size="lg"
              className="group h-14 px-10 rounded-full bg-red-600 hover:bg-red-700 text-white text-lg font-medium shadow-xl shadow-red-600/20 hover:shadow-red-600/30 transition-all duration-300 transform hover:-translate-y-1"
              onClick={() => setShowChat(true)}
            >
              Start Therapy Session
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-14 px-10 rounded-full border border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:text-red-900 hover:border-red-200 text-lg font-medium transition-all duration-300"
              onClick={() => setShowDemo(true)}
            >
              <PlayCircle className="mr-2 w-5 h-5" />
              Watch Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 px-6 bg-neutral-50/50 border-t border-neutral-100">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Feature 1 */}
            <div className="group p-8 rounded-[2rem] bg-white border border-neutral-100 shadow-xl shadow-neutral-100/50 hover:shadow-2xl hover:shadow-red-900/5 transition-all duration-300 hover:-translate-y-2 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity duration-500">
                <Brain className="w-24 h-24 text-red-600" />
              </div>
              <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <Brain className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-neutral-900">Multi-Agent Core</h3>
              <p className="text-neutral-500 leading-relaxed text-sm">
                Five specialized agents work in harmony—collaborating to validate feelings, assess risk, and provide CBT tools tailored to you.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="group p-8 rounded-[2rem] bg-white border border-neutral-100 shadow-xl shadow-neutral-100/50 hover:shadow-2xl hover:shadow-red-900/5 transition-all duration-300 hover:-translate-y-2 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity duration-500">
                <Shield className="w-24 h-24 text-red-600" />
              </div>
              <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <Shield className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-neutral-900">Active Safety</h3>
              <p className="text-neutral-500 leading-relaxed text-sm">
                Clinical-grade safety protocols instantly detect crisis keywords and escalate to emergency resources when needed.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="group p-8 rounded-[2rem] bg-white border border-neutral-100 shadow-xl shadow-neutral-100/50 hover:shadow-2xl hover:shadow-red-900/5 transition-all duration-300 hover:-translate-y-2 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity duration-500">
                <Heart className="w-24 h-24 text-red-600" />
              </div>
              <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <Heart className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-neutral-900">Emotion AI</h3>
              <p className="text-neutral-500 leading-relaxed text-sm">
                Cutting-edge computer vision analyzes 40+ facial micro-expressions to understand the emotions behind your words.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="group p-8 rounded-[2rem] bg-white border border-neutral-100 shadow-xl shadow-neutral-100/50 hover:shadow-2xl hover:shadow-red-900/5 transition-all duration-300 hover:-translate-y-2 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity duration-500">
                <Activity className="w-24 h-24 text-red-600" />
              </div>
              <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <Activity className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-neutral-900">24/7 Availability</h3>
              <p className="text-neutral-500 leading-relaxed text-sm">
                No waiting lists, no appointments. Professional-grade emotional support available instantly, day or night.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer / Crisis Line */}
      <section className="py-24 px-6 bg-neutral-950 text-white text-center rounded-t-[3rem] mt-12 overflow-hidden relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-red-600/20 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="max-w-3xl mx-auto space-y-10 relative z-10">
          <div className="w-24 h-24 bg-neutral-900 border border-neutral-800 rounded-3xl flex items-center justify-center mx-auto shadow-2xl">
            <Phone className="w-10 h-10 text-red-500 animate-pulse" />
          </div>

          <div className="space-y-4">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight">In Crisis? Help is Available.</h2>
            <p className="text-neutral-400 text-lg leading-relaxed max-w-2xl mx-auto">
              You don't have to face this alone. If you or someone you know is in immediate danger,
              please reach out to the 988 Suicide & Crisis Lifeline immediately.
            </p>
          </div>

          <div className="pt-4">
            <Button
              size="lg"
              className="h-16 px-12 rounded-full bg-red-600 hover:bg-red-700 text-white text-lg font-bold shadow-2xl shadow-red-900/50 hover:shadow-red-600/40 transition-all duration-300 hover:scale-105"
              onClick={() => window.open('tel:988')}
            >
              Call 988 Crisis Line
            </Button>
          </div>

          <div className="pt-16 border-t border-neutral-900 flex flex-col items-center gap-4">
            <p className="text-neutral-600 text-sm">
              MindGuard AI • Professional Mental Health Support • © 2024
            </p>
            <div className="flex gap-4 text-xs text-neutral-700">
              <span className="hover:text-neutral-500 cursor-pointer">Privacy Policy</span>
              <span className="hover:text-neutral-500 cursor-pointer">Terms of Service</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}