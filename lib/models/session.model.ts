import mongoose, { Schema, Document, Model } from 'mongoose';
import type { Session as ISession } from '../types';

// Mongoose document interface
export interface SessionDocument extends Document {
  userId: string;
  startedAt: Date;
  messages: ISession['messages'];
  consentGiven: boolean;
}

// Message subdocument schema
const MessageSchema = new Schema<ISession['messages'][number]>({
  id: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, required: true },
  sentiment: { type: Number, min: -1, max: 1 }
}, { _id: false });

// Session schema
const SessionSchema = new Schema<SessionDocument>({
  userId: { type: String, required: true, index: true },
  startedAt: { type: Date, required: true, default: Date.now },
  messages: { type: [MessageSchema], default: [] },
  consentGiven: { type: Boolean, required: true, default: false }
}, {
  timestamps: true,
  collection: 'sessions'
});

// Add indexes for common queries
SessionSchema.index({ userId: 1, startedAt: -1 });
SessionSchema.index({ createdAt: -1 });

// Convert to plain Session object
SessionSchema.methods.toSession = function (): ISession {
  return {
    id: this._id.toString(),
    userId: this.userId,
    startedAt: this.startedAt,
    messages: this.messages,
    consentGiven: this.consentGiven
  };
};

// Prevent model recompilation in development
export const SessionModel: Model<SessionDocument> =
  mongoose.models.Session || mongoose.model<SessionDocument>('Session', SessionSchema);
