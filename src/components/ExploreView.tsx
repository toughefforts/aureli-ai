'use client';

import React from 'react';
import { Code2, Lightbulb, FileText, ImageIcon, Compass, ArrowRight } from 'lucide-react';

export function ExploreView({ onSelectPrompt }: { onSelectPrompt: (prompt: string) => void }) {
  const categories = [
    {
      title: 'Software & Code',
      icon: Code2,
      color: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
      items: [
        { label: 'Next.js App Router Architecture', prompt: 'Design a clean Next.js 15 App Router architecture for a scalable multi-tenant SaaS application.' },
        { label: 'Optimize SQL Query Performance', prompt: 'Explain the most effective techniques to optimize slow SQL queries with indexes, query plans, and CTEs.' },
        { label: 'Write a TypeScript Event Bus', prompt: 'Create a strongly typed, zero-dependency Event Bus class in TypeScript with unsubscribe handlers.' }
      ]
    },
    {
      title: 'Deep Reasoning & Concepts',
      icon: Lightbulb,
      color: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
      items: [
        { label: 'Attention Mechanism in Transformers', prompt: 'Explain the mathematics and intuition behind self-attention in Transformer models with an easy analogy.' },
        { label: 'Distributed Consensus & Raft', prompt: 'How does the Raft consensus algorithm work during leader election and log replication?' },
        { label: 'System Design: Realtime Collaboration', prompt: 'Outline the system architecture for real-time document collaboration using CRDTs or Operational Transformation.' }
      ]
    },
    {
      title: 'Content & Copywriting',
      icon: FileText,
      color: 'text-violet-400 bg-violet-400/10 border-violet-400/20',
      items: [
        { label: 'Product Hunt Launch Copy', prompt: 'Draft an attention-grabbing Product Hunt post and launch day comment for an AI productivity app.' },
        { label: 'Technical Blog Post Outline', prompt: 'Create a high-impact technical blog outline comparing Serverless vs Edge computing with real tradeoffs.' },
        { label: 'Executive Investor Update', prompt: 'Draft a concise, compelling monthly investor update highlighting MRR growth, retention, and AI roadmap.' }
      ]
    },
    {
      title: 'Visual Prompt Architecture',
      icon: ImageIcon,
      color: 'text-teal-400 bg-teal-400/10 border-teal-400/20',
      items: [
        { label: 'Cyberpunk Mascot Character', prompt: 'Generate an ultra-detailed Midjourney v6 prompt for a futuristic glowing cyberpunk robot mascot.' },
        { label: 'Minimalist 3D Glass UI Mockup', prompt: 'Create a detailed prompt for rendering a modern glassmorphic dashboard in Octane Render.' },
        { label: 'Watercolor Fantasy Landscape', prompt: 'Craft an artistic prompt for a royal purple and lavender ethereal watercolor mountain scape.' }
      ]
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold uppercase tracking-wider">
        <Compass size={16} /> Curated AI Templates
      </div>
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Explore AI Workflows</h2>
        <p className="text-sm text-slate-400 mt-1">Select any proven template to immediately ignite an intelligent conversation.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        {categories.map((cat, idx) => {
          const Icon = cat.icon;
          return (
            <div
              key={idx}
              className="glass-panel rounded-2xl p-5 border border-white/[0.08] hover:border-violet-400/30 transition-all"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${cat.color}`}>
                  <Icon size={18} />
                </div>
                <h3 className="text-sm font-semibold text-white">{cat.title}</h3>
              </div>

              <div className="space-y-2">
                {cat.items.map((item, itemIdx) => (
                  <button
                    key={itemIdx}
                    onClick={() => onSelectPrompt(item.prompt)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/[0.03] hover:bg-violet-600/20 border border-white/[0.04] hover:border-violet-400/30 text-xs text-slate-300 hover:text-white transition-all flex items-center justify-between group"
                  >
                    <span className="truncate pr-2">{item.label}</span>
                    <ArrowRight size={13} className="text-slate-500 group-hover:text-violet-300 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

