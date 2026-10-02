async function testCodestral() {
  const res = await fetch('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversationId: 'test-codestral-' + Date.now(),
      messages: [{ role: 'user', content: 'Write a quick python one-liner' }],
      modelId: 'codestral-2508'
    })
  });
  console.log('Status:', res.status);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value);
  }
  console.log('Output length:', text.length);
  console.log('Sample events:', text.slice(0, 300));
}

testCodestral().catch(console.error);
