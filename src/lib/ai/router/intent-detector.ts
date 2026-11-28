export type ImageStylePreset =
  | 'auto'
  | 'photorealistic'
  | 'cinematic'
  | '3d-render'
  | 'anime'
  | 'cyberpunk'
  | 'watercolor'
  | 'digital-art'
  | 'product-photography'
  | 'architecture'
  | 'minimalist';

export type ImageAspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '21:9';
export type ImageResolutionLevel = 'HD' | 'FHD' | '2K' | '4K';

export type VoiceActionType =
  | 'NEW_CHAT'
  | 'OPEN_HISTORY'
  | 'OPEN_SETTINGS'
  | 'OPEN_IMAGE_GENERATION'
  | 'OPEN_PROFILE'
  | 'REGENERATE_ANSWER'
  | 'STOP_GENERATION'
  | 'CLEAR_INPUT'
  | 'DOWNLOAD_IMAGE'
  | 'READ_LAST_ANSWER'
  | 'STOP_SPEAKING'
  | 'PAUSE_SPEAKING'
  | 'RESUME_SPEAKING'
  | 'SPEAK_SLOWER'
  | 'SPEAK_FASTER';

export type UserIntent =
  | {
      type: 'IMAGE_GENERATION';
      imagePrompt: string;
      style?: ImageStylePreset;
      aspectRatio?: ImageAspectRatio;
      resolution?: ImageResolutionLevel;
    }
  | {
      type: 'IMAGE_VARIATION';
      instruction?: string;
    }
  | {
      type: 'IMAGE_EDIT';
      editInstruction: string;
      resolvedPrompt?: string;
    }
  | {
      type: 'VOICE_ACTION';
      action: VoiceActionType;
      feedback: string;
    }
  | {
      type: 'WEB_SEARCH';
      query: string;
    }
  | {
      type: 'DOCUMENT_ANALYSIS';
      query: string;
    }
  | {
      type: 'TEXT_CHAT';
      query: string;
      subIntent?:
        | 'definition'
        | 'code_explanation'
        | 'code_debugging'
        | 'text_refinement'
        | 'math_problem'
        | 'follow_up'
        | 'general';
    };

