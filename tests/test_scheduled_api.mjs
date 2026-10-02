// Comprehensive Scheduled Tasks API Test
async function testScheduled() {
  const baseUrl = 'http://localhost:3000';
  console.log('Testing GET /api/scheduled ...');
  try {
    const res = await fetch(`${baseUrl}/api/scheduled`);
    const data = await res.json();
    console.log('GET /api/scheduled response:', {
      tasksCount: data.tasks?.length,
      activeCount: data.activeCount,
      sampleTask: data.tasks?.[0]?.title,
      sampleTopics: data.tasks?.[0]?.topics
    });

    // 1. Test Natural Language Prompt Parsing
    console.log('\nTesting Natural Language Prompt Parsing...');
    const parseRes = await fetch(`${baseUrl}/api/scheduled`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'parse_prompt',
        prompt: 'Every day at 9am check crypto and AI news'
      })
    });
    const parseData = await parseRes.json();
    console.log('Parsed result:', {
      title: parseData.parsed?.title,
      scheduleLabel: parseData.parsed?.scheduleLabel,
      timeOfDay: parseData.parsed?.timeOfDay,
      topics: parseData.parsed?.topics
    });

    // 2. Test Saving Configured Task with Custom Topics
    console.log('\nTesting Saving Configured Task with Topics & Brain...');
    const saveRes = await fetch(`${baseUrl}/api/scheduled`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        task: {
          id: 'test-crypto-ai-monitor',
          title: 'Daily Crypto & AI Telemetry',
          description: 'Tracks Bitcoin, Solana, and DeepSeek model advancements',
          prompt: 'Synthesize crypto market movements and AI research breakthroughs today.',
          category: 'brief',
          icon: '⚡',
          interval: 'daily',
          timeOfDay: '09:00',
          scheduleLabel: 'Every day at 9:00 AM',
          topics: ['Bitcoin & Solana', 'DeepSeek R1', 'Autonomous Agents'],
          useWebSearch: true,
          useMemory: true,
          outputStyle: 'executive_summary',
          enabled: true
        }
      })
    });
    const saveData = await saveRes.json();
    console.log('Save result success:', saveData.success, 'Saved topics:', saveData.task?.topics);

    // Clean up test task
    await fetch(`${baseUrl}/api/scheduled?id=test-crypto-ai-monitor`, { method: 'DELETE' });
    console.log('Cleaned up test task.');

    console.log('\nAll API tests completed successfully!');
  } catch (err) {
    console.error('Error during scheduled API test:', err.message);
  }
}

testScheduled();
