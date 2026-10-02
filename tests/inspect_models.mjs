async function inspect() {
  const res = await fetch('http://localhost:3000/api/models');
  const data = await res.json();
  console.log('Total models:', data.models.length);
  const codingModels = data.models.filter(m => m.isCode || /code|coder|codestral/i.test(m.id + ' ' + (m.displayName || '')));
  console.log('Coding models count:', codingModels.length);
  console.log('Sample coding models:');
  for (const m of codingModels.slice(0, 15)) {
    console.log(`- [${m.id}] "${m.displayName}" (Provider: ${m.providerName || m.providerId}, isLocal: ${m.isLocal})`);
  }
}

inspect().catch(console.error);
