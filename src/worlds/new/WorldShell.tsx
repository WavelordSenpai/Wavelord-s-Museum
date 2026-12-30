import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface WorldShellProps {
  onLeave: () => void;
  dark?: boolean;
  hud?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Minimal full-viewport wrapper for interactive worlds.
 * Top-left LEAVE button + optional compact top-right HUD only.
 * Zero bottom quote bars, zero clutter.
 */
export const WorldShell: React.FC<WorldShellProps> = ({
  onLeave,
  dark = true,
  hud,
  children,
  className = '',
}) => {
  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none zoom-enter ${
        dark ? 'bg-[#060913] text-[#f4f1ec]' : 'bg-[#f8f6f2] text-[#171614]'
      } ${className}`}
    >
      {children}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-30 flex items-start justify-between gap-4 px-4 pt-4">
        <button
          type="button"
          onClick={onLeave}
          className={`pointer-events-auto flex items-center gap-1.5 min-h-[44px] px-3.5 text-[11px] font-medium tracking-[0.12em] uppercase border transition-colors cursor-pointer ${
            dark
              ? 'bg-black/65 border-white/25 text-[#f4f1ec] hover:bg-white hover:text-black'
              : 'bg-white/85 border-black/25 text-[#171614] hover:bg-black hover:text-white'
          }`}
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>LEAVE</span>
        </button>
        {hud && <div className="pointer-events-auto flex items-center gap-2">{hud}</div>}
      </header>
    </div>
  );
};
