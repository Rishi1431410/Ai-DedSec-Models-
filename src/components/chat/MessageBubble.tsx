'use client';

import React, { useState } from 'react';
import { Message, SourceItem } from '@/lib/types';
import { CodeBlock } from './CodeBlock';
import { ToolCard } from './ToolCard';
import { ThinkingAccordion } from './ThinkingAccordion';
import { SourceCardsCarousel } from './SourceCardsCarousel';
import { FollowUpPills } from './FollowUpPills';
import { DedsecBrand } from '../ui/DedsecBrand';
import {
  Copy,
  Check,
  RotateCw,
  Sparkles,
  User,
  BrainCircuit,
  ChevronDown,
  ChevronRight,
  Download,
  Bookmark,
  ImageIcon,
  Swords,
  Trophy,
  Crown,
  Flame,
  AlertTriangle,
  Scale,
  Zap
} from 'lucide-react';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  onRegenerate?: () => void;
  elapsedTime?: number;
  streamingStatus?: string | null;
  hasImages?: boolean;
  onSelectFollowUp?: (query: string) => void;
  onViewSources?: (sources: SourceItem[], query?: string) => void;
  onOpenModelSelector?: () => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isStreaming,
  onRegenerate,
  elapsedTime,
  streamingStatus,
  hasImages,
  onSelectFollowUp,
  onViewSources,
  onOpenModelSelector
}) => {
  const [copied, setCopied] = useState(false);
  const [reasoningExpanded, setReasoningExpanded] = useState(false);
  const [savedToKb, setSavedToKb] = useState(false);

  const isAssistant = message.role === 'assistant';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleExportMarkdown = () => {
    const blob = new Blob([message.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dedsec-message-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToKb = () => {
    setSavedToKb(true);
    setTimeout(() => setSavedToKb(false), 2000);
  };

  // Helper to parse markdown into segments (code blocks vs text)
  const renderContent = (content: string) => {
    // Clean out any raw tool invocation syntax from visible chat text
    const cleanContent = (content || '')
      .replace(/:::+tool(?:_call)?[\s\S]*?(?::::+|$)/gi, '')
      .replace(/<tool_call>[\s\S]*?<\/tool_call>/gi, '')
      .replace(/:::+tool[\s\S]*?(?::::+|$)/gi, '')
      .replace(/::+tool\b[^\n]*/gi, '')
      .trim();

    if (!cleanContent) {
      if (message.modelIssue || (!isStreaming && isAssistant)) {
        return (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 my-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-neutral-900 dark:text-white">
                  Model Output Issue: [{message.modelIssue?.modelName || message.modelUsed || 'Selected Model'}]
                </div>
                <div className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5">
                  {message.modelIssue?.message || 'This model returned malformed output or is unresponsive. Please switch models using the button.'}
                </div>
              </div>
            </div>
            {onOpenModelSelector && (
              <button
                onClick={onOpenModelSelector}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors shrink-0 shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Switch Model</span>
              </button>
            )}
          </div>
        );
      }
      return null;
    }

    const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = codeBlockRegex.exec(cleanContent)) !== null) {
      if (match.index > lastIndex) {
        const textChunk = cleanContent.slice(lastIndex, match.index);
        parts.push(renderFormattedText(textChunk, `text-${lastIndex}`));
      }

      const lang = match[1] || 'text';
      const code = match[2].trimEnd();
      parts.push(<CodeBlock key={`code-${match.index}`} language={lang} code={code} />);

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < cleanContent.length) {
      const remaining = cleanContent.slice(lastIndex);
      parts.push(renderFormattedText(remaining, `text-${lastIndex}`));
    }

    return parts;
  };

  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Rich text formatter for headings, lists, bolding, blockquotes, and markdown images
  const renderFormattedText = (text: string, key: string) => {
    const lines = text.split('\n');
    return (
      <div key={key} className="space-y-2 leading-relaxed text-[#0d0d0d] dark:text-neutral-100">
        {lines.map((line, idx) => {
          // Markdown Image detection ![alt](url)
          const imgMatch = line.match(/^!\[(.*?)\]\((.*?)\)$/);
          if (imgMatch) {
            const alt = imgMatch[1];
            const src = imgMatch[2];
            return (
              <div key={idx} className="my-3 inline-block rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 shadow-sm max-w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={alt || 'Visual Reference'}
                  className="max-h-[300px] w-auto object-contain cursor-pointer hover:opacity-95 transition-opacity"
                  onClick={() => setLightboxImage(src)}
                />
                {alt && (
                  <div className="px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 bg-white dark:bg-neutral-800 border-t border-neutral-100 dark:border-neutral-700 font-medium">
                    {alt}
                  </div>
                )}
              </div>
            );
          }

          // Markdown H1 Header
          if (line.startsWith('# ')) {
            return (
              <h1 key={idx} className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white mt-5 mb-2 pb-1.5 border-b border-neutral-200 dark:border-neutral-800">
                {formatInlineMarkdown(line.replace('# ', ''))}
              </h1>
            );
          }
          // Markdown H2 Header
          if (line.startsWith('## ')) {
            return (
              <h2 key={idx} className="text-lg font-bold text-neutral-900 dark:text-neutral-100 mt-4 mb-1.5 flex items-center gap-2">
                <span className="w-1.5 h-4 rounded-full bg-indigo-500 shrink-0" />
                <span>{formatInlineMarkdown(line.replace('## ', ''))}</span>
              </h2>
            );
          }
          // Markdown H3 Header
          if (line.startsWith('### ')) {
            return (
              <h3 key={idx} className="text-base font-bold text-neutral-900 dark:text-white mt-3.5 mb-1">
                {formatInlineMarkdown(line.replace('### ', ''))}
              </h3>
            );
          }
          // Markdown H4 Header
          if (line.startsWith('#### ')) {
            return (
              <h4 key={idx} className="text-sm font-semibold text-neutral-800 dark:text-neutral-200 mt-2.5 mb-1">
                {formatInlineMarkdown(line.replace('#### ', ''))}
              </h4>
            );
          }
          // Callout cards (> [!NOTE], > [!TIP], > [!WARNING], > [!IMPORTANT])
          if (/^>\s*\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]/i.test(line)) {
            const isWarn = /WARNING|CAUTION/i.test(line);
            const isTip = /TIP/i.test(line);
            const isImp = /IMPORTANT/i.test(line);
            const cleanNotice = line.replace(/^>\s*\[!\w+\]\s*/i, '');
            return (
              <div key={idx} className={`border-l-4 p-3 rounded-r-2xl my-2.5 text-xs font-medium shadow-2xs ${
                isWarn ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-200' :
                isTip ? 'border-emerald-500 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200' :
                isImp ? 'border-purple-500 bg-purple-500/10 text-purple-900 dark:text-purple-200' :
                'border-blue-500 bg-blue-500/10 text-blue-900 dark:text-blue-200'
              }`}>
                {cleanNotice ? formatInlineMarkdown(cleanNotice) : 'Notice'}
              </div>
            );
          }
          // Standard Blockquote
          if (line.startsWith('> ')) {
            return (
              <blockquote key={idx} className="border-l-2 border-neutral-300 dark:border-neutral-700 pl-3 py-1 my-2 text-neutral-600 dark:text-neutral-300 italic bg-neutral-50 dark:bg-neutral-900/50 rounded-r-xl">
                {formatInlineMarkdown(line.replace('> ', ''))}
              </blockquote>
            );
          }
          // Numbered list item
          if (/^(\d+)\.\s+(.*)/.test(line)) {
            const numMatch = line.match(/^(\d+)\.\s+(.*)/);
            return (
              <div key={idx} className="flex items-start gap-2.5 ml-1.5 my-1">
                <span className="text-xs font-mono font-bold px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 shrink-0 mt-0.5 border border-neutral-200 dark:border-neutral-700">
                  {numMatch?.[1]}.
                </span>
                <span className="flex-1">{formatInlineMarkdown(numMatch?.[2] || '')}</span>
              </div>
            );
          }
          // Bullet list item
          if (line.startsWith('- ') || line.startsWith('* ')) {
            return (
              <div key={idx} className="flex items-start gap-2 ml-2 my-0.5">
                <span className="text-neutral-400 mt-1">•</span>
                <span>{formatInlineMarkdown(line.slice(2))}</span>
              </div>
            );
          }
          // Horizontal divider
          if (line.trim() === '---' || line.trim() === '***') {
            return <hr key={idx} className="my-3.5 border-neutral-200 dark:border-neutral-800" />;
          }
          if (line.trim().length === 0) {
            return <div key={idx} className="h-1.5" />;
          }
          return <p key={idx}>{formatInlineMarkdown(line)}</p>;
        })}
      </div>
    );
  };

  // Inline formatting for **bold** and `code`
  const formatInlineMarkdown = (line: string): React.ReactNode => {
    const parts: React.ReactNode[] = [];
    const regex = /(\*\*.*?\*\*|`.*?`)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.substring(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={match.index} className="font-semibold text-neutral-900 dark:text-white">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code key={match.index} className="px-1.5 py-0.5 rounded bg-[#f0f0f0] dark:bg-[#202020] text-neutral-800 dark:text-neutral-200 text-[13px] font-mono border border-neutral-200 dark:border-neutral-700">
            {token.slice(1, -1)}
          </code>
        );
      }
      lastIndex = match.index + token.length;
    }

    if (lastIndex < line.length) {
      parts.push(line.substring(lastIndex));
    }

    return parts;
  };

  // User Message: Modern Right-Aligned Capsule Bubble (ChatGPT Style)
  if (!isAssistant) {
    // Check if content starts with an attachment tag
    const attachmentMatch = message.content.match(/^\[Attachment:\s*([^\]]+)\]/i);
    const attachmentName = attachmentMatch ? attachmentMatch[1] : null;
    const cleanContent = attachmentMatch ? message.content.replace(/^\[Attachment:\s*[^\]]+\]\s*/i, '') : message.content;

    return (
      <div className="py-2.5 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto flex flex-col items-end gap-2">
          {/* Render image previews if attached */}
          {message.images && message.images.length > 0 && (
            <div className="flex flex-wrap gap-2 justify-end">
              {message.images.map((imgUrl, idx) => (
                <div
                  key={idx}
                  onClick={() => setLightboxImage(imgUrl)}
                  className="group relative rounded-2xl overflow-hidden border border-neutral-300 shadow-md max-w-[320px] max-h-[240px] cursor-pointer hover:shadow-lg transition-all"
                  title="Click to expand image"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgUrl}
                    alt="Attached preview"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="bg-black/70 text-white text-[10px] font-medium px-2 py-0.5 rounded-full backdrop-blur-sm">
                      🔍 Expand
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Attachment Badge (if no direct image preview) */}
          {attachmentName && (!message.images || message.images.length === 0) && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-neutral-100 border border-neutral-200 text-xs text-neutral-700 font-medium shadow-sm">
              <ImageIcon className="w-4 h-4 text-blue-600" />
              <span className="font-semibold">{attachmentName}</span>
            </div>
          )}

          {/* Message Text Capsule */}
          {cleanContent && (
            <div className="bg-[#f4f4f4] hover:bg-[#ececec] dark:bg-[#252525] dark:hover:bg-[#2c2c2c] text-[#0d0d0d] dark:text-neutral-100 rounded-3xl px-5 py-3 text-[15px] leading-relaxed max-w-[85%] sm:max-w-[75%] break-words shadow-sm transition-colors whitespace-pre-wrap">
              {cleanContent}
            </div>
          )}

          {/* Lightbox Modal */}
          {lightboxImage && (
            <div
              onClick={() => setLightboxImage(null)}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out animate-in fade-in"
            >
              <div className="relative max-w-4xl max-h-[90vh] rounded-2xl overflow-hidden bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 shadow-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lightboxImage}
                  alt="Full size preview"
                  className="max-h-[85vh] w-auto object-contain mx-auto"
                />
                <button
                  onClick={() => setLightboxImage(null)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // State for Box Fight Arena voting & copy
  const [winnerVote, setWinnerVote] = useState<'a' | 'b' | 'draw' | null>(null);
  const [copiedCornerA, setCopiedCornerA] = useState(false);
  const [copiedCornerB, setCopiedCornerB] = useState(false);
  const [copiedComparison, setCopiedComparison] = useState(false);

  // Check if message has battle results or battle markup (resilient against CRLF, missing newlines, empty output, etc.)
  const battleData = (() => {
    if (message.battle && (message.battle.modelA || message.battle.modelB)) {
      return message.battle;
    }
    const raw = message.content || '';
    const norm = raw.replace(/\r\n/g, '\n');
    const isBattleMarker =
      norm.includes(':::battle') ||
      norm.includes('::battle') ||
      (norm.includes('<<<assistant_a') && norm.includes('<<<assistant_b')) ||
      message.mode === 'battle';

    if (!isBattleMarker) return null;

    const matchA = norm.match(/<<<assistant_a(?:\s+title=["']?([^"'>\n]*)["']?)?>>>([\s\S]*?)(?:<<<assistant_b|$)/i);
    const matchB = norm.match(/<<<assistant_b(?:\s+title=["']?([^"'>\n]*)["']?)?>>>([\s\S]*?)(?::::|::|$)/i);

    let textA = matchA ? matchA[2].replace(/:::$|::$/g, '').trim() : '';
    let textB = matchB ? matchB[2].replace(/:::$|::$/g, '').trim() : '';

    textA = textA.replace(/<<<assistant_b[\s\S]*$/, '').trim();
    textB = textB.replace(/:::+$/, '').trim();

    const titleA = matchA?.[1]?.trim() || (message.modelUsed?.includes(' vs ') ? message.modelUsed.split(' vs ')[0].replace(/^⚔️\s*/, '') : 'Corner A');
    const titleB = matchB?.[1]?.trim() || (message.modelUsed?.includes(' vs ') ? message.modelUsed.split(' vs ')[1] : 'Corner B');

    return {
      modelA: {
        modelId: 'model-a',
        modelName: titleA || 'Corner A',
        content: textA
      },
      modelB: {
        modelId: 'model-b',
        modelName: titleB || 'Corner B',
        content: textB
      }
    };
  })();

  if (battleData) {
    const isModelAWinner = winnerVote === 'a';
    const isModelBWinner = winnerVote === 'b';
    const isDraw = winnerVote === 'draw';

    const handleCopyCornerA = async () => {
      try {
        await navigator.clipboard.writeText(battleData.modelA.content);
        setCopiedCornerA(true);
        setTimeout(() => setCopiedCornerA(false), 2000);
      } catch {}
    };

    const handleCopyCornerB = async () => {
      try {
        await navigator.clipboard.writeText(battleData.modelB.content);
        setCopiedCornerB(true);
        setTimeout(() => setCopiedCornerB(false), 2000);
      } catch {}
    };

    const handleCopyFullBout = async () => {
      try {
        const fullReport = `🥊 DEDSEC BOX FIGHT ARENA COMPARISON\n\n════════════════════════════════════════════════\n🔵 BLUE CORNER: ${battleData.modelA.modelName}\n════════════════════════════════════════════════\n${battleData.modelA.content || '(No response generated)'}\n\n════════════════════════════════════════════════\n🔴 RED CORNER: ${battleData.modelB.modelName}\n════════════════════════════════════════════════\n${battleData.modelB.content || '(No response generated)'}\n`;
        await navigator.clipboard.writeText(fullReport);
        setCopiedComparison(true);
        setTimeout(() => setCopiedComparison(false), 2000);
      } catch {}
    };

    return (
      <div className="py-4 px-2 sm:px-4 md:px-6">
        <div className="max-w-6xl mx-auto space-y-3">
          {/* Championship Arena Header Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-blue-950/25 via-neutral-900/35 to-rose-950/25 border border-neutral-200/80 dark:border-neutral-800 p-3.5 sm:p-4 shadow-sm backdrop-blur-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-lg shrink-0 shadow-2xs">
                  🥊
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-xs tracking-wider uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1 font-mono">
                      <span>BOX FIGHT ARENA</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold">
                        ROUND 1
                      </span>
                    </span>
                    <span className="text-xs text-neutral-400">•</span>
                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                      {battleData.modelA.modelName} <span className="text-amber-500 font-black">VS</span> {battleData.modelB.modelName}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Dual model side-by-side shootout with simultaneous neural generation and judge scoring.
                  </p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  onClick={handleCopyFullBout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-neutral-800/80 hover:bg-white dark:hover:bg-neutral-700 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                  title="Copy both fighters' answers formatted side-by-side"
                >
                  {copiedComparison ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedComparison ? 'Bout Copied!' : 'Copy Both'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Boxing Ring Dual Corners Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative items-stretch">
            {/* Center 'VS' Boxing Bell Badge */}
            <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-neutral-900 border-2 border-amber-400 shadow-xl items-center justify-center text-white font-black text-xs pointer-events-none select-none">
              <span className="text-amber-400 font-mono tracking-tighter">VS</span>
            </div>

            {/* BLUE CORNER (Fighter A) */}
            <div
              className={`rounded-2xl border-2 transition-all flex flex-col bg-white dark:bg-[#151518] shadow-sm overflow-hidden ${
                isModelAWinner
                  ? 'border-amber-400 dark:border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.3)] ring-2 ring-amber-400/40'
                  : 'border-blue-500/40 dark:border-blue-500/25 hover:border-blue-500/70'
              }`}
            >
              {/* Blue Corner Top Accent Stripe */}
              <div className="h-1.5 bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-400" />

              {/* Blue Corner Header Bar */}
              <div className="p-3 sm:px-4 flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800/80 bg-blue-50/40 dark:bg-blue-950/20 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-lg bg-blue-600 text-white font-black text-[10px] uppercase tracking-wider shrink-0 flex items-center gap-1 shadow-xs">
                    <span>🔵</span> Blue Corner
                  </span>
                  <span className="font-bold text-neutral-900 dark:text-white truncate" title={battleData.modelA.modelName}>
                    {battleData.modelA.modelName}
                  </span>
                  {isModelAWinner && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-neutral-950 font-black text-[10px] flex items-center gap-1 shadow-xs animate-in zoom-in-50">
                      <Crown className="w-3 h-3 fill-neutral-950" /> WINNER
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {battleData.modelA.latencyMs ? (
                    <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 px-1.5 py-0.5 rounded bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                      ⏱️ {(battleData.modelA.latencyMs / 1000).toFixed(2)}s
                    </span>
                  ) : null}
                  {battleData.modelA.tokensPerSec ? (
                    <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 px-1.5 py-0.5 rounded bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                      ⚡ {battleData.modelA.tokensPerSec} t/s
                    </span>
                  ) : null}
                  <button
                    onClick={handleCopyCornerA}
                    className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                    title="Copy Blue Corner output"
                  >
                    {copiedCornerA ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Blue Corner Body */}
              <div className="p-4 flex-1 text-[14px] leading-relaxed text-[#0d0d0d] dark:text-neutral-100 overflow-x-auto space-y-2.5">
                {!battleData.modelA.content || !battleData.modelA.content.trim() ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center text-neutral-400 dark:text-neutral-500 space-y-2">
                    <span className="text-2xl animate-pulse">🥊</span>
                    <span className="text-xs font-semibold">Fighter warming up in blue corner...</span>
                    <span className="text-[11px] text-neutral-400">Waiting for model neural token generation</span>
                  </div>
                ) : battleData.modelA.content.includes('Error') || battleData.modelA.content.includes('⚠️') ? (
                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Corner A Notice</span>
                    </div>
                    <div className="font-mono text-[11px] leading-relaxed break-words whitespace-pre-wrap">
                      {battleData.modelA.content}
                    </div>
                  </div>
                ) : (
                  renderContent(battleData.modelA.content)
                )}
              </div>

              {/* Blue Corner Bottom Status Bar */}
              <div className="p-2.5 px-4 border-t border-neutral-100 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/30 flex items-center justify-between text-xs">
                <span className="text-[11px] text-neutral-400 font-mono">
                  {battleData.modelA.content ? `${battleData.modelA.content.length} chars` : 'Standby'}
                </span>
                <button
                  onClick={() => setWinnerVote('a')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isModelAWinner
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white dark:bg-neutral-800 border border-blue-200 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40'
                  }`}
                >
                  <Trophy className="w-3 h-3" />
                  <span>{isModelAWinner ? 'Winner Picked' : 'Vote Winner'}</span>
                </button>
              </div>
            </div>

            {/* RED CORNER (Fighter B) */}
            <div
              className={`rounded-2xl border-2 transition-all flex flex-col bg-white dark:bg-[#151518] shadow-sm overflow-hidden ${
                isModelBWinner
                  ? 'border-amber-400 dark:border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.3)] ring-2 ring-amber-400/40'
                  : 'border-rose-500/40 dark:border-rose-500/25 hover:border-rose-500/70'
              }`}
            >
              {/* Red Corner Top Accent Stripe */}
              <div className="h-1.5 bg-gradient-to-r from-rose-600 via-pink-500 to-amber-500" />

              {/* Red Corner Header Bar */}
              <div className="p-3 sm:px-4 flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800/80 bg-rose-50/40 dark:bg-rose-950/20 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white font-black text-[10px] uppercase tracking-wider shrink-0 flex items-center gap-1 shadow-xs">
                    <span>🔴</span> Red Corner
                  </span>
                  <span className="font-bold text-neutral-900 dark:text-white truncate" title={battleData.modelB.modelName}>
                    {battleData.modelB.modelName}
                  </span>
                  {isModelBWinner && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-neutral-950 font-black text-[10px] flex items-center gap-1 shadow-xs animate-in zoom-in-50">
                      <Crown className="w-3 h-3 fill-neutral-950" /> WINNER
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {battleData.modelB.latencyMs ? (
                    <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 px-1.5 py-0.5 rounded bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                      ⏱️ {(battleData.modelB.latencyMs / 1000).toFixed(2)}s
                    </span>
                  ) : null}
                  {battleData.modelB.tokensPerSec ? (
                    <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 px-1.5 py-0.5 rounded bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                      ⚡ {battleData.modelB.tokensPerSec} t/s
                    </span>
                  ) : null}
                  <button
                    onClick={handleCopyCornerB}
                    className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                    title="Copy Red Corner output"
                  >
                    {copiedCornerB ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Red Corner Body */}
              <div className="p-4 flex-1 text-[14px] leading-relaxed text-[#0d0d0d] dark:text-neutral-100 overflow-x-auto space-y-2.5">
                {!battleData.modelB.content || !battleData.modelB.content.trim() ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center text-neutral-400 dark:text-neutral-500 space-y-2">
                    <span className="text-2xl animate-pulse">🥊</span>
                    <span className="text-xs font-semibold">Fighter warming up in red corner...</span>
                    <span className="text-[11px] text-neutral-400">Waiting for model neural token generation</span>
                  </div>
                ) : battleData.modelB.content.includes('Error') || battleData.modelB.content.includes('⚠️') ? (
                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Corner B Notice</span>
                    </div>
                    <div className="font-mono text-[11px] leading-relaxed break-words whitespace-pre-wrap">
                      {battleData.modelB.content}
                    </div>
                  </div>
                ) : (
                  renderContent(battleData.modelB.content)
                )}
              </div>

              {/* Red Corner Bottom Status Bar */}
              <div className="p-2.5 px-4 border-t border-neutral-100 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/30 flex items-center justify-between text-xs">
                <span className="text-[11px] text-neutral-400 font-mono">
                  {battleData.modelB.content ? `${battleData.modelB.content.length} chars` : 'Standby'}
                </span>
                <button
                  onClick={() => setWinnerVote('b')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isModelBWinner
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-white dark:bg-neutral-800 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                  }`}
                >
                  <Trophy className="w-3 h-3" />
                  <span>{isModelBWinner ? 'Winner Picked' : 'Vote Winner'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Judges Scorecard & Decision Banner */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/50 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="font-bold text-neutral-800 dark:text-neutral-200">
                Judges Scorecard:
              </span>
              <span className="text-neutral-500 dark:text-neutral-400 text-[11px]">
                {winnerVote
                  ? winnerVote === 'draw'
                    ? 'Official decision: Draw (Even contest)'
                    : `Official winner: ${winnerVote === 'a' ? battleData.modelA.modelName : battleData.modelB.modelName}`
                  : 'Which model gave the superior answer? Cast your verdict:'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setWinnerVote('a')}
                className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer text-xs flex items-center gap-1.5 border ${
                  isModelAWinner
                    ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                    : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-blue-50 dark:hover:bg-blue-950/30 hover:border-blue-300'
                }`}
              >
                <span>🔵</span>
                <span>{battleData.modelA.modelName} Won</span>
              </button>

              <button
                onClick={() => setWinnerVote('draw')}
                className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer text-xs flex items-center gap-1.5 border ${
                  isDraw
                    ? 'bg-amber-500 border-amber-500 text-neutral-950 shadow-xs font-bold'
                    : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 hover:border-amber-300'
                }`}
              >
                <span>🤝</span>
                <span>Draw / Equal</span>
              </button>

              <button
                onClick={() => setWinnerVote('b')}
                className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer text-xs flex items-center gap-1.5 border ${
                  isModelBWinner
                    ? 'bg-rose-600 border-rose-600 text-white shadow-xs'
                    : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:border-rose-300'
                }`}
              >
                <span>🔴</span>
                <span>{battleData.modelB.modelName} Won</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Assistant Message: Clean Left-Aligned Markdown Feed (ChatGPT Style)
  return (
    <div className="py-4 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto flex gap-3.5 sm:gap-4">
        {/* Clean Avatar */}
        <div className="w-8 h-8 rounded-full bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5 shadow-sm">
          ⚡
        </div>

        {/* Message Body & Controls */}
        <div className="flex-1 min-w-0 space-y-2.5">
          {/* Header Role & Telemetry */}
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                {message.providerUsed && (
                  <span 
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)', borderColor: 'var(--accent-soft-border)' }}
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold border"
                  >
                    {message.providerUsed}
                  </span>
                )}
                {(!message.modelUsed || message.modelUsed.toLowerCase().includes('dedsec')) ? (
                  <DedsecBrand size="xs" />
                ) : (
                  <span>{message.modelUsed}</span>
                )}
              </span>
              {message.tokensPerSec ? (
                <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-[10px] text-neutral-600 dark:text-neutral-400 font-mono">
                  {message.tokensPerSec} t/s
                </span>
              ) : null}
              {message.latencyMs ? (
                <span className="text-[11px] text-neutral-400 font-mono">
                  {message.latencyMs}ms
                </span>
              ) : null}
            </div>
          </div>

          {/* Model Issue Alert Card with Direct Model Switcher */}
          {message.modelIssue && (
            <div className="p-3 sm:p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-amber-900 dark:text-amber-200 text-xs shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                    <span>Model Issue Detected:</span>
                    <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                      {message.modelIssue.modelName || message.modelUsed || 'Current Model'}
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                    {message.modelIssue.message || 'This model encountered rate-limiting, missing capabilities, or malformed outputs. Please switch models.'}
                  </div>
                </div>
              </div>
              {onOpenModelSelector && (
                <button
                  type="button"
                  onClick={onOpenModelSelector}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors shrink-0 shadow-xs cursor-pointer flex items-center gap-1.5 self-end sm:self-center"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Switch Model</span>
                </button>
              )}
            </div>
          )}

          {/* Active Skills & Tools Strategy Presentation */}
          {((message.skillsUsed && message.skillsUsed.length > 0) || (message.toolsUsed && message.toolsUsed.length > 0)) && (
            <div className="flex items-center gap-1.5 flex-wrap p-2 px-3 rounded-xl bg-neutral-50/80 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 text-[11px] shadow-2xs">
              <span className="font-semibold text-neutral-600 dark:text-neutral-300 flex items-center gap-1 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>AI Selected Strategy:</span>
              </span>
              {message.skillsUsed?.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-medium"
                  title={`Specialized Domain Skill: ${skill}`}
                >
                  ⚡ Skill: {skill}
                </span>
              ))}
              {message.toolsUsed?.map((tool) => (
                <span
                  key={tool}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-medium"
                  title={`Autonomous Tool: ${tool}`}
                >
                  🛠️ Tool: {tool}
                </span>
              ))}
            </div>
          )}

          {/* Thinking Accordion (Image 2 Style) */}
          {(message.thinkingSummary || message.reasoning || (message.thinkingSteps && message.thinkingSteps.length > 0)) && (
            <ThinkingAccordion
              summary={message.thinkingSummary || 'Confirming real-time information'}
              reasoning={message.reasoning}
              steps={message.thinkingSteps}
              isStreaming={isStreaming}
            />
          )}

          {/* Interactive Source Cards Carousel (Image 2 Style) */}
          {message.sources && message.sources.length > 0 && (
            <SourceCardsCarousel
              sources={message.sources}
              searchQuery={message.searchQuery || 'Web Search'}
              onViewAll={() => onViewSources?.(message.sources!, message.searchQuery)}
            />
          )}

          {/* Co-op Ensemble Task Decomposition Cards */}
          {message.ensemble?.subTasks && message.ensemble.subTasks.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-50/60 to-indigo-50/60 dark:from-purple-950/30 dark:to-indigo-950/30 border border-purple-200 dark:border-purple-800/80 space-y-2.5 my-2 shadow-2xs">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-purple-950 dark:text-purple-200 flex items-center gap-1.5">
                  <span>🧩</span>
                  <span>Co-op Ensemble Decomposition</span>
                  <span className="text-[10px] bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full font-mono font-bold">
                    {message.ensemble.subTasks.length} Expert Tasks
                  </span>
                </span>
                {message.ensemble.synthesisModel && (
                  <span className="text-[11px] text-purple-600 dark:text-purple-400 font-medium">
                    Synthesizer: {message.ensemble.synthesisModel}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {message.ensemble.subTasks.map((st, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-white dark:bg-[#1a1a1e] border border-purple-100 dark:border-purple-900/40 text-xs shadow-2xs flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                        {i + 1}. {st.title}
                      </span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                      ⚡ {st.assignedModel || 'Expert Model'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Render Tool Invocations if present */}
          {message.toolCalls && message.toolCalls.map((tc) => {
            const tr = message.toolResults?.find((r) => r.toolCallId === tc.id);
            return <ToolCard key={tc.id} toolCall={tc} toolResult={tr} />;
          })}

          {/* Active Thought / Reasoning / Vision Processing Card with Live Stopwatch */}
          {isStreaming && !message.content.trim() && (
            <div className="p-4 rounded-2xl bg-[#f9f9f9] dark:bg-[#181818] border border-[#e5e5e5] dark:border-neutral-800 space-y-2 animate-in fade-in duration-150 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600"></span>
                  </span>
                  <span>
                    {hasImages ? 'Analyzing Image (Vision Projector Active)' : 'Evaluating Neural Tokens & Reasoning...'}
                  </span>
                </div>
                {elapsedTime !== undefined && (
                  <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 font-bold shadow-2xs">
                    ⏱️ {elapsedTime.toFixed(1)}s
                  </span>
                )}
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {streamingStatus || (hasImages
                  ? 'Multimodal neural vision processor is analyzing visual features and context...'
                  : 'Evaluating prompt and reasoning tokens...')}
              </p>
            </div>
          )}

          {/* Message Text & Code */}
          <div className="text-[15px] leading-relaxed text-[#0d0d0d] dark:text-neutral-100">
            {renderContent(message.content)}
            {isStreaming && <span className="dedsec-cursor" />}
          </div>

          {/* Action / Follow-Up Pills (Image 3 Style) */}
          {!isStreaming && message.followUps && message.followUps.length > 0 && onSelectFollowUp && (
            <FollowUpPills
              suggestions={message.followUps}
              onSelect={(query) => onSelectFollowUp(query)}
            />
          )}

          {/* Task Completed & Model Attribution Banner */}
          {!isStreaming && message.content && (
            <div className="mt-3.5 pt-2.5 pb-1 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs select-none">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-semibold text-[11px] border border-emerald-200 dark:border-emerald-800 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  {message.content.includes('✓') || (message.toolResults && message.toolResults.length > 0) ? 'Task Milestone ✓' : 'Ready'}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-neutral-100/90 dark:bg-[#1e1e1e] text-neutral-800 dark:text-neutral-200 font-mono text-[11px] border border-neutral-200 dark:border-neutral-800 shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <span className="text-neutral-500 dark:text-neutral-400 font-medium">Model:</span>
                  <span className="text-neutral-900 dark:text-white font-bold">
                    {message.providerUsed ? (
                      <span style={{ color: 'var(--accent-primary)' }} className="font-semibold mr-1.5">[{message.providerUsed}]</span>
                    ) : null}
                    {message.modelUsed || 'Active Model'}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-[11px] text-neutral-400 font-mono">
                {message.latencyMs ? (
                  <span>⏱️ {(message.latencyMs / 1000).toFixed(2)}s</span>
                ) : null}
                {message.outputTokens ? (
                  <span>⚡ {message.outputTokens} tokens</span>
                ) : null}
              </div>
            </div>
          )}

          {/* Assistant Action Toolbar */}
          {!isStreaming && (
            <div className="flex items-center gap-2 pt-2 text-neutral-400 dark:text-neutral-500 text-xs">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                title="Copy response"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              {onRegenerate && (
                <button
                  onClick={onRegenerate}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                  title="Regenerate answer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Regenerate</span>
                </button>
              )}

              <button
                onClick={handleExportMarkdown}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                title="Export as Markdown"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>

              <button
                onClick={handleSaveToKb}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                title="Save to Knowledge Base"
              >
                <Bookmark className={`w-3.5 h-3.5 ${savedToKb ? 'text-black dark:text-white fill-current' : ''}`} />
                <span>{savedToKb ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
