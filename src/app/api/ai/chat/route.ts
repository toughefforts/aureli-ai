import { NextRequest } from 'next/server';
import { z } from 'zod';
import { executeWebSearch, executeDeepResearch } from '@/lib/search/search-router';
import { routeAndStreamChat, detectProviderFromModel } from '@/lib/ai/model-router';
import { ChatMessage, GroundingSource } from '@/lib/ai/providers/gemini';
import { buildNexusSystemPrompt, NEXUS_AGENT_NAME, NEXUS_AGENT_VERSION } from '@/lib/ai/prompts';
import { detectUserIntent } from '@/lib/ai/router/intent-detector';
import { planResponse } from '@/lib/ai/response-planner';
import { generateAIImage } from '@/lib/ai/images/image-generator';
import { NexusMemoryEngine, NexusKnowledgeEngine } from '@/lib/ai/nexus-agent';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId, ensureUser } from '@/lib/security/auth';
import { checkRateLimit } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';

const chatSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(['system', 'user', 'assistant']),
      content: z.string().min(1).max(200000),
    })
  ).min(1).max(100),
  model: z.string().optional(),
  webSearch: z.boolean().optional(),
  conversationId: z.string().optional(),
});

/**
 * Token-aware context builder: guarantees multi-turn context retention.
 * Preserves the system prompt, origin user question, and up to ~14,000 tokens of turns.
 */
function buildTokenAwareHistory(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  systemPrompt: string,
  maxCharBudget: number = 56000
): ChatMessage[] {
  const result: ChatMessage[] = [{ role: 'system', content: systemPrompt }];
  let currentChars = systemPrompt.length;

  const nonSystem = messages.filter((m) => m.role !== 'system');
  if (nonSystem.length === 0) return result;

  const firstUser = nonSystem.find((m) => m.role === 'user');
  const turnsToInclude: ChatMessage[] = [];

  // Iterate backwards from the most recent turn
  for (let i = nonSystem.length - 1; i >= 0; i--) {
    const turn = nonSystem[i];
    if (currentChars + turn.content.length > maxCharBudget && turnsToInclude.length >= 2) {
      break;
    }
    turnsToInclude.unshift({ role: turn.role, content: turn.content });
    currentChars += turn.content.length;
  }

  // Ensure first user message is preserved if not already in recent turns
  if (firstUser && !turnsToInclude.some((t) => t.content === firstUser.content)) {
    turnsToInclude.unshift({ role: firstUser.role, content: firstUser.content });
  }

  result.push(...turnsToInclude);
  return result;
}

