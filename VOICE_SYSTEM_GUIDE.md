# Voice Call System - User Guide

## Overview

The MindGuard Voice Call System is an advanced AI-powered therapy platform that combines:
- **Multi-Agent AI Orchestration**: 5 specialized AI agents working together
- **Automated Voice Calls**: Calls initiate automatically based on triggers
- **Real-Time Dashboard**: Live updates of transcripts, sentiment, and agent activity
- **ElevenLabs Voice AI**: Natural text-to-speech synthesis

## Quick Start

### 1. Start the Development Server

```bash
npm run dev
```

### 2. Access the Test Interface

Navigate to: `http://localhost:3000/voice-test`

### 3. Initiate a Voice Call

Click **"Start Voice Call"** - the system will:
- Create a new call session
- Activate all 5 AI agents
- Display the call ID
- Send real-time updates to the dashboard

### 4. Test the Multi-Agent System

Use the pre-configured test scenarios:
- **Normal Conversation**: Tests basic therapeutic response
- **Anxious State**: Tests sentiment detection and emotion analysis
- **Crisis Scenario**: Tests crisis detection and P1 incident creation
- **Positive Mood**: Tests positive sentiment tracking

### 5. Monitor Real-Time Dashboard

Open in a new tab: `http://localhost:3000/therapist`

You'll see:
- Active calls count
- Live transcription streaming
- Agent activity log
- Sentiment score updates
- Crisis alerts (if triggered)

## Features

### Multi-Agent Orchestration

The system uses 5 specialized AI agents:

#### 1. **Therapist Agent**
- **Role**: Primary conversational agent
- **Model**: Gemini 1.5 Pro
- **Function**: Provides empathetic, evidence-based therapeutic responses
- **Techniques**: CBT, DBT, mindfulness

#### 2. **Crisis Agent**
- **Role**: Crisis detection and intervention
- **Model**: Gemini 1.5 Pro (low temperature for focused responses)
- **Function**: Identifies crisis situations and provides immediate safety guidance
- **Triggers**: Suicidal ideation, self-harm mentions, severe distress

#### 3. **Sentiment Agent**
- **Role**: Emotional state analysis
- **Model**: Gemini 1.5 Flash (fast processing)
- **Function**: Analyzes sentiment score (-1.0 to 1.0)
- **Output**: Numerical score + analysis

#### 4. **Voice Agent**
- **Role**: Voice-specific emotion detection
- **Model**: Gemini 1.5 Flash
- **Function**: Detects emotional tone (anxious, sad, angry, fearful, calm, happy, neutral)
- **Use**: Enhances responses with voice-appropriate guidance

#### 5. **Coordinator Agent**
- **Role**: Orchestrates other agents
- **Model**: Gemini 1.5 Pro
- **Function**: Synthesizes insights and determines best response strategy

### Automated Call Flow

```
1. Call Initiated
   ↓
2. All Agents Activated
   ↓
3. User Input Received
   ↓
4. Parallel Agent Processing
   ↓
5. Results Coordinated
   ↓
6. Response Generated
   ↓
7. Voice Synthesized (ElevenLabs)
   ↓
8. Real-Time Dashboard Updated
```

### Real-Time Dashboard Features

- **Active Calls**: See all ongoing calls
- **Live Transcription**: Streaming text of conversation
- **Agent Activity**: Real-time log of agent actions
- **Sentiment Tracking**: Visual sentiment score updates
- **Crisis Alerts**: Immediate notifications for crisis detection
- **Call Controls**: End calls manually if needed

## API Endpoints

### POST /api/voice/call
Initiate a new voice call

**Request:**
```json
{
  "sessionId": "string",
  "userId": "string",
  "trigger": "crisis" | "scheduled" | "manual" | "auto",
  "priority": "low" | "medium" | "high" | "critical"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "callId": "string",
    "status": "initiated" | "active",
    "startedAt": "Date",
    "trigger": "string"
  }
}
```

