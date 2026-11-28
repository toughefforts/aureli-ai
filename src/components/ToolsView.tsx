'use client';

import React, { useState } from 'react';
import { Sparkles, Code2, Lightbulb, FileText, ImageIcon, Send } from 'lucide-react';

export function ToolsView({ onExecuteTool }: { onExecuteTool: (prompt: string) => void }) {
  const [activeTab, setActiveTab] = useState<'code' | 'concept' | 'copy' | 'image'>('code');
  const [inputText, setInputText] = useState('');

  const handleRun = () => {
    if (!inputText.trim()) return;

    let prompt = '';
    if (activeTab === 'code') {
      prompt = `Review, optimize, and debug this code with maximum performance:\n\`\`\`\n${inputText}\n\`\`\``;
    } else if (activeTab === 'concept') {
      prompt = `Explain this concept with supreme clarity, first as an intuition (ELI5), then step-by-step technical breakdown:\n"${inputText}"`;
    } else if (activeTab === 'copy') {
      prompt = `Polish and enhance this text into high-converting, professional, impactful prose:\n"${inputText}"`;
    } else if (activeTab === 'image') {
      prompt = `Transform this visual idea into an ultra-detailed, artistic prompt for Midjourney v6 and DALL-E 3 with lighting, lens, and style parameters:\n"${inputText}"`;
    }

    onExecuteTool(prompt);
  };

  const tabs = [
    { id: 'code', label: 'Code Optimizer', icon: Code2, placeholder: 'Paste code to debug, refactor, or optimize...' },
    { id: 'concept', label: 'Concept Explainer', icon: Lightbulb, placeholder: 'Enter any complex technical term or system concept...' },
    { id: 'copy', label: 'Copy Polish', icon: FileText, placeholder: 'Paste rough notes, email draft, or product announcement...' },
    { id: 'image', label: 'Prompt Studio', icon: ImageIcon, placeholder: 'Describe what visual you imagine (e.g. glowing purple cybernetic sanctuary)...' }
  ];

  const currentTab = tabs.find(t => t.id === activeTab)!;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold uppercase tracking-wider">
        <Sparkles size={16} /> Specialized AI Tooling
      </div>
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">AI Power Tools</h2>
        <p className="text-sm text-slate-400 mt-1">Accelerate specialized engineering, writing, and visual generation tasks.</p>
      </div>

      <div className="glass-panel rounded-2xl p-6 border border-white/[0.08]">
        {/* Tool Selector Tabs */}
        <div className="flex flex-wrap gap-2 pb-4 border-b border-white/[0.08]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setInputText(''); }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-violet-600 text-white shadow-glow border border-violet-400/40'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Input workspace */}
        <div className="pt-4 space-y-4">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={currentTab.placeholder}
            rows={6}
            className="w-full rounded-xl bg-[#0B0D1F]/90 border border-white/[0.08] focus:border-violet-400/50 p-4 text-sm text-white placeholder:text-slate-500 outline-none resize-y"
          />

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500">
              Output will stream directly into your Aureli AI conversation workspace.
            </span>
            <button
              onClick={handleRun}
              disabled={!inputText.trim()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-glow transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>Execute with Aureli</span>
              <Send size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

