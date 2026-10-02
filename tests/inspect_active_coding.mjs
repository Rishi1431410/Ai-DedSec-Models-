async function inspectCodingCandidates() {
  const res = await fetch('http://localhost:3000/api/models');
  const data = await res.json();
  const activeCoding = data.models.filter(m => 
    m.id !== 'auto-agent' && 
    m.isAvailable !== false &&
    (m.isCode || /code|coder|codestral|devstral|qwen.*coder/i.test(m.id + ' ' + (m.displayName || '')))
  );
  console.log(`Active coding models from online providers (${activeCoding.length}):`);
  for (const m of activeCoding) {
    console.log(`- ID: ${m.id.padEnd(35)} | Display: ${(m.displayName || m.name).padEnd(35)} | Provider: ${m.providerName}`);
  }
}

inspectCodingCandidates().catch(console.error);
