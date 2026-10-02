'use client';

import React from 'react';

interface DedsecBrandProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  showBadge?: boolean;
  className?: string;
  subtitle?: string;
  glitch?: boolean;
}

export const DedsecBrand: React.FC<DedsecBrandProps> = ({
  size = 'sm',
  showBadge = true,
  className = '',
  subtitle,
  glitch = true
}) => {
  const sizeConfig = {
    xs: {
      text: 'text-xs',
      badge: 'text-[9px] px-1 py-0.2',
      gap: 'gap-1',
      tracking: 'tracking-wider',
    },
    sm: {
      text: 'text-sm sm:text-base',
      badge: 'text-[10px] px-1.5 py-0.5',
      gap: 'gap-1.5',
      tracking: 'tracking-wider',
    },
    md: {
      text: 'text-lg sm:text-xl',
      badge: 'text-xs px-2 py-0.5',
      gap: 'gap-2',
      tracking: 'tracking-widest',
    },
    lg: {
      text: 'text-2xl sm:text-3xl',
      badge: 'text-xs sm:text-sm px-2.5 py-0.5',
      gap: 'gap-2.5',
      tracking: 'tracking-widest',
    },
    xl: {
      text: 'text-3xl sm:text-4xl md:text-5xl',
      badge: 'text-sm sm:text-base px-3 py-1',
      gap: 'gap-3',
      tracking: 'tracking-widest',
    },
    hero: {
      text: 'text-4xl sm:text-5xl md:text-6xl lg:text-7xl',
      badge: 'text-base sm:text-lg px-3.5 py-1',
      gap: 'gap-3.5',
      tracking: 'tracking-[0.18em]',
    }
  }[size];

  return (
    <div className={`inline-flex items-center ${sizeConfig.gap} select-none ${className}`}>
      {glitch ? (
        /* Watch_Dogs Style DedSec Animated Glitch Typography */
        <span
          className={`dedsec-glitch dedsec-glitch-twitch font-black uppercase ${sizeConfig.text} ${sizeConfig.tracking} transition-all cursor-default text-neutral-950 dark:text-white dark:drop-shadow-[0_0_10px_rgba(0,243,255,0.4)]`}
          data-text="DEDSEC"
          style={{
            fontFamily: "'Black Ops One', 'Orbitron', 'Russo One', sans-serif"
          }}
        >
          DEDSEC
        </span>
      ) : (
        /* Solid Gradient Fallback */
        <span
          className={`font-black uppercase font-dedsec-paint ${sizeConfig.text} ${sizeConfig.tracking} bg-gradient-to-r from-neutral-950 via-cyan-600 to-indigo-600 dark:from-white dark:via-cyan-300 dark:to-fuchsia-400 bg-clip-text text-transparent`}
          style={{
            fontFamily: "'Black Ops One', 'Russo One', 'Orbitron', system-ui, sans-serif"
          }}
        >
          <span className="text-cyan-600 dark:text-cyan-400 inline-block">D</span>
          <span>ED</span>
          <span className="text-indigo-600 dark:text-fuchsia-400 inline-block">SEC</span>
        </span>
      )}

      {showBadge && (
        <span
          className={`font-black font-dedsec-cyber uppercase rounded-md bg-gradient-to-br from-cyan-500 via-blue-600 to-purple-600 text-white shadow-xs border border-cyan-300/40 dark:border-cyan-400/60 inline-flex items-center justify-center leading-tight tracking-wider transform -skew-x-6 hover:skew-x-0 transition-transform ${sizeConfig.badge}`}
          style={{
            fontFamily: "'Orbitron', 'Russo One', sans-serif"
          }}
        >
          AI
        </span>
      )}

      {subtitle && (
        <span className="text-[10px] text-neutral-400 font-mono font-normal tracking-normal ml-1">
          {subtitle}
        </span>
      )}
    </div>
  );
};

export default DedsecBrand;
