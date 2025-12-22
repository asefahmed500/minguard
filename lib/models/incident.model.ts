import mongoose, { Schema, Document, Model } from 'mongoose';
import type { Incident as IIncident, IncidentContext, Message } from '../types';

// Mongoose document interface
export interface IncidentDocument extends Document {
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  title: string;
  status: 'open' | 'acknowledged' | 'resolved';
  createdAt: Date;
  resolvedAt?: Date;
  context: IncidentContext;
  assignee?: string;
}

// Message subdocument schema (reused from session)
const MessageSchema = new Schema<Message>({
  id: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, required: true },
  sentiment: { type: Number, min: -1, max: 1 }
}, { _id: false });

// Incident context schema
const IncidentContextSchema = new Schema<IncidentContext>({
  sessionId: { type: String, required: true },
  userId: { type: String, required: true },
  conversationHistory: { type: [MessageSchema], required: true },
  triggerReason: { type: String, required: true },
  telemetryData: { type: Schema.Types.Mixed, required: true }
}, { _id: false });

// Incident schema
const IncidentSchema = new Schema<IncidentDocument>({
  priority: { 
    type: String, 
    enum: ['P1', 'P2', 'P3', 'P4'], 
    required: true,
    index: true
  },
  title: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['open', 'acknowledged', 'resolved'], 
    required: true,
    default: 'open',
    index: true
  },
  createdAt: { type: Date, required: true, default: Date.now, index: true },
  resolvedAt: { type: Date },
  context: { type: IncidentContextSchema, required: true },
  assignee: { type: String }
}, {
  timestamps: true,
  collection: 'incidents'
});

// Add compound indexes for efficient queries
IncidentSchema.index({ status: 1, priority: 1, createdAt: -1 });
IncidentSchema.index({ 'context.sessionId': 1 });
IncidentSchema.index({ 'context.userId': 1 });

// Convert to plain Incident object
IncidentSchema.methods.toIncident = function(): IIncident {
  return {
    id: this._id.toString(),
    priority: this.priority,
    title: this.title,
    status: this.status,
    createdAt: this.createdAt,
    resolvedAt: this.resolvedAt,
    context: this.context,
    assignee: this.assignee
  };
};

// Prevent model recompilation in development
export const IncidentModel: Model<IncidentDocument> = 
  mongoose.models.Incident || mongoose.model<IncidentDocument>('Incident', IncidentSchema);
