import mongoose, { Schema, Document, Model } from 'mongoose';
import type { Case as ICase, CaseContext, SentimentTrend } from '../types';

// Mongoose document interface
export interface CaseDocument extends Document {
  title: string;
  status: 'open' | 'closed';
  createdAt: Date;
  closedAt?: Date;
  context: CaseContext;
}

// Sentiment trend schema
const SentimentTrendSchema = new Schema<SentimentTrend>({
  scores: { type: [Number], required: true },
  average: { type: Number, required: true },
  trend: { 
    type: String, 
    enum: ['improving', 'stable', 'degrading'], 
    required: true 
  }
}, { _id: false });

// Case context schema
const CaseContextSchema = new Schema<CaseContext>({
  sessionId: { type: String, required: true },
  userId: { type: String, required: true },
  sentimentTrend: { type: SentimentTrendSchema, required: true },
  reason: { type: String, required: true }
}, { _id: false });

// Case schema
const CaseSchema = new Schema<CaseDocument>({
  title: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['open', 'closed'], 
    required: true,
    default: 'open',
    index: true
  },
  createdAt: { type: Date, required: true, default: Date.now, index: true },
  closedAt: { type: Date },
  context: { type: CaseContextSchema, required: true }
}, {
  timestamps: true,
  collection: 'cases'
});

// Add indexes for common queries
CaseSchema.index({ status: 1, createdAt: -1 });
CaseSchema.index({ 'context.sessionId': 1 });
CaseSchema.index({ 'context.userId': 1 });

// Convert to plain Case object
CaseSchema.methods.toCase = function(): ICase {
  return {
    id: this._id.toString(),
    title: this.title,
    status: this.status,
    createdAt: this.createdAt,
    closedAt: this.closedAt,
    context: this.context
  };
};

// Prevent model recompilation in development
export const CaseModel: Model<CaseDocument> = 
  mongoose.models.Case || mongoose.model<CaseDocument>('Case', CaseSchema);
