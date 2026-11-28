import { GoogleGenAI } from '@google/genai';
import { buildAureliSystemPrompt } from '../prompts';
import { NexusAutonomousEngine } from '../autonomous-intelligence';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  image?: {
    mimeType: string;
    base64Data: string;
  };
}

export interface GroundingSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface GeminiOptions {
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
  systemInstruction?: string;
  enableGoogleSearch?: boolean;
  onGroundingMetadata?: (metadata: {
    queries: string[];
    sources: GroundingSource[];
  }) => void;
}

// Recommended active Gemini models (Official Google Gemini API)
export const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', description: 'Primary: Advanced multimodal reasoning & speed' },
  { id: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash-Lite', description: 'Ultra-fast low-latency intelligence' },
  { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', description: 'High stability & comprehensive tasks' },
];

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

// Fast client instance cache
const clientCache = new Map<string, GoogleGenAI>();

export function getCachedGenAIClient(apiKey: string): GoogleGenAI {
  const trimmed = apiKey.trim();
  let client = clientCache.get(trimmed);
  if (!client) {
    client = new GoogleGenAI({ apiKey: trimmed });
    clientCache.set(trimmed, client);
  }
  return client;
}

/**
 * Test a Gemini API key with an actual lightweight call.
 */
export async function testGeminiConnection(apiKey: string): Promise<{ success: boolean; message: string }> {
  const trimmedKey = apiKey?.trim();
  if (!trimmedKey) {
    return {
      success: false,
      message: 'Invalid API key. Please check your Google Gemini API key.',
    };
  }

  try {
    const ai = getCachedGenAIClient(trimmedKey);
    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: 'Ping',
    });

    if (response && response.text) {
      return {
        success: true,
        message: 'NEXUS engine connected successfully via Google Gemini.',
      };
    }

    return {
      success: false,
      message: 'Invalid API key. Please check your Google Gemini API key.',
    };
  } catch (error: unknown) {
    const err = error as { message?: string; status?: number; code?: number };
    const errMsg = err?.message || '';

    if (
      errMsg.includes('API_KEY_INVALID') ||
      errMsg.includes('400') ||
      errMsg.includes('401') ||
      errMsg.includes('403') ||
      errMsg.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') ||
      errMsg.includes('key not valid') ||
      errMsg.includes('invalid')
    ) {
      return {
        success: false,
        message: 'Invalid API key. Please configure a valid Google Gemini API key (AIzaSy...) from Google AI Studio.',
      };
    }

    if (errMsg.includes('503') || errMsg.includes('demand') || errMsg.includes('UNAVAILABLE')) {
      return {
        success: true,
        message: 'Gemini connected successfully (High demand notice received).',
      };
    }

    return {
      success: false,
      message: errMsg.length > 0 ? `Gemini API Error: ${errMsg.slice(0, 150)}` : 'Invalid API key. Please check your Google Gemini API key.',
    };
  }
}

/**
 * Helper to build Gemini content parts from ChatMessage array,
 * separating system prompts and extracting image inlineData when present.
 */
export function prepareGeminiPayload(messages: ChatMessage[], fallbackSystemInstruction?: string) {
  const systemMessages = messages.filter((m) => m.role === 'system');
  const nonSystemMessages = messages.filter((m) => m.role !== 'system');

  const combinedSystemPrompt =
    systemMessages.map((m) => m.content).join('\n\n') ||
    fallbackSystemInstruction ||
    buildAureliSystemPrompt();

  const rawContents = nonSystemMessages.map((m) => {
    const role: 'model' | 'user' = m.role === 'assistant' ? 'model' : 'user';
    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

    // Check if message has attached image or contains data:image/ base64 url
    if (m.image?.base64Data && m.image?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: m.image.mimeType,
          data: m.image.base64Data,
        },
      });
    }

    // Check for inline data URL in content
    const dataUrlMatch = m.content.match(/data:(image\/[a-zA-Z+]+);base64,([A-Za-z0-9+/=]+)/);
    if (dataUrlMatch && !m.image) {
      const mime = dataUrlMatch[1];
      const b64 = dataUrlMatch[2];
      parts.push({
        inlineData: {
          mimeType: mime,
          data: b64,
        },
      });
      // Clean content without massive base64 block
      const cleanedContent = m.content.replace(dataUrlMatch[0], `[Attached Image (${mime})]`);
      parts.push({ text: cleanedContent });
    } else {
      parts.push({ text: m.content });
    }

    return {
      role,
      parts,
    };
  });

  // Strict role sanitization for Gemini API:
  // 1. Roles must alternate between 'user' and 'model'
  // 2. First turn MUST be 'user'
  // 3. Consecutive same roles must be merged
  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> }> = [];

  for (const item of rawContents) {
    if (contents.length === 0) {
      if (item.role === 'model') {
        // Prepend user turn if history started with assistant
        contents.push({ role: 'user', parts: [{ text: 'Hello' }] });
      }
      contents.push(item);
    } else {
      const prev = contents[contents.length - 1];
      if (prev.role === item.role) {
        // Merge parts into the existing turn
        prev.parts.push(...item.parts);
      } else {
        contents.push(item);
      }
    }
  }

  // If contents is empty, supply a default user turn
  if (contents.length === 0) {
    contents.push({ role: 'user', parts: [{ text: 'Hello' }] });
  }

  return {
    systemInstruction: combinedSystemPrompt,
    contents,
  };
}