const VOICE_ACTIONS: Array<{
  patterns: RegExp[];
  action: VoiceActionType;
  feedback: string;
}> = [
  {
    patterns: [
      /^(?:start\s+a?\s*)?(?:new\s+chat|clear\s+chat|reset\s+chat)$/i,
      /^(?:naya\s+chat|naya\s+conversation|naye\s+siray\s+se\s+shuru\s+karo)$/i,
    ],
    action: 'NEW_CHAT',
    feedback: 'Starting a clean conversation for you.',
  },
  {
    patterns: [
      /^(?:download\s+(?:this\s+)?image|save\s+(?:this\s+)?image|image\s+download\s+karo|photo\s+save\s+karo)$/i,
    ],
    action: 'DOWNLOAD_IMAGE',
    feedback: 'Downloading your image now.',
  },
  {
    patterns: [
      /^(?:read\s+(?:this\s+)?(?:answer|response)\s+aloud|read\s+(?:your\s+)?(?:last\s+)?(?:answer|response)\s+aloud|read\s+aloud|speak\s+(?:this|the)\s+response|speak\s+this\s+answer|bolkar\s+sunao|padhkar\s+sunao)$/i,
    ],
    action: 'READ_LAST_ANSWER',
    feedback: 'Reading the last answer aloud.',
  },
  {
    patterns: [
      /^(?:stop\s+speaking|stop\s+talking|be\s+quiet|shut\s+up|shant\s+ho\s+jao|bolna\s+band\s+karo)$/i,
    ],
    action: 'STOP_SPEAKING',
    feedback: 'Stopping voice playback.',
  },
  {
    patterns: [
      /^(?:open\s+(?:my\s+)?(?:chat\s+)?history|show\s+(?:my\s+)?(?:chat\s+)?history|view\s+history|my\s+chats|history\s+kholo|history\s+dikhao)$/i,
    ],
    action: 'OPEN_HISTORY',
    feedback: 'Opening your conversation history.',
  },
  {
    patterns: [
      /^(?:open\s+(?:my\s+)?settings|settings\s+kholo|preferences)$/i,
    ],
    action: 'OPEN_SETTINGS',
    feedback: 'Opening Aureli settings.',
  },
  {
    patterns: [
      /^(?:stop|stop\s+generating|cancel|ruko|ruk\s+jao|band\s+karo)$/i,
    ],
    action: 'STOP_GENERATION',
    feedback: 'Stopping generation.',
  },
  {
    patterns: [
      /^(?:open\s+(?:image\s+generation|image\s+generator|image\s+modal|image\s+studio)|image\s+generation\s+kholo|images\s+dikhao)$/i,
    ],
    action: 'OPEN_IMAGE_GENERATION',
    feedback: 'Opening image generation suite.',
  },
  {
    patterns: [
      /^(?:open\s+(?:my\s+)?profile|show\s+(?:my\s+)?profile|profile\s+kholo|meri\s+profile\s+dikhao)$/i,
    ],
    action: 'OPEN_PROFILE',
    feedback: 'Opening your user profile.',
  },
  {
    patterns: [
      /^(?:regenerate\s+(?:the\s+)?(?:answer|response)|redo\s+(?:the\s+)?answer|dobara\s+generate\s+karo)$/i,
    ],
    action: 'REGENERATE_ANSWER',
    feedback: 'Regenerating the last response for you.',
  },
  {
    patterns: [
      /^(?:pause\s+speaking|pause)$/i,
    ],
    action: 'PAUSE_SPEAKING',
    feedback: 'Pausing speech.',
  },
  {
    patterns: [
      /^(?:resume\s+speaking|continue\s+speaking|aage\s+bolo)$/i,
    ],
    action: 'RESUME_SPEAKING',
    feedback: 'Resuming speech.',
  },
  {
    patterns: [
      /^(?:speak\s+(?:more\s+)?slowly|slow\s+down|dheere\s+bolo)$/i,
    ],
    action: 'SPEAK_SLOWER',
    feedback: 'Adjusting voice to a slower pace.',
  },
  {
    patterns: [
      /^(?:speak\s+(?:more\s+)?faster|speed\s+up|tez\s+bolo)$/i,
    ],
    action: 'SPEAK_FASTER',
    feedback: 'Adjusting voice to a faster pace.',
  },
  {
    patterns: [
      /^(?:clear\s+input|clear\s+message|erase\s+text|hatao|mitado)$/i,
    ],
    action: 'CLEAR_INPUT',
    feedback: 'Input cleared.',
  },
];

const IMAGE_VARIATION_PATTERNS = [
  /^(?:create|generate|make|give\s+me)\s+(?:another|one\s+more|a\s+different)\s+(?:variation|version|render|take)(?:\s+of\s+(?:it|this|the\s+image))?$/i,
  /^(?:another\s+variation|one\s+more\s+variation|new\s+variation)$/i,
  /^(?:ek\s+aur\s+variation\s+banao|dusri\s+variation|dusra\s+version\s+banao|dusra\s+chitra\s+banao)$/i,
];

