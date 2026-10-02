import { performWebSearch } from '../src/lib/tools/websearch.ts';

async function testWebSearch() {
  const query = 'best LLM for Python coding benchmark HumanEval SWE-bench 2025 2026';
  console.log('Searching for:', query);
  const res = await performWebSearch(query, 5);
  console.log('Results count:', res.results.length);
  for (const r of res.results) {
    console.log(`- Title: ${r.title}\n  Source: ${r.source}\n  Snippet: ${r.snippet.slice(0, 140)}...`);
  }
}

testWebSearch().catch(console.error);
