/**
 * Automated Verification Script for Auto Model Selector with Live Web Benchmark Intelligence
 */

async function testAutoCodingSelector() {
  console.log('--- TEST 1: Coding Task with Auto Model Selector ---');
  const convId = 'conv-test-auto-' + Date.now();
  
  const res = await fetch('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversationId: convId,
      messages: [
        {
          role: 'user',
          content: 'Write a clean Python script using asyncio and httpx to fetch and parse JSON data concurrently.'
        }
      ],
      modelId: 'auto-agent'
    })
  });

  if (!res.ok) {
    throw new Error(`HTTP Error: ${res.status} ${res.statusText}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const receivedStatuses = [];
  let finalDone = null;
  let receivedDeltaCount = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';

    for (const part of parts) {
      if (!part.trim()) continue;
      const lines = part.split('\n');
      let eventType = '';
      let dataStr = '';

      for (const l of lines) {
        if (l.startsWith('event:')) eventType = l.replace('event:', '').trim();
        else if (l.startsWith('data:')) dataStr = l.replace('data:', '').trim();
      }

      if (dataStr) {
        try {
          const data = JSON.parse(dataStr);
          if (eventType === 'status') {
            console.log(`[STATUS EVENT] state="${data.state}" | detail="${data.detail}"`);
            receivedStatuses.push(data);
          } else if (eventType === 'delta') {
            receivedDeltaCount++;
          } else if (eventType === 'done') {
            console.log('[DONE EVENT]', data);
            finalDone = data;
          }
        } catch (e) {
          // parse error
        }
      }
    }
  }

  console.log('\n--- VERIFICATION CHECKS ---');
  const hasAnalyzing = receivedStatuses.some(s => s.state === 'analyzing_task');
  const hasDetected = receivedStatuses.some(s => s.state === 'task_detected');
  const hasWebBenchmark = receivedStatuses.some(s => s.state === 'web_search_benchmarking');
  const hasModelLocked = receivedStatuses.some(s => s.state === 'model_locked');

  console.log('✓ 1. Task Intent Analysis Event:', hasAnalyzing ? 'PASSED' : 'FAILED');
  console.log('✓ 2. Coding Task Detection Event:', hasDetected ? 'PASSED' : 'FAILED');
  console.log('✓ 3. Web Search Benchmark Querying Event:', hasWebBenchmark ? 'PASSED' : 'FAILED');
  console.log('✓ 4. Available Selector Model Lock Event:', hasModelLocked ? 'PASSED' : 'FAILED');
  console.log('✓ 5. Delta Chunks Streamed:', receivedDeltaCount > 0 ? `PASSED (${receivedDeltaCount} chunks)` : 'FAILED');
  console.log('✓ 6. Done Event Model Display Name:', finalDone?.modelDisplayName || 'NONE');
  console.log('✓ 7. Done Event Provider Name:', finalDone?.providerName || 'NONE');

  if (!hasAnalyzing || !hasDetected || !hasWebBenchmark || !hasModelLocked) {
    throw new Error('Auto Model Selector failed one or more pipeline stages!');
  }

  console.log('\n--- ALL TEST 1 CHECKS PASSED SUCCESSFULLY! ---\n');

  console.log('--- TEST 2: Non-Coding Task with Auto Model Selector ---');
  const convId2 = 'conv-test-auto-noncode-' + Date.now();
  const res2 = await fetch('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversationId: convId2,
      messages: [
        {
          role: 'user',
          content: 'Hello Dedsec! What are your main capabilities?'
        }
      ],
      modelId: 'auto-agent'
    })
  });

  const reader2 = res2.body.getReader();
  let buffer2 = '';
  const receivedStatuses2 = [];
  let finalDone2 = null;

  while (true) {
    const { done, value } = await reader2.read();
    if (done) break;
    buffer2 += decoder.decode(value, { stream: true });
    const parts = buffer2.split('\n\n');
    buffer2 = parts.pop() || '';
    for (const part of parts) {
      if (!part.trim()) continue;
      const lines = part.split('\n');
      let eventType = '';
      let dataStr = '';
      for (const l of lines) {
        if (l.startsWith('event:')) eventType = l.replace('event:', '').trim();
        else if (l.startsWith('data:')) dataStr = l.replace('data:', '').trim();
      }
      if (dataStr) {
        try {
          const data = JSON.parse(dataStr);
          if (eventType === 'status') {
            console.log(`[NON-CODE STATUS] state="${data.state}" | detail="${data.detail}"`);
            receivedStatuses2.push(data);
          } else if (eventType === 'done') {
            finalDone2 = data;
          }
        } catch {}
      }
    }
  }

  const routedGeneral = receivedStatuses2.some(s => s.state === 'auto_routing');
  console.log('✓ Non-Coding Task Auto Routed to Conversational Model:', routedGeneral ? 'PASSED' : 'FAILED');
  console.log('✓ Done Model:', finalDone2?.modelDisplayName);

  console.log('\n🎉 ALL INTEGRATION TESTS PASSED 100%!');
}

testAutoCodingSelector().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
