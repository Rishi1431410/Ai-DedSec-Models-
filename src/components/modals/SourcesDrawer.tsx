'use client';

import React from 'react';
import { SourceItem } from '@/lib/types';
import { X, ExternalLink, ShieldCheck, Calendar, ArrowUpRight } from 'lucide-react';
import { WebIcon } from '../ui/WebIcon';

interface SourcesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sources: SourceItem[];
  searchQuery?: string;
}

export const SourcesDrawer: React.FC<SourcesDrawerProps> = ({
  isOpen,
  onClose,
  sources = [],
  searchQuery
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white dark:bg-[#181818] border-l border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 flex flex-col shadow-2xl">
          {/* Header */}
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <WebIcon className="w-4 h-4" />
                <span>Verified Real-Time Sources</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-mono border border-neutral-200 dark:border-neutral-700">
                  {sources.length}
                </span>
              </h2>
              {searchQuery && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate max-w-[300px]">
                  Query: &quot;{searchQuery}&quot;
                </p>
              )}
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              title="Close drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Sources List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {sources.length === 0 ? (
              <div className="text-center py-12 text-neutral-400 dark:text-neutral-500 text-sm">
                No web sources available for this message.
              </div>
            ) : (
              sources.map((src, idx) => {
                const confidencePercent = src.confidence ? Math.round(src.confidence * 100) : 85;

                return (
                  <div
                    key={src.id || idx}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#202020] hover:bg-neutral-50 dark:hover:bg-[#262626] border border-neutral-200 dark:border-neutral-800/80 transition-all flex flex-col justify-between group shadow-2xs"
                  >
                    <div>
                      {/* Domain and Confidence Badge */}
                      <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
                        <span className="font-mono text-neutral-500 dark:text-neutral-400 text-[11px] truncate">
                          {src.domain}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 text-[10px] font-semibold">
                          <ShieldCheck className="w-3 h-3" />
                          {confidencePercent}% Authority
                        </span>
                      </div>

                      {/* Title */}
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-sm text-neutral-900 dark:text-neutral-200 group-hover:text-blue-600 dark:group-hover:text-white hover:underline flex items-start gap-1 leading-snug"
                      >
                        <span className="flex-1">{src.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5" />
                      </a>

                      {/* Date if available */}
                      {src.date && (
                        <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                          <Calendar className="w-3 h-3 text-neutral-400 dark:text-neutral-500" />
                          <span>{src.date}</span>
                        </div>
                      )}

                      {/* Snippet */}
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
                        {src.snippet}
                      </p>
                    </div>

                    {/* Open link button */}
                    <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-800/70 flex justify-end">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline transition-colors"
                      >
                        <span>Visit page</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
