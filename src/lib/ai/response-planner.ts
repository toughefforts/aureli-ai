/**
 * Aureli AI — Adaptive Response-Planning & Intelligence Engine
 * Dynamically plans response depth, token budget, search requirements,
 * and formatting directives without arbitrary artificial constraints.
 */

export type QueryComplexity =
  | 'simple'
  | 'normal'
  | 'technical'
  | 'tutorial'
  | 'code_full'
  | 'research'
  | 'master_doc';

export type UserRequestedLength =
  | 'brief'
  | 'normal'
  | 'detailed'
  | 'comprehensive'
  | 'step_by_step'
  | 'full_code';

export interface ResponsePlan {
  complexity: QueryComplexity;
  requestedLength: UserRequestedLength;
  needsSearch: boolean;
  showSearchUI: boolean;
  isDeepResearch: boolean;
  searchQueries: string[];
  maxOutputTokens: number;
  temperature: number;
  systemDirectives: string[];
}

// Patterns that require up-to-date factual web search
const TEMPORAL_SEARCH_PATTERNS = [
  /\b(?:latest|recent|recently|newest|current|currently|upcoming|breaking)\b/i,
  /\b(?:2025|2026|today|this week|this month|this year)\b/i,
  /\b(?:release notes|changelog|what(?:'s| is) new in|version \d+)\b/i,
  /\b(?:price|pricing|stock|weather|score|who won|election)\b/i,
  /\b(?:news on|news about|latest updates?|developments?)\b/i,
];

// Explicit search commands
const EXPLICIT_SEARCH_PATTERNS = [
  /^(?:search|look\s+up|google|browse|find)\s+(?:the\s+web|online|google|internet)\s+(?:for\s+)?/i,
  /\b(?:search\s+google|search\s+the\s+web|look\s+up\s+online|google\s+this|search\s+for\s+me)\b/i,
  /\b(?:deep\s+research|research\s+online|verify\s+online)\b/i,
];

// Explicit length instructions
const LENGTH_PATTERNS = {
  brief: [
    /\b(?:explain\s+briefly|in\s+(?:1|one|a\s+few)\s+sentences?|short\s+answer|briefly|tldr|quick\s+summary|in\s+short)\b/i,
    /\b(?:keep\s+it\s+(?:short|concise|brief)|summarize\s+in\s+\d+\s+words?)\b/i,
  ],
  detailed: [
    /\b(?:in\s+detail|detailed\s+explanation|deep\s+dive|thoroughly|explain\s+in-depth)\b/i,
    /\b(?:in\s+great\s+detail|elaborate\s+on|comprehensive\s+guide)\b/i,
  ],
  comprehensive: [
    /\b(?:comprehensive|complete\s+(?:guide|breakdown|analysis)|all\s+details|everything\s+about)\b/i,
    /\b(?:exhaustive|master\s+guide|end-to-end)\b/i,
  ],
  step_by_step: [
    /\b(?:step\s+by\s+step|step-by-step|walk\s+me\s+through|tutorial|how\s+to\s+build|guide\s+me)\b/i,
  ],
  full_code: [
    /\b(?:full\s+code|complete\s+code|entire\s+code|working\s+code|no\s+placeholders?|production[- ]ready\s+code)\b/i,
    /\b(?:write\s+the\s+full|give\s+me\s+the\s+full\s+implementation)\b/i,
  ],
};

// Technical & code intent indicators
const CODE_OR_TECHNICAL_PATTERNS = [
  /\b(?:code|function|class|component|api|endpoint|typescript|javascript|python|rust|sql|prisma|next\.?js|react|docker|kubernetes)\b/i,
  /\b(?:debug|refactor|optimize|implement|algorithm|architecture|database|schema|concurrency|mutex)\b/i,
  /```[\s\S]*?```/,
];

// Deep research triggers
const DEEP_RESEARCH_PATTERNS = [
  /\b(?:deep\s+research|research\s+paper|state\s+of\s+the\s+art|comprehensive\s+report|market\s+analysis|comparative\s+study)\b/i,
  /\b(?:literature\s+review|academic\s+sources|cross-reference|in-depth\s+investigation)\b/i,
];

/**
 * Plans the optimal response strategy for a given user request.
 */
export function planResponse(prompt: string, isWebSearchToggled = false): ResponsePlan {
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();

  // 1. Detect Explicit Length Requests
  let requestedLength: UserRequestedLength = 'normal';
  for (const [lengthType, patterns] of Object.entries(LENGTH_PATTERNS)) {
    if (patterns.some((p) => p.test(trimmed))) {
      requestedLength = lengthType as UserRequestedLength;
      break;
    }
  }

  // 2. Detect Deep Research Intent
  const isDeepResearch = DEEP_RESEARCH_PATTERNS.some((p) => p.test(trimmed));

  // 3. Detect Search Requirement (Auto-enabled for all substantive factual/conceptual/technical queries)
  const isSimpleGreeting = /^(?:hi|hello|hey|hii+|namaste|namaskar|good\s+(?:morning|afternoon|evening)|how\s+are\s+you|kaise\s+ho|kya\s+haal\s+hai|thanks|thank\s+you|ok|okay)\b[!.? ]*$/i.test(trimmed);
  const isPureMath = /^[\d\s+\-*/().^%=]+$/.test(trimmed);
  const hasExplicitSearch = EXPLICIT_SEARCH_PATTERNS.some((p) => p.test(trimmed));
  const hasTemporalSearch = TEMPORAL_SEARCH_PATTERNS.some((p) => p.test(trimmed));
  const isSubstantiveQuery = !isSimpleGreeting && !isPureMath && trimmed.length >= 3;
  const needsSearch = isWebSearchToggled || hasExplicitSearch || hasTemporalSearch || isDeepResearch || isSubstantiveQuery;
  const showSearchUI = isWebSearchToggled || hasExplicitSearch || isDeepResearch;

  // 4. Derive Search Queries
  const searchQueries: string[] = [];
  if (needsSearch) {
    let cleanQuery = trimmed
      .replace(EXPLICIT_SEARCH_PATTERNS[0], '')
      .replace(/^(?:can\s+you\s+|please\s+)?(?:search|find|tell\s+me)\s+/i, '')
      .trim();
    if (!cleanQuery) cleanQuery = trimmed;
    searchQueries.push(cleanQuery.slice(0, 200));

    // For deep research, generate complementary sub-queries
    if (isDeepResearch) {
      searchQueries.push(`${cleanQuery} official documentation benchmarks 2025 2026`);
      searchQueries.push(`${cleanQuery} comparative analysis key findings`);
    }
  }

  // 5. Determine Complexity
  let complexity: QueryComplexity = 'normal';

  if (isDeepResearch) {
    complexity = 'research';
  } else if (
    /\b(?:system\s+design|architecture\s+document|prd|rfc|spec(?:ification)?|master\s+prompt)\b/i.test(trimmed) ||
    requestedLength === 'comprehensive'
  ) {
    complexity = 'master_doc';
  } else if (requestedLength === 'full_code' || (CODE_OR_TECHNICAL_PATTERNS.some((p) => p.test(trimmed)) && /implement|create|build|write|code/i.test(trimmed))) {
    complexity = 'code_full';
  } else if (requestedLength === 'step_by_step' || /\b(?:tutorial|how\s+to|step\s+by\s+step)\b/i.test(trimmed)) {
    complexity = 'tutorial';
  } else if (CODE_OR_TECHNICAL_PATTERNS.some((p) => p.test(trimmed))) {
    complexity = 'technical';
  } else if (
    trimmed.length < 60 &&
    (/^(?:hi|hello|hey|greetings|thanks|thank\s+you|who\s+are\s+you|what\s+is\s+(?:2\s*\+\s*2|your\s+name|aureli))\b/i.test(trimmed) ||
     /^(?:what\s+is|calculate|how\s+much\s+is)\s+[\d\s+\-*/()=]+(?:\?|\s+answer\s+in.*)?$/i.test(trimmed))
  ) {
    complexity = 'simple';
  }

  // 6. Dynamic Token Budget (Zero artificial limits — scale appropriately)
  let maxOutputTokens = 8192;
  let temperature = 0.7;
  const systemDirectives: string[] = [];

  switch (complexity) {
    case 'simple':
      maxOutputTokens = requestedLength === 'brief' ? 512 : 1024;
      temperature = 0.6;
      systemDirectives.push('Be direct, concise, and friendly. Answer directly without fluff or unnecessary headers.');
      break;

    case 'normal':
      maxOutputTokens = requestedLength === 'brief' ? 1024 : 8192;
      temperature = 0.85;
      systemDirectives.push(
        'COMPREHENSIVE POINT-WISE DEPTH: Provide a long, thorough, multi-section point-wise explanation with clear numbered points, real-world analogies, advantages/limitations, and practical takeaways.'
      );
      break;

    case 'technical':
      maxOutputTokens = 8192;
      temperature = 0.3; // High precision
      systemDirectives.push(
        'Provide rigorous technical accuracy. Use precise terminology, explain architectural trade-offs, and detail implementation considerations.'
      );
      break;

    case 'tutorial':
      maxOutputTokens = 8192;
      temperature = 0.4;
      systemDirectives.push(
        'Provide a complete, structured tutorial with prerequisites, verified terminal commands, annotated code, and troubleshooting tips.'
      );
      break;

    case 'code_full':
      maxOutputTokens = 16384; // Massive headroom for full codebases
      temperature = 0.2; // Maximum deterministic coding accuracy
      systemDirectives.push(
        'CRITICAL CODING RULE: Output COMPLETE, PRODUCTION-READY code. NEVER abbreviate with "// ... rest of code" or placeholders. Write full imports, types, functions, and error handling.'
      );
      break;

    case 'research':
      maxOutputTokens = 16384;
      temperature = 0.4;
      systemDirectives.push(
        'Conduct a deep research synthesis. Structure into executive summary, key findings, comparative analysis, verified evidence, limitations, and cited sources. Distinguish facts from hypotheses.'
      );
      break;

    case 'master_doc':
      maxOutputTokens = 16384;
      temperature = 0.5;
      systemDirectives.push(
        'Format as an authoritative, exhaustive specification with clear section numbering, tables, architecture diagrams, and comprehensive coverage.'
      );
      break;
  }

  // Directives for requested length overrides
  if (requestedLength === 'brief') {
    maxOutputTokens = Math.min(maxOutputTokens, 1024);
    systemDirectives.push('The user explicitly requested a brief answer. Keep your output succinct and straight to the point.');
  } else if (requestedLength === 'detailed' || requestedLength === 'comprehensive') {
    maxOutputTokens = 16384;
    systemDirectives.push('The user explicitly requested an in-depth, comprehensive answer. Do not hold back relevant details, edge cases, or deep explanations.');
  }

  // Global Directives for Deliberative Thought & Adaptive Novelty
  systemDirectives.push(
    'DELIBERATIVE REASONING: Mentally deconstruct the problem from first principles, evaluate trade-offs, and address subtle edge cases before finalizing your answer.'
  );
  systemDirectives.push(
    'ADAPTIVE NOVELTY: Avoid repetitive boilerplate openers ("Sure!", "Certainly!"). Formulate a fresh, high-density perspective uniquely tailored to this conversation.'
  );
  systemDirectives.push(
    'LANGUAGE DIRECTIVE: Communicate in English by default. Only transition to Hinglish if the user explicitly writes in Hinglish.'
  );
  systemDirectives.push(
    'CLEAN FORMATTING DIRECTIVE: DO NOT use markdown double asterisks (**) for bolding or titles. Organize your responses using clean, structured bullet points (• or -) or numbered points (1., 2., 3.) with clean text titles.'
  );

  return {
    complexity,
    requestedLength,
    needsSearch,
    showSearchUI,
    isDeepResearch,
    searchQueries,
    maxOutputTokens,
    temperature,
    systemDirectives,
  };
}
