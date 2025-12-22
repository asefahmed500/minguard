import { NextRequest, NextResponse } from 'next/server';
import type { IncidentsResponse } from '@/lib/types';
import { getIncidentService } from '@/lib/services/incident.service';
import { getTelemetryService } from '@/lib/services/telemetry.service';
import { getUserFriendlyMessage } from '@/lib/utils/helpers';

export async function GET(request: NextRequest) {
  const telemetry = getTelemetryService();

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') as 'open' | 'acknowledged' | 'resolved' | null;
    const limit = parseInt(searchParams.get('limit') || '100');

    // Get incidents
    const incidentService = getIncidentService();
    const incidents = await incidentService.getIncidents(status || undefined, limit);

    const openCount = await incidentService.getOpenCount();

    const response: IncidentsResponse = {
      incidents,
      totalCount: incidents.length,
      openCount,
    };

    return NextResponse.json(response);

  } catch (error) {
    telemetry.log('error', 'Incidents retrieval error', {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: getUserFriendlyMessage('INTERNAL_ERROR'),
      },
      { status: 500 }
    );
  }
}
