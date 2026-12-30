import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ArtworkEntry } from '../data/exhibition';

interface PendingWorldModalProps {
  artwork: ArtworkEntry;
  onClose: () => void;
}

/**
 * Quiet museum placard view for the remaining 15 Wing 1 drawings.
 * No bottom quote bars — clean framed original drawing only.
 */
export const PendingWorldModal: React.FC<PendingWorldModalProps> = ({
  artwork,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="w-full h-full bg-[#0d0d0d] text-[#f0ece6] flex flex-col overflow-hidden zoom-enter">
      <header className="flex items-center justify-between gap-4 px-5 sm:px-8 h-14 border-b border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 min-h-[44px] px-3.5 text-[11px] font-medium tracking-[0.08em] border border-white/20 text-[#f0ece6] hover:bg-[#f0ece6] hover:text-[#0d0d0d] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>BACK TO HALLWAY</span>
        </button>

        <span
          className="text-xs text-[#a8a29a] tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {String(artwork.index).padStart(2, '0')} / 18 · {artwork.dateLabel}
        </span>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center gap-5 px-6 py-6 overflow-hidden">
        {artwork.src && (
          <div
            className="p-3 border border-white/15 shrink-0"
            style={{
              backgroundColor: artwork.polarity === 'dark' ? '#000000' : '#f4f2ee',
            }}
          >
            <img
              src={artwork.src}
              alt={`${artwork.displayName} original drawing by Wavelord`}
              referrerPolicy="no-referrer"
              className="block max-h-[66vh] max-w-[82vw] object-contain"
            />
          </div>
        )}

        <div className="text-center">
          <h2
            className="text-xl sm:text-2xl font-medium text-[#f0ece6]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {artwork.displayName}
          </h2>
          <p className="mt-1 text-xs text-[#a8a29a]">
            {artwork.museumCard}
          </p>
        </div>
      </main>
    </div>
  );
};
