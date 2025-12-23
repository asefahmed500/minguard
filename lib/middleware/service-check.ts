/**
 * Service Availability Check Middleware
 * Checks if required services are configured before handling API requests
 */

import { NextResponse } from 'next/server';
import { isServiceConfigured, getMissingVariables, getInvalidFormatVariables } from '@/lib/utils/env-validator';
import { getTelemetryService } from '@/lib/services/telemetry.service';

export interface ServiceCheckResult {
  available: boolean;
  response?: NextResponse;
}

/**
 * Creates a 503 Service Unavailable response with user-friendly message
 */
function createServiceUnavailableResponse(
  missingService: string,
  variable?: string
): NextResponse {
  const telemetry = getTelemetryService();
  
  // Log the specific configuration error for debugging
  telemetry.log('error', `Service unavailable: ${missingService}`, {
    service: missingService,
    missingVariable: variable,
    configError: true
  });

  return NextResponse.json(
    {
      success: false,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: `${missingService} service is not configured`,
        variable: variable,
        userMessage: 'Service temporarily unavailable. Please try again later.'
      }
    },
    { status: 503 }
  );
}

/**
 * Checks if MongoDB is available
 */
export function checkMongoDBAvailable(): ServiceCheckResult {
  if (!isServiceConfigured('mongodb')) {
    const missing = getMissingVariables();
    const invalid = getInvalidFormatVariables();
    
    const variable = missing.includes('MONGODB_URI') 
      ? 'MONGODB_URI' 
      : invalid.includes('MONGODB_URI') 
        ? 'MONGODB_URI' 
        : undefined;

    return {
      available: false,
      response: createServiceUnavailableResponse('MongoDB', variable)
    };
  }
  return { available: true };
}

/**
 * Checks if Vertex AI is available
 */
export function checkVertexAIAvailable(): ServiceCheckResult {
  if (!isServiceConfigured('vertexai')) {
    const missing = getMissingVariables();
    const variable = missing.includes('GOOGLE_CLOUD_PROJECT') 
      ? 'GOOGLE_CLOUD_PROJECT' 
      : undefined;

    return {
      available: false,
      response: createServiceUnavailableResponse('Vertex AI', variable)
    };
  }
  return { available: true };
}

/**
 * Checks if all required services for chat are available
 */
export function checkChatServicesAvailable(): ServiceCheckResult {
  // Chat requires both MongoDB and Vertex AI
  const mongoCheck = checkMongoDBAvailable();
  if (!mongoCheck.available) {
    return mongoCheck;
  }

  const vertexCheck = checkVertexAIAvailable();
  if (!vertexCheck.available) {
    return vertexCheck;
  }

  return { available: true };
}

/**
 * Higher-order function to wrap API handlers with service checks
 */
export function withServiceCheck(
  services: ('mongodb' | 'vertexai' | 'datadog')[],
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  for (const service of services) {
    if (!isServiceConfigured(service)) {
      const missing = getMissingVariables();
      const invalid = getInvalidFormatVariables();
      
      let variable: string | undefined;
      if (service === 'mongodb') {
        variable = missing.includes('MONGODB_URI') || invalid.includes('MONGODB_URI') 
          ? 'MONGODB_URI' : undefined;
      } else if (service === 'vertexai') {
        variable = missing.includes('GOOGLE_CLOUD_PROJECT') 
          ? 'GOOGLE_CLOUD_PROJECT' : undefined;
      }

      return Promise.resolve(createServiceUnavailableResponse(service, variable));
    }
  }

  return handler();
}
