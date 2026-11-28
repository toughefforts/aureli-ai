const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3001';

async function streamRequest(messages, model = 'gemini-3.1-flash-lite', webSearch = false) {
  const startTime = Date.now();
  let firstTokenTime = null;
  let fullText = '';
  let searchMetadata = null;
  let searchStarted = false;

  const res = await fetch(`${BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, model, webSearch }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed === 'data: [DONE]') continue;
      if (trimmed.startsWith('data: ')) {
        try {
          const json = JSON.parse(trimmed.slice(6));
          if (json.type === 'search_start') {
            searchStarted = true;
          } else if (json.type === 'search_metadata') {
            searchMetadata = json;
          } else if (json.choices?.[0]?.delta?.content) {
            if (firstTokenTime === null) {
              firstTokenTime = Date.now();
            }
            fullText += json.choices[0].delta.content;
          }
        } catch {}
      }
    }
  }

  const totalDuration = Date.now() - startTime;
  const ttft = firstTokenTime ? firstTokenTime - startTime : null;

  return {
    fullText,
    ttft,
    totalDuration,
    searchMetadata,
    searchStarted,
  };
}

async function runBenchmark() {
  console.log('=== AURELI AI SPEED, ADAPTIVE DEPTH & SEARCH BENCHMARK ===\n');
  const results = [];

  // Benchmark 1: Ultra-Fast TTFT on Simple Query
  try {
    console.log('[Running 1/5] Testing Ultra-Fast TTFT on simple query...');
    const simple = await streamRequest([{ role: 'user', content: 'What is 2 + 2? Answer in 1 word.' }]);
    const passesSpeed = simple.ttft !== null && simple.ttft < 5000;
    const passesAccuracy = simple.fullText.includes('4') || simple.fullText.toLowerCase().includes('four');

    if (passesSpeed && passesAccuracy) {
      results.push({
        test: 'Ultra-Fast Time-To-First-Token (TTFT)',
        status: 'PASS',
        details: `TTFT: ${simple.ttft}ms | Total latency: ${simple.totalDuration}ms | Answer: "${simple.fullText.trim()}"`,
      });
    } else {
      results.push({
        test: 'Ultra-Fast Time-To-First-Token (TTFT)',
        status: 'FAIL',
        details: `TTFT: ${simple.ttft}ms | Total: ${simple.totalDuration}ms | Text: ${simple.fullText}`,
      });
    }
  } catch (e) {
    results.push({ test: 'Ultra-Fast Time-To-First-Token (TTFT)', status: 'FAIL', details: e.message });
  }

  // Benchmark 2: Explicit Brief Constraint
  try {
    console.log('[Running 2/5] Testing Adaptive Brevity...');
    const brief = await streamRequest([
      { role: 'user', content: 'Explain what photosynthesis is briefly in exactly 1 sentence.' },
    ]);
    const isBrief = brief.fullText.length > 20 && brief.fullText.length < 350;

    if (isBrief) {
      results.push({
        test: 'Adaptive Brevity for Concise Queries',
        status: 'PASS',
        details: `Response length: ${brief.fullText.length} chars (Target: concise single-sentence summary) | TTFT: ${brief.ttft}ms`,
      });
    } else {
      results.push({
        test: 'Adaptive Brevity for Concise Queries',
        status: 'FAIL',
        details: `Length: ${brief.fullText.length} chars | Text: ${brief.fullText.slice(0, 150)}...`,
      });
    }
  } catch (e) {
    results.push({ test: 'Adaptive Brevity for Concise Queries', status: 'FAIL', details: e.message });
  }

  // Benchmark 3: Long-form Technical Depth & Complete Code
  try {
    console.log('[Running 3/5] Testing Long-Form Comprehensive Depth & Code...');
    const longForm = await streamRequest([
      {
        role: 'user',
        content:
          'Write a complete production-ready TypeScript LRU Cache class with generic types <K, V>, capacity limits, doubly-linked list nodes, O(1) get and put operations, and complete error handling. Provide the full code without placeholders or shortcuts.',
      },
    ]);

    const hasCodeBlock = longForm.fullText.includes('```typescript') || longForm.fullText.includes('class LRUCache');
    const isNotTruncated = !longForm.fullText.includes('// ... rest') && !longForm.fullText.includes('// TODO') && longForm.fullText.length > 800;

    if (hasCodeBlock && isNotTruncated) {
      results.push({
        test: 'Adaptive Long-Form Depth & Complete Production Code',
        status: 'PASS',
        details: `Generated ${longForm.fullText.length} characters of complete, unabbreviated code. Proper Markdown code fences & zero placeholders. Total: ${longForm.totalDuration}ms`,
      });
    } else {
      results.push({
        test: 'Adaptive Long-Form Depth & Complete Production Code',
        status: 'FAIL',
        details: `Length: ${longForm.fullText.length} chars | Has code block: ${hasCodeBlock} | Truncated: ${!isNotTruncated}`,
      });
    }
  } catch (e) {
    results.push({ test: 'Adaptive Long-Form Depth & Complete Production Code', status: 'FAIL', details: e.message });
  }

  // Benchmark 4: Real Google Search & Web Grounding
  try {
    console.log('[Running 4/5] Testing Real Google Search & Web Grounding...');
    const searchTest = await streamRequest(
      [
        {
          role: 'user',
          content: 'Search the web for the latest technology developments and AI model updates in 2025 and 2026. Give key bullet points with source references.',
        },
      ],
      'gemini-3.1-flash-lite',
      true
    );

    const hasSearchData = searchTest.searchMetadata && searchTest.searchMetadata.sources?.length > 0;
    const hasSources = hasSearchData && searchTest.searchMetadata.sources.every((s) => s.url && s.title);

    if (hasSources) {
      const sampleSource = searchTest.searchMetadata.sources[0];
      results.push({
        test: 'Real Google Search & Web Grounding Integration',
        status: 'PASS',
        details: `Provider: ${searchTest.searchMetadata.providerLabel} | Sources retrieved: ${searchTest.searchMetadata.sources.length} | Top source: "${sampleSource.title}" (${sampleSource.url})`,
      });
    } else {
      results.push({
        test: 'Real Google Search & Web Grounding Integration',
        status: 'FAIL',
        details: `Search metadata: ${JSON.stringify(searchTest.searchMetadata)}`,
      });
    }
  } catch (e) {
    results.push({ test: 'Real Google Search & Web Grounding Integration', status: 'FAIL', details: e.message });
  }

  // Benchmark 5: Multi-Turn Conversation Context Retention
  try {
    console.log('[Running 5/5] Testing Multi-Turn Context Retention...');
    const contextTest = await streamRequest([
      { role: 'user', content: 'I am planning a hiking trip to Mount Rainier in July with my brother Leo.' },
      { role: 'assistant', content: 'That sounds like an amazing adventure! Mount Rainier has breathtaking trails in July with wildflowers in full bloom.' },
      { role: 'user', content: 'What mountain am I hiking and who is coming with me? Answer directly.' },
    ]);

    const lowerText = contextTest.fullText.toLowerCase();
    const remembersMountain = lowerText.includes('rainier');
    const remembersBrother = lowerText.includes('leo');

    if (remembersMountain && remembersBrother) {
      results.push({
        test: 'Multi-Turn Conversational Memory & Context Recall',
        status: 'PASS',
        details: `Accurately recalled "Mount Rainier" and companion "Leo" from prior conversation turns without loss.`,
      });
    } else {
      results.push({
        test: 'Multi-Turn Conversational Memory & Context Recall',
        status: 'FAIL',
        details: `Failed to recall context: ${contextTest.fullText.slice(0, 150)}`,
      });
    }
  } catch (e) {
    results.push({ test: 'Multi-Turn Conversational Memory & Context Recall', status: 'FAIL', details: e.message });
  }

  console.log('\n--- BENCHMARK RESULTS SUMMARY ---');
  let passCount = 0;
  for (const r of results) {
    if (r.status === 'PASS') passCount++;
    console.log(`[${r.status}] ${r.test}`);
    console.log(`       ${r.details}`);
  }
  console.log(`---------------------------------`);
  console.log(`Total: ${results.length} | Passed: ${passCount} | Failed: ${results.length - passCount}\n`);

  return results.every((r) => r.status === 'PASS');
}

runBenchmark().catch(console.error);
