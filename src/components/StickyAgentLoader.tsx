'use client';

import dynamic from 'next/dynamic';

const StickyAIAgent = dynamic(
  () => import('./StickyAIAgent').then((m) => m.StickyAIAgent),
  { ssr: false }
);

export function StickyAgentLoader() {
  return <StickyAIAgent />;
}
