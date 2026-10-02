import { NextRequest } from 'next/server';
import { crawlUrl, isUrlSafe } from '@/lib/crawler/crawler';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url, topic, strategy = 'BFS', maxDepth = 2, maxPages = 10, sameDomainOnly = true, followExternalLinks = false } = body;

    if (!url || typeof url !== 'string') {
      return new Response(JSON.stringify({ error: 'Valid URL is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!isUrlSafe(url)) {
      return new Response(JSON.stringify({ error: 'Target URL is restricted by crawl safety policy' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const crawlResult = await crawlUrl(url, {
      strategy,
      topic: typeof topic === 'string' ? topic : undefined,
      maxDepth: Math.min(Number(maxDepth) || 2, 4),
      maxPages: Math.min(Number(maxPages) || 10, 30),
      sameDomainOnly: Boolean(sameDomainOnly),
      followExternalLinks: Boolean(followExternalLinks)
    });

    return new Response(JSON.stringify(crawlResult), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: unknown) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
