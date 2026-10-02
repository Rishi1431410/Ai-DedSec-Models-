import { SourceItem } from '../types';
import { formatUrlBreadcrumb, extractPublicationDate } from '../search/engine';

/**
 * DedSec Controlled BFS / DFS / SMART Web Crawler & Knowledge Pack Generator
 * Provides safe, rate-limited, depth-bounded web exploration, frontier queuing,
 * and topic-focused relevance scoring.
 */

export type FrontierStatus = 'QUEUED' | 'FETCHING' | 'PROCESSED' | 'SKIPPED' | 'FAILED';

export interface FrontierItem {
  url: string;
  canonicalUrl: string;
  depth: number;
  parentUrl?: string;
  priority: number;
  status: FrontierStatus;
  relevanceScore?: number;
}

export interface CrawlConfig {
  strategy: 'BFS' | 'DFS' | 'SMART';
  topic?: string;
  maxDepth: number;
  maxPages: number;
  maxBytes?: number;
  sameDomainOnly: boolean;
  followExternalLinks: boolean;
  timeoutMs?: number;
}

export interface CrawledPage {
  url: string;
  title: string;
  depth: number;
  extractedText: string;
  relevanceScore: number;
  links: string[];
  byteSize: number;
  crawledAt: string;
}

export interface KnowledgePack {
  researchTopic: string;
  rootUrl: string;
  strategy: 'BFS' | 'DFS' | 'SMART';
  sources: SourceItem[];
  relevantPages: CrawledPage[];
  extractedClaims: string[];
  keyTopics: string[];
  unresolvedQuestions: string[];
  createdAt: string;
}

export interface CrawlResult {
  rootUrl: string;
  strategy: 'BFS' | 'DFS' | 'SMART';
  pagesDiscovered: number;
  pagesCrawled: number;
  pagesSkipped: number;
  maxDepthReached: number;
  totalExtractedBytes: number;
  pages: CrawledPage[];
  knowledgePack?: KnowledgePack;
  frontier: FrontierItem[];
  errors: Array<{ url: string; error: string }>;
}

/**
 * Validate URL against SSRF and unauthorized targets
 */
export function isUrlSafe(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return false;
    }

    // Block AWS/Cloud metadata IP
    if (host === '169.254.169.254') {
      return false;
    }

    // Block standard private RFC1918 subnets
    if (
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host)
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Strips HTML boilerplate and extracts clean markdown/text
 */
export function extractCleanContent(html: string): { title: string; content: string; headings: string[] } {
  let title = '';
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) {
    title = titleMatch[1].replace(/<[^>]+>/g, '').trim();
  }

  const headings: string[] = [];
  const headingMatches = [...html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)];
  for (const hm of headingMatches) {
    const h = hm[1].replace(/<[^>]+>/g, '').trim();
    if (h && h.length > 2) headings.push(h);
  }

  let cleaned = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, ' ')
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, ' ')
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, ' ')
    .replace(/<aside\b[^<]*(?:(?!<\/aside>)<[^<]*)*<\/aside>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  cleaned = cleaned
    .replace(/<h[1-2][^>]*>([\s\S]*?)<\/h[1-2]>/gi, '\n\n## $1\n\n')
    .replace(/<h[3-6][^>]*>([\s\S]*?)<\/h[3-6]>/gi, '\n\n### $1\n\n')
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n\n$1\n\n')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();

  return {
    title: title || 'Untitled Document',
    content: cleaned.slice(0, 15000),
    headings
  };
}

/**
 * Topic-focused relevance scoring algorithm
 * Evaluates title, headings, URL slug, and body text against topic keywords
 */
export function calculateTopicRelevance(
  topic: string | undefined,
  title: string,
  url: string,
  headings: string[],
  content: string
): number {
  if (!topic || !topic.trim()) return 0.5;

  const keywords = topic
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', 'what', 'how'].includes(w));

  if (keywords.length === 0) return 0.5;

  let score = 0;
  const titleLower = title.toLowerCase();
  const urlLower = url.toLowerCase();
  const headingsLower = headings.join(' ').toLowerCase();
  const contentLower = content.slice(0, 5000).toLowerCase();

  for (const kw of keywords) {
    if (titleLower.includes(kw)) score += 0.35;
    if (urlLower.includes(kw)) score += 0.20;
    if (headingsLower.includes(kw)) score += 0.25;

    const bodyMatches = (contentLower.match(new RegExp(`\\b${kw}\\b`, 'gi')) || []).length;
    score += Math.min(bodyMatches * 0.05, 0.20);
  }

  return Math.min(Number(score.toFixed(2)), 1.0);
}

