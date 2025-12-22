const fetch = require('node-fetch');

async function testImprovedResponses() {
  console.log('🧪 Testing Improved AI Responses\n');
  
  // Create a test session first
  const sessionRes = await fetch('http://localhost:3000/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'test-user-' + Date.now() })
  });
  const session = await sessionRes.json();
  const sessionId = session.data.sessionId;
  
  console.log('✅ Session created:', sessionId, '\n');
  
  const testMessages = [
    'I am feeling anxious',
    'I feel stressed about work',
    'I am having trouble sleeping',
    'I feel lonely today'
  ];
  
  for (const message of testMessages) {
    console.log('📤 User:', message);
    
    const res = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, message })
    });
    
    const data = await res.json();
    
    if (data.success) {
      console.log('🤖 AI Response:');
      console.log(data.data.response);
      console.log('\n' + '='.repeat(80) + '\n');
    } else {
      console.log('❌ Error:', data.error, '\n');
    }
    
    // Wait a bit between messages
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

testImprovedResponses().catch(console.error);
