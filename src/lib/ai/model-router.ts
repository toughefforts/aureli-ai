import { NexusAutonomousEngine, ReasoningContext } from './autonomous-intelligence';
import { NEXUS_AGENT_NAME, NEXUS_AGENT_VERSION } from './prompts';
import { streamGeminiResponse, type ChatMessage, type GroundingSource } from './providers/gemini';
import { getActiveApiKey } from '@/lib/security/credentials';

export interface RouteModelResult {
  provider: 'gemini' | 'groq' | 'aureli';
  actualModel: string;
}

export interface RouteStreamOptions {
  userId?: string;
  maxOutputTokens?: number;
  temperature?: number;
  enableGoogleSearch?: boolean;
  onGroundingMetadata?: (metadata: { queries: string[]; sources: GroundingSource[] }) => void;
  knowledgeSnippets?: ReasoningContext['knowledgeSnippets'];
  userMemories?: ReasoningContext['userMemories'];
  searchContext?: string;
}

/**
 * NEXUS v2.0.0 Model Router Identifier
 */
export function detectProviderFromModel(modelId?: string): RouteModelResult {
  if (modelId && modelId.toLowerCase().includes('gemini')) {
    return { provider: 'gemini', actualModel: modelId };
  }
  return { provider: 'aureli', actualModel: `${NEXUS_AGENT_NAME} ${NEXUS_AGENT_VERSION}` };
}

/**
 * Unified Streaming Router:
 * 1. Resolves active server/user Gemini API key via getActiveApiKey.
 * 2. Streams directly from Google Gemini LLM when a valid API key is configured.
 * 3. Gracefully falls back to NexusAutonomousEngine with full searchContext, memory, and knowledge vault.
 */
export async function* routeAndStreamChat(
  modelId: string,
  messages: ChatMessage[],
  options?: RouteStreamOptions
): AsyncGenerator<string, void, unknown> {
  const { key: geminiKey } = await getActiveApiKey('gemini', options?.userId).catch(() => ({
    key: null,
    source: 'none' as const,
  }));

  const hasValidGeminiKey = Boolean(
    geminiKey &&
      !geminiKey.startsWith('AQ.') &&
      !geminiKey.includes('your-gemini') &&
      geminiKey.trim().length > 15
  );

  if (hasValidGeminiKey && geminiKey) {
    let yieldedAny = false;
    try {
      const targetModel = modelId && modelId.startsWith('gemini') ? modelId : 'gemini-2.5-flash';
      for await (const chunk of streamGeminiResponse(geminiKey, messages, {
        model: targetModel,
        temperature: options?.temperature ?? 0.75,
        maxOutputTokens: options?.maxOutputTokens ?? 8192,
        enableGoogleSearch: options?.enableGoogleSearch,
        onGroundingMetadata: options?.onGroundingMetadata,
      })) {
        if (chunk) {
          yieldedAny = true;
          yield chunk;
        }
      }
      if (yieldedAny) return;
    } catch (err) {
      console.warn('[ModelRouter] Upstream Gemini stream failed, falling back to NEXUS Autonomous Engine:', err);
    }
  }

  // Fallback to 100% self-contained NEXUS v2.0.0 Autonomous Engine
  yield* NexusAutonomousEngine.generateAutonomousResponse(messages, {
    messages,
    knowledgeSnippets: options?.knowledgeSnippets,
    userMemories: options?.userMemories,
    searchContext: options?.searchContext,
  });
}
