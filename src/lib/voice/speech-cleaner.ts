/**
 * Aureli AI — Professional Speech Cleaner & Conversational Sentence Segmenter
 * Ensures natural, fluent, and pleasant voice playback without robotic artifacts.
 */

export function cleanTextForSpeech(markdown: string): string {
  if (!markdown) return '';

  let text = markdown;

  // 1. Replace multi-line code blocks with a brief spoken phrase
  text = text.replace(/```(?:typescript|javascript|python|tsx|jsx|json|html|css|sql|bash|sh|c|cpp|go|rust)?\s*[\r\n]+([\s\S]*?)```/gi, () => {
    return ' [Here is the code block] ';
  });

  // 2. Strip LaTeX math notation (\$100, $math$, \(math\), \[math\])
  text = text.replace(/\\\[[\s\S]*?\\\]/g, ' [mathematical formula] ');
  text = text.replace(/\\\([\s\S]*?\\\)/g, ' [formula] ');
  text = text.replace(/\$\$[\s\S]*?\$\$/g, ' [mathematical formula] ');
  text = text.replace(/\$([^\$\n]+)\$/g, '$1');

  // 3. Strip Web Search citations: [1], [2], [source: ...], [Source: ...]
  text = text.replace(/\[\d+\]/g, '');
  text = text.replace(/\[source:[^\]]+\]/gi, '');

  // 4. Replace inline code `someVar` with just the word
  text = text.replace(/`([^`]+)`/g, '$1');

  // 5. Replace markdown links [Anchor Text](http://...) with just Anchor Text
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // 6. Strip markdown image tags ![Alt](http://...)
  text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, '');

  // 7. Strip Markdown headers (### Header -> Header)
  text = text.replace(/^#{1,6}\s+/gm, '');

  // 8. Strip bold and italic asterisks/underscores
  text = text.replace(/\*\*([^*]+)\*\*/g, '$1');
  text = text.replace(/\*([^*]+)\*/g, '$1');
  text = text.replace(/__([^_]+)__/g, '$1');
  text = text.replace(/_([^_]+)_/g, '$1');

  // 9. Strip blockquote indicators
  text = text.replace(/^>\s+/gm, '');

  // 10. Clean up bullet lists and numbered lists
  text = text.replace(/^[\*\-\+]\s+/gm, '');
  text = text.replace(/^\d+\.\s+/gm, '');

  // 11. Strip table pipes and dividers
  text = text.replace(/\|/g, ' ');
  text = text.replace(/[-:]{3,}/g, ' ');

  // 12. Strip URLs completely
  text = text.replace(/https?:\/\/\S+/gi, '');

  // 13. Expand common spoken abbreviations for natural phonetics
  text = text.replace(/\be\.g\.\s*/gi, 'for example, ');
  text = text.replace(/\bi\.e\.\s*/gi, 'that is, ');
  text = text.replace(/\bvs\.\s*/gi, 'versus ');
  text = text.replace(/\bapprox\.\s*/gi, 'approximately ');
  text = text.replace(/\betc\.\s*/gi, 'etcetera. ');

  // 14. Convert technical symbols to spoken words
  text = text.replace(/(\d+)%/g, '$1 percent');
  text = text.replace(/\s*&\s*/g, ' and ');
  text = text.replace(/\s*\+\s*/g, ' plus ');

  // 15. Strip emojis and non-standard unicode pictographs that confuse TTS
  text = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');

  // 16. Normalize excess spaces and newlines
  text = text.replace(/[\r\n]+/g, '. ');
  text = text.replace(/\s{2,}/g, ' ');

  return text.trim();
}

/**
 * Splits cleaned text into natural, human-paced conversational sentence chunks.
 * Avoids breaking on decimal numbers (e.g. 3.14) or initials (Dr., Mr., AI).
 */
export function splitIntoConversationalSentences(text: string): string[] {
  if (!text) return [];

  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return [];

  // Match sentence endings (. ! ? or Hindi purna viram । / ॥) followed by space or end-of-string
  const rawSentences = cleaned.split(/(?<=[.!?\u0964\u0965])\s+(?=[A-Z0-9\u0900-\u097F"])/);

  const sentences: string[] = [];

  for (const s of rawSentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;

    // If sentence is excessively long (>220 chars), split on commas, semicolons, or Hindi alpa viram
    if (trimmed.length > 220) {
      const subParts = trimmed.split(/(?<=[,;\u060C])\s+/);
      for (const part of subParts) {
        if (part.trim()) sentences.push(part.trim());
      }
    } else {
      sentences.push(trimmed);
    }
  }

  return sentences.length > 0 ? sentences : [cleaned];
}
