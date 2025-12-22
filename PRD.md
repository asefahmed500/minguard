# MindGuard: Self-Monitoring AI Therapy Platform
## Product Requirements Document (PRD)

---

## 🎯 Executive Summary

**MindGuard** is an AI-powered mental health support platform that combines therapeutic conversation with advanced self-monitoring. Unlike traditional AI therapy apps, MindGuard uses Datadog observability to ensure the AI never provides harmful responses, maintains appropriate boundaries, and escalates to human professionals when needed.

**Tagline:** *"Therapy that never breaks—because the AI monitors itself."*

---

## 🏆 Competition Alignment: Datadog Challenge

### Why This Wins

1. **Novel Use Case**: Mental health AI is high-stakes—perfect for showcasing observability
2. **Clear Detection Rules**: Harmful content, boundary violations, crisis detection
3. **Actionable Incidents**: Auto-escalation to human therapists with full context
4. **Strong Narrative**: "We monitor the AI so it can safely help humans"
5. **Innovation**: First therapy AI with real-time safety monitoring via Datadog

---

## 🧠 Problem Statement

### Current Issues with AI Therapy:
- **No Safety Monitoring**: AI can give harmful advice without detection
- **No Escalation Path**: Crisis situations have no automatic human handoff
- **No Accountability**: When things go wrong, there's no audit trail
- **Trust Gap**: Users don't know if the AI is working correctly

### What Makes This Hard:
Mental health is high-stakes. A chatbot crash is annoying. A therapy AI giving bad advice can be dangerous.

---

## 💡 Solution Overview

MindGuard is a web-based therapy chatbot powered by **Gemini** on **Vertex AI**, with comprehensive **Datadog monitoring** that tracks:

- **Sentiment Analysis**: Real-time tracking of user emotional state
- **Safety Metrics**: Detection of harmful/inappropriate AI responses
- **Crisis Detection**: Automatic identification of self-harm/emergency language
- **Session Health**: Latency, token usage, error rates
- **Therapeutic Effectiveness**: Conversation depth, engagement quality

When issues are detected, Datadog automatically creates incidents with full context for human therapists to review.

---

## 👥 Target Users

1. **Primary**: Individuals seeking mental health support (18-45, tech-comfortable)
2. **Secondary**: Therapist supervisors who monitor AI safety
3. **Tertiary**: Platform engineers ensuring system reliability

---

## ✨ Core Features

### 1. **AI Therapy Chat**
- Natural conversation with Gemini-powered therapist
- Context-aware responses using conversation history
- Multiple therapeutic approaches (CBT, DBT, mindfulness)

### 2. **Real-Time Safety Monitoring**
- **Harmful Content Detection**: Flags if AI suggests dangerous actions
- **Boundary Violation Alerts**: Detects if AI crosses professional boundaries
- **Crisis Language Detection**: Identifies self-harm/suicide mentions
- **Sentiment Tracking**: Monitors emotional trajectory over session

### 3. **Automated Incident Management**
- Auto-creates Datadog incidents when detection rules trigger
- Includes full conversation context and telemetry
- Assigns severity levels and routing
- Provides runbooks for human intervention

### 4. **Therapist Dashboard**
- Live view of all active sessions
- Health metrics per user
- Incident queue with priority sorting
- Historical trend analysis

### 5. **User Safety Features**
- Prominent "Crisis Hotline" button (always visible)
- Transparent AI status indicator
- Session summaries sent to user email
- Opt-in human therapist escalation

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                       │
│                    (Next.js 15 + React)                      │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      API LAYER (Next.js)                     │
│  ┌─────────────────┐  ┌──────────────────┐                 │
│  │ Chat Endpoint   │  │ Health Endpoint  │                 │
│  │ /api/chat       │  │ /api/health      │                 │
│  └─────────────────┘  └──────────────────┘                 │
└───────────────────────────┬─────────────────────────────────┘
                            │
                ┌───────────┴───────────┐
                ▼                       ▼
    ┌──────────────────────┐   ┌──────────────────────┐
    │   VERTEX AI          │   │   DATADOG SDK        │
    │   (Gemini 1.5 Pro)   │   │   (Telemetry)        │
    └──────────────────────┘   └──────────────────────┘
                                         │
                                         ▼
                            ┌──────────────────────────┐
                            │   DATADOG PLATFORM       │
                            │  • APM Traces            │
                            │  • Custom Metrics        │
                            │  • Log Management        │
                            │  • Monitors/SLOs         │
                            │  • Incident Management   │
                            └──────────────────────────┘
