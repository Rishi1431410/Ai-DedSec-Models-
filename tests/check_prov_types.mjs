async function checkTypes() {
  const res = await fetch('http://localhost:3000/api/providers');
  const data = await res.json();
  for (const p of data.providers) {
    console.log(`Provider: ${p.name} | Type: ${p.type} | BaseUrl: ${p.baseUrl}`);
  }
}
checkTypes();
