'use client';

import { useState, useEffect } from 'react';
import type { HealthResponse, ChatAPIResponse, SessionResponse } from '@/lib/types';

export default function TestPage() {
  const [health, setHealth] = useState<HealthResponse | { error: string } | null>(null);
  const [session, setSession] = useState<SessionResponse | { error: string } | null>(null);
  const [chatResponse, setChatResponse] = useState<ChatAPIResponse | { error: string } | null>(null);
  const [message, setMessage] = useState('Hello, I am feeling anxious today');
  const [loading, setLoading] = useState(false);

  const checkHealth = async () => {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setHealth(data);
    } catch (error) {
      setHealth({ error: String(error) });
    }
  };

  useEffect(() => {
    const init = async () => {
      await checkHealth();
    };
    init();
  }, []);

  const createSession = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'test-user-' + Date.now() }),
      });
      const data = await res.json();
      setSession(data);
    } catch (error) {
      setSession({ error: String(error) });
    }
    setLoading(false);
  };

  const sendMessage = async () => {
    if (!session || !('session' in session)) {
      alert('Please create a session first');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: (session as SessionResponse).session.id,
          message,
        }),
      });
      const data = await res.json();
      setChatResponse(data);
    } catch (error) {
      setChatResponse({ error: String(error) });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold">MindGuard System Test</h1>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">1. Health Check</h2>
          <button
            onClick={checkHealth}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Check Health
          </button>
          {health && (
            <pre className="mt-4 p-4 bg-gray-100 rounded overflow-auto text-sm">
              {JSON.stringify(health, null, 2)}
            </pre>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">2. Create Session</h2>
          <button
            onClick={createSession}
            disabled={loading}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400"
          >
            {loading ? 'Creating...' : 'Create Session'}
          </button>
          {session && (
            <pre className="mt-4 p-4 bg-gray-100 rounded overflow-auto text-sm">
              {JSON.stringify(session, null, 2)}
            </pre>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">3. Send Message</h2>
          <div className="space-y-4">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 border rounded"
              rows={3}
              placeholder="Type your message..."
            />
            <button
              onClick={sendMessage}
              disabled={loading || !session || !('session' in session)}
              className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:bg-gray-400"
            >
              {loading ? 'Sending...' : 'Send Message'}
            </button>
          </div>
          {chatResponse && (
            <pre className="mt-4 p-4 bg-gray-100 rounded overflow-auto text-sm">
              {JSON.stringify(chatResponse, null, 2)}
            </pre>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Status Summary</h2>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${health && 'status' in health && health.status === 'healthy' ? 'bg-green-500' : health && 'status' in health && health.status === 'degraded' ? 'bg-yellow-500' : 'bg-red-500'}`} />
              <span>Health: {(health && 'status' in health ? health.status : null) || 'Not checked'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${session && 'session' in session ? 'bg-green-500' : session ? 'bg-red-500' : 'bg-gray-300'}`} />
              <span>Session: {session && 'session' in session ? 'Created' : session ? 'Failed' : 'Not created'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${chatResponse && 'success' in chatResponse && chatResponse.success ? 'bg-green-500' : chatResponse ? 'bg-red-500' : 'bg-gray-300'}`} />
              <span>Chat: {(chatResponse && 'success' in chatResponse && chatResponse.success) ? 'Working' : chatResponse ? 'Failed' : 'Not tested'}</span>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold mb-2">Test Instructions:</h3>
          <ol className="list-decimal list-inside space-y-1 text-sm">
            <li>Make sure MongoDB is running (check MongoDB Compass)</li>
            <li>Click &quot;Check Health&quot; - should show status &quot;healthy&quot; or &quot;degraded&quot;</li>
            <li>Click &quot;Create Session&quot; - should create a new session with sessionId</li>
            <li>Type a message and click &quot;Send Message&quot; - should get AI response or fallback</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
