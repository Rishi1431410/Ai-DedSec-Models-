'use client';

import React, { useRef, useState, useEffect } from 'react';
import { SourceItem } from '@/lib/types';
import { ExternalLink, Search, Flame, Gamepad2, ArrowRight } from 'lucide-react';
import { WebIcon } from '../ui/WebIcon';

interface SourceCardsCarouselProps {
  sources: SourceItem[];
  searchQuery?: string;
  onViewAll?: () => void;
}

export const SourceCardsCarousel: React.FC<SourceCardsCarouselProps> = ({
  sources,
  searchQuery = 'Project Slayers 2 release date countdown',
  onViewAll
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (!sources || sources.length === 0) return null;

  const handleScroll = () => {
    if (scrollRef.current) {
      const scrollLeft = scrollRef.current.scrollLeft;
      const cardWidth = 240 + 12; // card width + gap
      const index = Math.round(scrollLeft / cardWidth);
      setActiveIndex(Math.min(index, sources.length - 1));
    }
  };

  // Helper to render platform-specific icon matching Image 2
  const renderSourceIcon = (source: SourceItem) => {
    const d = (source.domain || '').toLowerCase();
    if (d.includes('fandom') || d.includes('wiki')) {
      return <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
    }
    if (d.includes('reddit')) {
      return (
        <span className="w-3.5 h-3.5 rounded-full bg-orange-600 text-white flex items-center justify-center text-[9px] font-bold shrink-0">
          r/
        </span>
      );
    }
    if (d.includes('progameguides') || d.includes('game')) {
      return <Gamepad2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    }
    return <WebIcon className="w-3.5 h-3.5 shrink-0" />;
  };

  return (
    <div className="my-3 max-w-full">
      {/* Horizontal Scrollable Source Cards Container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex items-stretch gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-neutral-800 scrollbar-track-transparent snap-x snap-mandatory"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {sources.map((source, index) => (
          <div
            key={source.id || index}
            onClick={() => window.open(source.url, '_blank', 'noopener,noreferrer')}
            className="w-[230px] sm:w-[250px] shrink-0 bg-white hover:bg-neutral-50 dark:bg-[#1e1e1e] dark:hover:bg-[#252525] border border-neutral-200 hover:border-neutral-300 dark:border-neutral-800/90 dark:hover:border-neutral-700/80 rounded-2xl p-3.5 flex flex-col justify-between cursor-pointer transition-all group shadow-2xs snap-start"
          >
            {/* Top Row: Icon + Breadcrumb */}
            <div className="flex items-center gap-1.5 min-w-0 mb-1.5">
              {renderSourceIcon(source)}
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-800 dark:group-hover:text-neutral-300 truncate font-sans">
                {source.breadcrumb || source.domain}
              </span>
            </div>

            {/* Middle Row: Title */}
            <h4 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-200 group-hover:text-blue-600 dark:group-hover:text-white line-clamp-2 leading-snug mb-1">
              {source.title}
            </h4>

            {/* Bottom Row: Date + Snippet preview */}
            <p className="text-[11px] text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
              {source.snippet}
            </p>
          </div>
        ))}
      </div>

      {/* Footer Controls: Query pill, Pagination dots, and View All trigger */}
      <div className="flex items-center justify-between pt-2 px-1 text-xs text-neutral-500 dark:text-neutral-400 select-none">
        {/* Left: Query label */}
        <div className="flex items-center gap-2 max-w-[70%] truncate">
          <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <span className="text-neutral-700 dark:text-neutral-300 font-medium truncate text-[12px]">
            {searchQuery}
          </span>
        </div>

        {/* Right: View All button */}
        <button
          onClick={onViewAll}
          className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white font-medium text-[12px] hover:underline cursor-pointer ml-auto shrink-0 transition-colors"
        >
          <span>View all {sources.length > 0 ? `(${sources.length})` : ''}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Subtle indicator dot matching Image 2 */}
      <div className="flex items-center gap-1 mt-1 px-1">
        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 dark:bg-neutral-500"></span>
        {sources.length > 3 && (
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-700"></span>
        )}
      </div>
    </div>
  );
};
