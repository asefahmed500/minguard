import { NextRequest, NextResponse } from 'next/server';
import type { HealthResponse, ServiceStatus } from '@/lib/types';
import { isConnected } from '@/lib/utils/mongodb';
import { getTelemetryService } from '@/lib/services/telemetry.service';

export async function GET(_request: NextRequest) {
  const startTime = Date.now();
  const telemetry = getTelemetryService();

  try {
    let mongoAvailable = false;
    try {
      mongoAvailable = isConnected();
    } catch (_err) {
      mongoAvailable = false;
    }

    const mongoStatus: ServiceStatus = {
      available: mongoAvailable,
      latency: 0,
    };

    // Check Vertex AI (basic check - just verify env vars exist)
    const vertexAIStatus: ServiceStatus = {
      available: !!process.env.GOOGLE_CLOUD_PROJECT,
      latency: 0,
    };

    if (!vertexAIStatus.available) {
      vertexAIStatus.error = 'GOOGLE_CLOUD_PROJECT not configured';
    }

    // Check Datadog (basic check)
    const datadogStatus: ServiceStatus = {
      available: true, // Always available in degraded mode
      latency: 0,
    };

    // Determine overall status
    const allHealthy = mongoStatus.available && vertexAIStatus.available && datadogStatus.available;
    const someDegraded = !mongoStatus.available || !vertexAIStatus.available;

    const status = allHealthy ? 'healthy' : someDegraded ? 'degraded' : 'unhealthy';

    const latency = Date.now() - startTime;

    const response: HealthResponse = {
      status,
      services: {
        vertexAI: vertexAIStatus,
        datadog: datadogStatus,
        mongodb: mongoStatus,
      },
      latency,
    };

    // Emit health check metric
    telemetry.emitMetric('health.check', status === 'healthy' ? 1 : 0, {
      status,
    });

    return NextResponse.json(response);

  } catch (error) {
    telemetry.log('error', 'Health check error', {
      error: String(error),
    });

    return NextResponse.json<HealthResponse>(
      {
        status: 'unhealthy',
        services: {
          vertexAI: { available: false, error: 'Health check failed' },
          datadog: { available: false, error: 'Health check failed' },
          mongodb: { available: false, error: 'Health check failed' },
        },
        latency: Date.now() - startTime,
      },
      { status: 503 }
    );
  }
}