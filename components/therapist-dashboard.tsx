'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { VoiceCallDashboard } from './voice-call-dashboard';
import type { Incident, DashboardMetrics } from '@/lib/types';

export function TherapistDashboard() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [incidentsRes] = await Promise.all([
        fetch('/api/incidents?status=open'),
      ]);

      const incidentsData = await incidentsRes.json();
      setIncidents(incidentsData.incidents || []);

      // In a real implementation, we'd have a separate metrics endpoint
      setMetrics({
        activeSessionCount: 1,
        averageSentiment: 0.85,
        safetyViolationCount: 0,
        openIncidentCount: incidentsData.openCount || 0,
        mttr: 1.2 * 60 * 60 * 1000,
      });

      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'P1': return 'bg-red-500';
      case 'P2': return 'bg-orange-500';
      case 'P3': return 'bg-yellow-500';
      case 'P4': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="p-8 space-y-6">
      <h1 className="text-3xl font-bold">Therapist Dashboard</h1>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Open Incidents</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{metrics?.openIncidentCount || 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Active Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{metrics?.activeSessionCount || 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Avg Sentiment</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {metrics?.averageSentiment.toFixed(2) || '0.00'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">MTTR (hours)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {metrics?.mttr ? (metrics.mttr / 1000 / 60 / 60).toFixed(1) : '0.0'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Voice Call Dashboard */}
      <VoiceCallDashboard />

      {/* Incidents List */}
      <Card>
        <CardHeader>
          <CardTitle>Open Incidents</CardTitle>
        </CardHeader>
        <CardContent>
          {incidents.length === 0 ? (
            <p className="text-muted-foreground">No open incidents</p>
          ) : (
            <div className="space-y-3">
              {incidents.map((incident) => (
                <div
                  key={incident.id}
                  className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2 py-1 rounded text-xs font-semibold text-white ${getPriorityColor(incident.priority)}`}>
                          {incident.priority}
                        </span>
                        <h3 className="font-semibold">{incident.title}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {incident.context.triggerReason}
                      </p>
                      <div className="text-xs text-muted-foreground">
                        Created: {new Date(incident.createdAt).toLocaleString()}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Session: {incident.context.sessionId.substring(0, 8)}...
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      {incident.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