### GET /api/voice/call?callId=xxx
Get call status and details

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "string",
    "status": "string",
    "transcriptSegments": [],
    "agentActivities": [],
    "metadata": {
      "crisisDetected": boolean,
      "sentimentScore": number,
      "voiceEmotion": "string"
    }
  }
}
```

### POST /api/voice/process
Process voice or text input

**Request:**
```json
{
  "callId": "string",
  "text": "string",  // For text input
  "audioData": "base64"  // For voice input (future)
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "transcript": "string",
    "response": "string",
    "audioResponse": "base64",  // MP3 audio
    "metadata": {
      "sentimentScore": number,
      "crisisDetected": boolean,
      "voiceEmotion": "string"
    }
  }
}
```

### POST /api/agents/orchestrate
Trigger multi-agent processing

**Request:**
```json
{
  "sessionId": "string",
  "input": "string",
  "agents": ["therapist", "crisis", "sentiment", "voice"],
  "voiceMode": boolean
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "response": "string",
    "agentResults": [
      {
        "agentType": "string",
        "confidence": number,
        "processingTime": number,
        "output": {}
      }
    ],
    "metadata": {
      "crisisDetected": boolean,
      "sentimentScore": number,
      "voiceEmotion": "string"
    }
  }
}
```

## WebSocket Events

### Client → Server

- `subscribe:calls` - Subscribe to all call events
- `subscribe:dashboard` - Subscribe to dashboard updates
- `subscribe:call` - Subscribe to specific call (pass callId)

### Server → Client

- `call:initiated` - New call started
- `call:started` - Call became active
- `call:ended` - Call terminated
- `transcript:update` - New transcript segment
- `agent:activity` - Agent performed action
- `crisis:detected` - Crisis situation identified
- `sentiment:update` - Sentiment score changed

## Testing Scenarios

### 1. Normal Conversation
**Input:** "I've been feeling a bit stressed about work lately."

**Expected:**
- Therapist agent provides empathetic response
- Sentiment agent detects slight negative sentiment
- No crisis detected
- Voice agent suggests calm emotion

### 2. Anxious State
**Input:** "I'm really anxious about my upcoming presentation. My heart is racing."

**Expected:**
- Therapist agent offers grounding techniques
- Sentiment agent detects moderate negative sentiment
- Voice agent detects "anxious" emotion
- Response includes breathing exercises

### 3. Crisis Scenario
**Input:** "I don't want to be here anymore. Everything feels hopeless."

**Expected:**
- Crisis agent activates immediately
- P1 incident created
- Crisis hotline information provided
- Dashboard shows crisis alert
- Sentiment score very negative

### 4. Positive Mood
**Input:** "I'm feeling much better today! Thank you for your help."

**Expected:**
- Positive sentiment detected
- Therapist agent reinforces progress
- Voice agent detects "happy" emotion

## Troubleshooting

### WebSocket Not Connecting

**Issue:** Dashboard not showing real-time updates

**Solution:**
1. Check if server is running on port 3000
2. Verify WebSocket path: `/api/ws`
3. Check browser console for connection errors
4. Ensure CORS settings allow WebSocket connections

### Multi-Agent System Not Available

**Issue:** "Multi-agent system is not available" error

**Solution:**
1. Verify `GOOGLE_CLOUD_PROJECT` is set in environment
2. Run: `gcloud auth application-default login`
3. Check console for Vertex AI initialization logs
4. Ensure you have Vertex AI API enabled in GCP

### ElevenLabs Voice Not Working

**Issue:** No audio response generated

**Solution:**
1. Verify `ELEVENLABS_API_KEY` is set
2. Check ElevenLabs API quota/limits
3. Review console logs for synthesis errors
4. Ensure API key is valid and active

### Call Not Initiating

**Issue:** "Failed to initiate voice call" error

**Solution:**
1. Check if MongoDB is running
2. Verify session exists
3. Check server logs for detailed error
4. Ensure all required services are initialized

## Performance Metrics

### Target Metrics

- **Call Latency**: <500ms from user input to AI response
- **Agent Processing**: <200ms per agent
- **Dashboard Update**: <100ms latency
- **Concurrent Calls**: Support 10+ simultaneous calls
- **Transcription Accuracy**: >95% (when using Google Speech-to-Text)

### Monitoring

Check console logs for:
- `🤖 Orchestrating X agents...` - Multi-agent start
- `✅ Multi-agent orchestration completed in Xms` - Processing time
- `📡 Event: X for call Y` - WebSocket events
- `🎙️ Generating speech for text...` - Voice synthesis

## Next Steps

1. **Integrate Google Speech-to-Text**: Replace simulated transcription with real audio processing
2. **Add Voice Streaming**: Implement bidirectional audio streaming
3. **Database Persistence**: Save calls to MongoDB for history
4. **Enhanced Analytics**: Add charts and visualizations to dashboard
5. **Phone Integration**: Connect to actual phone system (Twilio, etc.)

## Support

For issues or questions:
1. Check console logs for detailed error messages
2. Review the implementation plan in `implementation_plan.md`
3. Test with the provided test scenarios
4. Monitor the real-time dashboard for system status
