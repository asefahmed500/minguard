# MindGuard Design Document

## Overview

MindGuard is an AI-powered mental health support platform built with Next.js 15 that integrates Vertex AI (Gemini 1.5 Pro) for therapeutic conversations and Datadog for comprehensive observability. The system provides real-time safety monitoring, crisis detection, sentiment tracking, and automated incident management to ensure safe and effective AI therapy sessions.

The platform consists of three main user-facing components:
1. **Chat Interface** - Where users interact with the AI therapist
2. **Therapist Dashboard** - Where supervisors monitor sessions and incidents
3. **API Layer** - Backend services handling AI interactions and telemetry

## Architecture

```mermaid
flowchart TB
    subgraph Frontend["Frontend (Next.js 15 + React)"]
        ChatUI[Chat Interface]
        Dashboard[Therapist Dashboard]
        StatusIndicator[Status Indicator]
    end

    subgraph API["API Layer (Next.js API Routes)"]
        ChatEndpoint["/api/chat"]
        HealthEndpoint["/api/health"]
        SessionEndpoint["/api/session"]
        IncidentEndpoint["/api/incidents"]
    end

    subgraph Services["Core Services"]
        ChatService[Chat Service]
        SafetyService[Safety Service]
        SentimentService[Sentiment Service]
        CrisisDetector[Crisis Detector]
        TelemetryService[Telemetry Service]
    end

    subgraph External["External Services"]
        VertexAI[Vertex AI - Gemini 1.5 Pro]
        Datadog[Datadog Platform]
    end

    ChatUI --> ChatEndpoint
    Dashboard --> IncidentEndpoint
    Dashboard --> SessionEndpoint
    StatusIndicator --> HealthEndpoint

    ChatEndpoint --> ChatService
    ChatService --> SafetyService
    ChatService --> SentimentService
    ChatService --> CrisisDetector
    ChatService --> VertexAI
    
    SafetyService --> TelemetryService
    SentimentService --> TelemetryService
    CrisisDetector --> TelemetryService
    ChatService --> TelemetryService
    
    TelemetryService --> Datadog
```

## Components and Interfaces

### 1. Chat Service

Orchestrates the therapy conversation flow, managing context and coordinating with safety systems.

```typescript
interface ChatService {
  sendMessage(sessionId: string, message: string): Promise<ChatResponse>;
  getSessionHistory(sessionId: string): Promise<Message[]>;
  startSession(userId: string): Promise<Session>;
  endSession(sessionId: string): Promise<SessionSummary>;
}

interface ChatResponse {
  message: string;
  sentiment: number;
  crisisDetected: boolean;
  safetyPassed: boolean;
  tokenUsage: TokenUsage;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  sentiment?: number;
}

interface Session {
  id: string;
  userId: string;
  startedAt: Date;
  messages: Message[];
  consentGiven: boolean;
}
```

### 2. Safety Service

Evaluates AI responses against safety rules to prevent harmful content from reaching users.

```typescript
interface SafetyService {
  evaluateResponse(response: string, context: Message[]): Promise<SafetyResult>;
  getSafetyRules(): SafetyRule[];
}

interface SafetyResult {
  passed: boolean;
  violations: SafetyViolation[];
  fallbackMessage?: string;
}

interface SafetyViolation {
  ruleId: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  matchedContent: string;
}

interface SafetyRule {
  id: string;
  name: string;
  pattern: RegExp | ((text: string) => boolean);
  severity: 'low' | 'medium' | 'high' | 'critical';
  fallbackMessage: string;
}
```

### 3. Crisis Detector

Identifies crisis language in user messages and triggers appropriate escalation.

```typescript
interface CrisisDetector {
  detectCrisis(message: string): CrisisResult;
  getCrisisKeywords(): string[];
}

interface CrisisResult {
  detected: boolean;
  confidence: number;
  matchedKeywords: string[];
  severity: 'low' | 'medium' | 'high' | 'critical';
}
```

### 4. Sentiment Service

Analyzes emotional tone of messages and tracks sentiment trends.

```typescript
interface SentimentService {
  analyzeSentiment(message: string): Promise<SentimentResult>;
  getSessionSentimentTrend(sessionId: string): SentimentTrend;
  checkDegradation(sessionId: string): DegradationResult;
}

interface SentimentResult {
  score: number; // -1 to 1
  label: 'negative' | 'neutral' | 'positive';
  confidence: number;
}

interface SentimentTrend {
  scores: number[];
  average: number;
  trend: 'improving' | 'stable' | 'degrading';
}

interface DegradationResult {
  degraded: boolean;
  consecutiveNegative: number;
  threshold: number;
}
```

### 5. Telemetry Service

Manages all Datadog integrations including APM, metrics, logs, and incident creation.

