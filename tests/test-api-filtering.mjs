import assert from 'assert';

async function testModelFiltering() {
  console.log('Testing /api/models strict provider key filtering and capabilities tagging...');

  const res = await fetch('http://localhost:3000/api/models');
  assert.strictEqual(res.status, 200, 'Endpoint should return 200');
  const data = await res.json();

  console.log(`Total models returned: ${data.models?.length}`);

  // Test 1: No phantom providers
  const distinctProviders = new Set(data.models.map(m => m.providerName || m.providerId));
  console.log('Distinct Providers in API:', Array.from(distinctProviders));

  assert(!distinctProviders.has('prov-ollama'), 'prov-ollama must NOT be in providers when offline/no key');
  assert(!distinctProviders.has('prov-openai'), 'prov-openai must NOT be in providers when no key');
  assert(!distinctProviders.has('prov-groq'), 'prov-groq must NOT be in providers when no key');
  assert(!distinctProviders.has('prov-local-workspace'), 'prov-local-workspace must NOT be in providers');

  // Test 2: Valid providers present
  assert(distinctProviders.has('Google AI Studio (Gemini)'), 'Google AI Studio must be present');
  assert(distinctProviders.has('kivi key'), 'kivi key must be present');
  assert(distinctProviders.has('llama.cpp Local Server'), 'llama.cpp Local Server must be present');

  // Test 3: Capabilities counts
  const freeModels = data.models.filter(m => m.isFree);
  const visionModels = data.models.filter(m => m.supportsVision);
  const reasoningModels = data.models.filter(m => m.isReasoning);
  const codeModels = data.models.filter(m => m.isCode);
  const fastModels = data.models.filter(m => m.isFast);

  console.log(`Capabilities verified: Free=${freeModels.length}, Vision=${visionModels.length}, Reasoning=${reasoningModels.length}, Code=${codeModels.length}, Fast=${fastModels.length}`);

  assert(freeModels.length > 0, 'Must have tagged Free tier models');
  assert(visionModels.length > 0, 'Must have tagged Vision models');
  assert(reasoningModels.length > 0, 'Must have tagged Reasoning models');
  assert(fastModels.length > 0, 'Must have tagged Fast models');

  console.log('✓ ALL STRICT MODEL FILTERING & CAPABILITY TAGGING TESTS PASSED!');
}

testModelFiltering().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
