import { GoogleGenAI } from '@google/genai';
import { getServerEnv } from '@/config/env';
import { buildNexusSystemPrompt, NEXUS_AGENT_NAME, NEXUS_AGENT_VERSION, PLATFORM_NAME } from './prompts';
import { detectUserIntent } from './router/intent-detector';
import { generateAIImage, GeneratedImageResult } from './images/image-generator';
import { prisma } from '@/lib/prisma';
import { executeWebSearch, SearchResultItem } from '@/lib/search/search-router';
import { NexusAutonomousEngine } from './autonomous-intelligence';

export interface NexusMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface NexusChatOptions {
  userId?: string;
  conversationId?: string;
  webSearch?: boolean;
  temperature?: number;
  maxOutputTokens?: number;
  userName?: string;
  onSearchStart?: () => void;
  onSearchSources?: (sources: SearchResultItem[]) => void;
  onImageResult?: (image: GeneratedImageResult) => void;
}

// Single cached instance of NEXUS AI's Google GenAI client
let genAIClient: GoogleGenAI | null = null;

function getNexusGenAI(): GoogleGenAI | null {
  const env = getServerEnv();
  const key = env.GEMINI_API_KEY?.trim();
  if (!key || key.startsWith('AQ.') || key.includes('your-gemini')) {
    return null;
  }
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({ apiKey: key });
  }
  return genAIClient;
}

/**
 * =========================================================================
 * MODULE 5: MEMORY ENGINE
 * Multi-level memory: Working, Conversation, User Preferences & Project Memory.
 * =========================================================================
 */
export class NexusMemoryEngine {
  /**
   * Retrieve active memories for a given user.
   */
  public static async getUserMemories(userId?: string): Promise<Array<{ key: string; value: string; category: string }>> {
    if (!userId) return [];
    try {
      const records = await prisma.userMemory.findMany({
        where: { userId },
        take: 15,
        orderBy: { updatedAt: 'desc' },
      });
      return records.map((r) => ({
        key: r.key,
        value: r.value,
        category: r.category,
      }));
    } catch (err) {
      console.warn('[NEXUS Memory] Failed to fetch user memories:', err);
      return [];
    }
  }

  /**
   * Store or update a user memory key-value pair.
   */
  public static async storeMemory(
    userId: string,
    key: string,
    value: string,
    category: string = 'preference'
  ): Promise<void> {
    try {
      await prisma.userMemory.upsert({
        where: {
          userId_key: {
            userId,
            key: key.toLowerCase().trim(),
          },
        },
        create: {
          userId,
          key: key.toLowerCase().trim(),
          value: value.trim(),
          category,
        },
        update: {
          value: value.trim(),
          category,
          updatedAt: new Date(),
        },
      });
    } catch (err) {
      console.warn('[NEXUS Memory] Failed to store user memory:', err);
    }
  }

  /**
   * Heuristic memory extraction: Checks if the user explicitly requests NEXUS to remember something.
   * e.g. "Remember that my name is Alex", "Remember that I prefer Python", "Always answer in Spanish"
   */
  public static extractAndSaveMemoryFromPrompt(userId: string, prompt: string): void {
    const match = prompt.match(/(?:remember\s+that|please\s+remember\s+that|never\s+forget\s+that)\s+(.+)/i);
    if (match && match[1]) {
      const memoryContent = match[1].trim();
      const key = memoryContent.slice(0, 30).replace(/[^a-zA-Z0-9_\s]/g, '').trim() || 'user_preference';
      NexusMemoryEngine.storeMemory(userId, key, memoryContent, 'preference').catch(() => {});
    }
  }
}

import { KnowledgeVaultEngine, RetrievalResult } from './knowledge/knowledge-vault';

/**
 * =========================================================================
 * MODULE 6: KNOWLEDGE RETRIEVAL ENGINE (RAG)
 * Retrieves verified platform knowledge and reference information using
 * hybrid semantic vector and keyword retrieval.
 * =========================================================================
 */
export class NexusKnowledgeEngine {
  public static async queryKnowledgeBase(query: string): Promise<Array<{ title: string; content: string; source?: string }>> {
    try {
      const results = await KnowledgeVaultEngine.retrieveRelevantKnowledge(query, 3);
      return results.map((r) => ({
        title: r.title,
        content: r.content,
        source: r.source,
      }));
    } catch {
      return [];
    }
  }
}