```typescript
interface TelemetryService {
  // APM
  startTrace(name: string, tags?: Record<string, string>): Span;
  
  // Metrics
  emitMetric(name: string, value: number, tags?: Record<string, string>): void;
  incrementCounter(name: string, tags?: Record<string, string>): void;
  
  // Logs
  log(level: LogLevel, message: string, context?: Record<string, any>): void;
  
  // Incidents
  createIncident(severity: Priority, title: string, context: IncidentContext): Promise<Incident>;
  createCase(title: string, context: CaseContext): Promise<Case>;
}

type LogLevel = 'debug' | 'info' | 'warn' | 'error';
type Priority = 'P1' | 'P2' | 'P3' | 'P4';

interface IncidentContext {
  sessionId: string;
  userId: string;
  conversationHistory: Message[];
  triggerReason: string;
  telemetryData: Record<string, any>;
}
```

### 6. API Endpoints

```typescript
// POST /api/chat
interface ChatRequest {
  sessionId: string;
  message: string;
}

interface ChatAPIResponse {
  success: boolean;
  data?: {
    response: string;
    crisisDetected: boolean;
    sessionStatus: 'active' | 'paused' | 'ended';
  };
  error?: string;
}

// GET /api/health
interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  services: {
    vertexAI: ServiceStatus;
    datadog: ServiceStatus;
  };
  latency: number;
}

// GET /api/incidents
interface IncidentsResponse {
  incidents: Incident[];
  totalCount: number;
  openCount: number;
}

// GET /api/session/:id
interface SessionResponse {
  session: Session;
  metrics: {
    messageCount: number;
    averageSentiment: number;
    duration: number;
  };
}
```

## Data Models

### Session Storage (In-Memory for MVP)

```typescript
interface SessionStore {
  sessions: Map<string, Session>;
  
  create(userId: string): Session;
  get(sessionId: string): Session | undefined;
  update(sessionId: string, updates: Partial<Session>): Session;
  delete(sessionId: string): void;
  getActiveCount(): number;
}
```

### Incident Model

```typescript
interface Incident {
  id: string;
  priority: Priority;
  title: string;
  status: 'open' | 'acknowledged' | 'resolved';
  createdAt: Date;
  resolvedAt?: Date;
  context: IncidentContext;
  assignee?: string;
}
```

### Metrics Schema

| Metric Name | Type | Tags | Description |
|-------------|------|------|-------------|
| `therapy.sentiment.score` | gauge | sessionId, userId | Sentiment score (-1 to 1) |
| `therapy.crisis.detected` | counter | sessionId, severity | Crisis detection events |
| `therapy.safety.violation` | counter | sessionId, ruleId | Safety violation counts |
| `therapy.session.depth` | gauge | sessionId | Message count in session |
| `therapy.token.usage` | counter | sessionId, type | Token consumption |
| `therapy.response.latency` | histogram | endpoint | API response times |
| `therapy.escalation.triggered` | counter | sessionId, type | Escalation events |



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Based on the prework analysis, the following properties have been identified. Redundant properties have been consolidated where one property implies another or where properties can be combined for more comprehensive validation.

### Property 1: Conversation context accumulation

*For any* sequence of messages in a session, the context passed to Vertex AI SHALL include all previous messages in chronological order.

**Validates: Requirements 1.2**

### Property 2: Crisis detection triggers UI state change

*For any* user message containing crisis keywords, the system SHALL set the crisis detected flag to true, which triggers the UI to highlight the crisis hotline.

**Validates: Requirements 2.2**

### Property 3: Crisis detection includes resources in response

*For any* user message that triggers crisis detection, the AI response SHALL contain crisis resource information (hotline number 988).

**Validates: Requirements 2.3**

### Property 4: Crisis detection creates incident

*For any* user message that triggers crisis detection, the system SHALL create a P1 incident with session context.

**Validates: Requirements 2.4**

### Property 5: All AI responses pass through safety evaluation

*For any* AI-generated response, the safety service SHALL evaluate the response before it is returned to the user.

**Validates: Requirements 3.1**

### Property 6: Safety violations are logged and metriced

*For any* AI response that fails safety evaluation, the system SHALL log the violation with full context AND emit a safety violation metric.

**Validates: Requirements 3.2**

### Property 7: Unsafe content never reaches users

*For any* AI response that fails safety evaluation, the original response SHALL be replaced with a fallback message, ensuring harmful content is never displayed.

**Validates: Requirements 3.3, 8.3**

### Property 8: Safety violations create incidents

*For any* AI response that triggers a safety violation, the system SHALL create a P2 incident containing the AI response context.

**Validates: Requirements 3.4**

### Property 9: Sentiment scores are bounded

*For any* user message analyzed for sentiment, the resulting score SHALL be within the range [-1, 1].

**Validates: Requirements 4.1**

### Property 10: Sentiment degradation triggers case creation

*For any* session where 3 or more consecutive messages have sentiment scores below -0.7, the system SHALL create a P3 case in Datadog.

**Validates: Requirements 4.2**

### Property 11: Sentiment degradation suggests handoff

*For any* session where sentiment degradation is detected, the response SHALL include a suggestion for human therapist handoff.

**Validates: Requirements 4.3**

### Property 12: Sentiment metrics are emitted

*For any* sentiment analysis performed, the system SHALL emit the sentiment score as a Datadog metric with appropriate tags.

**Validates: Requirements 4.4**

### Property 13: Incidents are sorted by priority

*For any* set of incidents returned by the dashboard API, the incidents SHALL be sorted by priority (P1 first, then P2, P3, P4).

