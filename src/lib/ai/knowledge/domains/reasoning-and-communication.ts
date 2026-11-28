import type { VerifiedKnowledgeEntry } from '../knowledge-vault';

export const REASONING_COMMUNICATION_KNOWLEDGE: VerifiedKnowledgeEntry[] = [
  {
    title: 'First-Principles Thinking & Problem Decomposition',
    category: 'reasoning-methodology',
    tags: ['first principles', 'problem solving', 'decomposition', 'how to think', 'सोच', 'समस्या समाधान', 'तर्क'],
    source: 'AURELI Cognitive & Reasoning Playbook',
    retrievedAt: '2026-11-26',
    summary:
      'First-principles thinking strips away assumptions and conventions to break any complex problem down to its fundamental truths, then builds an optimal solution upward.',
    verifiedFacts: [
      'Step 1: Identify and challenge all inherited assumptions ("Why do we do it this way?").',
      'Step 2: Break the system into atomic, verifiable components or physical/logical constraints.',
      'Step 3: Reconstruct the simplest architecture that satisfies the core constraints.',
      'हिंदी में: फर्स्ट-प्रिंसिपल्स थिंकिंग का अर्थ है किसी भी जटिल समस्या को उसके सबसे बुनियादी और सत्य तत्वों में तोड़कर नया, बेहतर समाधान बनाना।',
    ],
    confidence: 0.99,
  },
  {
    title: 'Question Answering & Structured Communication Mastery',
    category: 'communication',
    tags: ['how to answer', 'communication', 'explanation', 'clarity', 'उत्तर कैसे दें', 'संवाद', 'समझाना'],
    source: 'AURELI Communication Architecture',
    retrievedAt: '2026-11-26',
    summary:
      'High-clarity answers adapt structure to question intent: Definitions start with a crisp core summary, Comparisons highlight trade-offs, How-To questions give numbered steps, and Why questions explain root causes.',
    verifiedFacts: [
      'Always answer the core question directly in the first sentence before expanding into supporting points.',
      'Use concrete examples or analogies when explaining abstract concepts so beginners and experts both gain clarity.',
      'For follow-up questions with pronouns ("it", "iska", "uska"), explicitly anchor the reply to the prior subject.',
    ],
    confidence: 0.99,
  },
];
