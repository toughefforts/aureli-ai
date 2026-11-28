import { ChatMessage } from './gemini';

export interface GroqOptions {
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
  systemInstruction?: string;
}

export const GROQ_MODELS = [
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
];

export const DEFAULT_GROQ_MODEL = 'qwen/qwen3.8-27b';

/**
 * Format chat messages for Groq API (OpenAI-compatible)
 */
function prepareGroqPayload(messages: ChatMessage[], systemInstruction?: string) {
  const formatted: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];

  const systemTurns = messages.filter((m) => m.role === 'system');
  const combinedSystem = systemTurns.map((m) => m.content).join('\n\n') || systemInstruction;
  if (combinedSystem) {
    formatted.push({ role: 'system', content: combinedSystem });
  }

  const nonSystem = messages.filter((m) => m.role !== 'system');
  for (const m of nonSystem) {
    const role = m.role === 'assistant' ? 'assistant' : 'user';
    // If consecutive same role, combine
    const last = formatted[formatted.length - 1];
    if (last && last.role === role) {
      last.content += `\n\n${m.content}`;
    } else {
      formatted.push({ role, content: m.content });
    }
  }

  // Ensure first turn after system is user
  const firstNonSystemIndex = formatted.findIndex((m) => m.role !== 'system');
  if (firstNonSystemIndex !== -1 && formatted[firstNonSystemIndex].role !== 'user') {
    formatted.splice(firstNonSystemIndex, 0, { role: 'user', content: 'Hello' });
  }

  return formatted;
}

/**
 * Generate streaming response from Groq
 */
export async function* streamGroqResponse(
  apiKey: string,
  messages: ChatMessage[],
  options: GroqOptions = {}
): AsyncGenerator<string, void, unknown> {
  const modelToUse = options.model || DEFAULT_GROQ_MODEL;
  const formattedMessages = prepareGroqPayload(messages, options.systemInstruction);

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: modelToUse,
      messages: formattedMessages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxOutputTokens ?? 8192,
      stream: true,
    }),
  });

  if (!response.ok) {
    const errorJson = await response.json().catch(() => ({}));
    throw new Error(errorJson?.error?.message || `Groq API error: HTTP ${response.status}`);
  }

  if (!response.body) {
    throw new Error('Groq returned empty response stream.');
  }

  const reader = response.body.getReader();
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
      if (!trimmed.startsWith('data: ')) continue;
      const dataStr = trimmed.slice(6).trim();
      if (dataStr === '[DONE]') continue;

      try {
        const parsed = JSON.parse(dataStr);
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          yield delta;
        }
      } catch {}
    }
  }

  // Flush remaining
  buffer += decoder.decode();
  if (buffer.trim()) {
    const lines = buffer.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data: ')) continue;
      const dataStr = trimmed.slice(6).trim();
      if (dataStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(dataStr);
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          yield delta;
        }
      } catch {}
    }
  }
}

/**
 * Complete non-streaming call to Groq
 */
export async function generateGroqResponse(
  apiKey: string,
  messages: ChatMessage[],
  options: GroqOptions = {}
): Promise<{ text: string; model: string }> {
  const modelToUse = options.model || DEFAULT_GROQ_MODEL;
  const formattedMessages = prepareGroqPayload(messages, options.systemInstruction);

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: modelToUse,
      messages: formattedMessages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxOutputTokens ?? 8192,
    }),
  });

  if (!response.ok) {
    const errorJson = await response.json().catch(() => ({}));
    throw new Error(errorJson?.error?.message || `Groq API error: HTTP ${response.status}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content || '';
  return {
    text,
    model: modelToUse,
  };
}
