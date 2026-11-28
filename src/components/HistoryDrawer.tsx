'use client';

import React, { useState } from 'react';
import { Clock, MessageSquare, Trash2, ChevronRight, Plus, Search, Edit2, Check, X } from 'lucide-react';

export interface ChatSession {
  id: string;
  title: string;
  preview: string;
  model: string;
  date: string;
  messagesCount: number;
  rawDate?: string;
}

export function HistoryDrawer({
  history,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onRenameSession,
}: {
  history: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
  onRenameSession?: (id: string, newTitle: string) => void;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const filtered = history.filter(
    (s) =>
      s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.preview.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Group by timeframe
  const groupSessions = (items: ChatSession[]) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const oneDay = 24 * 60 * 60 * 1000;
    const yesterday = today - oneDay;
    const sevenDaysAgo = today - 7 * oneDay;
    const thirtyDaysAgo = today - 30 * oneDay;

    const groups: { [key: string]: ChatSession[] } = {
      Today: [],
      Yesterday: [],
      'Previous 7 Days': [],
      'Previous 30 Days': [],
      Older: [],
    };

    items.forEach((item) => {
      const itemTime = item.rawDate ? new Date(item.rawDate).getTime() : now.getTime();
      if (itemTime >= today) {
        groups.Today.push(item);
      } else if (itemTime >= yesterday) {
        groups.Yesterday.push(item);
      } else if (itemTime >= sevenDaysAgo) {
        groups['Previous 7 Days'].push(item);
      } else if (itemTime >= thirtyDaysAgo) {
        groups['Previous 30 Days'].push(item);
      } else {
        groups.Older.push(item);
      }
    });

    return groups;
  };

  const grouped = groupSessions(filtered);

  const startRename = (s: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(s.id);
    setEditTitle(s.title);
  };

  const submitRename = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (editTitle.trim() && onRenameSession) {
      onRenameSession(id, editTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-[#303858]">
        <div>
          <div className="flex items-center gap-2 text-[#C4A3FF] text-[11px] font-semibold uppercase tracking-wider mb-0.5">
            <Clock size={14} /> Persistent Conversation Archives
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">Chat History</h2>
        </div>
        <button
          onClick={onNewChat}
          className="px-3.5 py-1.5 rounded-xl bg-[#783BFF] hover:bg-[#9250FF] text-white text-xs font-semibold flex items-center gap-1.5 shadow-glowSubtle transition-all"
        >
          <Plus size={14} />
          New Chat
        </button>
      </div>

      {/* Search Input */}
      {history.length > 0 && (
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#77809C]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search past conversations..."
            className="w-full pl-8 pr-4 py-2 rounded-xl bg-[#0F1426] border border-[#303858] text-xs text-white placeholder:text-[#525B7F] outline-none focus:border-[#783BFF] transition-all"
          />
        </div>
      )}

      {history.length === 0 ? (
        <div className="rounded-2xl p-8 text-center border border-[#303858] bg-[#12182E]">
          <MessageSquare size={32} className="mx-auto text-[#783BFF]/50 mb-3" />
          <p className="text-sm font-semibold text-white">No previous conversations yet</p>
          <p className="text-xs text-[#A6ADC5] mt-1">Start chatting with Aureli AI and your conversations will be securely stored here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([category, items]) => {
            if (items.length === 0) return null;

            return (
              <div key={category} className="space-y-2">
                <span className="text-[10px] font-bold text-[#77809C] uppercase tracking-wider px-1">
                  {category}
                </span>

                <div className="space-y-2">
                  {items.map((session) => {
                    const isActive = session.id === activeSessionId;
                    const isEditing = editingId === session.id;

                    return (
                      <div
                        key={session.id}
                        className={`rounded-2xl p-3 border transition-all duration-200 flex items-center justify-between group cursor-pointer active:scale-[0.99] ${
                          isActive
                            ? 'border-[#783BFF] bg-[#171E37] shadow-glowSubtle shadow-[#783BFF]/20'
                            : 'border-[#303858] bg-[#12182E] hover:border-[#783BFF]/60 hover:bg-[#151C36] hover:shadow-md hover:shadow-[#783BFF]/10'
                        }`}
                        onClick={() => !isEditing && onSelectSession(session.id)}
                      >
                        <div className="min-w-0 flex-1 text-left pr-2">
                          {isEditing ? (
                            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="px-2 py-1 rounded-lg bg-[#0B0E1F] border border-[#783BFF] text-xs text-white outline-none w-full"
                                autoFocus
                              />
                              <button
                                onClick={(e) => submitRename(session.id, e)}
                                className="p-1 rounded-md text-[#10D99A] hover:bg-white/[0.05]"
                              >
                                <Check size={13} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingId(null);
                                }}
                                className="p-1 rounded-md text-[#77809C] hover:bg-white/[0.05]"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-xs font-semibold text-white tracking-tight truncate">
                                  {session.title}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-medium bg-[#783BFF]/20 text-[#C4A3FF] border border-[#783BFF]/30 shrink-0">
                                  {session.model}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#A6ADC5] truncate">
                                {session.preview || 'No messages yet'}
                              </p>
                              <div className="text-[10px] text-[#77809C] mt-1">
                                {session.date} · {session.messagesCount} message{session.messagesCount === 1 ? '' : 's'}
                              </div>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isEditing && (
                            <>
                              <button
                                onClick={(e) => startRename(session, e)}
                                className="p-1.5 rounded-lg text-[#77809C] hover:text-[#C4A3FF] hover:bg-white/[0.08] transition-all opacity-70 sm:opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95"
                                title="Rename conversation"
                              >
                                <Edit2 size={12} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  onDeleteSession(session.id);
                                }}
                                className="p-1.5 rounded-lg text-[#77809C] hover:text-rose-400 hover:bg-rose-500/20 transition-all opacity-70 sm:opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95"
                                title="Delete conversation"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                          <ChevronRight size={14} className="text-[#77809C] group-hover:text-[#C4A3FF] transition-colors" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
