'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  Cpu,
  Settings,
  Mic,
  GripVertical,
  RotateCcw,
  Bot,
  Maximize2,
  Minimize2,
  X,
  Power
} from 'lucide-react';

interface FloatingActionDockProps {
  activeModelName?: string;
  activeModelDisplayName?: string;
  onOpenModelSelector: () => void;
  onOpenSkills: () => void;
  onOpenVoiceAssistant: () => void;
  onOpenHardware: () => void;
  onOpenSettings: () => void;
}

export const FloatingActionDock: React.FC<FloatingActionDockProps> = ({
  activeModelName,
  activeModelDisplayName,
  onOpenModelSelector,
  onOpenSkills,
  onOpenVoiceAssistant,
  onOpenHardware,
  onOpenSettings
}) => {
  const dockRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragMoved, setDragMoved] = useState(false);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; startX: number; startY: number }>({
    mouseX: 0,
    mouseY: 0,
    startX: 0,
    startY: 0
  });

  const [isExpanded, setIsExpanded] = useState(true);
  const [isEnabled, setIsEnabled] = useState(true);

  // Initialize position and enabled state
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const savedEnabled = localStorage.getItem('dedsec_floating_dock_enabled');
    if (savedEnabled !== null) {
      setIsEnabled(savedEnabled !== 'false');
    }

    const savedPos = localStorage.getItem('dedsec_floating_dock_pos');
    if (savedPos) {
      try {
        const parsed = JSON.parse(savedPos);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          const clampedX = Math.max(16, Math.min(window.innerWidth - 280, parsed.x));
          const clampedY = Math.max(16, Math.min(window.innerHeight - 80, parsed.y));
          setPosition({ x: clampedX, y: clampedY });
          return;
        }
      } catch {
        // Fallback
      }
    }

    // Default: Bottom Right
    const defaultX = Math.max(16, window.innerWidth - 360);
    const defaultY = Math.max(16, window.innerHeight - 90);
    setPosition({ x: defaultX, y: defaultY });
  }, []);

  // Listen to external toggle events (e.g. from Settings)
  useEffect(() => {
    const handleToggleEvent = (e?: Event) => {
      const customDetail = (e as CustomEvent)?.detail;
      if (typeof customDetail === 'boolean') {
        setIsEnabled(customDetail);
        return;
      }
      const savedEnabled = localStorage.getItem('dedsec_floating_dock_enabled');
      setIsEnabled(savedEnabled !== 'false');
    };
    window.addEventListener('dedsec_floating_dock_toggle', handleToggleEvent);
    window.addEventListener('toggle-floating-dock', handleToggleEvent);
    window.addEventListener('storage', handleToggleEvent);
    return () => {
      window.removeEventListener('dedsec_floating_dock_toggle', handleToggleEvent);
      window.removeEventListener('toggle-floating-dock', handleToggleEvent);
      window.removeEventListener('storage', handleToggleEvent);
    };
  }, []);

  // Window resize clamping
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => {
        if (!prev) return null;
        const clampedX = Math.max(16, Math.min(window.innerWidth - 280, prev.x));
        const clampedY = Math.max(16, Math.min(window.innerHeight - 80, prev.y));
        return { x: clampedX, y: clampedY };
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Mouse Drag Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!position) return;
    setIsDragging(true);
    setDragMoved(false);
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startX: position.x,
      startY: position.y
    };
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!position || e.touches.length === 0) return;
    setIsDragging(true);
    setDragMoved(false);
    dragStartRef.current = {
      mouseX: e.touches[0].clientX,
      mouseY: e.touches[0].clientY,
      startX: position.x,
      startY: position.y
    };
  };

  const onMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - dragStartRef.current.mouseX;
      const deltaY = e.clientY - dragStartRef.current.mouseY;

      if (Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3) {
        setDragMoved(true);
      }

      const newX = dragStartRef.current.startX + deltaX;
      const newY = dragStartRef.current.startY + deltaY;

      const clampedX = Math.max(
        12,
        Math.min(window.innerWidth - (dockRef.current?.offsetWidth || 280) - 12, newX)
      );
      const clampedY = Math.max(
        12,
        Math.min(window.innerHeight - (dockRef.current?.offsetHeight || 60) - 12, newY)
      );

      setPosition({ x: clampedX, y: clampedY });
    },
    [isDragging]
  );

  const onTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!isDragging || e.touches.length === 0) return;
      const deltaX = e.touches[0].clientX - dragStartRef.current.mouseX;
      const deltaY = e.touches[0].clientY - dragStartRef.current.mouseY;

      if (Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3) {
        setDragMoved(true);
      }

      const newX = dragStartRef.current.startX + deltaX;
      const newY = dragStartRef.current.startY + deltaY;

      const clampedX = Math.max(
        12,
        Math.min(window.innerWidth - (dockRef.current?.offsetWidth || 280) - 12, newX)
      );
      const clampedY = Math.max(
        12,
        Math.min(window.innerHeight - (dockRef.current?.offsetHeight || 60) - 12, newY)
      );

      setPosition({ x: clampedX, y: clampedY });
    },
    [isDragging]
  );

  const onMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      if (position) {
        localStorage.setItem('dedsec_floating_dock_pos', JSON.stringify(position));
      }
    }
  }, [isDragging, position]);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      window.addEventListener('touchmove', onTouchMove);
      window.addEventListener('touchend', onMouseUp);
    } else {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onMouseUp);
    };
  }, [isDragging, onMouseMove, onTouchMove, onMouseUp]);

  const handleResetPosition = () => {
    const defaultX = Math.max(16, window.innerWidth - 360);
    const defaultY = Math.max(16, window.innerHeight - 90);
    setPosition({ x: defaultX, y: defaultY });
    localStorage.setItem('dedsec_floating_dock_pos', JSON.stringify({ x: defaultX, y: defaultY }));
  };

  const handleToggleOnOff = (enable: boolean) => {
    setIsEnabled(enable);
    localStorage.setItem('dedsec_floating_dock_enabled', enable ? 'true' : 'false');
    window.dispatchEvent(new Event('dedsec_floating_dock_toggle'));
  };

  // If dock is turned OFF: Completely remove it from the screen (re-enable anytime via Settings)
  if (!isEnabled) {
    return null;
  }

  if (!position) return null;

  return (
    <div
      ref={dockRef}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        touchAction: 'none'
      }}
      className={`fixed z-40 select-none transition-shadow duration-200 ${
        isDragging
          ? 'cursor-grabbing shadow-2xl scale-[1.02] ring-2 ring-blue-500/50'
          : 'shadow-lg hover:shadow-xl'
      }`}
    >
      <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-300/80 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 shadow-md">
        {/* Drag Handle */}
        <div
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          className="flex items-center justify-center pl-1.5 pr-1 py-1 cursor-grab active:cursor-grabbing text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
          title="Hold & Drag to move anywhere on screen"
        >
          <GripVertical className="w-4 h-4" />
        </div>

        {/* Expanded Mode */}
        {isExpanded ? (
          <>

            {/* Skills Button */}
            <button
              onClick={() => {
                if (!dragMoved) onOpenSkills();
              }}
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer"
              title="Agent Skills"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            </button>

            {/* Voice Assistant Button */}
            <button
              onClick={() => {
                if (!dragMoved) onOpenVoiceAssistant();
              }}
              className="w-7 h-7 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-all cursor-pointer shadow-2xs"
              title="Voice Assistant"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>

            {/* Hardware Telemetry Button */}
            <button
              onClick={() => {
                if (!dragMoved) onOpenHardware();
              }}
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer"
              title="Hardware Telemetry"
            >
              <Cpu className="w-3.5 h-3.5 text-emerald-600" />
            </button>

            {/* Settings Button */}
            <button
              onClick={() => {
                if (!dragMoved) onOpenSettings();
              }}
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer"
              title="Settings & API Keys"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>

            {/* Reset to Bottom Right Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleResetPosition();
              }}
              className="w-6 h-6 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
              title="Reset position to Bottom Right"
            >
              <RotateCcw className="w-3 h-3" />
            </button>

            {/* Minimize Button */}
            <button
              onClick={() => setIsExpanded(false)}
              className="w-6 h-6 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
              title="Minimize floating dock"
            >
              <Minimize2 className="w-3 h-3" />
            </button>

            {/* Turn Off / Hide Button */}
            <button
              onClick={() => handleToggleOnOff(false)}
              className="w-6 h-6 rounded-full flex items-center justify-center text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              title="Turn OFF floating dock (Can re-enable anytime in Settings)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          /* Minimized State */
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                if (!dragMoved) setIsExpanded(true);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-600 text-white text-xs font-semibold cursor-pointer shadow-sm hover:bg-blue-700 transition-colors"
              title="Expand Floating Dock"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Dedsec</span>
              <Maximize2 className="w-3 h-3 ml-0.5 opacity-80" />
            </button>

            <button
              onClick={() => handleToggleOnOff(false)}
              className="w-6 h-6 rounded-full flex items-center justify-center text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              title="Turn OFF floating dock"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
