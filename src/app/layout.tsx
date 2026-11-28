import type { Metadata, Viewport } from 'next';
import './globals.css';
import { StickyAgentLoader } from '@/components/StickyAgentLoader';

export const viewport: Viewport = {
  themeColor: '#090D1C',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'AURELI — Intelligent AI Platform | Powered by NEXUS v1.0.0',
  description: 'AURELI is the premier AI platform engineered for deep reasoning, live web search grounding, diffusion image generation, and conversational voice interaction—powered exclusively by NEXUS v1.0.0.',
  keywords: ['AURELI', 'NEXUS', 'AI platform', 'AI assistant', 'reasoning', 'diffusion images', 'web search', 'voice mode'],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="aureli-app-bg text-[#F8F7FF] antialiased">
        {children}
        <StickyAgentLoader />
      </body>
    </html>
  );
}