const IMAGE_EDIT_PATTERNS = [
  // "Make the background darker", "Make the image cinematic"
  /^(?:make\s+(?:the\s+(?:image|picture|photo|background|lighting|sky|car|subject|scene))\s+)(.+)/i,
  // Explicit visual modifiers when applied to "it" or "this"
  /^(?:make\s+(?:it|this)\s+)(darker|brighter|red|blue|green|yellow|purple|black\s+and\s+white|grayscale|sepia|vintage|cyberpunk|photorealistic|cinematic|neon|sunset|high\s+contrast|low\s+contrast|vibrant|warm|cool|blurry|sharp|horizontal|vertical|square)\b/i,
  // "Change it to red", "Change the background to sunset", "Change color to blue"
  /^(?:change\s+(?:the\s+)?(?:background|lighting|color|setting|atmosphere|style)\s+to\s+)(.+)/i,
  /^(?:change\s+(?:the\s+image|the\s+picture|the\s+photo)\s+to\s+)(.+)/i,
  // "Add rain", "Add neon lights", "Add sunset in the background"
  /^(?:add\s+)(rain|snow|fog|sunset|sunrise|neon\s+lights|clouds|fire|lightning|shadows?|reflections?)(?:\s+(?:to\s+(?:it|this|the\s+image|the\s+background)|in\s+the\s+background))?$/i,
  // "Remove people from the image"
  /^(?:remove\s+)(.+?)\s+from\s+the\s+(?:image|picture|photo|background)/i,
  // "Set background to dark"
  /^(?:set\s+(?:the\s+)?background\s+to\s+)(.+)/i,
  // Hindi / Hinglish visual edits
  /^(?:background\s+(?:ko\s+)?)(.+?)(?:\s+(?:karo|kar\s+do|banao))$/i,
  /^(?:image\s+me\s+)(.+?)(?:\s+(?:add\s+karo|daalo|jodo))$/i,
];

/**
 * Detects if the prompt is an explicit text refinement command
 * (e.g., "Make this shorter", "Make it in Python", "Make it more professional")
 */
export function isTextRefinementCommand(text: string): boolean {
  const trimmed = text.trim();
  const patterns = [
    /^(?:make\s+(?:it|this)\s+)?(?:shorter|longer|more\s+(?:concise|brief|detailed|formal|casual|professional|simple)|simpler|concise|brief|summarize(?:\s+it|\s+this)?|in\s+short|shorten(?:\s+this|\s+it)?|tldr)\b/i,
    /^(?:make\s+(?:it|this)\s+)?(?:faster|better|cleaner|modular|type[- ]safe|secure|in\s+(?:python|go|typescript|javascript|rust|c\+\+|java|sql))\b/i,
    /^(?:rewrite|rephrase|paraphrase|translate\s+(?:this|it)?\s+to\s+(?:hindi|hinglish|english|french|spanish))\b/i,
    /^(?:explain\s+(?:this\s+code|this|that|it)|explain\s+how\s+this\s+works|isko\s+samjhao|ye\s+kaise\s+kaam\s+karta\s+hai)\b/i,
    /^(?:fix\s+(?:this\s+code|this\s+bug|this\s+problem|this\s+issue|this|it)|is\s+problem\s+ko\s+fix\s+kro|bug\s+fix\s+karo)\b/i,
  ];
  return patterns.some((p) => p.test(trimmed));
}

/**
 * Checks if a user's prompt is an informational question ABOUT images/visuals
 * rather than a request to generate an image.
 */
function isInformationalImageQuestion(text: string): boolean {
  const isQuestionPrefix = /^(?:what\s+(?:is|are|was|were)|how\s+(?:does|do|can|is|are|to)|why\s+(?:is|are|do|does)|explain\b|tell\s+me\s+about\b|what\s+is\s+the\s+difference\b|describe\s+how\b)/i.test(text);
  const isCreationCommand = /^(?:can\s+you\s+|could\s+you\s+|please\s+)?(?:generate|create|make|draw|paint|render|banao|banado|design)\b/i.test(text);

  return isQuestionPrefix && !isCreationCommand;
}

/**
 * Checks if a user's prompt is a pure conversational / general knowledge question
 */
