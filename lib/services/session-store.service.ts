import type { Session, Message, SessionSummary } from '../types';
import { SessionModel } from '../models/session.model';
import { connectDB } from '../utils/mongodb';
import { v4 as uuidv4 } from 'uuid';

/**
 * Session Store - Manages therapy session persistence with MongoDB
 * Handles CRUD operations for sessions and message history
 */
export class SessionStore {
  /**
   * Create a new session
   * @param userId - User identifier
   * @returns New session
   */
  async create(userId: string): Promise<Session> {
    await connectDB();

    const sessionDoc = new SessionModel({
      userId,
      startedAt: new Date(),
      messages: [],
      consentGiven: false,
    });

    await sessionDoc.save();

    return {
      id: sessionDoc._id.toString(),
      userId: sessionDoc.userId,
      startedAt: sessionDoc.startedAt,
      messages: sessionDoc.messages,
      consentGiven: sessionDoc.consentGiven,
    };
  }

  /**
   * Get a session by ID
   * @param sessionId - Session identifier
   * @returns Session or undefined if not found
   */
  async get(sessionId: string): Promise<Session | undefined> {
    await connectDB();

    const sessionDoc = await SessionModel.findById(sessionId);

    if (!sessionDoc) {
      return undefined;
    }

    return {
      id: sessionDoc._id.toString(),
      userId: sessionDoc.userId,
      startedAt: sessionDoc.startedAt,
      messages: sessionDoc.messages,
      consentGiven: sessionDoc.consentGiven,
    };
  }

  /**
   * Update a session
   * @param sessionId - Session identifier
   * @param updates - Partial session updates
   * @returns Updated session
   */
  async update(sessionId: string, updates: Partial<Session>): Promise<Session> {
    await connectDB();

    const sessionDoc = await SessionModel.findByIdAndUpdate(
      sessionId,
      { $set: updates },
      { new: true }
    );

    if (!sessionDoc) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    return {
      id: sessionDoc._id.toString(),
      userId: sessionDoc.userId,
      startedAt: sessionDoc.startedAt,
      messages: sessionDoc.messages,
      consentGiven: sessionDoc.consentGiven,
    };
  }

  /**
   * Add a message to a session
   * @param sessionId - Session identifier
   * @param message - Message to add
   */
  async addMessage(sessionId: string, message: Message): Promise<void> {
    await connectDB();

    await SessionModel.findByIdAndUpdate(
      sessionId,
      { $push: { messages: message } }
    );
  }

  /**
   * Set consent status for a session
   * @param sessionId - Session identifier
   * @param consent - Consent status
   */
  async setConsent(sessionId: string, consent: boolean): Promise<void> {
    await connectDB();

    await SessionModel.findByIdAndUpdate(
      sessionId,
      { $set: { consentGiven: consent } }
    );
  }

  /**
   * Delete a session
   * @param sessionId - Session identifier
   */
  async delete(sessionId: string): Promise<void> {
    await connectDB();

    await SessionModel.findByIdAndDelete(sessionId);
  }

  /**
   * Get count of active sessions
   * @returns Number of sessions created in the last 24 hours
   */
  async getActiveCount(): Promise<number> {
    await connectDB();

    const yesterday = new Date();
    yesterday.setHours(yesterday.getHours() - 24);

    const count = await SessionModel.countDocuments({
      startedAt: { $gte: yesterday }
    });

    return count;
  }

  /**
   * Get sessions by user ID
   * @param userId - User identifier
   * @param limit - Maximum number of sessions to return
   * @returns Array of sessions
   */
  async getByUserId(userId: string, limit: number = 10): Promise<Session[]> {
    await connectDB();

    const sessionDocs = await SessionModel.find({ userId })
      .sort({ startedAt: -1 })
      .limit(limit);

    return sessionDocs.map(doc => ({
      id: doc._id.toString(),
      userId: doc.userId,
      startedAt: doc.startedAt,
      messages: doc.messages,
      consentGiven: doc.consentGiven,
    }));
  }

  /**
   * Generate session summary
   * @param sessionId - Session identifier
   * @returns Session summary with metrics
   */
  async getSummary(sessionId: string): Promise<SessionSummary> {
    const session = await this.get(sessionId);

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const messageCount = session.messages.length;
    const duration = Date.now() - session.startedAt.getTime();

    // Calculate average sentiment
    const sentimentScores = session.messages
      .filter(m => m.sentiment !== undefined)
      .map(m => m.sentiment!);

    const averageSentiment = sentimentScores.length > 0
      ? sentimentScores.reduce((a, b) => a + b, 0) / sentimentScores.length
      : 0;

    return {
      sessionId: session.id,
      messageCount,
      duration,
      averageSentiment,
      crisisDetected: false, // Would need to track this in session
      endedAt: new Date(),
    };
  }

  /**
   * Get all sessions (for admin/dashboard)
   * @param limit - Maximum number of sessions to return
   * @returns Array of sessions
   */
  async getAll(limit: number = 50): Promise<Session[]> {
    await connectDB();

    const sessionDocs = await SessionModel.find()
      .sort({ startedAt: -1 })
      .limit(limit);

    return sessionDocs.map(doc => ({
      id: doc._id.toString(),
      userId: doc.userId,
      startedAt: doc.startedAt,
      messages: doc.messages,
      consentGiven: doc.consentGiven,
    }));
  }
}

// Singleton instance using globalThis for Next.js dev mode persistence
const globalForSession = globalThis as unknown as {
  sessionStoreInstance: SessionStore | undefined;
};

export function getSessionStore(): SessionStore {
  if (!globalForSession.sessionStoreInstance) {
    globalForSession.sessionStoreInstance = new SessionStore();
  }
  return globalForSession.sessionStoreInstance;
}
