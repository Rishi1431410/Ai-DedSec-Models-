async function inspectProviders() {
  const res = await fetch('http://localhost:3000/api/providers');
  const data = await res.json();
  console.log('Providers count:', data.providers.length);
  for (const p of data.providers) {
    console.log(`- [${p.id}] "${p.name}" (Enabled: ${p.isEnabled}, Status: ${p.status}, Models: ${p.modelsCount})`);
  }
}

inspectProviders().catch(console.error);