function isConversationalKnowledgeQuery(text: string): boolean {
  if (/^(?:search\b|google\b|look\s+up\b|find\b)/i.test(text.trim())) {
    return false;
  }

  if (/^(?:what\s+is\s+(?:an?|the)?\s*[a-z0-9\s]+$)/i.test(text.trim())) {
    return true;
  }

  if (/^(?:explain\s+(?:this\s+code|this|that|concept|code|function|algorithm)|how\s+to\s+write|write\s+a\s+(?:python|javascript|typescript|c\+\+|code)|help\s+me\s+with|tell\s+me\s+a\s+joke|who\s+are\s+you)/i.test(text.trim())) {
    return true;
  }

  return false;
}

/**
 * Distinguishes search queries from general chat questions.
 */
export function isWebSearchIntent(text: string): { isSearch: boolean; searchSubject: string } {
  const trimmed = text.trim();
  const cleaned = trimmed.replace(/[\.\?!]+$/, '').trim();

  // 1. Direct explicit search commands
  const searchPrefixMatch = cleaned.match(/^(?:search(?:\s+(?:the\s+web|google|online|internet))?(?:\s+(?:for|about))?)\s+(.+)/i);
  if (searchPrefixMatch && searchPrefixMatch[1]) {
    return { isSearch: true, searchSubject: searchPrefixMatch[1].trim() };
  }

  // 2. "Find" queries:
  const findPrefixMatch = cleaned.match(/^(?:find(?:\s+(?:me|out))?(?:\s+(?:the|latest|best|information\s+on))?)\s+(.+)/i);
  if (findPrefixMatch && findPrefixMatch[1]) {
    if (/^(?:bug|error|issue|syntax\s+error)\s+in/i.test(findPrefixMatch[1])) {
      return { isSearch: false, searchSubject: cleaned };
    }
    return { isSearch: true, searchSubject: cleaned };
  }

  // 3. "Look up online / look up ..."
  const lookupMatch = cleaned.match(/^(?:look\s*up(?:\s+(?:online|on\s+the\s+web|on\s+google))?(?:\s+for)?)\s+(.+)/i);
  if (lookupMatch && lookupMatch[1]) {
    return { isSearch: true, searchSubject: lookupMatch[1].trim() };
  }

  // 4. "Google ..."
  const googleMatch = cleaned.match(/^(?:google(?:\s+it|\s+for)?)\s+(.+)/i);
  if (googleMatch && googleMatch[1]) {
    return { isSearch: true, searchSubject: googleMatch[1].trim() };
  }

  // 5. Weather queries
  if (/(?:weather\s+(?:in|for|today|forecast)|today'?s\s+weather\s+in|current\s+weather\s+in)/i.test(cleaned)) {
    return { isSearch: true, searchSubject: cleaned };
  }

  // 6. News queries
  if (/(?:latest\s+news\s+(?:on|about|in|for)|breaking\s+news|today'?s\s+news|current\s+news)/i.test(cleaned) ||
      /^(?:latest|trending)\s+[a-z0-9\s]+\s+news$/i.test(cleaned)) {
    return { isSearch: true, searchSubject: cleaned };
  }

  // 7. Hindi / Hinglish search triggers
  if (/(?:search\s+karo|dhoondo|khojo|google\s+karo|search\s+karke\s+batao|internet\s+par\s+dhoondo|online\s+dekho)/i.test(cleaned)) {
    const stripped = cleaned
      .replace(/(?:search\s+karo|dhoondo|khojo|google\s+karo|search\s+karke\s+batao|internet\s+par\s+dhoondo|online\s+dekho)/gi, '')
      .trim();
    return { isSearch: true, searchSubject: stripped || cleaned };
  }

  return { isSearch: false, searchSubject: cleaned };
}

/**
 * Detects the user's intent and extracts relevant entities with full multi-turn image context
 */
export function detectUserIntent(
  text: string,
  hasAttachments: boolean = false,
  hasActiveImage: boolean = false,
  previousImagePrompt?: string
): UserIntent {
  const trimmed = text.trim();
  const cleaned = trimmed.replace(/[\.\?!]+$/, '').trim();

  // 1. Direct Voice Actions
  for (const cmd of VOICE_ACTIONS) {
    for (const pattern of cmd.patterns) {
      if (pattern.test(trimmed)) {
        return {
          type: 'VOICE_ACTION',
          action: cmd.action,
          feedback: cmd.feedback,
        };
      }
    }
  }

  // 1.5 Explicit Text Refinement, Code Instructions & Follow-up Commands
  // These MUST never be hijacked as image edits even if an active image exists in context.
  if (isTextRefinementCommand(trimmed)) {
    let subIntent: any = 'text_refinement';
    if (/explain|samjhao|work\s+karta/i.test(trimmed)) {
      subIntent = 'code_explanation';
    } else if (/fix|bug|error|problem/i.test(trimmed)) {
      subIntent = 'code_debugging';
    }
    return {
      type: 'TEXT_CHAT',
      query: trimmed,
      subIntent,
    };
  }

  // 2. Contextual Image Variations & Edits (when an active image exists in context)
  if (hasActiveImage) {
    for (const pattern of IMAGE_VARIATION_PATTERNS) {
      if (pattern.test(trimmed)) {
        return {
          type: 'IMAGE_VARIATION',
          instruction: trimmed,
        };
      }
    }

    for (const pattern of IMAGE_EDIT_PATTERNS) {
      const match = trimmed.match(pattern);
      if (match && match[1]) {
        const editInstruction = match[1].trim();
        const base = previousImagePrompt || 'the previously generated image';
        const resolved = `${base}, modified: ${editInstruction}`;
        return {
          type: 'IMAGE_EDIT',
          editInstruction,
          resolvedPrompt: resolved,
        };
      }
    }
  }

  // 3. Document Analysis if attachments exist
  if (hasAttachments) {
    return {
      type: 'DOCUMENT_ANALYSIS',
      query: trimmed,
    };
  }

  // 4. Avoid false positives: Informational questions ABOUT images
  if (isInformationalImageQuestion(trimmed)) {
    return {
      type: 'TEXT_CHAT',
      query: trimmed,
    };
  }

  // 5. Comprehensive Image Generation Patterns
  // Covers all natural-language formulations:
  // - "Generate a realistic portrait of a person"
  // - "Create a luxury car advertisement"
  // - "Design a modern website hero illustration"
  // - "Generate a futuristic city"
  // - "Create a professional product photograph"
  // - "Design a premium logo concept"
  // - "Create a cinematic landscape"
  // - "Generate a 3D character"
  // - "Create a social media poster"
  // - Hindi / Hinglish: "car ki photo banao", "wallpaper bana do", etc.

  const isExplicitImageVerb = /^(?:(?:hey\s+)?(?:aureli|nexus),?\s*)?(?:(?:can|could|will)\s+you\s+)?(?:please\s+)?(?:generate|create|make|draw|paint|render|produce|design|synthesize|illustrate)\b/i.test(cleaned);

  const visualNounPatterns = [
    /\b(?:image|images|picture|pictures|photo|photos|photograph|photographs|portrait|portraits|landscape|landscapes|wallpaper|wallpapers|illustration|illustrations|drawing|drawings|artwork|visual|visuals|poster|posters|logo|logos|avatar|avatars|render|renders|3d\s+character|hero\s+illustration|advertisement|banner)\b/i,
    /\b(?:advertisement|ad\s+poster|website\s+hero|product\s+photograph|logo\s+concept)\b/i,
    /\b(?:futuristic\s+city|cyberpunk\s+city|neon\s+city|luxury\s+car|supercar|sports\s+car|vintage\s+car)\b/i,
    /\b(?:tasveer|tasvir|chitra|photo|pic|picture|wallpaper)\b/i,
  ];

  const hasVisualNoun = visualNounPatterns.some((p) => p.test(cleaned));

  // Hindi / Hinglish image commands
  const isHindiImageCommand = /(?:ki\s+)?(?:image|photo|photograph|tasveer|tasvir|chitra|pic|picture|wallpaper)\s*(?:generate\s+(?:karke\s+do|kar\s+do|karo)|create\s+(?:karke\s+do|kar\s+do|karo)|banao|banado|bana\s+kar\s+do|bana\s+ke\s+do|chahiye)/i.test(cleaned) ||
    /(?:image|photo|tasveer|tasvir|chitra|pic|picture|wallpaper)\s*(?:banao|banado|generate\s+karo|generate\s+kar\s+do)\b/i.test(cleaned) ||
    /^(?:ek\s+)?(.+?)\s+(?:banao|banado)\s*$/i.test(cleaned) && /(?:car|city|portrait|landscape|scenery|building|character|avatar|logo|poster)/i.test(cleaned);

  // If user says "Generate a futuristic city", "Create a luxury car advertisement", "Design a premium logo concept", etc.
  const isImageRequest = (isExplicitImageVerb && hasVisualNoun) ||
    isHindiImageCommand ||
    /^(?:generate|create|render|paint|draw|design)\s+(?:an?\s+)?(?:[\w-]+\s+)*(?:city|landscape|portrait|advertisement|poster|illustration|character|logo|artwork|scenery|photograph)\b/i.test(cleaned) ||
    /^(?:image|picture|photo|illustration|portrait|wallpaper)\s+(?:of|showing|for|depicting)\s+/i.test(cleaned);

  if (isImageRequest) {
    // 5A. Extract Resolution
    let resolution: ImageResolutionLevel = 'HD';
    if (/4k|ultra\s*hd|3840|uhd/i.test(trimmed)) {
      resolution = '4K';
    } else if (/2k|qhd|1440/i.test(trimmed)) {
      resolution = '2K';
    } else if (/full\s*hd|1080p|fhd/i.test(trimmed)) {
      resolution = 'FHD';
    }

    // 5B. Extract Style
    let style: ImageStylePreset = 'auto';
    if (/photorealistic|realistic|portrait\s+of\s+a\s+person|natural\s+lighting|dslr|8k|hasselblad/i.test(trimmed)) {
      style = 'photorealistic';
    } else if (/cinematic|movie|film|imax|cinematic\s+landscape/i.test(trimmed)) {
      style = 'cinematic';
    } else if (/3d\s+character|3d\s+render|pixar|unreal|octane|cgi/i.test(trimmed)) {
      style = '3d-render';
    } else if (/anime|manga|shinkai|ghibli/i.test(trimmed)) {
      style = 'anime';
    } else if (/cyberpunk|neon|futuristic\s+city/i.test(trimmed)) {
      style = 'cyberpunk';
    } else if (/watercolor|painting/i.test(trimmed)) {
      style = 'watercolor';
    } else if (/digital\s*art|concept\s*art|artstation/i.test(trimmed)) {
      style = 'digital-art';
    } else if (/product|commercial|advertisement|luxury\s+car/i.test(trimmed)) {
      style = 'product-photography';
    } else if (/architecture|interior|building|house\s+design/i.test(trimmed)) {
      style = 'architecture';
    } else if (/minimalist|logo\s+concept|vector|graphic/i.test(trimmed)) {
      style = 'minimalist';
    }

    // 5C. Extract Aspect Ratio
    let aspectRatio: ImageAspectRatio = '1:1';
    if (/21:9|ultrawide|panoramic/i.test(trimmed)) {
      aspectRatio = '21:9';
    } else if (/16:9|landscape|wallpaper|desktop|advertisement|cinematic/i.test(trimmed)) {
      aspectRatio = '16:9';
    } else if (/9:16|portrait|story|phone|mobile|poster/i.test(trimmed)) {
      aspectRatio = '9:16';
    } else if (/4:3/i.test(trimmed)) {
      aspectRatio = '4:3';
    }

    // 5D. Clean and Extract Core Prompt Text
    let extractedPrompt = cleaned
      .replace(/^(?:(?:hey\s+)?(?:aureli|nexus),?\s*)?(?:(?:can|could|will)\s+you\s+)?(?:please\s+)?(?:generate|create|make|draw|paint|render|produce|design|synthesize|illustrate)\s+(?:an?\s+)?/i, '')
      .replace(/^(?:image|picture|photo|photograph|portrait|landscape|wallpaper|illustration|drawing|artwork|visual|render|graphic|poster|logo|avatar)s?\s+(?:of|showing|depicting|with|for)\s+/i, '')
      .replace(/(?:ki\s+)?(?:image|photo|photograph|tasveer|tasvir|chitra|pic|picture|wallpaper)\s*(?:generate\s+(?:karke\s+do|kar\s+do|karo)|create\s+(?:karke\s+do|kar\s+do|karo)|banao|banado|bana\s+kar\s+do|bana\s+ke\s+do|chahiye)$/i, '')
      .replace(/\s+(?:banao|banado|generate\s+karo|generate\s+kar\s+do)$/i, '')
      .trim();

    if (!extractedPrompt || extractedPrompt.length < 3) {
      extractedPrompt = cleaned;
    }

    return {
      type: 'IMAGE_GENERATION',
      imagePrompt: extractedPrompt,
      style,
      aspectRatio,
      resolution,
    };
  }

  // Helper to determine subIntent
  const classifySubIntent = (text: string): 'definition' | 'code_explanation' | 'code_debugging' | 'text_refinement' | 'math_problem' | 'follow_up' | 'general' => {
    if (/^(?:what\s+is\s+(?:an?|the)?|define\b|what\s+are\b|what\s+does\s+.*\s+mean)/i.test(text)) return 'definition';
    if (/^(?:explain\s+(?:this\s+code|code|how\s+this\s+works)|ye\s+code\s+kaise\s+work\s+karta\s+hai)/i.test(text) || /```[\s\S]*?```/.test(text)) return 'code_explanation';
    if (/^(?:debug|fix|find\s+(?:the\s+)?bug|is\s+problem\s+ko\s+fix\s+kro)/i.test(text)) return 'code_debugging';
    if (isTextRefinementCommand(text)) return 'text_refinement';
    if (/(?:calculate|solve|average\s+speed|what\s+is\s+[\d\s+\-*/()^.]+)/i.test(text)) return 'math_problem';
    if (/^(?:when\s+was\s+(?:it|this)|who\s+(?:created|made|developed)\s+(?:it|this)|how\s+does\s+(?:it|this)\s+work|where\s+is\s+(?:it|this))\b/i.test(text)) return 'follow_up';
    return 'general';
  };

  // 6. Check for pure conversational / general knowledge questions
  if (isConversationalKnowledgeQuery(trimmed)) {
    return {
      type: 'TEXT_CHAT',
      query: trimmed,
      subIntent: classifySubIntent(trimmed),
    };
  }

  // 7. Web Search Intent
  const searchCheck = isWebSearchIntent(trimmed);
  if (searchCheck.isSearch) {
    return {
      type: 'WEB_SEARCH',
      query: searchCheck.searchSubject || trimmed,
    };
  }

  // 8. Follow-up commands check
  if (/^(?:compare\s+(?:their|these|the)\s+prices?|compare\s+(?:them|these)|explain\s+the\s+(?:first|second|third|last)\s+option|make\s+(?:it|the\s+answer)\s+shorter|summarize\s+this)/i.test(cleaned)) {
    return {
      type: 'TEXT_CHAT',
      query: trimmed,
      subIntent: classifySubIntent(trimmed),
    };
  }

  // 9. Default to Text Chat
  return {
    type: 'TEXT_CHAT',
    query: trimmed,
    subIntent: classifySubIntent(trimmed),
  };
}