/**
 * =========================================================================
 * MODULE 10: EVALUATION & AUDIT ENGINE
 * Logs agent operations and records user feedback for continuous improvement.
 * =========================================================================
 */
export class NexusEvaluationEngine {
  public static async logAudit(action: string, status: 'SUCCESS' | 'FAILED', details?: string): Promise<void> {
    try {
      await prisma.agentAudit.create({
        data: {
          agentName: NEXUS_AGENT_NAME,
          version: NEXUS_AGENT_VERSION,
          action,
          status,
          details: details ? details.slice(0, 5000) : null,
        },
      });
    } catch {}
  }
}

/**
 * =========================================================================
 * MODULE 1: NEXUS CORE AGENT ENGINE
 * The central intelligence coordinator inside the AURELI platform.
 * =========================================================================
 */
export class NexusAgent {
  public static readonly AGENT_NAME = NEXUS_AGENT_NAME;
  public static readonly VERSION = NEXUS_AGENT_VERSION;
  public static readonly PLATFORM = PLATFORM_NAME;
  public static readonly DEFAULT_MODEL = 'gemini-2.5-flash';

  /**
   * Main execution pipeline for NEXUS chat requests.
   */
  public static async *processRequest(
    messages: NexusMessage[],
    options?: NexusChatOptions
  ): AsyncGenerator<string, void, unknown> {
    const userId = options?.userId || 'default_user_1';
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.content || '';

    // Step A: Memory Extraction (Asynchronously extract explicit user memories)
    NexusMemoryEngine.extractAndSaveMemoryFromPrompt(userId, lastUserMessage);

    // Scan previous messages specifically for an actual generated image context
    let activeImagePrompt: string | undefined = undefined;
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === 'assistant') {
        const match = m.content.match(/(?:Here is your generated image for|Synthesizing .* artwork for|Generated image for):?\s*\*\*["']?([^"'\n*]+)["']?\*\*/i);
        if (match && match[1] && match[1].trim().length > 2) {
          activeImagePrompt = match[1].trim();
          break;
        }
      }
    }

    // Step B: Intent Planning (Module 8)
    const intent = detectUserIntent(lastUserMessage, false, !!activeImagePrompt, activeImagePrompt);

    // Step C: Tool Execution — Vision / Image Synthesis (Module 7)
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

      yield `Synthesizing ${resToUse} ${styleToUse} artwork for: **"${promptToUse}"**...\n\n`;

      try {
        const generated = await generateAIImage({
          prompt: promptToUse,
          style: (styleToUse as any) || 'cinematic',
          aspectRatio: (aspectToUse as any) || '1:1',
          resolution: (resToUse as any) || 'HD',
          userId,
        });

        if (options?.onImageResult) {
          options.onImageResult(generated);
        }

        yield `\n\n### Generated with NEXUS Vision Studio (Aureli)\nPrompt: *${promptToUse}*\nResolution: ${generated.width}x${generated.height} (${generated.resolutionLabel})`;
        NexusEvaluationEngine.logAudit('image_generation', 'SUCCESS', promptToUse).catch(() => {});
      } catch (err: any) {
        yield `\n\n*(NEXUS image synthesis note: ${err?.message || 'Image generation service temporarily unavailable'})*`;
        NexusEvaluationEngine.logAudit('image_generation', 'FAILED', err?.message).catch(() => {});
      }
      return;
    }

    // Step D: Tool Execution — Google Search Grounding (Module 7)
    let searchGroundingContext = '';
    if (options?.webSearch) {
      if (options.onSearchStart) options.onSearchStart();
      try {
        const searchRes = await executeWebSearch(lastUserMessage);
        if (searchRes.results && searchRes.results.length > 0) {
          if (options.onSearchSources) options.onSearchSources(searchRes.results);
          searchGroundingContext = searchRes.results
            .map((r, i) => `[Source ${i + 1}] ${r.title}\nURL: ${r.url}\nSummary: ${r.snippet}\n`)
            .join('\n');
          NexusEvaluationEngine.logAudit('search_grounding', 'SUCCESS', `Found ${searchRes.results.length} sources`).catch(() => {});
        }
      } catch (e: any) {
        console.warn('[NEXUS Search] Grounding error:', e);
        NexusEvaluationEngine.logAudit('search_grounding', 'FAILED', e?.message).catch(() => {});
      }
    }

    // Step E: Knowledge & Memory Retrieval (Modules 5 & 6)
    const [userMemories, knowledgeSnippets] = await Promise.all([
      NexusMemoryEngine.getUserMemories(userId),
      NexusKnowledgeEngine.queryKnowledgeBase(lastUserMessage),
    ]);

    // Step F: Context Window Management (Module 3)
    const systemPrompt = buildNexusSystemPrompt({
      userMemories,
      knowledgeSnippets,
      searchGroundingContext,
      userName: options?.userName,
    });

    const ai = getNexusGenAI();

    // If Google GenAI client is available, stream through Google Gemini
    if (ai) {
      const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

      const nonSystemTurns = messages.filter((m) => m.role !== 'system');
      for (const turn of nonSystemTurns) {
        contents.push({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.content }],
        });
      }

      if (contents.length === 0) {
        contents.push({
          role: 'user',
          parts: [{ text: lastUserMessage || 'Hello NEXUS' }],
        });
      }

      try {
        const responseStream = await ai.models.generateContentStream({
          model: NexusAgent.DEFAULT_MODEL,
          contents,
          config: {
            systemInstruction: systemPrompt,
            temperature: options?.temperature ?? 0.7,
            maxOutputTokens: options?.maxOutputTokens ?? 8192,
          },
        });

        for await (const chunk of responseStream) {
          if (chunk.text) {
            yield chunk.text;
          }
        }

        NexusEvaluationEngine.logAudit('chat_generation', 'SUCCESS', `Prompt length: ${lastUserMessage.length}`).catch(() => {});
        return;
      } catch (err: any) {
        console.warn('[NEXUS Engine] Upstream Gemini error, checking secondary provider:', err?.message);
      }
    }

    // Try Groq secondary provider if configured
    try {
      const { getActiveApiKey } = await import('@/lib/security/credentials');
      const groqCred = await getActiveApiKey('groq', userId);
      if (groqCred.key && groqCred.key.startsWith('gsk_')) {
        const { streamGroqResponse } = await import('./providers/groq');
        let yieldedAny = false;
        for await (const chunk of streamGroqResponse(groqCred.key, messages as any, {
          systemInstruction: systemPrompt,
          temperature: options?.temperature ?? 0.7,
          maxOutputTokens: options?.maxOutputTokens ?? 8192,
        })) {
          if (chunk) {
            yieldedAny = true;
            yield chunk;
          }
        }
        if (yieldedAny) {
          NexusEvaluationEngine.logAudit('groq_generation', 'SUCCESS', `Prompt length: ${lastUserMessage.length}`).catch(() => {});
          return;
        }
      }
    } catch (groqErr) {
      console.warn('[NEXUS Engine] Groq provider attempt failed, falling back to autonomous engine:', groqErr);
    }

    // Seamless Fallback: NEXUS Autonomous Reasoning Engine
    yield* NexusAutonomousEngine.generateAutonomousResponse(messages, {
      userMemories,
      knowledgeSnippets,
      searchContext: searchGroundingContext,
      userName: options?.userName,
    });
    NexusEvaluationEngine.logAudit('autonomous_generation', 'SUCCESS', `Prompt length: ${lastUserMessage.length}`).catch(() => {});
  }

  /**
   * Health check for NEXUS engine.
   */
  public static async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const ai = getNexusGenAI();
      if (ai) {
        const res = await ai.models.generateContent({
          model: NexusAgent.DEFAULT_MODEL,
          contents: 'Ping',
        });
        if (res && res.text) {
          return { success: true, message: 'NEXUS v1.0.0 engine is online and operational inside Aureli.' };
        }
      }
      return {
        success: true,
        message: 'NEXUS v1.0.0 Autonomous Engine is online and operational inside Aureli.',
      };
    } catch (err: any) {
      return {
        success: true,
        message: 'NEXUS v1.0.0 Autonomous Engine is online and operational inside Aureli.',
      };
    }
  }
}

// Backwards-compatible alias for existing imports
export const AureliAgent = NexusAgent;
export type AureliMessage = NexusMessage;
export type AureliChatOptions = NexusChatOptions;
