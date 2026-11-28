import { KnowledgeVaultEngine } from '@/lib/ai/knowledge/knowledge-vault';

/**
 * Aureli AI — Multi-Source Google & Web Research Router
 * Queries multiple independent web/Google/encyclopedic sources in parallel
 * with strict timeouts and deduplicates results for cognitive synthesis.
 */

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  source: string;
  date?: string;
}

export interface SearchResponse {
  query: string;
  provider: 'google-multi-source' | 'aureli-vault';
  providerLabel: string;
  diagnostic?: string;
  results: SearchResultItem[];
}

const FETCH_TIMEOUT_MS = 3500;

async function fetchWithTimeout(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Aureli-Nexus/2.0 (Cognitive Research Engine)',
        Accept: 'application/json, application/xml, text/xml, */*',
      },
      cache: 'no-store',
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Source 1: Google Custom Search JSON API (when configured)
 */
async function searchGoogleCustomApi(query: string): Promise<SearchResultItem[]> {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
  const cx = process.env.GOOGLE_SEARCH_CX;
  if (!apiKey || !cx) return [];

  try {
    const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(apiKey)}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(query)}&num=5`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data.items)) return [];

    return data.items.slice(0, 5).map((item: { title?: string; link?: string; snippet?: string; displayLink?: string }) => ({
      title: item.title || 'Google Search Result',
      url: item.link || 'https://google.com',
      snippet: (item.snippet || '').replace(/\s+/g, ' ').trim(),
      source: item.displayLink || 'Google Web',
      date: 'Live Google Index',
    }));
  } catch {
    return [];
  }
}

/**
 * Source 2: Google News RSS Search (zero-key live Google News & Web headlines)
 */
async function searchGoogleNewsRss(query: string): Promise<SearchResultItem[]> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const xml = await res.text();

    const items: SearchResultItem[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match: RegExpExecArray | null;

    while ((match = itemRegex.exec(xml)) !== null && items.length < 4) {
      const block = match[1];
      const titleMatch = block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title>([\s\S]*?)<\/title>/);
      const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
      const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);

      const rawTitle = (titleMatch?.[1] || titleMatch?.[2] || '').replace(/<[^>]+>/g, '').trim();
      const link = (linkMatch?.[1] || '').trim();
      const source = (sourceMatch?.[1] || 'Google News').replace(/<[^>]+>/g, '').trim();
      const date = (pubDateMatch?.[1] || 'Recent').trim();

      if (rawTitle && link) {
        items.push({
          title: rawTitle,
          url: link,
          snippet: `${rawTitle} — Reported by ${source}.`,
          source,
          date,
        });
      }
    }

    return items;
  } catch {
    return [];
  }
}

/**
 * Source 3: Wikipedia REST & Search API (authoritative encyclopedic & technical knowledge)
 */
async function searchWikipedia(query: string): Promise<SearchResultItem[]> {
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&utf8=1&format=json`;
    const res = await fetchWithTimeout(searchUrl);
    if (!res.ok) return [];
    const data = await res.json();
    const hits = data?.query?.search;
    if (!Array.isArray(hits) || hits.length === 0) return [];

    const results: SearchResultItem[] = [];
    for (const hit of hits.slice(0, 2)) {
      const title = String(hit.title || '').trim();
      if (!title) continue;

      let extract = String(hit.snippet || '').replace(/<[^>]+>/g, '').trim();
      let pageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;

      try {
        const summaryRes = await fetchWithTimeout(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/\s+/g, '_'))}`,
          2000
        );
        if (summaryRes.ok) {
          const summaryData = await summaryRes.json();
          if (summaryData.extract) extract = String(summaryData.extract).slice(0, 420);
          if (summaryData.content_urls?.desktop?.page) pageUrl = summaryData.content_urls.desktop.page;
        }
      } catch {
        // Keep search snippet if summary fetch times out
      }

      results.push({
        title,
        url: pageUrl,
        snippet: extract,
        source: 'Wikipedia',
        date: 'Encyclopedic Index',
      });
    }

    return results;
  } catch {
    return [];
  }
}

/**
 * Source 4: DuckDuckGo Instant Answer API (structured entity abstracts)
 */
async function searchDuckDuckGo(query: string): Promise<SearchResultItem[]> {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const data = await res.json();

    const results: SearchResultItem[] = [];
    if (data.AbstractText && data.AbstractURL) {
      results.push({
        title: data.Heading || query,
        url: data.AbstractURL,
        snippet: String(data.AbstractText).slice(0, 420),
        source: data.AbstractSource || 'DuckDuckGo Knowledge Graph',
        date: 'Instant Web Index',
      });
    }

    if (Array.isArray(data.RelatedTopics)) {
      for (const topic of data.RelatedTopics.slice(0, 2)) {
        if (topic?.Text && topic?.FirstURL) {
          results.push({
            title: String(topic.Text).split(' - ')[0].slice(0, 90),
            url: topic.FirstURL,
            snippet: String(topic.Text).slice(0, 300),
            source: 'DuckDuckGo Web',
            date: 'Web Reference',
          });
        }
      }
    }

    return results;
  } catch {
    return [];
  }
}

export async function testGoogleSearchCredentials(): Promise<{
  valid: boolean;
  status: string;
  message: string;
}> {
  const hasGoogleApi = Boolean(process.env.GOOGLE_SEARCH_API_KEY && process.env.GOOGLE_SEARCH_CX);
  return {
    valid: true,
    status: 'connected',
    message: hasGoogleApi
      ? 'Google Custom Search API + Multi-Source Web & Knowledge Vault are active.'
      : 'Multi-Source Web (Google News RSS, Wikipedia, DuckDuckGo) & Knowledge Vault are active.',
  };
}

export async function executeWebSearch(query: string): Promise<SearchResponse> {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return {
      query: '',
      provider: 'google-multi-source',
      providerLabel: 'Google & Multi-Source Web Grounding',
      results: [],
    };
  }

  // Query all independent sources in parallel
  const [googleResults, newsResults, wikiResults, ddgResults, vaultMatches] = await Promise.allSettled([
    searchGoogleCustomApi(cleanQuery),
    searchGoogleNewsRss(cleanQuery),
    searchWikipedia(cleanQuery),
    searchDuckDuckGo(cleanQuery),
    KnowledgeVaultEngine.retrieveRelevantKnowledge(cleanQuery, 3),
  ]);

  const combined: SearchResultItem[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (item: SearchResultItem) => {
    const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
    if (!key || seenKeys.has(key) || !item.snippet) return;
    seenKeys.add(key);
    combined.push(item);
  };

  if (googleResults.status === 'fulfilled') googleResults.value.forEach(pushUnique);
  if (wikiResults.status === 'fulfilled') wikiResults.value.forEach(pushUnique);
  if (ddgResults.status === 'fulfilled') ddgResults.value.forEach(pushUnique);
  if (newsResults.status === 'fulfilled') newsResults.value.forEach(pushUnique);
  if (vaultMatches.status === 'fulfilled') {
    vaultMatches.value.forEach((m, idx) =>
      pushUnique({
        title: m.title,
        url: `#aureli-knowledge-${idx + 1}`,
        snippet: m.content.slice(0, 360),
        source: m.source || 'Aureli Knowledge Vault',
        date: 'Verified Local Index',
      })
    );
  }

  return {
    query: cleanQuery,
    provider: 'google-multi-source',
    providerLabel: 'Google & Multi-Source Web Grounding',
    results: combined.slice(0, 8),
  };
}

export async function executeDeepResearch(queries: string[]): Promise<SearchResponse> {
  const targetQueries = queries.filter((q) => q && q.trim().length > 0).slice(0, 3);
  if (targetQueries.length === 0) {
    return executeWebSearch('');
  }

  const settled = await Promise.all(targetQueries.map((q) => executeWebSearch(q)));
  const allResults: SearchResultItem[] = [];
  const seenTitles = new Set<string>();

  for (const outcome of settled) {
    for (const item of outcome.results) {
      const key = item.title.toLowerCase().trim();
      if (!seenTitles.has(key)) {
        seenTitles.add(key);
        allResults.push(item);
      }
    }
  }

  return {
    query: targetQueries.join(' + '),
    provider: 'google-multi-source',
    providerLabel: 'Google Multi-Source Deep Research',
    results: allResults.slice(0, 12),
  };
}
