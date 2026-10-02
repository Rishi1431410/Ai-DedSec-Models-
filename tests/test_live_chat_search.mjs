async function testSearchStream() {
  console.log('Sending live search request to /api/chat...');
  const res = await fetch('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversationId: 'test-search-ui-' + Date.now(),
      messages: [
        {
          role: 'user',
          content: 'search for latest new for owo production project slayer 2 release date'
        }
      ],
      webSearch: true,
      modelId: 'dedsec-ai-v1'
    })
  });

  console.log('Status:', res.status);
  const text = await res.text();
  console.log('Stream length:', text.length);

  const lines = text.split('\n');
  const events = [];
  for (const line of lines) {
    if (line.startsWith('event:')) {
      events.push(line);
    }
  }
  console.log('Event types received:', [...new Set(events)]);

  // Check if search_sources and thinking_step were emitted
  console.log('Has search_sources event:', text.includes('event: search_sources'));
  console.log('Has thinking_step event:', text.includes('event: thinking_step'));
  console.log('Has followUps:', text.includes('What is the gameplay like in Project Slayers 2?'));
  console.log('Has bold headline:', text.includes('**Project Slayers 2** (developed by Ouw Productions) is scheduled to release on **September 18, 2026'));
  console.log('Has raw markdown link dump (should be FALSE):', text.includes('Verified Real-Time Web Sources'));
}

testSearchStream().catch(console.error);
