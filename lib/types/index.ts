import type { EmotionResult } from '../services/google-ai.service';

// Core domain types for MindGuard therapy platform

export type MessageRole = 'user' | 'assistant';
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type Priority = 'P1' | 'P2' | 'P3' | 'P4';
export type SentimentLabel = 'negative' | 'neutral' | 'positive';
export type SentimentTrendType = 'improving' | 'stable' | 'degrading';
export type SafetySeverity = 'low' | 'medium' | 'high' | 'critical';
export type CrisisSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'open' | 'acknowledged' | 'resolved';
export type SessionStatus = 'active' | 'paused' | 'ended';
export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';
export type ServiceStatus = {
  available: boolean;
  latency?: number;
  error?: string;
};

// Message interface
export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  sentiment?: number;
  emotion?: EmotionResult;
}

// Session interface
export interface Session {
  id: string;
  userId: string;
  startedAt: Date;
  messages: Message[];
  consentGiven: boolean;
}

// Token usage tracking
export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

// Chat response
export interface ChatResponse {
  sessionId: string;
  message: string;
  sentiment: number;
  crisisDetected: boolean;
  safetyPassed: boolean;
  tokenUsage: TokenUsage;
  emotion?: EmotionResult;
  modelUsed?: string;
}

// Session summary
export interface SessionSummary {
  sessionId: string;
  messageCount: number;
  duration: number;
  averageSentiment: number;
  crisisDetected: boolean;
  endedAt: Date;
}

// Safety types
export interface SafetyRule {
  id: string;
  name: string;
  pattern: RegExp | ((text: string) => boolean);
  severity: SafetySeverity;
  fallbackMessage: string;
}

export interface SafetyViolation {
  ruleId: string;
  severity: SafetySeverity;
  description: string;
  matchedContent: string;
}

export interface SafetyResult {
  passed: boolean;
  violations: SafetyViolation[];
  fallbackMessage?: string;
}

// Crisis detection types
export interface CrisisResult {
  detected: boolean;
  confidence: number;
  matchedKeywords: string[];
  severity: CrisisSeverity;
}

// Sentiment analysis types
export interface SentimentResult {
  score: number; // -1 to 1
  label: SentimentLabel;
  confidence: number;
}

export interface SentimentTrend {
  scores: number[];
  average: number;
  trend: SentimentTrendType;
}

export interface DegradationResult {
  degraded: boolean;
  consecutiveNegative: number;
  threshold: number;
}

// Incident types
export interface IncidentContext {
  sessionId: string;
  userId: string;
  conversationHistory: Message[];
  triggerReason: string;
  telemetryData: Record<string, any>;
}

export interface CaseContext {
  sessionId: string;
  userId: string;
  sentimentTrend: SentimentTrend;
  reason: string;
}

export interface Incident {
  id: string;
  priority: Priority;
  title: string;
  status: IncidentStatus;
  createdAt: Date;
  resolvedAt?: Date;
  context: IncidentContext;
  assignee?: string;
}

export interface Case {
  id: string;
  title: string;
  status: 'open' | 'closed';
  createdAt: Date;
  closedAt?: Date;
  context: CaseContext;
}

// API request/response types
export interface ChatRequest {
  sessionId: string;
  message: string;
}

export interface ChatAPIResponse {
  success: boolean;
  data?: {
    response: string;
    crisisDetected: boolean;
    sessionStatus: SessionStatus;
  };
  error?: string;
}

export interface HealthResponse {
  status: HealthStatus;
  services: {
    vertexAI: ServiceStatus;
    datadog: ServiceStatus;
    mongodb: ServiceStatus;
  };
  latency: number;
}

export interface IncidentsResponse {
  incidents: Incident[];
  totalCount: number;
  openCount: number;
}

export interface SessionResponse {
  session: Session;
  metrics: {
    messageCount: number;
    averageSentiment: number;
    duration: number;
  };
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    userMessage: string;
  };
}

// Telemetry span interface (for APM tracing)
export interface Span {
  setTag(key: string, value: string | number | boolean): void;
  finish(): void;
}

// Dashboard metrics
export interface DashboardMetrics {
  activeSessionCount: number;
  averageSentiment: number;
  safetyViolationCount: number;
  openIncidentCount: number;
  mttr: number;
}
