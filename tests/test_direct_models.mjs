async function testModels() {
  const models = ['gemini-2.5-flash', 'groq-llama-3.3-70b', 'mistral-large-latest', 'kira-3.5-pro', 'codestral-latest'];
  for (const m of models) {
    try {
      const res = await fetch('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: 'test-' + Date.now(),
          messages: [{ role: 'user', content: 'Say Hello World in one word.' }],
          modelId: m,
          webSearch: false,
          toolsEnabled: []
        })
      });
      const text = await res.text();
      const hasDelta = text.includes('"type":"delta"');
      console.log(m, '->', res.status, hasDelta ? 'SUCCESS' : 'FAILED', text.slice(0, 120).replace(/\n/g, ' '));
    } catch (e) {
      console.log(m, '-> ERROR:', e.message);
    }
  }
}
testModels();
