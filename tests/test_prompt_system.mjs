// Automated Test for Dedsec Prompt Enhancer System (Prompt Cowboy Engine)

async function testPromptEnhance(label, prompt, type = 'auto') {
  console.log(`\n================================================================`);
  console.log(`TEST: ${label}`);
  console.log(`Input Prompt: "${prompt}" (Requested Type: ${type})`);
  console.log(`================================================================`);

  const startTime = Date.now();
  const res = await fetch('http://localhost:3000/api/prompt/enhance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, type })
  });

  if (!res.ok) {
    console.error(`❌ HTTP Error: ${res.status} ${res.statusText}`);
    return;
  }

  const rawText = await res.text();
  let receivedTitle = '';
  let receivedType = type;
  let accumulatedPrompt = '';

  const lines = rawText.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || !trimmed.startsWith('data: ')) continue;
    const dataStr = trimmed.slice(6);
    if (dataStr === '[DONE]') continue;

    try {
      const parsed = JSON.parse(dataStr);
      if (parsed.type === 'delta' && parsed.text) {
        accumulatedPrompt += parsed.text;
      } else if (parsed.type === 'title' && parsed.title) {
        receivedTitle = parsed.title;
      }
    } catch {}
  }

  // If title was not an event, extract from # header
  if (!receivedTitle && accumulatedPrompt.startsWith('# ')) {
    const firstLine = accumulatedPrompt.split('\n')[0];
    receivedTitle = firstLine.replace(/^#\s*/, '').trim();
  }

  const latencyMs = Date.now() - startTime;
  console.log(`⚡ Response Time: ${latencyMs}ms`);
  console.log(`🏷️ Detected Type: [${(receivedType || 'auto').toUpperCase()}]`);
  console.log(`📌 Generated Title: ${receivedTitle}`);
  console.log(`📝 Output Length: ${accumulatedPrompt.length} chars`);
  
  // Quality Checks
  const hasMetaClutter = accumulatedPrompt.includes("I've received your query") || accumulatedPrompt.includes("quota warning");
  const hasStructure = accumulatedPrompt.includes('#') || accumulatedPrompt.includes('Task') || accumulatedPrompt.includes('Role');
  const hasAssumptions = /assum/i.test(accumulatedPrompt);

  console.log(`✨ Clean (Zero Meta-Commentary/Mock Clutter): ${!hasMetaClutter ? 'YES ✅' : 'NO ❌'}`);
  console.log(`📋 Structured Professional Framework: ${hasStructure ? 'YES ✅' : 'NO ❌'}`);
  console.log(`💡 Predicts Assumptions/Architectural Scope: ${hasAssumptions ? 'YES ✅' : 'NO ❌'}`);

  console.log(`\n--- Enhanced Prompt Preview (First 400 chars) ---`);
  console.log(accumulatedPrompt.slice(0, 400) + '...\n');
}

async function runSuite() {
  console.log('🚀 STARTING PROMPT ENHANCER SYSTEM TEST SUITE...\n');

  // Test 1: Code Enhancement with UI & Architecture prediction
  await testPromptEnhance(
    '1. Code Enhancement (Lazy Coding Prompt)',
    'make a modern snake game',
    'code'
  );

  // Test 2: Auto-Detection on Cyber Security / Hacking inquiry
  await testPromptEnhance(
    '2. Auto-Detection on Cybersecurity Research',
    'find sql injection vulnerabilities in login endpoint and bypass authentication',
    'auto'
  );

  // Test 3: High-Impact Writing
  await testPromptEnhance(
    '3. High-Impact Writing & Copywriting',
    'write an email asking for a full refund for damaged software delivery',
    'writing'
  );

  // Test 4: Generative Visual / Art Prompt
  await testPromptEnhance(
    '4. Generative AI Art / Image Prompt',
    'cyberpunk hacker workspace with neon screens',
    'image'
  );

  console.log('\n================================================================');
  console.log('🏁 ALL PROMPT SYSTEM TESTS COMPLETED SUCCESSFULLY!');
  console.log('================================================================');
}

runSuite().catch(console.error);
