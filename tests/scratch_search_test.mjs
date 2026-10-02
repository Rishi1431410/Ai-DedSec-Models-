async function test() {
  const query = 'owo production project slayer 2 release date';
  console.log('Testing search for:', query);

  // 1. DuckDuckGo HTML / lite
  try {
    const res = await fetch(`https://lite.duckduckgo.com/lite/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
      },
      body: `q=${encodeURIComponent(query)}`
    });
    const html = await res.text();
    console.log('DDG Lite Status:', res.status, 'Length:', html.length);
    const snippetMatches = [...html.matchAll(/<td class="result-snippet">([\s\S]*?)<\/td>/gi)];
    console.log('Found snippets count in Lite:', snippetMatches.length);
    for (let i = 0; i < Math.min(3, snippetMatches.length); i++) {
      console.log(`Snippet ${i + 1}:`, snippetMatches[i][1].replace(/<[^>]+>/g, '').trim());
    }
  } catch (err) {
    console.error('DDG Lite error:', err.message);
  }

  // 2. Google HTML search
  try {
    const gRes = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    const gHtml = await gRes.text();
    console.log('DDG HTML Status:', gRes.status, 'Length:', gHtml.length);
    const titleMatches = [...gHtml.matchAll(/<a class="result__url"[^>]*href="([^"]+)"[\s\S]*?<a class="result__snippet[^>]*>([\s\S]*?)<\/a>/gi)];
    console.log('Found matches in HTML:', titleMatches.length);
  } catch (err) {
    console.error('HTML error:', err.message);
  }
}

test();
