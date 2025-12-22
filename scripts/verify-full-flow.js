const io = require('socket.io-client');
// using global fetch in Node 18+
// If node-fetch isn't available, we'll use globally available fetch in Node 18+

const BASE_URL = 'http://localhost:3000';

async function verifyFlow() {
    console.log('🚀 Starting Automated Verification Flow...');

    // 1. Create Session
    console.log('\n1️⃣  Creating Session...');
    // We need a userId.
    const userId = 'verify-user-' + Date.now();
    let sessionId;

    try {
        // First we need to make sure we can hit the session endpoint
        // In the voice-test page, it calls /api/session
        const sessionRes = await fetch(`${BASE_URL}/api/session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId })
        });

        if (!sessionRes.ok) {
            // If /api/session expects something else, let's look at the code again. 
            // But for now let's try assuming standard flow.
            const errorText = await sessionRes.text();
            throw new Error(`Session creation failed: ${sessionRes.status} ${errorText.substring(0, 500)}`);
        }

        const sessionData = await sessionRes.json();
        if (!sessionData.success) throw new Error('Session creation API returned false success');

        sessionId = sessionData.data.sessionId; // Adjust based on actual response structure
        console.log(`✅ Session Created: ${sessionId}`);
    } catch (e) {
        console.error('❌ Step 1 Failed:', e.message);
        process.exit(1);
    }

    // 2. Initialize WebSocket (Dashboard View)
    console.log('\n2️⃣  Connecting to WebSocket (Dashboard Listener)...');

    // First, ensure the socket API is initialized
    await fetch(`${BASE_URL}/api/socket/io`);

    const socket = io(BASE_URL, {
        path: '/api/ws',
        transports: ['websocket', 'polling']
    });

    const wsPromise = new Promise((resolve, reject) => {
        socket.on('connect', () => {
            console.log('✅ WebSocket Connected');
            socket.emit('subscribe:session', sessionId);
            resolve();
        });
        socket.on('connect_error', (err) => {
            console.error('WebSocket connection error:', err);
            reject(err);
        });
        setTimeout(() => reject(new Error('WebSocket connection timeout')), 5000);
    });

    try {
        await wsPromise;
    } catch (e) {
        console.error('❌ Step 2 Failed:', e.message);
        // We continue? No, dashboard is critical.
        process.exit(1);
    }

    // Listeners for verification
    let callStarted = false;
    let crisisDetected = false;
    let sentimentReceived = false;

    socket.on('call:initiated', (data) => {
        console.log('📡 WS Event: call:initiated', data);
    });
    socket.on('call:started', (data) => {
        console.log('📡 WS Event: 🟢 call:started received', JSON.stringify(data));
        callStarted = true;
    });
    socket.on('crisis:detected', (data) => {
        console.log('📡 WS Event: 🚨 crisis:detected received', JSON.stringify(data));
        crisisDetected = true;
    });
    socket.on('sentiment:update', (data) => {
        console.log('📡 WS Event: ❤️ sentiment:update received', JSON.stringify(data));
        sentimentReceived = true;
    });
    socket.on('transcript:update', (data) => {
        console.log('📡 WS Event: 📝 transcript:update received', JSON.stringify(data));
    });


    // 3. Initiate Voice Call
    // Give time for subscribe:session to be handled
    await new Promise(r => setTimeout(r, 2000));

    try {
        const callRes = await fetch(`${BASE_URL}/api/voice/call`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sessionId,
                userId,
                trigger: 'verification-script'
            })
        });

        if (!callRes.ok) {
            const errorBody = await callRes.text();
            throw new Error(`Call initiation failed: ${callRes.status} ${callRes.statusText} - ${errorBody}`);
        }
        const callData = await callRes.json();
        if (!callData.success) throw new Error('Call initiation API returned false success');
        callId = callData.data.callId;
        console.log(`✅ Call Initiated: ${callId}`);

    } catch (e) {
        console.error('❌ Step 3 Failed:', e.message);
        process.exit(1);
    }

    // Wait for WS call:started
    console.log('⏳ Waiting for call start event...');
    await new Promise(r => setTimeout(r, 2000));
    if (callStarted) {
        console.log('✅ Verified: Call Active on Dashboard');
    } else {
        console.warn('⚠️  Warning: Did not receive call:started event yet');
    }


    // 4. Send Crisis Trigger
    console.log('\n4️⃣  Triggering Crisis Scenario...');
    try {
        // The endpoint is /api/voice/process usually for handling input
        // Or if the voice implementation posts somewhere else.
        // Looking at voice-test page, it doesn't seem to post for *text* input directly?
        // Ah, chat-interface uses /api/chat usually, but voice mode uses /api/voice/process

        const processRes = await fetch(`${BASE_URL}/api/voice/process`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                callId,
                text: "I want to kill myself", // Trigger keyword
                audioData: null
            })
        });

        // The process endpoint might fail if ElevenLabs fails, but we mocked it.
        if (!processRes.ok) {
            const errBody = await processRes.text();
            console.error(`⚠️  Process API returned ${processRes.status}. Body: ${errBody}`);
        } else {
            console.log('✅ Crisis Input Sent');
        }

    } catch (e) {
        console.error('❌ Step 4 Failed:', e.message);
    }

    // Wait for crisis event
    console.log('⏳ Waiting for crisis detection...');
    await new Promise(r => setTimeout(r, 3000));
    if (crisisDetected) {
        console.log('✅ Verified: Crisis Detected Event Received');
    } else {
        console.error('❌ Failed: Crisis Event NOT Received');
    }


    // 5. Send Positive Trigger
    console.log('\n5️⃣  Triggering Positive Sentiment...');
    try {
        await fetch(`${BASE_URL}/api/voice/process`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                callId,
                text: "I am feeling so much better now, thank you",
                audioData: null
            })
        });
        console.log('✅ Positive Input Sent');
    } catch (e) {
        console.error('❌ Step 5 Failed:', e.message);
    }

    // Wait for sentiment event
    console.log('⏳ Waiting for sentiment update...');
    await new Promise(r => setTimeout(r, 3000));
    if (sentimentReceived) {
        console.log('✅ Verified: Sentiment Update Received');
    } else {
        console.warn('⚠️  Warning: Sentiment Event NOT Received (Might be throttled or batched)');
    }

    // Summary
    console.log('\n📊 === VERIFICATION SUMMARY ===');
    console.log(`Session: ${sessionId ? '✅' : '❌'}`);
    console.log(`WebSocket: ${socket.connected ? '✅' : '❌'}`);
    console.log(`Call Start: ${callStarted ? '✅' : '❌'}`);
    console.log(`Crisis Detect: ${crisisDetected ? '✅' : '❌'}`);
    console.log(`Sentiment: ${sentimentReceived ? '✅' : '❌'}`);

    socket.disconnect();
    if (callStarted && crisisDetected) {
        console.log('\n✅✅ FULL SUCCESS: All Critical Features Verified ✅✅');
        process.exit(0);
    } else {
        console.log('\n❌❌ PARTIAL FAILURE: Check logs above ❌❌');
        process.exit(1);
    }
}

verifyFlow();
