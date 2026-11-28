'use client';

import React, { useState, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import { Copy, Check, ExternalLink, Download, Code2, Maximize2 } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  onExplainCode?: (code: string) => void;
  onOptimizeCode?: (code: string) => void;
}

export const MarkdownRenderer = React.memo(function MarkdownRenderer({
  content,
  onExplainCode,
  onOptimizeCode,
}: MarkdownRendererProps) {
  // Normalize markdown text to guarantee clean paragraph breaks, lists, and headings
  const formattedContent = useMemo(() => {
    if (!content) return '';

    return (
      content
        // Ensure section headings (### Title) have blank lines before them
        .replace(/([^\n])\n(#{1,6}\s)/g, '$1\n\n$2')
        // Ensure bullet and numbered lists have blank lines before starting if preceded by text
        .replace(/([^\n])\n([*-]\s+|\d+\.\s+)/g, '$1\n\n$2')
        // Ensure code fences have blank lines before them
        .replace(/([^\n])\n(```)/g, '$1\n\n$2')
        // Clean leftover excessive hashtag decorations
        .replace(/^###\s*#+\s*/gm, '### ')
        .replace(/^##\s*#+\s*/gm, '## ')
    );
  }, [content]);

  return (
    <div className="prose-aureli text-xs sm:text-[13.5px] leading-[1.75] text-[#D6DAE8] max-w-none break-words select-text">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          // Paragraphs with comfortable reading margins
          p({ children }) {
            return (
              <p className="my-3.5 first:mt-0 last:mb-0 leading-[1.75] text-[#D6DAE8]">
                {children}
              </p>
            );
          },
          // Headings hierarchy with clean vertical margins
          h1({ children }) {
            return (
              <h1 className="text-base sm:text-lg font-bold text-white tracking-tight mt-6 mb-3 pb-1.5 border-b border-[#303858]">
                {children}
              </h1>
            );
          },
          h2({ children }) {
            return (
              <h2 className="text-sm sm:text-base font-semibold text-white tracking-tight mt-5 mb-2.5">
                {children}
              </h2>
            );
          },
          h3({ children }) {
            return (
              <h3 className="text-xs sm:text-sm font-semibold text-[#C4A3FF] tracking-wide mt-4 mb-2">
                {children}
              </h3>
            );
          },
          h4({ children }) {
            return (
              <h4 className="text-xs font-semibold text-white tracking-wide mt-3.5 mb-1.5">
                {children}
              </h4>
            );
          },
          // Bold / Strong
          strong({ children }) {
            return <strong className="font-semibold text-white">{children}</strong>;
          },
          // Lists with clear indentation and spacing
          ul({ children }) {
            return (
              <ul className="list-disc list-outside pl-5 my-3.5 space-y-1.5 text-[#CBD3EA] marker:text-[#783BFF]">
                {children}
              </ul>
            );
          },
          ol({ children }) {
            return (
              <ol className="list-decimal list-outside pl-5 my-3.5 space-y-1.5 text-[#CBD3EA] marker:text-[#9250FF]">
                {children}
              </ol>
            );
          },
          li({ children }) {
            return (
              <li className="leading-[1.75] pl-1 text-[#D6DAE8]">
                {children}
              </li>
            );
          },
          // Blockquotes
          blockquote({ children }) {
            return (
              <blockquote className="border-l-[3px] border-[#783BFF] pl-4 py-2 my-4 bg-[#783BFF]/5 rounded-r-xl text-[#CBD3EA] italic">
                {children}
              </blockquote>
            );
          },
          // Tables
          table({ children }) {
            return (
              <div className="overflow-x-auto my-4 rounded-xl border border-[#303858] bg-[#0F1426] scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse">
                  {children}
                </table>
              </div>
            );
          },
          thead({ children }) {
            return (
              <thead className="bg-[#12182E] border-b border-[#303858] text-white font-semibold">
                {children}
              </thead>
            );
          },
          tbody({ children }) {
            return <tbody className="divide-y divide-[#262E4A]/60">{children}</tbody>;
          },
          tr({ children }) {
            return <tr className="hover:bg-white/[0.02] transition-colors">{children}</tr>;
          },
          th({ children }) {
            return <th className="px-3.5 py-2.5 text-[#C4A3FF] font-medium">{children}</th>;
          },
          td({ children }) {
            return <td className="px-3.5 py-2.5 text-[#CBD3EA]">{children}</td>;
          },
          // Horizontal Rule
          hr() {
            return <hr className="my-5 border-t border-[#303858]" />;
          },
          // Clickable Links with Target Blank & Secure Rel
          a({ href, children }) {
            const isExternal = href?.startsWith('http://') || href?.startsWith('https://');
            return (
              <a
                href={href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                className="inline-flex items-center gap-0.5 text-[#A78BFA] hover:text-[#C4A3FF] underline underline-offset-2 decoration-[#783BFF]/50 hover:decoration-[#C4A3FF] transition-all font-medium"
              >
                <span>{children}</span>
                {isExternal && <ExternalLink size={10} className="inline opacity-70 shrink-0 ml-0.5" />}
              </a>
            );
          },
          // Inline Code & Code Blocks
          code({ inline, className, children }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const lang = match ? match[1] : '';
            const codeString = String(children).replace(/\n$/, '');

            if (inline || (!match && !codeString.includes('\n'))) {
              return (
                <code className="px-1.5 py-0.5 mx-0.5 rounded-md bg-[#0D1224] border border-[#303858] text-[#C4A3FF] font-mono text-[11px] font-normal inline-block">
                  {children}
                </code>
              );
            }

            return (
              <CodeBlockContainer
                code={codeString}
                language={lang || 'text'}
                onExplainCode={onExplainCode}
                onOptimizeCode={onOptimizeCode}
              />
            );
          },
        }}
      >
        {formattedContent}
      </ReactMarkdown>
    </div>
  );
});

// Fast, zero-dependency token highlighter for common programming languages
function highlightCodeLine(line: string): React.ReactNode {
  if (!line.trim()) return line || ' ';

  // Comments
  if (/^\s*(\/\/|#|--|\/\*)/.test(line)) {
    return <span className="text-[#6B7280] italic">{line}</span>;
  }

  // Token regex for keywords, types, strings, numbers, function calls
  const tokenRegex = /(\b(?:import|export|from|const|let|var|function|class|return|if|else|switch|case|default|break|continue|async|await|try|catch|finally|throw|new|typeof|instanceof|void|null|undefined|true|false|def|self|SELECT|FROM|WHERE|INSERT|INTO|UPDATE|DELETE|JOIN|GROUP|BY|ORDER|LIMIT|as)\b)|(\b(?:string|number|boolean|any|Promise|Record|Array|int|float|str|dict|list|set)\b)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_$][A-Za-z0-9_$]*(?=\s*\()|\bconsole\.[a-zA-Z]+)/g;

  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(line.slice(lastIdx, match.index));
    }
    const [, keyword, typeName, strVal, numVal, funcCall] = match;
    if (keyword) {
      parts.push(<span key={match.index} className="text-[#C4B5FD] font-semibold">{keyword}</span>);
    } else if (typeName) {
      parts.push(<span key={match.index} className="text-[#93C5FD]">{typeName}</span>);
    } else if (strVal) {
      parts.push(<span key={match.index} className="text-[#6EE7B7]">{strVal}</span>);
    } else if (numVal) {
      parts.push(<span key={match.index} className="text-[#FDE047]">{numVal}</span>);
    } else if (funcCall) {
      parts.push(<span key={match.index} className="text-[#67E8F9]">{funcCall}</span>);
    }
    lastIdx = tokenRegex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(line.slice(lastIdx));
  }

  return parts.length > 0 ? parts : line;
}

function CodeBlockContainer({
  code,
  language,
  onExplainCode,
  onOptimizeCode,
}: {
  code: string;
  language: string;
  onExplainCode?: (code: string) => void;
  onOptimizeCode?: (code: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const extensions: Record<string, string> = {
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      html: 'html',
      css: 'css',
      json: 'json',
      sql: 'sql',
      bash: 'sh',
      markdown: 'md',
    };
    const ext = extensions[language.toLowerCase()] || 'txt';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solution.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lines = code.split('\n');

  return (
    <>
      <div className="my-4 rounded-xl border border-[#303858] bg-[#0A0E1F] overflow-hidden shadow-cardDeep">
        {/* Code Header */}
        <div className="px-3 py-1.5 bg-[#12182E] border-b border-[#303858] flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#783BFF]/20 text-[#C4A3FF] font-mono text-[10px] font-semibold uppercase">
              <Code2 size={11} /> {language}
            </div>
            <span className="text-[10px] text-[#77809C]">{lines.length} lines</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCopy}
              className="px-2 py-1 rounded-md text-[#A6ADC5] hover:text-white hover:bg-white/[0.06] transition-colors flex items-center gap-1 text-[10px]"
              title="Copy Code"
            >
              {copied ? <Check size={11} className="text-[#10D99A]" /> : <Copy size={11} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="p-1 rounded-md text-[#A6ADC5] hover:text-white hover:bg-white/[0.06] transition-colors"
              title="Download File"
            >
              <Download size={11} />
            </button>
            <button
              onClick={() => setIsFullscreen(true)}
              className="p-1 rounded-md text-[#A6ADC5] hover:text-white hover:bg-white/[0.06] transition-colors"
              title="Fullscreen View"
            >
              <Maximize2 size={11} />
            </button>
          </div>
        </div>

        {/* Code Body with Line Numbers */}
        <div className="max-h-[360px] overflow-auto p-3 font-mono text-[11px] leading-5 scrollbar-thin flex">
          {/* Line Numbers */}
          <div className="select-none pr-3 text-right text-[#525B7F] border-r border-[#262E4A] font-mono shrink-0">
            {lines.map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          {/* Code Lines with Syntax Coloring */}
          <pre className="pl-3 overflow-x-auto text-[#E2E8F0] whitespace-pre flex-1 leading-5">
            <code>
              {lines.map((line, i) => (
                <div key={i}>{highlightCodeLine(line)}</div>
              ))}
            </code>
          </pre>
        </div>

        {/* Quick Action Footer */}
        {(onExplainCode || onOptimizeCode) && (
          <div className="px-3 py-1.5 bg-[#0D1224] border-t border-[#303858] flex items-center gap-2 text-[10px]">
            {onExplainCode && (
              <button
                onClick={() => onExplainCode(code)}
                className="text-[#C4A3FF] hover:underline"
              >
                Explain Code
              </button>
            )}
            {onExplainCode && onOptimizeCode && <span className="text-[#303858]">•</span>}
            {onOptimizeCode && (
              <button
                onClick={() => onOptimizeCode(code)}
                className="text-[#10D99A] hover:underline"
              >
                Optimize Code
              </button>
            )}
          </div>
        )}
      </div>

      {/* Fullscreen Code Modal */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-4xl h-[85vh] bg-[#0A0E1F] border border-[#303858] rounded-2xl flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#12182E] border-b border-[#303858] flex items-center justify-between">
              <span className="text-xs font-semibold text-white uppercase tracking-wider">{language} Solution</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="px-2.5 py-1 rounded-lg bg-[#783BFF] text-white text-xs font-medium flex items-center gap-1.5"
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  onClick={() => setIsFullscreen(false)}
                  className="text-slate-400 hover:text-white px-2 py-1 text-sm rounded-lg hover:bg-white/[0.06]"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-6 scrollbar-thin">
              <pre className="text-white whitespace-pre">
                <code>
                  {lines.map((line, i) => (
                    <div key={i}>{highlightCodeLine(line)}</div>
                  ))}
                </code>
              </pre>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
