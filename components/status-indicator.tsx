'use client';

import { useEffect, useState } from 'react';
import type { HealthStatus } from '@/lib/types';

export function StatusIndicator() {
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<HealthStatus>('healthy');
  const [loading, setLoading] = useState(true);

  const checkHealth = async () => {
    try {
      const response = await fetch('/api/health');
      const data = await response.json();
      setStatus(data.status);
      setLoading(false);
    } catch (_err) {
      setStatus('unhealthy');
      setLoading(false);
    }
  };

  useEffect(() => {
    // Wrap in setTimeout to avoid React performance warning for sync state updates in useEffect
    const timer = setTimeout(() => {
      setMounted(true);
      checkHealth();
    }, 0);
    
    const interval = setInterval(checkHealth, 30000); // Check every 30s
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, []);

  const getStatusColor = () => {
    switch (status) {
      case 'healthy': return 'bg-green-500';
      case 'degraded': return 'bg-yellow-500';
      case 'unhealthy': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'healthy': return 'All systems operational';
      case 'degraded': return 'Some systems degraded';
      case 'unhealthy': return 'System issues detected';
      default: return 'Checking status...';
    }
  };

  if (!mounted || loading) return null;

  return (
    <div className="fixed top-4 right-4 flex items-center gap-2 bg-white border rounded-lg px-3 py-2 shadow-sm">
      <div className={`w-2 h-2 rounded-full ${getStatusColor()}`} />
      <span className="text-sm font-medium">{getStatusText()}</span>
    </div>
  );
}
