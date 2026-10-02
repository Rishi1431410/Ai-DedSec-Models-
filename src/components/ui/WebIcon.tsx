'use client';

import React from 'react';

interface WebIconProps {
  className?: string;
  size?: number | string;
}

export const WebIcon: React.FC<WebIconProps> = ({ className = 'w-4 h-4', size }) => {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/web-icon.gif"
      alt="Web"
      className={`inline-block object-contain rounded-full select-none pointer-events-none shrink-0 ${className}`}
      style={size ? { width: size, height: size } : undefined}
    />
  );
};

export default WebIcon;
