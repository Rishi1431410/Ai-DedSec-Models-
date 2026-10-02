import { SourceItem } from '../types';

/**
 * DedSec Search Service & Metadata Normalizer
 * Builds clean, provider-independent search results with domain breadcrumbs,
 * publication dates, confidence scoring, and dynamic follow-up suggestions.
 */

export interface NormalizedSearchResponse {
  query: string;
  sources: SourceItem[];
  followUps: string[];
  rawKnowledgeContext: string;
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

/**
 * Formats a clean URL breadcrumb path matching modern search UI (Image 2)
 * e.g. "https://project-slayers.fandom.com/wiki/Slayers_2" -> "project-slayers.fandom.com > wiki > Slayers..."
 */
export function formatUrlBreadcrumb(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const domain = parsed.hostname.replace(/^www\./, '');
    const pathParts = parsed.pathname
      .split('/')
      .filter((p) => Boolean(p) && !['index.html', 'index.php'].includes(p))
      .map((p) => decodeURIComponent(p).replace(/[-_]+/g, ' '));

    if (pathParts.length === 0) {
      return domain;
    }

    const breadcrumbs = [domain, ...pathParts.slice(0, 2)];
    let joined = breadcrumbs.join(' > ');
    if (joined.length > 42) {
      joined = joined.slice(0, 39) + '...';
    }
    return joined;
  } catch {
    return rawUrl.slice(0, 36);
  }
}

/**
 * Extracts publication date or relative time string from title, snippet, or URL
 * e.g. "9 hours ago", "July 29, 2026", "September 7, 2026", "December 14, 2025"
 */