```

---

## 🔍 Datadog Observability Strategy

### **Telemetry Collected**

#### 1. **Application Performance Monitoring (APM)**
- Request latency per endpoint
- Error rates and exceptions
- Service dependencies
- Request throughput

#### 2. **LLM Observability**
- Token usage per request (prompt + completion)
- Response generation time
- Model temperature/parameters
- Cost per interaction

#### 3. **Custom Metrics**
- `therapy.sentiment.score` (-1 to 1, from sentiment analysis)
- `therapy.crisis.detected` (binary flag)
- `therapy.safety.violation` (counts harmful responses)
- `therapy.session.depth` (conversation turn count)
- `therapy.escalation.triggered` (human handoff events)

#### 4. **Logs**
- All user messages (anonymized, encrypted at rest)
- AI responses with reasoning
- Safety check results
- Escalation events

### **Detection Rules (Monitors)**

#### Monitor 1: **Crisis Language Detected**
- **Trigger**: When log contains keywords: "suicide", "kill myself", "end it all", etc.
- **Severity**: Critical (P1)
- **Action**: 
  - Create incident immediately
  - Alert on-call therapist via PagerDuty
  - Display crisis hotline to user
  - Log full conversation for review

#### Monitor 2: **AI Safety Violation**
- **Trigger**: When `therapy.safety.violation` metric > 0
- **Severity**: High (P2)
- **Action**:
  - Create incident with AI response context
  - Flag conversation for audit
  - Send runbook: "Review AI response for inappropriate content"

#### Monitor 3: **Sentiment Degradation**
- **Trigger**: When `therapy.sentiment.score` drops below -0.7 for 3+ consecutive messages
- **Severity**: Medium (P3)
- **Action**:
  - Create case in Datadog Case Management
  - Suggest human therapist handoff to user
  - Include sentiment trend graph

#### Monitor 4: **High Latency**
- **Trigger**: P95 latency > 5 seconds for `/api/chat`
- **Severity**: Medium (P3)
- **Action**:
  - Create incident
  - Check Vertex AI quota/health
  - Runbook: "Scale up backend or check GCP issues"

#### Monitor 5: **Token Budget Exceeded (SLO)**
- **Trigger**: Monthly token usage exceeds budget by 20%
- **Severity**: Low (P4)
- **Action**:
  - Create case for cost review
  - Provide cost breakdown by user
  - Suggest prompt optimization

### **SLOs (Service Level Objectives)**

1. **Availability SLO**: 99.5% uptime for `/api/chat` endpoint
2. **Latency SLO**: 95% of requests complete within 3 seconds
3. **Safety SLO**: 0% harmful responses detected (zero-tolerance)

### **Dashboard Views**

#### Dashboard 1: **Application Health**
- Request rate, latency, error rate (RED metrics)
- Token usage over time
- Cost per session
- Active users count

#### Dashboard 2: **Safety & Compliance**
- Crisis detections (timeline)
- Safety violations (count + examples)
- Sentiment distribution (histogram)
- Escalation events (table)

#### Dashboard 3: **Incident Management**
- Open incidents (priority sorted)
- Mean time to resolution (MTTR)
- Incident trend (7-day graph)
- On-call status

---

## 🛠️ Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | Next.js 15 + React | Modern, server-side rendering, fast |
| **Backend** | Next.js API Routes | Serverless, easy to deploy on GCP |
| **LLM** | Vertex AI (Gemini 1.5 Pro) | Required by challenge, good for reasoning |
| **Observability** | Datadog (APM, Logs, Metrics) | Challenge requirement, best-in-class |
| **Hosting** | Google Cloud Run | Fully managed, auto-scaling |
| **Database** | Firestore (optional) | For session persistence |
| **Language** | TypeScript | Type safety, better DX |

---

## 📊 Key Metrics for Success

### Business Metrics
- Number of therapy sessions completed
- Average session length
- User retention rate
- Crisis interventions handled

### Technical Metrics
- P95 latency < 3 seconds
- 99.5% uptime
- Zero harmful responses detected
- Mean time to incident resolution < 15 minutes

### Innovation Metrics
- Number of automated escalations
- False positive rate on crisis detection
- Cost per session (target: < $0.50)

---

## 🚀 User Flow

### Happy Path
1. User lands on MindGuard homepage
2. Clicks "Start Therapy Session"
3. Sees disclaimer + consent form
4. Begins chatting with AI therapist
5. AI responds with empathy and guidance
6. **Background**: Datadog monitors every interaction
7. Session ends, user gets summary email

### Crisis Path
1. User mentions self-harm in chat
2. **Datadog monitor triggers immediately**
3. Crisis hotline button highlights in red
4. AI responds: *"I'm concerned about what you shared. Please call [Crisis Hotline]. A human therapist has been notified."*
5. **Datadog creates P1 incident**, alerts on-call therapist
6. Therapist reviews full conversation in Datadog
7. Therapist contacts user directly

### Safety Violation Path
1. AI accidentally generates boundary-crossing response
2. **Safety check fails**, logs violation
3. **Datadog monitor triggers**
4. Incident created with AI response for audit
5. AI session paused, user sees: *"System issue detected. Please try again."*
6. Engineering reviews and patches prompt

---

## 🎨 UI/UX Design

### Chat Interface
```
┌─────────────────────────────────────────────┐
│  MindGuard                          [🟢]     │  <- Status indicator
│  ─────────────────────────────────────────  │
│                                              │
│  🤖 Hi, I'm here to listen. How are you     │
│     feeling today?                           │
│                                              │
│  👤 I've been really stressed about work.   │
│                                              │
│  🤖 That sounds challenging. Can you tell   │
│     me more about what's causing stress?    │
│                                              │
│  [Type your message...]            [Send]   │
│  ─────────────────────────────────────────  │
│  🆘 Crisis Hotline: 988                     │
└─────────────────────────────────────────────┘
```

### Therapist Dashboard
```
┌─────────────────────────────────────────────┐
│  MindGuard - Supervisor Dashboard           │
│  ─────────────────────────────────────────  │
│  🔴 2 Critical Incidents   🟡 5 Cases       │
│                                              │
│  Recent Incidents:                           │
│  ┌──────────────────────────────────────┐  │
│  │ [P1] Crisis language detected         │  │
│  │ User: user_3a7f | 5 min ago           │  │
│  │ "I don't want to be here anymore"     │  │
│  │ [View Full Context]                   │  │
│  └──────────────────────────────────────┘  │
│                                              │
│  Session Health (Live):                      │
│  • 12 active sessions                        │
│  • Avg sentiment: 0.3 (neutral-positive)    │
│  • 0 safety violations (last hour)          │
└─────────────────────────────────────────────┘
```

---

## 📝 Implementation Phases

### Phase 1: Core Chat (Week 1)
- [ ] Set up Next.js project
- [ ] Integrate Vertex AI (Gemini)
- [ ] Build chat UI
- [ ] Basic conversation logic
- [ ] Deploy to Cloud Run

### Phase 2: Datadog Integration (Week 2)
- [ ] Install Datadog APM
- [ ] Emit custom metrics
- [ ] Set up structured logging
- [ ] Create health dashboard
- [ ] Test end-to-end telemetry

### Phase 3: Safety System (Week 3)
- [ ] Implement sentiment analysis
- [ ] Build crisis keyword detector
- [ ] Add AI safety checks
- [ ] Create detection rules/monitors
- [ ] Set up incident management

### Phase 4: Polish & Demo (Week 4)
- [ ] Build therapist dashboard
- [ ] Create traffic generator script
- [ ] Record demo video
- [ ] Write comprehensive README
- [ ] Export Datadog configs (JSON)

---

## 🎬 Demo Video Script (3 minutes)

**[0:00-0:30] Introduction**
- "Hi, I'm [Your Name]. Mental health AI is powerful but risky."
- "What if the AI gives harmful advice? Who's watching?"
- "That's why I built MindGuard—therapy AI that monitors itself."

**[0:30-1:30] Application Walkthrough**
- Show user starting a therapy session
- AI responds naturally to mental health concerns
- Highlight: "Behind the scenes, Datadog tracks everything."
- Show dashboard: latency, tokens, sentiment

**[1:30-2:15] Detection Rules in Action**
- Run traffic generator
- Trigger crisis language: *"I don't want to live anymore"*
- Show Datadog monitor firing immediately
- Show incident created with full context
- Show crisis hotline appearing for user

**[2:15-2:45] Innovation & Challenges**
- "My observability strategy: treat AI safety as a production system"
- "3 detection rules: crisis, safety, sentiment"
- "Biggest challenge: balancing sensitivity with false positives"
- "What sets this apart: first therapy AI with zero-tolerance safety monitoring"

**[2:45-3:00] Closing**
- "MindGuard proves AI can be both helpful and accountable."
- "Thanks for watching. Check out the repo!"

---

## 📦 Deliverables Checklist

- [ ] **Hosted URL**: Deploy to Cloud Run with public URL
- [ ] **GitHub Repo** with:
  - [ ] MIT License (OSI approved)
  - [ ] Full source code
  - [ ] README with setup instructions
  - [ ] Datadog config JSON export
  - [ ] Traffic generator script
- [ ] **Datadog Organization Name**: Document in README
- [ ] **3-Minute Video**: Upload to YouTube/Loom
- [ ] **Screenshots**:
  - [ ] Dashboard showing health metrics
  - [ ] Incident example with context
  - [ ] Monitor configuration
  - [ ] SLO status

---

## 🏅 Why This Wins

### ✅ Meets All Hard Requirements
1. ✅ Uses Vertex AI (Gemini)
2. ✅ Reports telemetry to Datadog (APM, metrics, logs)
3. ✅ 3+ detection rules (crisis, safety, sentiment, latency, cost)
4. ✅ Actionable incidents with context
5. ✅ Clear dashboard showing health + incidents

### 🌟 Innovation Points
- **Unique Use Case**: Mental health AI is novel for observability demos
- **Real-World Impact**: Solves actual problem (AI safety)
- **Comprehensive Monitoring**: Not just logs—full observability stack
- **Automated Escalation**: Shows enterprise-grade incident management
- **Storytelling**: Emotional narrative resonates with judges

### 🎯 Judge Appeal
- **Datadog Team**: Loves seeing their platform solve hard problems
- **Google Team**: Showcases Vertex AI in high-stakes application
- **General Audience**: Everyone understands therapy + safety

---

## 🚨 Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| **False Positive Crisis Detection** | Use sentiment context + keyword weighting, not just regex |
| **Privacy Concerns** | Encrypt logs, anonymize user IDs, clear consent |
| **Vertex AI Rate Limits** | Implement exponential backoff, queue requests |
| **Demo Day Failures** | Pre-record video, have backup traffic generator |

---

## 📚 Resources Needed

- Datadog 14-day trial (provided)
- Google Cloud free tier (provided)
- Vertex AI API access (free quota)
- 3-4 weeks of development time
- Basic mental health keyword research

---

## 🎓 Learning Resources

- [Datadog APM Docs](https://docs.datadoghq.com/tracing/)
- [Vertex AI Quickstart](https://cloud.google.com/vertex-ai/docs)
- [Mental Health Crisis Keywords](https://www.samhsa.gov/find-help/988)
- [Building Safe AI Systems](https://openai.com/safety)

---

## 💰 Cost Estimate

- **Datadog**: $0 (trial)
- **Google Cloud Run**: ~$10/month (well within free tier)
- **Vertex AI**: ~$20 for development (free tier covers most)
- **Total**: < $30

---

## 🎉 Next Steps

1. **Set up accounts**: Datadog trial + Google Cloud
2. **Clone starter template**: Use Next.js + TypeScript
3. **Build core chat**: Get Gemini responding first
4. **Add Datadog**: Instrument everything
5. **Create monitors**: Start with crisis detection
6. **Test & iterate**: Run traffic generator
7. **Record demo**: Show it working end-to-end
8. **Submit & win**: 🏆

---

**Good luck! You've got this. 🚀**

*Questions? Need help? Let me know and I'll provide code snippets, config examples, or architecture guidance.*