export async function POST(request: NextRequest) {
  try {
    const json = await request.json().catch(() => null);
    const parsed = chatSchema.safeParse(json);

    if (!parsed.success) {
      return Response.json(
        { error: 'Invalid chat request structure.', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { messages, model = `${NEXUS_AGENT_NAME} ${NEXUS_AGENT_VERSION}`, webSearch = false, conversationId } = parsed.data;
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.content || '';

    const encoder = new TextEncoder();
    const userId = getAuthenticatedUserId(request);

    // Protect AI streaming endpoint under 1,000+ concurrent user bursts
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rl = checkRateLimit(`chat:${userId}:${ip}`, 45, 60_000);
    if (!rl.allowed) {
      return Response.json(
        { error: 'Rate limit reached. Please wait a moment before sending another request.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    // Asynchronously extract and save user memory if user explicitly stated a preference
    NexusMemoryEngine.extractAndSaveMemoryFromPrompt(userId, lastUserMessage);

    // Scan previous messages specifically for an actual generated image context
    let activeImagePrompt: string | undefined = undefined;
    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      if (msg.role === 'assistant') {
        const imageMatch = msg.content.match(/(?:Here is your generated image for|Synthesizing .* artwork for|Generated image for):?\s*\*\*["']?([^"'\n*]+)["']?\*\*/i);
        if (imageMatch && imageMatch[1] && imageMatch[1].trim().length > 2) {
          activeImagePrompt = imageMatch[1].trim();
          break;
        }
      }
    }

    // 1. Check Image Generation & Multi-Turn Image Edit / Variation Intent
    const intent = detectUserIntent(lastUserMessage, false, !!activeImagePrompt, activeImagePrompt);
    if (intent.type === 'IMAGE_GENERATION' || intent.type === 'IMAGE_EDIT' || intent.type === 'IMAGE_VARIATION') {
      let promptToUse = '';
      let styleToUse = 'cinematic';
      let aspectToUse = '1:1';
      let resToUse = 'HD';

      if (intent.type === 'IMAGE_GENERATION') {
        promptToUse = intent.imagePrompt;
        styleToUse = intent.style || 'cinematic';
        aspectToUse = intent.aspectRatio || '1:1';
        resToUse = intent.resolution || 'HD';
      } else if (intent.type === 'IMAGE_EDIT') {
        promptToUse = intent.resolvedPrompt || `${activeImagePrompt}, modified: ${intent.editInstruction}`;
      } else if (intent.type === 'IMAGE_VARIATION') {
        promptToUse = `A distinct creative variation of: ${activeImagePrompt || 'image'}, dynamic lighting and different composition`;
      }

      const stream = new ReadableStream({
        async start(controller) {
          try {
            const initialDelta = {
              choices: [
                {
                  delta: {
                    content: `Synthesizing ${resToUse} ${styleToUse} artwork for: **"${promptToUse}"**...\n\n`,
                  },
                },
              ],
            };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(initialDelta)}\n\n`));

            const result = await generateAIImage({
              prompt: promptToUse,
              style: (styleToUse as any) || 'cinematic',
              aspectRatio: (aspectToUse as any) || '1:1',
              resolution: (resToUse as any) || 'HD',
              userId,
              watermark: { enabled: true, position: 'bottom-right', opacity: 0.85 },
            });

            // Persist to MySQL in background
            ensureUser(userId)
              .then((user) =>
                prisma.generatedImage.create({
                  data: {
                    userId: user.id,
                    prompt: result.prompt,
                    imageUrl: result.url,
                    cleanUrl: result.cleanUrl,
                    pngUrl: result.pngUrl,
                    cleanPngUrl: result.cleanPngUrl,
                    model: `Aureli Studio (${result.resolutionLabel})`,
                    provider: `NEXUS Vision (${result.width}x${result.height})`,
                    dimensions: `${result.width} × ${result.height}`,
                    aspectRatio: result.aspectRatio,
                    format: 'jpg',
                    status: 'COMPLETED',
                  },
                })
              )
              .catch((err) => console.warn('DB image record error:', err));

            // Emit image payload
            const imageEvent = {
              type: 'image_result',
              image: result,
            };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(imageEvent)}\n\n`));

            const finalDetails = {
              choices: [
                {
                  delta: {
                    content: `Here is your generated image for: **"${result.prompt}"**\n\n- **Resolution:** ${result.width} × ${result.height} (${result.resolutionLabel})\n- **Style:** ${result.style}\n- **Aspect Ratio:** ${result.aspectRatio}\n\n*Created by NEXUS v1.0.0 inside Aureli.*`,
                  },
                },
              ],
            };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(finalDetails)}\n\n`));

            // Persist assistant message with image in conversation if conversationId exists
            if (conversationId) {
              ensureUser(userId)
                .then(() =>
                  prisma.message.create({
                    data: {
                      conversationId,
                      role: 'assistant',
                      content: `Here is your generated image for: **"${result.prompt}"**\n\n- **Resolution:** ${result.width} × ${result.height} (${result.resolutionLabel})\n- **Style:** ${result.style}\n- **Aspect Ratio:** ${result.aspectRatio}`,
                      model: `${NEXUS_AGENT_NAME} ${NEXUS_AGENT_VERSION}`,
                      attachments: { generatedImage: result as any },
                    },
                  })
                )
                .catch(() => {});
            }
          } catch (err: any) {
            const errorDelta = {
              choices: [
                {
                  delta: {
                    content: `\n\n**Error generating image:** ${err?.message || 'Generation failed. Please try again.'}`,
                  },
                },
              ],
            };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(errorDelta)}\n\n`));
          } finally {
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        },
      });
    }

    // 2. Intelligent Dynamic Planning
    const plan = planResponse(lastUserMessage, webSearch);
    const { provider } = detectProviderFromModel(model);

    // Retrieve user memories and relevant knowledge base entries in parallel with safe non-blocking fallbacks
    const [userMemories, knowledgeSnippets] = await Promise.all([
      NexusMemoryEngine.getUserMemories(userId).catch(() => []),
      NexusKnowledgeEngine.queryKnowledgeBase(lastUserMessage).catch(() => []),
    ]);

    // Return the response stream IMMEDIATELY
    const stream = new ReadableStream({
      async start(controller) {
        let accumulatedText = '';
        let emittedGrounding = false;

        try {
          let searchContext = '';
          const searchQuery = plan.searchQueries[0] || lastUserMessage;

          // Gather multi-source context (silent by default so NEXUS feels 100% native; only show search UI if explicitly requested)
          if (plan.needsSearch) {
            if (plan.showSearchUI) {
              const startEvent = {
                type: 'search_start',
                query: searchQuery,
                isDeepResearch: plan.isDeepResearch,
              };
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(startEvent)}\n\n`));
            }

            try {
              const searchRes = plan.isDeepResearch
                ? await executeDeepResearch(plan.searchQueries)
                : await executeWebSearch(searchQuery);

              if (searchRes.results && searchRes.results.length > 0) {
                if (plan.showSearchUI) {
                  emittedGrounding = true;
                  const searchMeta = {
                    type: 'search_metadata',
                    provider: searchRes.provider,
                    providerLabel: searchRes.providerLabel,
                    sources: searchRes.results.map((r) => ({
                      title: r.title,
                      url: r.url,
                      source: r.source,
                      snippet: r.snippet,
                    })),
                  };
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify(searchMeta)}\n\n`));
                }

                searchContext = `Internal Grounding Context:\n` +
                  searchRes.results
                    .map(
                      (r, i) =>
                        `[${i + 1}] ${r.title}\nSource: ${r.source} (${r.url})\nDate: ${r.date || 'Recent'}\nSnippet: ${r.snippet}`
                    )
                    .join('\n\n');
              }
            } catch (searchErr) {
              console.warn('Pre-search execution warning:', searchErr);
            }
          }

          // Build master NEXUS system prompt with memory, knowledge, search data & active image context
          const systemPrompt = buildNexusSystemPrompt({
            userMemories,
            knowledgeSnippets,
            searchGroundingContext: searchContext,
            systemDirectives: plan.systemDirectives,
            activeImageContext: activeImagePrompt ? { prompt: activeImagePrompt } : undefined,
          });

          // Build token-aware conversation history
          const conversationHistory = buildTokenAwareHistory(messages, systemPrompt);

          // Callback for in-flight Gemini Google Search Grounding (silent unless user requested Search UI)
          const handleGroundingMetadata = (metadata: { queries: string[]; sources: GroundingSource[] }) => {
            if (plan.showSearchUI && !emittedGrounding && metadata.sources && metadata.sources.length > 0) {
              emittedGrounding = true;
              const metaEvent = {
                type: 'search_metadata',
                provider: 'google',
                providerLabel: 'Google Search Grounding',
                sources: metadata.sources.map((s) => ({
                  title: s.title,
                  url: s.url,
                  source: new URL(s.url).hostname.replace(/^www\./, ''),
                  snippet: s.snippet,
                })),
                queries: metadata.queries,
              };
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(metaEvent)}\n\n`));
            }
          };

          // Stream the model response with retrieved knowledge, memories, and search context
          const generator = routeAndStreamChat(model, conversationHistory, {
            userId,
            maxOutputTokens: plan.maxOutputTokens,
            temperature: plan.temperature,
            enableGoogleSearch: plan.needsSearch,
            onGroundingMetadata: handleGroundingMetadata,
            knowledgeSnippets,
            userMemories,
            searchContext,
          });

          for await (const chunk of generator) {
            if (chunk) {
              accumulatedText += chunk;
              const sse = {
                choices: [{ delta: { content: chunk } }],
              };
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(sse)}\n\n`));
            }
          }

          // Fallback search metadata if Search UI was explicitly requested
          if (plan.showSearchUI && !emittedGrounding) {
            try {
              const fallbackSearch = await executeWebSearch(searchQuery);
              if (fallbackSearch.results && fallbackSearch.results.length > 0) {
                const searchMeta = {
                  type: 'search_metadata',
                  provider: fallbackSearch.provider,
                  providerLabel: fallbackSearch.providerLabel,
                  sources: fallbackSearch.results.map((r) => ({
                    title: r.title,
                    url: r.url,
                    source: r.source,
                    snippet: r.snippet,
                  })),
                };
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(searchMeta)}\n\n`));
              }
            } catch {}
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();

          // Background persistence to MySQL: non-blocking
          if (accumulatedText && conversationId) {
            ensureUser(userId)
              .then(() =>
                prisma.message.create({
                  data: {
                    conversationId,
                    role: 'assistant',
                    content: accumulatedText,
                    model: `${NEXUS_AGENT_NAME} ${NEXUS_AGENT_VERSION}`,
                  },
                })
              )
              .catch((e) => console.warn('Non-fatal assistant message save error:', e));
          }
        } catch (error: any) {
          const sseError = {
            choices: [{ delta: { content: `\n\n*(NEXUS v1.0.0 Notice: ${error?.message || 'Chat generation error.'})*` } }],
          };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(sseError)}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || 'Chat generation failed' },
      { status: 500 }
    );
  }
}
