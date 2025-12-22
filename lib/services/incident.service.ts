import type { Incident, IncidentContext, Priority } from '../types';
import { IncidentModel } from '../models/incident.model';
import { CaseModel } from '../models/case.model';
import { connectDB } from '../utils/mongodb';
import { comparePriority, calculateMTTR } from '../utils/helpers';
import { getTelemetryService } from './telemetry.service';

/**
 * Incident Service - Manages incident creation, tracking, and resolution
 * Integrates with Datadog for incident management
 */
export class IncidentService {
  private telemetry = getTelemetryService();

  /**
   * Create a new incident
   * @param priority - Incident priority (P1-P4)
   * @param title - Incident title
   * @param context - Full context including conversation history
   * @returns Created incident
   */
  async createIncident(
    priority: Priority,
    title: string,
    context: IncidentContext
  ): Promise<Incident> {
    await connectDB();

    // Create incident via telemetry service (which logs to Datadog)
    const incident = await this.telemetry.createIncident(priority, title, context);

    // Persist to database
    const incidentDoc = new IncidentModel({
      priority,
      title,
      status: 'open',
      createdAt: incident.createdAt,
      context,
    });

    await incidentDoc.save();

    return {
      id: incidentDoc._id.toString(),
      priority: incidentDoc.priority,
      title: incidentDoc.title,
      status: incidentDoc.status,
      createdAt: incidentDoc.createdAt,
      resolvedAt: incidentDoc.resolvedAt,
      context: incidentDoc.context,
      assignee: incidentDoc.assignee,
    };
  }

  /**
   * Get all incidents sorted by priority
   * @param status - Optional filter by status
   * @param limit - Maximum number to return
   * @returns Array of incidents
   */
  async getIncidents(
    status?: 'open' | 'acknowledged' | 'resolved',
    limit: number = 100
  ): Promise<Incident[]> {
    await connectDB();

    const filter = status ? { status } : {};

    const incidentDocs = await IncidentModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit);

    const incidents = incidentDocs.map(doc => ({
      id: doc._id.toString(),
      priority: doc.priority,
      title: doc.title,
      status: doc.status,
      createdAt: doc.createdAt,
      resolvedAt: doc.resolvedAt,
      context: doc.context,
      assignee: doc.assignee,
    }));

    // Sort by priority (P1 first)
    incidents.sort((a, b) => {
      const priorityComparison = comparePriority(a.priority, b.priority);
      if (priorityComparison !== 0) return priorityComparison;
      // If same priority, sort by creation date (newest first)
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    return incidents;
  }

  /**
   * Get incident by ID
   * @param incidentId - Incident identifier
   * @returns Incident or undefined
   */
  async getIncident(incidentId: string): Promise<Incident | undefined> {
    await connectDB();

    const incidentDoc = await IncidentModel.findById(incidentId);

    if (!incidentDoc) {
      return undefined;
    }

    return {
      id: incidentDoc._id.toString(),
      priority: incidentDoc.priority,
      title: incidentDoc.title,
      status: incidentDoc.status,
      createdAt: incidentDoc.createdAt,
      resolvedAt: incidentDoc.resolvedAt,
      context: incidentDoc.context,
      assignee: incidentDoc.assignee,
    };
  }

  /**
   * Update incident status
   * @param incidentId - Incident identifier
   * @param status - New status
   * @param assignee - Optional assignee
   */
  async updateIncident(
    incidentId: string,
    status: 'open' | 'acknowledged' | 'resolved',
    assignee?: string
  ): Promise<Incident> {
    await connectDB();

    const updates: any = { status };
    
    if (assignee) {
      updates.assignee = assignee;
    }

    if (status === 'resolved') {
      updates.resolvedAt = new Date();
    }

    const incidentDoc = await IncidentModel.findByIdAndUpdate(
      incidentId,
      { $set: updates },
      { new: true }
    );

    if (!incidentDoc) {
      throw new Error(`Incident not found: ${incidentId}`);
    }

    // Log status change
    this.telemetry.log('info', `Incident status updated`, {
      incidentId,
      newStatus: status,
      assignee,
    });

    return {
      id: incidentDoc._id.toString(),
      priority: incidentDoc.priority,
      title: incidentDoc.title,
      status: incidentDoc.status,
      createdAt: incidentDoc.createdAt,
      resolvedAt: incidentDoc.resolvedAt,
      context: incidentDoc.context,
      assignee: incidentDoc.assignee,
    };
  }

  /**
   * Get count of open incidents
   */
  async getOpenCount(): Promise<number> {
    await connectDB();

    return await IncidentModel.countDocuments({ 
      status: { $in: ['open', 'acknowledged'] } 
    });
  }

  /**
   * Calculate Mean Time To Resolution
   * @returns MTTR in milliseconds
   */
  async calculateMTTR(): Promise<number> {
    await connectDB();

    const resolvedIncidents = await IncidentModel.find({
      status: 'resolved',
      resolvedAt: { $exists: true },
    });

    return calculateMTTR(resolvedIncidents);
  }

  /**
   * Get incidents for a specific session
   * @param sessionId - Session identifier
   * @returns Array of incidents
   */
  async getIncidentsBySession(sessionId: string): Promise<Incident[]> {
    await connectDB();

    const incidentDocs = await IncidentModel.find({
      'context.sessionId': sessionId,
    }).sort({ createdAt: -1 });

    return incidentDocs.map(doc => ({
      id: doc._id.toString(),
      priority: doc.priority,
      title: doc.title,
      status: doc.status,
      createdAt: doc.createdAt,
      resolvedAt: doc.resolvedAt,
      context: doc.context,
      assignee: doc.assignee,
    }));
  }

  /**
   * Create a case for tracking (P3/P4 events)
   * @param title - Case title
   * @param context - Case context
   */
  async createCase(title: string, context: any): Promise<void> {
    await connectDB();

    // Create case via telemetry
    await this.telemetry.createCase(title, context);

    // Persist to database
    const caseDoc = new CaseModel({
      title,
      status: 'open',
      createdAt: new Date(),
      context,
    });

    await caseDoc.save();
  }

  /**
   * Get incident statistics
   */
  async getStatistics(): Promise<{
    totalIncidents: number;
    openIncidents: number;
    resolvedIncidents: number;
    mttr: number;
    byPriority: Record<Priority, number>;
  }> {
    await connectDB();

    const [total, open, resolved, allIncidents] = await Promise.all([
      IncidentModel.countDocuments(),
      IncidentModel.countDocuments({ status: { $in: ['open', 'acknowledged'] } }),
      IncidentModel.countDocuments({ status: 'resolved' }),
      IncidentModel.find(),
    ]);

    // Count by priority
    const byPriority: Record<Priority, number> = {
      P1: 0,
      P2: 0,
      P3: 0,
      P4: 0,
    };

    for (const incident of allIncidents) {
      byPriority[incident.priority]++;
    }

    const mttr = calculateMTTR(allIncidents);

    return {
      totalIncidents: total,
      openIncidents: open,
      resolvedIncidents: resolved,
      mttr,
      byPriority,
    };
  }
}

// Singleton instance
let incidentServiceInstance: IncidentService | null = null;

export function getIncidentService(): IncidentService {
  if (!incidentServiceInstance) {
    incidentServiceInstance = new IncidentService();
  }
  return incidentServiceInstance;
}
