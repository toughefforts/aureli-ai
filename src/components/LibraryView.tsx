'use client';

import React, { useState } from 'react';
import { BookOpen, Code2, Copy, Check, Trash2, ExternalLink } from 'lucide-react';

export interface SavedSnippet {
  id: string;
  title: string;
  type: 'code' | 'concept' | 'content';
  content: string;
  createdAt: string;
}

export function LibraryView({
  snippets,
  onDeleteSnippet,
  onLoadSnippet
}: {
  snippets: SavedSnippet[];
  onDeleteSnippet: (id: string) => void;
  onLoadSnippet: (snippet: SavedSnippet) => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const defaultSnippets: SavedSnippet[] = [
    {
      id: 'default-1',
      title: 'Aureli Greeting Function',
      type: 'code',
      content: 'function greet() {\n  console.log("Hello, World!");\n}',
      createdAt: 'Just now'
    },
    {
      id: 'default-2',
      title: 'Task Orchestration Contract',
      type: 'code',
      content: 'export async function processTask<T>(taskName: string, payload: T): Promise<T> {\n  return Promise.resolve(payload);\n}',
      createdAt: 'Earlier today'
    }
  ];

  const displayList = snippets.length > 0 ? snippets : defaultSnippets;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold uppercase tracking-wider">
        <BookOpen size={16} /> Knowledge Vault
      </div>
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Your Saved Library</h2>
        <p className="text-sm text-slate-400 mt-1">Access bookmarked code snippets, generated concepts, and prompts.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        {displayList.map((item) => (
          <div
            key={item.id}
            className="glass-panel rounded-2xl p-5 border border-white/[0.08] hover:border-violet-400/30 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-white tracking-tight flex items-center gap-2">
                  <Code2 size={15} className="text-cyan-400" />
                  {item.title}
                </span>
                <span className="text-[10px] text-slate-500">{item.createdAt}</span>
              </div>

              <div className="p-3 rounded-xl bg-[#0B0D1F]/90 border border-white/[0.05] font-mono text-xs text-slate-300 whitespace-pre-wrap max-h-36 overflow-y-auto scrollbar-thin">
                {item.content}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-white/[0.06]">
              <button
                onClick={() => handleCopy(item.id, item.content)}
                className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-xs text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
              >
                {copiedId === item.id ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                {copiedId === item.id ? 'Copied' : 'Copy'}
              </button>
              <button
                onClick={() => onLoadSnippet(item)}
                className="px-2.5 py-1.5 rounded-lg bg-violet-600/30 hover:bg-violet-600/50 text-xs text-violet-200 hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink size={13} />
                Send to Chat
              </button>
              {snippets.some(s => s.id === item.id) && (
                <button
                  onClick={() => onDeleteSnippet(item.id)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

