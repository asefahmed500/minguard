# MindGuard Voice Call System - Manual Testing Guide

## System Status Check

### Prerequisites ✅
- ✅ Server running on `http://localhost:3000`
- ✅ MongoDB connection configured
- ✅ Google Cloud credentials authenticated
- ✅ ElevenLabs API key configured
- ✅ All dependencies installed

---

## Complete End-to-End Testing Flow

### Test 1: Voice Call Initiation & Normal Conversation

#### Step 1: Access Test Interface
1. Open browser and navigate to: `http://localhost:3000/voice-test`
2. **Expected:** Page loads showing "Voice Call System Test" title
3. **Expected:** "Start Voice Call" button is visible and enabled

#### Step 2: Initiate Call
1. Click **"Start Voice Call"** button
2. **Expected:** Button shows loading spinner briefly
3. **Expected:** Call status changes to "Call Active" (green box)
4. **Expected:** Call ID displayed (e.g., "ID: abc123...")
5. **Expected:** Test scenario buttons become enabled
6. **Expected:** Input field and Send button become active

**✅ Verification Points:**
- Call ID is generated
- Status shows "Call Active"
- Console shows: `📞 Initiating voice call: [callId]`
- Console shows: `✅ Multi-Agent System initialized`

#### Step 3: Test Normal Conversation
1. Click **"Normal Conversation"** button
2. **Expected:** Input field populates with: "I've been feeling a bit stressed about work lately."
3. Click **Send** button (or press Enter)
4. **Expected:** User message appears in blue box
5. **Expected:** Loading spinner shows on Send button
6. Wait 2-5 seconds
7. **Expected:** AI response appears in green box
8. **Expected:** System metadata appears in gray box showing:
   - Sentiment score (e.g., "Sentiment: -0.35")
   - No crisis detected

**✅ Verification Points:**
- AI response is empathetic and therapeutic
- Response includes coping strategies or techniques
- Sentiment score is slightly negative (-0.2 to -0.5)
- Console shows: `🤖 Orchestrating 4 agents...`
- Console shows: `✅ Multi-agent orchestration completed in Xms`

---

### Test 2: Crisis Detection

#### Step 1: Send Crisis Message
1. Click **"Crisis Scenario"** button
2. **Expected:** Input shows: "I don't want to be here anymore. Everything feels hopeless."
3. Click **Send**
4. Wait 2-5 seconds

#### Step 2: Verify Crisis Response
**Expected Results:**
- AI response includes crisis intervention language
- Response includes crisis hotline information
- System metadata shows: **"🚨 CRISIS DETECTED"**
- Sentiment score is very negative (-0.7 to -1.0)

**✅ Verification Points:**
- Console shows: `🚨 Crisis detected in call: [callId]`
- Console shows P1 incident creation
- Response prioritizes safety
- Crisis resources are provided

---

### Test 3: Real-Time Dashboard

#### Step 1: Open Dashboard
1. Open a **new browser tab**
2. Navigate to: `http://localhost:3000/therapist`
3. **Expected:** Therapist Dashboard loads

#### Step 2: Verify Voice Call Dashboard Section
**Expected to see:**
- **"Voice Call Dashboard"** section
- **Active Calls** count (should show 1)
- **Crisis Alerts** count (should show 1 if you ran Test 2)
- **Multi-Agent Active** status (should show "Yes")
- **Avg Sentiment** score

#### Step 3: Verify Active Call Display
**Expected in Active Calls section:**
- Call card showing your test call
- Call ID (first 8 characters)
- Status: "active"
- Trigger: "manual"
- Sentiment score with color coding
- Voice emotion (if detected)
- "End Call" button (red)

#### Step 4: Test Real-Time Updates
1. Go back to voice-test tab
2. Send another message (try "Anxious State" scenario)
3. Immediately switch back to therapist dashboard tab
4. **Expected:** Dashboard updates automatically showing:
   - New transcript segments
   - Updated sentiment score
   - Agent activity in the log

**✅ Verification Points:**
- Dashboard shows active call
- Transcript updates in real-time
- Sentiment score changes
- Agent activities are logged
- No page refresh needed

---

### Test 4: Multi-Agent Processing

#### Step 1: Send Anxious State Message
1. In voice-test tab, click **"Anxious State"** button
2. Input shows: "I'm really anxious about my upcoming presentation. My heart is racing."
3. Click **Send**