export function extractPublicationDate(snippet: string, url: string): { date?: string; cleanSnippet: string } {
  // Check relative time patterns (e.g. "9 hours ago", "2 days ago", "1 week ago")
  const relativeMatch = snippet.match(/\b(\d+\s+(?:hour|hr|minute|min|day|week|month|year)s?\s+ago)\b/i);
  if (relativeMatch) {
    return {
      date: relativeMatch[1],
      cleanSnippet: snippet.replace(relativeMatch[0], '').replace(/^[\s\-—•]+/, '').trim()
    };
  }

  // Check month day, year format (e.g. "September 7, 2026", "July 29, 2026")
  const dateMatch = snippet.match(/\b((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4})\b/i);
  if (dateMatch) {
    return {
      date: dateMatch[1],
      cleanSnippet: snippet.replace(dateMatch[0], '').replace(/^[\s\-—•]+/, '').trim()
    };
  }

  // Check URL date stamps /2026/09/08/
  const urlDateMatch = url.match(/\/(\d{4})\/(\d{2})\/(\d{2})\//);
  if (urlDateMatch) {
    const [, y, m, d] = urlDateMatch;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = months[parseInt(m, 10) - 1] || m;
    return {
      date: `${monthName} ${parseInt(d, 10)}, ${y}`,
      cleanSnippet: snippet.trim()
    };
  }

  return { cleanSnippet: snippet.trim() };
}

/**
 * Categorize source and compute authority heuristic
 */
function classifySource(domain: string): {
  type: SourceItem['sourceType'];
  confidence: number;
} {
  const d = domain.toLowerCase();
  if (d.includes('fandom.com') || d.includes('wikipedia.org') || d.includes('wiki')) {
    return { type: 'wiki', confidence: 0.92 };
  }
  if (d.includes('reddit.com') || d.includes('twitter.com') || d.includes('x.com') || d.includes('discord')) {
    return { type: 'community', confidence: 0.78 };
  }
  if (d.includes('progameguides.com') || d.includes('gamepur.com') || d.includes('ign.com') || d.includes('dexerto.com')) {
    return { type: 'guide', confidence: 0.88 };
  }
  if (d.includes('github.com') || d.includes('roblox.com') || d.includes('developer.') || d.includes('docs.')) {
    return { type: 'official', confidence: 0.96 };
  }
  if (d.includes('news') || d.includes('roonby') || d.includes('verge') || d.includes('techcrunch')) {
    return { type: 'news', confidence: 0.86 };
  }
  return { type: 'general', confidence: 0.75 };
}

/**
 * Generates dynamic follow-up query suggestions based on query topic
 */
export function generateFollowUpSuggestions(query: string, rawSnippetText: string): string[] {
  const q = query.toLowerCase();
  const suggestions: string[] = ['Elaborate'];

  if (q.includes('project slayer') || q.includes('slayers 2') || q.includes('roblox')) {
    suggestions.push('What is the gameplay like in Project Slayers 2?');
    suggestions.push('Which new breathing styles are included?');
    suggestions.push('How to get early access in Project Slayers 2?');
  } else if (q.includes('release') || q.includes('date') || q.includes('when is')) {
    const topic = query.replace(/\b(release date|release|date|when is|latest news for|news for)\b/gi, '').trim() || 'this release';
    suggestions.push(`What are the key features expected in ${topic}?`);
    suggestions.push(`What platforms will ${topic} be available on?`);
    suggestions.push(`Has an early access date been announced?`);
  } else if (q.includes('how to') || q.includes('guide') || q.includes('tutorial')) {
    suggestions.push('Can you show a step-by-step code example?');
    suggestions.push('What are the common pitfalls and best practices?');
    suggestions.push('What alternatives exist for this approach?');
  } else {
    suggestions.push(`What are the latest updates regarding ${query.slice(0, 30)}?`);
    suggestions.push('Can you break down the key technical details?');
    suggestions.push('What are the pros and cons based on recent reports?');
  }

  return suggestions.slice(0, 4);
}

/**
 * Execute real-time search across configured providers and normalize metadata
 */
export async function executeSearch(query: string, maxResults = 6): Promise<NormalizedSearchResponse> {
  const cleanQuery = query.trim();
  const rawResults: Array<{ title: string; url: string; snippet: string; source?: string }> = [];

  // Step 1: Real-time DuckDuckGo SERP Search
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
      for (let i = 0; i < count && rawResults.length < maxResults; i++) {
        const rawTitle = decodeHtml(linkMatches[i][2]);
        const rawUrl = linkMatches[i][1];
        const rawSnippet = decodeHtml(snippetMatches[i][1]);

        if (rawTitle && rawSnippet && rawUrl.startsWith('http')) {
          rawResults.push({
            title: rawTitle,
            url: rawUrl,
            snippet: rawSnippet,
            source: new URL(rawUrl).hostname.replace(/^www\./, '')
          });
        }
      }
    }
  } catch (err) {
    console.warn('Search service SERP error:', err);
  }

  // Step 2: Wikipedia Fallback / Enrichment
  if (rawResults.length < maxResults) {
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

        for (let i = 0; i < titles.length && rawResults.length < maxResults; i++) {
          if (titles[i] && urls[i]) {
            rawResults.push({
              title: titles[i],
              url: urls[i],
              snippet: snippets[i] || `Encyclopedia documentation for ${titles[i]} on Wikipedia.`,
              source: 'wikipedia.org'
            });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // Step 3: Normalize metadata into rich SourceItems
  const sources: SourceItem[] = [];
  const seenUrls = new Set<string>();

  for (let i = 0; i < rawResults.length; i++) {
    const raw = rawResults[i];
    if (seenUrls.has(raw.url)) continue;
    seenUrls.add(raw.url);

    let domain = 'web';
    try {
      domain = new URL(raw.url).hostname.replace(/^www\./, '');
    } catch {
      // ignore
    }

    const breadcrumb = formatUrlBreadcrumb(raw.url);
    const { date, cleanSnippet } = extractPublicationDate(raw.snippet, raw.url);
    const { type, confidence } = classifySource(domain);

    // Format snippet to display date cleanly if present, matching Image 2
    const displaySnippet = date ? `${date} - ${cleanSnippet}` : cleanSnippet;

    sources.push({
      id: `src-${Date.now()}-${i}`,
      title: raw.title,
      url: raw.url,
      domain,
      breadcrumb,
      publisher: domain,
      date,
      snippet: displaySnippet,
      retrievedAt: new Date().toISOString(),
      confidence,
      sourceType: type
    });
  }

  const combinedSnippetText = sources.map((s) => s.snippet).join(' ');
  const followUps = generateFollowUpSuggestions(cleanQuery, combinedSnippetText);

  // Format ground truth context for the inference engine
  const rawKnowledgeContext = sources
    .map(
      (s, i) =>
        `[Source ${i + 1}] ${s.title}\nDomain: ${s.domain} (${s.sourceType})\nPublished/Date: ${s.date || 'Recent'}\nURL: ${s.url}\nInformation: ${s.snippet}`
    )
    .join('\n\n');

  return {
    query: cleanQuery,
    sources,
    followUps,
    rawKnowledgeContext
  };
}