/**
 * Generate a complete text response from Gemini or Autonomous Intelligence.
 */
export async function generateGeminiResponse(
  apiKey: string,
  messages: ChatMessage[],
  options: GeminiOptions = {}
): Promise<{ text: string; model: string; inputTokens?: number; outputTokens?: number; groundingMetadata?: any }> {
  // If API key is explicitly missing or looks like an unconfigured token
  if (!apiKey || apiKey.startsWith('AQ.') || apiKey.includes('your-gemini')) {
    let accumulated = '';
    for await (const chunk of NexusAutonomousEngine.generateAutonomousResponse(messages)) {
      accumulated += chunk;
    }
    return {
      text: accumulated,
      model: 'NEXUS Autonomous Intelligence (v1.0.0)',
    };
  }

  const ai = getCachedGenAIClient(apiKey);
  const modelToUse = options.model && options.model.startsWith('gemini') ? options.model : DEFAULT_GEMINI_MODEL;
  const { systemInstruction, contents } = prepareGeminiPayload(messages, options.systemInstruction);

  const config: any = {
    systemInstruction,
    temperature: options.temperature ?? 0.7,
    maxOutputTokens: options.maxOutputTokens ?? 8192,
  };

  if (options.enableGoogleSearch) {
    config.tools = [{ googleSearch: {} }];
  }

  try {
    const response = await ai.models.generateContent({
      model: modelToUse,
      contents: contents as unknown as string,
      config,
    });

    return {
      text: response.text || '',
      model: modelToUse,
      inputTokens: response.usageMetadata?.promptTokenCount,
      outputTokens: response.usageMetadata?.candidatesTokenCount,
      groundingMetadata: response.candidates?.[0]?.groundingMetadata,
    };
  } catch (error: unknown) {
    console.warn('[NEXUS Gemini] Upstream request failed, switching to autonomous engine:', (error as any)?.message);
    let accumulated = '';
    for await (const chunk of NexusAutonomousEngine.generateAutonomousResponse(messages)) {
      accumulated += chunk;
    }
    return {
      text: accumulated,
      model: 'NEXUS Autonomous Intelligence (v1.0.0)',
    };
  }
}

/**
 * Generate a streaming response from Gemini with official Google Search Grounding support
 * and intelligent autonomous fallback.
 */
export async function* streamGeminiResponse(
  apiKey: string,
  messages: ChatMessage[],
  options: GeminiOptions = {}
): AsyncGenerator<string, void, unknown> {
  // If key is an invalid placeholder, token, or unconfigured, execute Autonomous Intelligence
  if (!apiKey || apiKey.startsWith('AQ.') || apiKey.includes('your-gemini')) {
    yield* NexusAutonomousEngine.generateAutonomousResponse(messages);
    return;
  }

  const ai = getCachedGenAIClient(apiKey);
  const modelToUse = options.model && options.model.startsWith('gemini') ? options.model : DEFAULT_GEMINI_MODEL;
  const { systemInstruction, contents } = prepareGeminiPayload(messages, options.systemInstruction);

  const config: any = {
    systemInstruction,
    temperature: options.temperature ?? 0.7,
    maxOutputTokens: options.maxOutputTokens ?? 8192,
  };

  if (options.enableGoogleSearch) {
    config.tools = [{ googleSearch: {} }];
  }

  let capturedGrounding = false;

  try {
    const stream = await ai.models.generateContentStream({
      model: modelToUse,
      contents: contents as unknown as string,
      config,
    });

    for await (const chunk of stream) {
      if (!capturedGrounding && options.onGroundingMetadata) {
        const metadata = chunk.candidates?.[0]?.groundingMetadata;
        if (metadata && (metadata.groundingChunks || metadata.webSearchQueries)) {
          capturedGrounding = true;
          const queries = metadata.webSearchQueries || [];
          const sources: GroundingSource[] = (metadata.groundingChunks || [])
            .filter((c: any) => c?.web?.uri)
            .map((c: any) => ({
              title: c.web.title || new URL(c.web.uri).hostname,
              url: c.web.uri,
            }));
          options.onGroundingMetadata({ queries, sources });
        }
      }

      if (chunk.text) {
        yield chunk.text;
      }

      if (chunk.candidates?.[0]?.finishReason === 'MAX_TOKENS') {
        yield '\n\n*(Notice: Response reached max output tokens. You can click "Continue Generating" to continue seamlessly.)*';
      }
    }
  } catch (error: unknown) {
    console.warn('[NEXUS Gemini] Upstream streaming error, activating Autonomous Engine:', (error as any)?.message);
    // Smooth fallback to NEXUS Autonomous Engine
    yield* NexusAutonomousEngine.generateAutonomousResponse(messages);
  }
}