/**
 * Extract links with clean URL canonicalization
 */
export function extractLinks(html: string, baseUrl: string, sameDomainOnly: boolean): string[] {
  const links: string[] = [];
  try {
    const base = new URL(baseUrl);
    const regex = /<a[^>]+href=["']([^"']+)["']/gi;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(html)) !== null) {
      const rawHref = match[1].trim();
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:') || rawHref.startsWith('mailto:')) {
        continue;
      }

      try {
        const resolved = new URL(rawHref, base);
        resolved.hash = '';
        resolved.searchParams.delete('utm_source');
        resolved.searchParams.delete('utm_medium');
        resolved.searchParams.delete('utm_campaign');
        resolved.searchParams.delete('fbclid');

        if (sameDomainOnly && resolved.hostname !== base.hostname) {
          continue;
        }

        if (isUrlSafe(resolved.toString())) {
          links.push(resolved.toString());
        }
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }

  return Array.from(new Set(links));
}

/**
 * Controlled BFS / DFS / SMART Web Crawler with Frontier tracking
 */
export async function crawlUrl(
  startUrl: string,
  options?: Partial<CrawlConfig>,
  onProgress?: (progress: { discovered: number; crawled: number; currentUrl: string; depth: number }) => void
): Promise<CrawlResult> {
  const config: CrawlConfig = {
    strategy: options?.strategy || 'SMART',
    topic: options?.topic || '',
    maxDepth: Math.min(options?.maxDepth || 3, 5),
    maxPages: Math.min(options?.maxPages || 15, 50),
    maxBytes: options?.maxBytes || 1024 * 1024 * 3,
    sameDomainOnly: options?.sameDomainOnly ?? true,
    followExternalLinks: options?.followExternalLinks ?? false,
    timeoutMs: options?.timeoutMs || 4500
  };

  if (!isUrlSafe(startUrl)) {
    throw new Error(`Target URL "${startUrl}" violates security crawl policy (restricted host or protocol).`);
  }

  const visited = new Set<string>();
  const discovered = new Set<string>([startUrl]);
  const frontier: FrontierItem[] = [
    {
      url: startUrl,
      canonicalUrl: startUrl,
      depth: 0,
      priority: 10,
      status: 'QUEUED'
    }
  ];

  const pages: CrawledPage[] = [];
  const errors: Array<{ url: string; error: string }> = [];
  let totalBytes = 0;
  let maxDepthReached = 0;
  let highRelevanceCount = 0;

  while (frontier.some((item) => item.status === 'QUEUED') && pages.length < config.maxPages) {
    // Selection Strategy:
    // SMART: sort queued items by priority (relevance score), then FIFO
    // BFS: FIFO
    // DFS: LIFO
    let currentIndex = -1;
    if (config.strategy === 'SMART') {
      let highestPriority = -Infinity;
      for (let i = 0; i < frontier.length; i++) {
        if (frontier[i].status === 'QUEUED' && frontier[i].priority > highestPriority) {
          highestPriority = frontier[i].priority;
          currentIndex = i;
        }
      }
    } else if (config.strategy === 'BFS') {
      currentIndex = frontier.findIndex((i) => i.status === 'QUEUED');
    } else {
      // DFS: find last queued item
      for (let i = frontier.length - 1; i >= 0; i--) {
        if (frontier[i].status === 'QUEUED') {
          currentIndex = i;
          break;
        }
      }
    }

    if (currentIndex === -1) break;

    const current = frontier[currentIndex];
    current.status = 'FETCHING';
    const { url, depth } = current;

    if (visited.has(url)) {
      current.status = 'SKIPPED';
      continue;
    }
    visited.add(url);

    if (depth > maxDepthReached) {
      maxDepthReached = depth;
    }

    if (onProgress) {
      onProgress({
        discovered: discovered.size,
        crawled: pages.length,
        currentUrl: url,
        depth
      });
    }

    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'DedsecBot/2.4 (+https://dedsec.ai/researcher)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        },
        signal: AbortSignal.timeout(config.timeoutMs!)
      });

      if (!res.ok) {
        current.status = 'FAILED';
        errors.push({ url, error: `HTTP ${res.status}: ${res.statusText}` });
        continue;
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
        current.status = 'SKIPPED';
        continue;
      }

      const html = await res.text();
      const byteSize = Buffer.byteLength(html, 'utf8');
      totalBytes += byteSize;

      const { title, content, headings } = extractCleanContent(html);
      const childLinks = extractLinks(html, url, config.sameDomainOnly);
      const relevanceScore = calculateTopicRelevance(config.topic, title, url, headings, content);

      current.status = 'PROCESSED';
      current.relevanceScore = relevanceScore;

      pages.push({
        url,
        title,
        depth,
        extractedText: content,
        relevanceScore,
        links: childLinks.slice(0, 20),
        byteSize,
        crawledAt: new Date().toISOString()
      });

      if (relevanceScore >= 0.75) {
        highRelevanceCount++;
      }

      // Early stop in SMART mode if sufficient high-relevance pages collected
      if (config.strategy === 'SMART' && highRelevanceCount >= 6 && pages.length >= 10) {
        break;
      }

      // Add child links to frontier if depth allows
      if (depth < config.maxDepth) {
        for (const link of childLinks) {
          if (!visited.has(link) && !discovered.has(link)) {
            discovered.add(link);

            // Compute estimated link priority based on topic words in url
            let linkPriority = 5 - depth;
            if (config.topic) {
              const kwMatch = config.topic.toLowerCase().split(/\s+/).some((kw) => link.toLowerCase().includes(kw));
              if (kwMatch) linkPriority += 5;
            }

            frontier.push({
              url: link,
              canonicalUrl: link,
              depth: depth + 1,
              parentUrl: url,
              priority: linkPriority,
              status: 'QUEUED'
            });
          }
        }
      }

      if (config.maxBytes && totalBytes >= config.maxBytes) {
        break;
      }

      await new Promise((r) => setTimeout(r, 100));
    } catch (err: unknown) {
      current.status = 'FAILED';
      errors.push({ url, error: err instanceof Error ? err.message : String(err) });
    }
  }

  // Synthesize Knowledge Pack
  const sources: SourceItem[] = pages.map((p, idx) => ({
    id: `crawl-src-${idx}`,
    title: p.title,
    url: p.url,
    domain: new URL(p.url).hostname.replace(/^www\./, ''),
    breadcrumb: formatUrlBreadcrumb(p.url),
    publisher: new URL(p.url).hostname.replace(/^www\./, ''),
    snippet: p.extractedText.slice(0, 180).replace(/\s+/g, ' '),
    retrievedAt: p.crawledAt,
    confidence: p.relevanceScore,
    sourceType: 'official'
  }));

  const keyTopics: string[] = [];
  if (config.topic) keyTopics.push(config.topic);
  pages.forEach((p) => {
    if (p.relevanceScore >= 0.6) {
      keyTopics.push(p.title);
    }
  });

  const knowledgePack: KnowledgePack = {
    researchTopic: config.topic || 'General Exploration',
    rootUrl: startUrl,
    strategy: config.strategy,
    sources,
    relevantPages: pages.filter((p) => p.relevanceScore >= 0.5),
    extractedClaims: pages.map((p) => `Verified evidence from ${p.title} (${p.url})`),
    keyTopics: Array.from(new Set(keyTopics)).slice(0, 8),
    unresolvedQuestions: [
      `What are the edge-case configurations on ${new URL(startUrl).hostname}?`,
      `Are there authenticated endpoints beyond this crawl depth?`
    ],
    createdAt: new Date().toISOString()
  };

  return {
    rootUrl: startUrl,
    strategy: config.strategy,
    pagesDiscovered: discovered.size,
    pagesCrawled: pages.length,
    pagesSkipped: Math.max(0, discovered.size - pages.length),
    maxDepthReached,
    totalExtractedBytes: totalBytes,
    pages,
    knowledgePack,
    frontier: frontier.slice(0, 50),
    errors
  };
}