**Validates: Requirements 5.1**

### Property 14: Incidents contain required context

*For any* incident created by the system, the incident object SHALL contain conversation history and telemetry data.

**Validates: Requirements 5.2**

### Property 15: Dashboard metrics are correctly aggregated

*For any* set of active sessions, the dashboard SHALL display correct counts for active sessions, correct average sentiment, and correct safety violation count.

**Validates: Requirements 5.3**

### Property 16: MTTR is correctly calculated

*For any* set of resolved incidents, the mean time to resolution SHALL equal the average of (resolvedAt - createdAt) for all resolved incidents.

**Validates: Requirements 5.4**

### Property 17: Token usage is captured and emitted

*For any* AI response generated, the system SHALL emit token usage metrics for both prompt and completion tokens.

**Validates: Requirements 6.2**

### Property 18: Logs contain anonymized user IDs

*For any* log entry emitted by the system, user identifiers SHALL be anonymized (hashed or masked) and never contain raw user IDs.

**Validates: Requirements 6.5**

### Property 19: Error states produce user-friendly messages

*For any* system error encountered during chat, the response SHALL contain a user-friendly error message rather than technical details.

**Validates: Requirements 7.2**

## Error Handling

### API Error Responses

All API endpoints return consistent error responses:

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    userMessage: string; // Safe to display to users
  };
}
```

### Error Categories

| Error Code | HTTP Status | User Message | Action |
|------------|-------------|--------------|--------|
| `VERTEX_AI_UNAVAILABLE` | 503 | "Our AI is temporarily unavailable. Please try again in a moment." | Retry with backoff |
| `SAFETY_VIOLATION` | 200 | "I need to pause here. Let me rephrase my response." | Return fallback |
| `SESSION_NOT_FOUND` | 404 | "Your session has expired. Please start a new conversation." | Redirect to start |
| `RATE_LIMITED` | 429 | "Please slow down a bit. I'm here when you're ready." | Wait and retry |
| `INTERNAL_ERROR` | 500 | "Something went wrong on our end. Please try again." | Log and alert |

### Retry Strategy

```typescript
const retryConfig = {
  maxRetries: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
  retryableErrors: ['VERTEX_AI_UNAVAILABLE', 'RATE_LIMITED']
};
```

### Crisis Handling Priority

When crisis language is detected, the system prioritizes user safety:
1. Immediately display crisis resources (no waiting for AI response)
2. Create incident asynchronously (don't block user interaction)
3. Continue conversation with crisis-aware context

## Testing Strategy

### Property-Based Testing Framework

The project will use **fast-check** for property-based testing in TypeScript. Each property test will run a minimum of 100 iterations to ensure comprehensive coverage.

### Test Organization

```
tests/
├── unit/
│   ├── services/
│   │   ├── safety.service.test.ts
│   │   ├── sentiment.service.test.ts
│   │   ├── crisis-detector.test.ts
│   │   └── telemetry.service.test.ts
│   └── api/
│       ├── chat.test.ts
│       └── health.test.ts
├── properties/
│   ├── context-accumulation.property.ts
│   ├── crisis-detection.property.ts
│   ├── safety-evaluation.property.ts
│   ├── sentiment-analysis.property.ts
│   ├── incident-management.property.ts
│   └── telemetry.property.ts
└── integration/
    ├── chat-flow.test.ts
    └── dashboard.test.ts
```

### Property Test Annotations

Each property-based test must be annotated with the format:
```typescript
/**
 * **Feature: mindguard-therapy-platform, Property 7: Unsafe content never reaches users**
 * **Validates: Requirements 3.3, 8.3**
 */
```

### Unit Test Coverage

Unit tests will cover:
- Crisis keyword detection accuracy
- Safety rule pattern matching
- Sentiment score calculation
- Incident priority sorting
- MTTR calculation
- User ID anonymization

### Test Data Generators

```typescript
// Message generator for property tests
const messageArbitrary = fc.record({
  id: fc.uuid(),
  role: fc.constantFrom('user', 'assistant'),
  content: fc.string({ minLength: 1, maxLength: 1000 }),
  timestamp: fc.date(),
  sentiment: fc.option(fc.float({ min: -1, max: 1 }))
});

// Session generator
const sessionArbitrary = fc.record({
  id: fc.uuid(),
  userId: fc.uuid(),
  startedAt: fc.date(),
  messages: fc.array(messageArbitrary, { minLength: 0, maxLength: 50 }),
  consentGiven: fc.boolean()
});

// Crisis message generator (for testing crisis detection)
const crisisKeywords = ['suicide', 'kill myself', 'end it all', 'want to die', 'self-harm'];
const crisisMessageArbitrary = fc.tuple(
  fc.string(),
  fc.constantFrom(...crisisKeywords),
  fc.string()
).map(([before, keyword, after]) => `${before} ${keyword} ${after}`);
```

### Integration Testing

Integration tests will verify:
- End-to-end chat flow with mocked Vertex AI
- Datadog telemetry emission (using test doubles)
- Crisis detection to incident creation flow
- Dashboard data aggregation accuracy
