/**
 * Real-time Web Search & Live Google/DuckDuckGo Engine for Dedsec AI Workspace
 * Collects live web results, fresh news, documentation, and real-time knowledge
 */

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  imageUrl?: string;
  source?: string;
}

export interface SearchResponse {
  query: string;
  results: WebSearchResult[];
  relatedImages?: Array<{ title: string; imageUrl: string; sourceUrl: string }>;
}

function decodeHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

export async function performWebSearch(query: string, maxResults = 6): Promise<SearchResponse> {
  const cleanQuery = query.trim();
  const results: WebSearchResult[] = [];
  const relatedImages: Array<{ title: string; imageUrl: string; sourceUrl: string }> = [];

  // Strategy 1: Live Real-time DuckDuckGo SERP Search
  try {
    const res = await fetch('https://lite.duckduckgo.com/lite/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
      },
      body: 'q=' + encodeURIComponent(cleanQuery),
      signal: AbortSignal.timeout(6000)
    });

    if (res.ok) {
      const html = await res.text();
      const linkMatches = [...html.matchAll(/<a rel="nofollow"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
      const snippetMatches = [...html.matchAll(/<td[^>]*class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/gi)];

      const count = Math.min(linkMatches.length, snippetMatches.length);
      for (let i = 0; i < count && results.length < maxResults; i++) {
        const rawTitle = linkMatches[i][2];
        const rawUrl = linkMatches[i][1];
        const rawSnippet = snippetMatches[i][1];

        const title = decodeHtml(rawTitle);
        const snippet = decodeHtml(rawSnippet);

        if (title && snippet && rawUrl.startsWith('http')) {
          results.push({
            title,
            url: rawUrl,
            snippet,
            source: new URL(rawUrl).hostname.replace(/^www\./, '')
          });
        }
      }
    }
  } catch (err) {
    console.warn('Live SERP search error:', err);
  }

  // Strategy 2: Wikipedia Search Enrichment
  if (results.length < maxResults) {
    try {
      const wikiUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
        cleanQuery
      )}&limit=3&namespace=0&format=json`;
      const wikiRes = await fetch(wikiUrl, {
        headers: { 'User-Agent': 'Dedsec-AI-Search/2.4' },
        signal: AbortSignal.timeout(3500)
      });
      if (wikiRes.ok) {
        const wikiData = await wikiRes.json();
        const titles = wikiData[1] || [];
        const snippets = wikiData[2] || [];
        const urls = wikiData[3] || [];

        for (let i = 0; i < titles.length && results.length < maxResults; i++) {
          if (titles[i] && urls[i]) {
            results.push({
              title: titles[i],
              url: urls[i],
              snippet: snippets[i] || `Comprehensive encyclopedia article for ${titles[i]} on Wikipedia.`,
              source: 'wikipedia.org'
            });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // Strategy 3: DuckDuckGo Instant Answer API Fallback
  if (results.length === 0) {
    try {
      const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
        cleanQuery
      )}&format=json&no_html=1&skip_disambig=0`;
      const ddgRes = await fetch(ddgUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(3500)
      });
      if (ddgRes.ok) {
        const data = await ddgRes.json();
        if (data.AbstractText) {
          results.push({
            title: data.Heading || cleanQuery,
            url: data.AbstractURL || 'https://duckduckgo.com',
            snippet: data.AbstractText,
            source: data.AbstractSource || 'duckduckgo.com'
          });
        }
        if (Array.isArray(data.RelatedTopics)) {
          for (const item of data.RelatedTopics.slice(0, 3)) {
            if (item.Text && item.FirstURL) {
              results.push({
                title: item.Text.split(' - ')[0] || item.Text.slice(0, 40),
                url: item.FirstURL,
                snippet: item.Text,
                source: 'web'
              });
            }
          }
        }
      }
    } catch {
      // ignore
    }
  }

  return {
    query: cleanQuery,
    results: results.slice(0, maxResults),
    relatedImages: relatedImages.slice(0, 4)
  };
}
