import React, { useEffect, useState } from 'react';

interface DialogueBoxProps {
  text: string;
  polarity: 'light' | 'dark';
  speaker?: string;
  subnote?: string;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  text,
  polarity,
  speaker = 'Wave Lord',
  subnote,
}) => {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayed(text);
      setDone(true);
      return;
    }

    setDisplayed('');
    setDone(false);
    let idx = 0;
    const id = window.setInterval(() => {
      idx += 1;
      if (idx >= text.length) {
        setDisplayed(text);
        setDone(true);
        window.clearInterval(id);
      } else {
        setDisplayed(text.slice(0, idx));
      }
    }, 22);

    return () => window.clearInterval(id);
  }, [text]);

  const finishNow = () => {
    if (!done) {
      setDisplayed(text);
      setDone(true);
    }
  };

  const isDark = polarity === 'dark';

  return (
    <button
      type="button"
      onClick={finishNow}
      className={`w-full max-w-2xl text-left px-5 py-3.5 sm:px-6 sm:py-4 transition-colors cursor-pointer ${
        isDark
          ? 'bg-[#08080a]/92 text-[#f5f5f5] border border-white/18'
          : 'bg-[#f8f7f4]/95 text-[#111111] border border-black/15'
      }`}
      aria-live="polite"
    >
      <div className="flex items-baseline justify-between gap-4 mb-1">
        <span
          className={`text-xs tracking-[0.16em] uppercase font-medium ${
            isDark ? 'text-[#b8b4ad]' : 'text-[#555555]'
          }`}
        >
          {speaker}
        </span>
        {subnote && (
          <span
            className={`text-xs truncate ${
              isDark ? 'text-[#b8b4ad]/80' : 'text-[#555555]'
            }`}
          >
            {subnote}
          </span>
        )}
      </div>
      <p
        className="text-sm sm:text-base leading-relaxed min-h-[1.6em]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        <span className="italic">“{displayed}”</span>
        {!done && (
          <span
            className={`inline-block w-[6px] h-[14px] align-middle ml-1 ${
              isDark ? 'bg-[#f5f5f5]' : 'bg-[#000000]'
            }`}
            aria-hidden="true"
          />
        )}
      </p>
    </button>
  );
};
