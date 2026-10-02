async function checkFullResults() {
  const res = await fetch('https://lite.duckduckgo.com/lite/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    },
    body: 'q=' + encodeURIComponent('owo production project slayer 2 release date')
  });
  const html = await res.text();
  
  const linkMatches = [...html.matchAll(/<a rel="nofollow"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
  const snippetMatches = [...html.matchAll(/<td[^>]*class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/gi)];

  const results = [];
  for (let i = 0; i < Math.min(linkMatches.length, snippetMatches.length); i++) {
    results.push({
      title: linkMatches[i][2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim(),
      url: linkMatches[i][1],
      snippet: snippetMatches[i][1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim()
    });
  }

  console.log('Results parsed successfully:', results.length);
  results.slice(0, 4).forEach((r, idx) => {
    console.log(`\n[${idx + 1}] ${r.title}`);
    console.log(`URL: ${r.url}`);
    console.log(`Snippet: ${r.snippet}`);
  });
}
checkFullResults();
