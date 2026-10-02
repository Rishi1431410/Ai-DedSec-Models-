'use client';

import React from 'react';
import { CornerDownRight } from 'lucide-react';

interface FollowUpPillsProps {
  suggestions: string[];
  onSelect: (text: string) => void;
}

export const FollowUpPills: React.FC<FollowUpPillsProps> = ({ suggestions, onSelect }) => {
  if (!suggestions || suggestions.length === 0) return null;

  return (
    <div className="mt-4 pt-2 flex flex-col items-start gap-2 select-none animate-in fade-in duration-200">
      {suggestions.map((item, idx) => (
        <button
          key={idx}
          onClick={() => onSelect(item)}
          className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white hover:bg-neutral-50 dark:bg-[#1e1e1e] dark:hover:bg-[#282828] border border-neutral-200 hover:border-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700 text-neutral-800 hover:text-black dark:text-neutral-300 dark:hover:text-white text-[13px] font-medium transition-all text-left cursor-pointer shadow-2xs"
        >
          {/* Curved arrow matching Image 3 (↪) */}
          <span className="text-neutral-400 group-hover:text-neutral-600 dark:text-neutral-500 dark:group-hover:text-neutral-300 font-sans text-sm leading-none shrink-0">
            ↪
          </span>
          <span className="tracking-tight">{item}</span>
        </button>
      ))}
    </div>
  );
};
