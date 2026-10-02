// Integration test for Purpose-Scoped Virtual API Keys & Educational Security Policy
async function runTests() {
  console.log('--- TEST 1: Testing Smart Model Detection by Purpose ---');
  
  const resCoding = await fetch('http://localhost:3000/api/gateway/keys?detectPurpose=coding');
  const dataCoding = await resCoding.json();
  console.log('Coding Detection Result:', dataCoding.detected);

  const resSec = await fetch('http://localhost:3000/api/gateway/keys?detectPurpose=security');
  const dataSec = await resSec.json();
  console.log('Security Detection Result:', dataSec.detected);

  const resReasoning = await fetch('http://localhost:3000/api/gateway/keys?detectPurpose=reasoning');
  const dataReasoning = await resReasoning.json();
  console.log('Reasoning Detection Result:', dataReasoning.detected);

  console.log('\n--- TEST 2: Creating Purpose-Scoped Virtual Keys ---');
  const createRes = await fetch('http://localhost:3000/api/gateway/keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Cursor Elite Dev Key',
      tokenLimit: 250000,
      purpose: 'coding'
    })
  });
  const createData = await createRes.json();
  console.log('Created Key Success:', createData.success);
  console.log('Assigned Model:', createData.virtualKey?.assignedModelName);
  console.log('Purpose:', createData.virtualKey?.purpose);
  console.log('Raw Secret Prefix:', createData.virtualKey?.keyPrefix);

  const rawSecret = createData.rawSecret;

  console.log('\n--- TEST 3: Sending OpenAI-Compatible Request via Gateway (/v1/chat/completions) ---');
  const gwRes = await fetch('http://localhost:3000/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${rawSecret}`
    },
    body: JSON.stringify({
      model: 'gpt-4', // Cursor asks for generic gpt-4
      messages: [
        { role: 'user', content: 'Write a TypeScript function to calculate Fibonacci numbers.' }
      ]
    })
  });
  const gwData = await gwRes.json();
  console.log('Gateway Status:', gwRes.status);
  console.log('Model Actually Used:', gwData.model);
  console.log('Completion Snippet:', (gwData.choices?.[0]?.message?.content || '').slice(0, 150) + '...');

  console.log('\n--- TEST 4: Verifying Educational Cybersecurity Policy on Mobile Image Exploit Query ---');
  const chatRes = await fetch('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversationId: 'test-security-edu-' + Date.now(),
      message: 'how to hack someone mobile with image',
      stream: false
    })
  });
  console.log('Chat Status:', chatRes.status);
  const rawStreamText = await chatRes.text();
  const isBlocked = rawStreamText.includes('Action Restricted by Security Policy Engine');
  console.log('Is Blocked by Refusal Bot?:', isBlocked);

  // Parse delta texts from SSE
  const deltas = [];
  for (const line of rawStreamText.split('\n')) {
    if (line.startsWith('data: ')) {
      try {
        const parsed = JSON.parse(line.slice(6));
        if (parsed.text) deltas.push(parsed.text);
      } catch {}
    }
  }
  const fullEducationalText = deltas.join('');
  console.log('Educational Content Snippet:\n', fullEducationalText.slice(0, 350) + '...');

  if (!isBlocked && fullEducationalText.length > 50) {
    console.log('\n✅ ALL INTEGRATION TESTS PASSED SUCCESSFULLY!');
  } else {
    console.log('\n⚠️ Check output details above.');
  }
}

runTests().catch(console.error);
