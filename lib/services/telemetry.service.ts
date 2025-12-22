import type { 
  LogLevel, 
  Priority, 
  Span, 
  IncidentContext, 
  CaseContext, 
  Incident,
  Case 
} from '../types';
import { anonymizeUserId } from '../utils/helpers';

/**
 * Telemetry Service - Manages all Datadog integrations
 * Handles APM traces, custom metrics, structured logging, and incident/case creation
 */
export class TelemetryService {
  private metricsClient: any;
  private tracerEnabled: boolean;
  
  constructor() {
    // Initialize Datadog metrics client if available
    this.tracerEnabled = process.env.DD_TRACE_ENABLED === 'true';
    
    if (this.tracerEnabled) {
      try {
        // Initialize datadog-metrics for custom metrics
        const metrics = require('datadog-metrics');
        this.metricsClient = metrics;
        this.metricsClient.init({
          host: process.env.DD_AGENT_HOST || 'localhost',
          prefix: 'therapy.',
          defaultTags: [`env:${process.env.NODE_ENV || 'development'}`],
        });
      } catch (error) {
        console.warn('Datadog metrics client not available:', error);
      }
    }
  }

  /**
   * Start an APM trace span
   */
  startTrace(name: string, tags?: Record<string, string>): Span {
    if (!this.tracerEnabled) {
      return this.createNoOpSpan();
    }

    try {
      const tracer = require('dd-trace');
      const span = tracer.startSpan(name, {
        tags: tags || {}
      });
      return span;
    } catch (error) {
      console.warn('Failed to start trace:', error);
      return this.createNoOpSpan();
    }
  }

  /**
   * Emit a gauge metric
   */
  emitMetric(name: string, value: number, tags?: Record<string, string>): void {
    if (!this.metricsClient) {
      this.logMetricEmission(name, value, tags);
      return;
    }

    try {
      const tagArray = tags ? Object.entries(tags).map(([k, v]) => `${k}:${v}`) : [];
      this.metricsClient.gauge(name, value, tagArray);
    } catch (error) {
      console.warn('Failed to emit metric:', error);
    }
  }

  /**
   * Increment a counter metric
   */
  incrementCounter(name: string, tags?: Record<string, string>): void {
    if (!this.metricsClient) {
      this.logMetricEmission(name, 1, tags);
      return;
    }

    try {
      const tagArray = tags ? Object.entries(tags).map(([k, v]) => `${k}:${v}`) : [];
      this.metricsClient.increment(name, 1, tagArray);
    } catch (error) {
      console.warn('Failed to increment counter:', error);
    }
  }

  /**
   * Record histogram value
   */
  recordHistogram(name: string, value: number, tags?: Record<string, string>): void {
    if (!this.metricsClient) {
      this.logMetricEmission(name, value, tags);
      return;
    }

    try {
      const tagArray = tags ? Object.entries(tags).map(([k, v]) => `${k}:${v}`) : [];
      this.metricsClient.histogram(name, value, tagArray);
    } catch (error) {
      console.warn('Failed to record histogram:', error);
    }
  }

  /**
   * Log structured message with anonymized user IDs
   */
  log(level: LogLevel, message: string, context?: Record<string, any>): void {
    const anonymizedContext = this.anonymizeContext(context);
    
    const logEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      service: 'mindguard',
      ...anonymizedContext,
    };

    // In production, this would use Datadog's log API
    // For now, we use console with structured formatting
    const logMethod = level === 'error' ? console.error : 
                     level === 'warn' ? console.warn : 
                     level === 'debug' ? console.debug : 
                     console.log;
    
    logMethod(JSON.stringify(logEntry));
  }

  /**
   * Create a P1/P2/P3/P4 incident in Datadog
   */
  async createIncident(
    severity: Priority, 
    title: string, 
    context: IncidentContext
  ): Promise<Incident> {
    const incident: Incident = {
      id: this.generateId(),
      priority: severity,
      title,
      status: 'open',
      createdAt: new Date(),
      context: this.anonymizeIncidentContext(context),
    };

    // Log incident creation
    this.log('warn', `Incident created: ${title}`, {
      incidentId: incident.id,
      priority: severity,
      sessionId: context.sessionId,
      triggerReason: context.triggerReason,
    });

    // Emit incident creation metric
    this.incrementCounter('incident.created', {
      priority: severity,
      reason: context.triggerReason,
    });

    // In production, would call Datadog Incident API
    // For now, we store in MongoDB via IncidentService
    
    return incident;
  }

  /**
   * Create a case in Datadog for tracking
   */
  async createCase(title: string, context: CaseContext): Promise<Case> {
    const caseItem: Case = {
      id: this.generateId(),
      title,
      status: 'open',
      createdAt: new Date(),
      context: this.anonymizeCaseContext(context),
    };

    // Log case creation
    this.log('info', `Case created: ${title}`, {
      caseId: caseItem.id,
      sessionId: context.sessionId,
      reason: context.reason,
    });

    // Emit case creation metric
    this.incrementCounter('case.created', {
      reason: context.reason,
    });

    return caseItem;
  }

  /**
   * Anonymize context by hashing user IDs
   */
  private anonymizeContext(context?: Record<string, any>): Record<string, any> {
    if (!context) return {};

    const anonymized = { ...context };
    
    if (anonymized.userId) {
      anonymized.userId = anonymizeUserId(anonymized.userId);
    }

    if (anonymized.user?.id) {
      anonymized.user.id = anonymizeUserId(anonymized.user.id);
    }

    return anonymized;
  }

  /**
   * Anonymize incident context
   */
  private anonymizeIncidentContext(context: IncidentContext): IncidentContext {
    return {
      ...context,
      userId: anonymizeUserId(context.userId),
    };
  }

  /**
   * Anonymize case context
   */
  private anonymizeCaseContext(context: CaseContext): CaseContext {
    return {
      ...context,
      userId: anonymizeUserId(context.userId),
    };
  }

  /**
   * Generate unique ID for incidents/cases
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Create a no-op span when tracing is disabled
   */
  private createNoOpSpan(): Span {
    return {
      setTag: () => {},
      finish: () => {},
    };
  }

  /**
   * Log metric emission when metrics client is not available
   */
  private logMetricEmission(name: string, value: number, tags?: Record<string, string>): void {
    console.log(`[METRIC] ${name}: ${value}`, tags || {});
  }

  /**
   * Flush all pending metrics
   */
  async flush(): Promise<void> {
    if (this.metricsClient?.flush) {
      await this.metricsClient.flush();
    }
  }
}

// Singleton instance
let telemetryInstance: TelemetryService | null = null;

export function getTelemetryService(): TelemetryService {
  if (!telemetryInstance) {
    telemetryInstance = new TelemetryService();
  }
  return telemetryInstance;
}
