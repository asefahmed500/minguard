# Requirements Document

## Introduction

MindGuard is an AI-powered mental health support platform that combines therapeutic conversation with advanced self-monitoring capabilities. The system uses Vertex AI (Gemini) for therapeutic conversations and Datadog observability to ensure the AI never provides harmful responses, maintains appropriate boundaries, and escalates to human professionals when needed. The platform targets individuals seeking mental health support while providing therapist supervisors with monitoring and incident management capabilities.

## Glossary

- **MindGuard System**: The complete AI therapy platform including chat interface, API layer, and monitoring components
- **Therapy Session**: A conversation between a user and the AI therapist within the MindGuard System
- **Crisis Language**: Text containing keywords or phrases indicating self-harm, suicide, or emergency situations
- **Safety Violation**: An AI response that crosses professional boundaries or provides harmful advice
- **Sentiment Score**: A numerical value from -1 to 1 representing the emotional tone of a message
- **Escalation**: The process of alerting human therapists when automated systems detect concerning patterns
- **Detection Rule**: A Datadog monitor configuration that triggers alerts based on specific conditions
- **Incident**: A Datadog-managed event created when detection rules trigger, containing context for human review

## Requirements

### Requirement 1

**User Story:** As a user seeking mental health support, I want to have natural therapeutic conversations with an AI, so that I can receive guidance and emotional support.

#### Acceptance Criteria

1. WHEN a user sends a message to the chat interface THEN the MindGuard System SHALL send the message to Vertex AI and display the AI response within 5 seconds
2. WHEN the AI generates a response THEN the MindGuard System SHALL maintain conversation context from previous messages in the session
3. WHEN a user starts a new session THEN the MindGuard System SHALL display a consent disclaimer before allowing conversation
4. WHEN the AI responds THEN the MindGuard System SHALL generate empathetic responses using therapeutic approaches (CBT, DBT, mindfulness)

### Requirement 2

**User Story:** As a user in crisis, I want immediate access to crisis resources, so that I can get help when I need it most.

#### Acceptance Criteria

1. WHILE a therapy session is active THEN the MindGuard System SHALL display a visible crisis hotline button (988) at all times
2. WHEN the system detects crisis language in user input THEN the MindGuard System SHALL highlight the crisis hotline button in red
3. WHEN crisis language is detected THEN the MindGuard System SHALL include crisis resource information in the AI response
4. WHEN crisis language is detected THEN the MindGuard System SHALL create a P1 incident in Datadog within 10 seconds

### Requirement 3

**User Story:** As a platform operator, I want real-time safety monitoring of AI responses, so that harmful content is detected and addressed immediately.

#### Acceptance Criteria

1. WHEN the AI generates a response THEN the MindGuard System SHALL evaluate the response against safety rules before displaying to the user
2. WHEN a safety violation is detected THEN the MindGuard System SHALL log the violation with full context and increment the safety violation metric
3. WHEN a safety violation is detected THEN the MindGuard System SHALL prevent the harmful response from being displayed and show a fallback message
4. WHEN a safety violation occurs THEN the MindGuard System SHALL create a P2 incident in Datadog with the AI response context

### Requirement 4

**User Story:** As a platform operator, I want sentiment tracking across sessions, so that I can identify users whose emotional state is degrading.

#### Acceptance Criteria

1. WHEN a user sends a message THEN the MindGuard System SHALL analyze and record the sentiment score (-1 to 1)
2. WHEN the sentiment score drops below -0.7 for 3 consecutive messages THEN the MindGuard System SHALL create a P3 case in Datadog
3. WHEN sentiment degradation is detected THEN the MindGuard System SHALL suggest human therapist handoff to the user
4. WHEN recording sentiment THEN the MindGuard System SHALL emit the sentiment score as a custom Datadog metric

### Requirement 5

**User Story:** As a therapist supervisor, I want a dashboard showing active sessions and incidents, so that I can monitor AI safety and intervene when needed.

#### Acceptance Criteria

1. WHEN a supervisor accesses the dashboard THEN the MindGuard System SHALL display all open incidents sorted by priority
2. WHEN viewing an incident THEN the MindGuard System SHALL provide full conversation context and telemetry data
3. WHEN a supervisor accesses the dashboard THEN the MindGuard System SHALL display live session health metrics (active sessions, average sentiment, safety violations)
4. WHEN incidents are resolved THEN the MindGuard System SHALL track and display mean time to resolution (MTTR)

### Requirement 6

**User Story:** As a platform operator, I want comprehensive observability of the system, so that I can ensure reliability and performance.

#### Acceptance Criteria

1. WHEN any API request is made THEN the MindGuard System SHALL emit APM traces to Datadog including latency and error information
2. WHEN the AI generates a response THEN the MindGuard System SHALL log token usage (prompt and completion tokens) as custom metrics
3. WHEN the P95 latency exceeds 5 seconds for the chat endpoint THEN the MindGuard System SHALL create a P3 incident
4. WHEN monthly token usage exceeds budget by 20% THEN the MindGuard System SHALL create a P4 case for cost review
5. WHEN any significant event occurs THEN the MindGuard System SHALL emit structured logs with anonymized user identifiers

### Requirement 7

**User Story:** As a user, I want transparency about the AI system status, so that I can trust the platform is working correctly.

#### Acceptance Criteria

1. WHILE a session is active THEN the MindGuard System SHALL display a status indicator showing system health (green/yellow/red)
2. WHEN a system issue is detected THEN the MindGuard System SHALL display a clear message to the user explaining the situation
3. WHEN a session ends THEN the MindGuard System SHALL provide an option to receive a session summary via email

### Requirement 8

**User Story:** As a platform operator, I want defined service level objectives, so that I can measure and maintain system quality.

#### Acceptance Criteria

1. THE MindGuard System SHALL maintain 99.5% uptime for the chat API endpoint
2. THE MindGuard System SHALL complete 95% of chat requests within 3 seconds
3. THE MindGuard System SHALL maintain zero tolerance for harmful AI responses (0% safety violations reaching users)
