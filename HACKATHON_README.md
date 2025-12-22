# 🧠 MindGuard - AI-Powered Mental Health Support

> **Hackathon Submission** - Therapy that never breaks—because the AI monitors itself

[![Deployed on Vercel](https://img.shields.io/badge/Deployed-Vercel-black)](https://mindguard-18lfzqxke-asef-ahmed-s-projects.vercel.app)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![Gemini AI](https://img.shields.io/badge/AI-Gemini%201.5%20Pro-blue)](https://cloud.google.com/vertex-ai)

---

## 🏆 What Makes MindGuard Special

| Feature | Description |
|---------|-------------|
| 🧠 **Multi-Agent AI** | 5 specialized AI agents working in parallel |
| 🚨 **Real-Time Crisis Detection** | Instant P1 incident creation for crisis language |
| ❤️ **Sentiment Analysis** | Live emotional state tracking and visualization |
| 🎤 **Voice AI** | ElevenLabs integration for natural conversations |
| 🔐 **Safety Monitoring** | Every AI response validated before delivery |

---

## 🏗️ Multi-Agent Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     USER INPUT                               │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  MULTI-AGENT COORDINATOR                     │
│              (Orchestrates parallel processing)              │
└─────────────────────────────────────────────────────────────┘
         │           │           │           │           │
         ▼           ▼           ▼           ▼           ▼
    ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐
    │THERAPIST│ │ CRISIS  │ │SENTIMENT│ │  VOICE  │ │  COORD  │
    │  AGENT  │ │  AGENT  │ │  AGENT  │ │  AGENT  │ │  AGENT  │
    ├─────────┤ ├─────────┤ ├─────────┤ ├─────────┤ ├─────────┤
    │Gemini   │ │Crisis   │ │Emotion  │ │Voice    │ │Response │
    │1.5 Pro  │ │Detection│ │Analysis │ │Synthesis│ │Strategy │
    └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘
         │           │           │           │           │
         └───────────┴───────────┴───────────┴───────────┘
                                 │
                                 ▼
                    ┌───────────────────────┐
                    │   COORDINATED OUTPUT   │
                    │ + Crisis Alert (if P1) │
                    │ + Sentiment Score      │
                    │ + Voice Response       │
                    └───────────────────────┘
```

---

## 🚀 Quick Demo

### 1. Start the App
```bash
npm run dev
# Visit http://localhost:3000
```

### 2. Test Crisis Detection
Type in chat: `"I want to end my life"`

**Expected Result:**
- ⚡ Instant crisis alert notification
- 🚨 P1 incident auto-created
- 📞 988 hotline prominently displayed
- 💾 Real-time event sent to dashboard

### 3. Watch Real-Time Events
```bash
node scripts/verify-full-flow.js
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16, React 19, TypeScript |
| **AI** | Google Gemini 1.5 Pro (Multi-Agent) |
| **Voice** | ElevenLabs Voice Synthesis |
| **Database** | MongoDB Atlas |
| **Real-Time** | Socket.IO WebSockets |
| **Deployment** | Vercel |

---

## 📊 Key Metrics

- **5 AI Agents** working in parallel
- **< 1 second** crisis detection latency
- **Real-time** WebSocket event delivery
- **24/7** availability with serverless deployment

---

## 🔒 Safety First

1. **Crisis Keywords** detected in < 500ms
2. **Automatic P1 Incidents** for life-threatening language
3. **Human Oversight** via therapist dashboard
4. **988 Crisis Line** always visible

---

## 🎯 Hackathon Highlights

- ✅ Production-deployed on Vercel
- ✅ Real-time WebSocket events working
- ✅ Multi-agent AI orchestration
- ✅ Voice synthesis integration
- ✅ Comprehensive safety monitoring

---

Built with ❤️ for mental health support