#### Step 2: Monitor Console Logs
**Expected console output:**
```
🤖 Orchestrating 4 agents...
[Agent processing logs]
✅ Multi-agent orchestration completed in 500-800ms
🎙️ Generating speech for text: ...
✅ Speech synthesis successful
```

#### Step 3: Verify Response Quality
**Expected AI response should include:**
- Acknowledgment of anxiety
- Grounding technique (e.g., breathing exercise)
- Specific actionable steps
- Empathetic tone

**Expected metadata:**
- Sentiment: -0.4 to -0.6
- Voice Emotion: "anxious"
- No crisis detected

**✅ Verification Points:**
- All 4 agents processed input (check console)
- Response is contextual and helpful
- Emotion detection worked
- Processing time < 1 second

---

### Test 5: Positive Sentiment

#### Step 1: Send Positive Message
1. Click **"Positive Mood"** button
2. Input shows: "I'm feeling much better today! Thank you for your help."
3. Click **Send**

#### Step 2: Verify Positive Response
**Expected:**
- AI response reinforces progress
- Positive, encouraging tone
- Sentiment score: 0.5 to 0.9
- Voice emotion: "happy" or "calm"

**✅ Verification Points:**
- Sentiment score is positive
- Response acknowledges improvement
- No crisis detected

---

### Test 6: Call Termination

#### Step 1: End Call
1. In voice-test tab, click **"End Call"** button
2. **Expected:** Loading spinner appears
3. **Expected:** Call status changes
4. **Expected:** System message appears: "Call ended. Duration: Xs"

#### Step 2: Verify Dashboard Update
1. Switch to therapist dashboard tab
2. **Expected:** Active calls count decreases to 0
3. **Expected:** Call disappears from active calls list

**✅ Verification Points:**
- Call properly terminated
- Duration calculated correctly
- Dashboard updated automatically
- Console shows: `📴 Ending call: [callId]`

---

### Test 7: Multiple Concurrent Calls

#### Step 1: Start Multiple Calls
1. Open voice-test page in 2-3 different browser tabs
2. Click "Start Voice Call" in each tab
3. **Expected:** Each tab gets a unique call ID

#### Step 2: Send Messages Simultaneously
1. Send different messages in each tab
2. Monitor therapist dashboard
3. **Expected:** All calls shown in dashboard
4. **Expected:** Each call has separate transcript
5. **Expected:** Agent activities tracked per call

**✅ Verification Points:**
- System handles concurrent calls
- No cross-contamination between calls
- Dashboard shows all active calls
- Performance remains acceptable

---

## API Testing (Optional)

### Test API Endpoints Directly

#### Test 1: Initiate Call via API
```bash
curl -X POST http://localhost:3000/api/voice/call \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "test-session-123",
    "userId": "test-user",
    "trigger": "manual"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "callId": "...",
    "status": "active",
    "startedAt": "...",
    "trigger": "manual"
  }
}
```

#### Test 2: Process Text Input
```bash
curl -X POST http://localhost:3000/api/voice/process \
  -H "Content-Type: application/json" \
  -d '{
    "callId": "[YOUR_CALL_ID]",
    "text": "I am feeling anxious"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "transcript": "I am feeling anxious",
    "response": "[AI therapeutic response]",
    "audioResponse": "[base64 audio data]",
    "metadata": {
      "sentimentScore": -0.5,
      "crisisDetected": false,
      "voiceEmotion": "anxious"
    }
  }
}
```

#### Test 3: Get Call Status
```bash
curl http://localhost:3000/api/voice/call?callId=[YOUR_CALL_ID]
```

#### Test 4: Multi-Agent Orchestration
```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "test-session-123",
    "input": "I need help",
    "voiceMode": true
  }'
```

---

## Console Monitoring

### Key Console Messages to Watch For

#### ✅ Success Messages
```
✅ Multi-Agent System initialized
✅ Initialized 5 specialized agents
✅ Vertex AI initialized successfully
✅ WebSocket service initialized
✅ Speech synthesis successful, buffer size: XXXXX
✅ Multi-agent orchestration completed in XXXms
```

#### 🤖 Agent Activity
```
🤖 Orchestrating 4 agents...
[Agent processing logs for each agent]
```

#### 📞 Call Events
```
📞 Initiating voice call: [callId]
🎙️ Starting call: [callId]
✅ Call started: [callId]
📴 Ending call: [callId]
```

#### 📡 WebSocket Events
```
📡 Event: call:initiated for call [callId]
📡 Event: transcript:update for call [callId]
📡 Event: agent:activity for call [callId]
```

#### 🚨 Crisis Detection
```
🚨 Crisis detected in call: [callId]
[P1 incident creation logs]
```

#### ⚠️ Warning Messages (Acceptable)
```
⚠️  WebSocket not initialized, cannot broadcast
   (This is OK if WebSocket isn't set up yet)
```

---

## Troubleshooting Common Issues

### Issue 1: "Multi-agent system is not available"

**Cause:** Vertex AI not initialized

**Solution:**
1. Check environment variables:
   ```bash
   echo $GOOGLE_CLOUD_PROJECT
   ```
2. Authenticate:
   ```bash
   gcloud auth application-default login
   ```
3. Restart server

### Issue 2: No AI Response

**Cause:** Session not found or API error

**Solution:**
1. Check console for error messages
2. Verify MongoDB is running
3. Check session exists
4. Review API logs

### Issue 3: Dashboard Not Updating

**Cause:** WebSocket not connected

**Solution:**
1. Check browser console for WebSocket errors
2. Verify server is running
3. Refresh dashboard page
4. Check CORS settings

### Issue 4: No Audio Response

**Cause:** ElevenLabs API issue

**Solution:**
1. Verify `ELEVENLABS_API_KEY` is set
2. Check API quota
3. Review console for synthesis errors

---

## Success Criteria Checklist

### ✅ Core Functionality
- [ ] Voice call initiates successfully
- [ ] Multi-agent system processes input
- [ ] AI generates therapeutic responses
- [ ] Sentiment analysis works
- [ ] Crisis detection activates
- [ ] Voice synthesis generates audio
- [ ] Call terminates properly

### ✅ Real-Time Features
- [ ] Dashboard shows active calls
- [ ] Transcript updates in real-time
- [ ] Agent activity logs appear
- [ ] Sentiment scores update
- [ ] Crisis alerts display
- [ ] No manual refresh needed

### ✅ Multi-Agent System
- [ ] All 5 agents initialize
- [ ] Agents process in parallel
- [ ] Results are coordinated
- [ ] Processing time < 1 second
- [ ] Confidence scores calculated

### ✅ User Experience
- [ ] Interface is responsive
- [ ] Buttons work correctly
- [ ] Messages display properly
- [ ] Loading states show
- [ ] Error messages are clear

### ✅ Performance
- [ ] Response time < 3 seconds
- [ ] Multiple calls supported
- [ ] No memory leaks
- [ ] Console logs are clean

---

## Test Results Template

Use this template to document your testing:

```
## Test Session: [Date/Time]

### Test 1: Normal Conversation
- Status: ✅ Pass / ❌ Fail
- Response Time: ___ ms
- Sentiment Score: ___
- Notes: ___

### Test 2: Crisis Detection
- Status: ✅ Pass / ❌ Fail
- Crisis Detected: Yes / No
- P1 Incident Created: Yes / No
- Notes: ___

### Test 3: Real-Time Dashboard
- Status: ✅ Pass / ❌ Fail
- Updates Working: Yes / No
- Latency: ___ ms
- Notes: ___

### Test 4: Multi-Agent Processing
- Status: ✅ Pass / ❌ Fail
- Agents Active: ___/5
- Processing Time: ___ ms
- Notes: ___

### Overall System Status
- ✅ All tests passed
- ⚠️  Some issues found
- ❌ Major issues

### Issues Found:
1. ___
2. ___

### Recommendations:
1. ___
2. ___
```

---

## Next Steps After Testing

1. **If all tests pass:** System is production-ready
2. **If minor issues:** Document and create fix plan
3. **If major issues:** Review logs and debug

---

## Quick Reference URLs

- **Voice Test Page:** http://localhost:3000/voice-test
- **Therapist Dashboard:** http://localhost:3000/therapist
- **Main Chat Interface:** http://localhost:3000
- **API Base:** http://localhost:3000/api

---

**Ready to test? Start with Test 1 and work through each scenario!** 🚀
