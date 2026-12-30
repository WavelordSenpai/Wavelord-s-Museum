import React, { useEffect, useRef, useState } from 'react';
import { WorldShell } from './WorldShell';
import {
  playBanishZap,
  playCollectPearl,
  playCorrectRiddle,
  playSqueakPop,
  playWrongBuzz,
} from '../audio';

interface WorldProps {
  onLeave: () => void;
}

/**
 * 9. balance_singh — Cheeky Zen wobble balance game.
 *    Counter-tilt left/right (A/D, arrows, or buttons) to keep Balance Singh serene & upright!
 */
export const BalanceSinghWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [angle, setAngle] = useState(0);
  const [streak, setStreak] = useState(0);
  const [fallen, setFallen] = useState(false);
  const angRef = useRef(0);
  const velRef = useRef(0);
  const inputRef = useRef(0);
  const fallRef = useRef(false);
  fallRef.current = fallen;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'ArrowLeft') inputRef.current = -1;
      if (e.key === 'd' || e.key === 'ArrowRight') inputRef.current = 1;
    };
    const up = (e: KeyboardEvent) => {
      if (['a', 'd', 'ArrowLeft', 'ArrowRight'].includes(e.key)) inputRef.current = 0;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const loop = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!fallRef.current) {
        t += dt;
        const gust = Math.sin(t * 1.4) * 28 + Math.cos(t * 3.1) * 16;
        velRef.current += (angRef.current * 2.1 + gust * 0.45 + inputRef.current * 95) * dt;
        velRef.current *= 0.94;
        angRef.current += velRef.current * dt;
        setAngle(angRef.current);
        setStreak(t);
        if (Math.abs(angRef.current) > 48) {
          setFallen(true);
          playWrongBuzz();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const reset = () => {
    angRef.current = 0;
    velRef.current = 0;
    setAngle(0);
    setStreak(0);
    setFallen(false);
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-medium tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          ZEN {streak.toFixed(1)}s
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#faf9f6] px-6">
        <div className="text-sm font-bold tracking-[0.16em] uppercase text-black/55 mb-2">
          My name is Balance Singh
        </div>
        <svg viewBox="0 0 320 260" className="w-[min(85vw,380px)] h-auto">
          {/* Fulcrum triangle */}
          <polygon points="160,210 132,248 188,248" fill="#171717" />
          {/* Seesaw beam + meditating Balance Singh */}
          <g transform={`rotate(${angle} 160 208)`}>
            <rect x="44" y="200" width="232" height="14" rx="7" fill="#171717" />
            {/* Lotus body */}
            <g transform="translate(160, 146)">
              <ellipse cx="0" cy="40" rx="54" ry="18" fill="#fff" stroke="#171717" strokeWidth="4" />
              <path d="M -28 32 L -22 -14 Q 0 -22 22 -14 L 28 32 Z" fill="#fff" stroke="#171717" strokeWidth="4" />
              {/* Calm meditating arms */}
              <path d="M -22 -2 L -46 18 L -34 32" fill="none" stroke="#171717" strokeWidth="4" strokeLinecap="round" />
              <path d="M 22 -2 L 46 18 L 34 32" fill="none" stroke="#171717" strokeWidth="4" strokeLinecap="round" />
              {/* Bald head & cheeky smirk */}
              <ellipse cx="0" cy="-42" rx="22" ry="26" fill="#fff" stroke="#171717" strokeWidth="4" />
              <circle cx="-8" cy="-46" r="3.5" fill="#171717" />
              <circle cx="8" cy="-46" r="3.5" fill="#171717" />
              <line x1="-14" y1="-56" x2="-4" y2="-52" stroke="#171717" strokeWidth="2.5" />
              <line x1="14" y1="-56" x2="4" y2="-52" stroke="#171717" strokeWidth="2.5" />
              <path d="M -8 -30 Q 2 -24 11 -32" fill="none" stroke="#171717" strokeWidth="2.8" />
            </g>
          </g>
        </svg>

        <div className="mt-6 flex gap-6">
          <button
            type="button"
            onPointerDown={() => (inputRef.current = -1)}
            onPointerUp={() => (inputRef.current = 0)}
            onPointerLeave={() => (inputRef.current = 0)}
            className="min-h-[48px] px-7 border-2 border-black bg-white text-xs font-bold uppercase tracking-widest active:bg-black active:text-white cursor-pointer"
          >
            ← Tilt Left
          </button>
          <button
            type="button"
            onPointerDown={() => (inputRef.current = 1)}
            onPointerUp={() => (inputRef.current = 0)}
            onPointerLeave={() => (inputRef.current = 0)}
            className="min-h-[48px] px-7 border-2 border-black bg-white text-xs font-bold uppercase tracking-widest active:bg-black active:text-white cursor-pointer"
          >
            Tilt Right →
          </button>
        </div>

        {fallen && (
          <div className="mt-5 flex flex-col items-center gap-3">
            <span className="text-base font-bold text-black">
              Wobbled out at {streak.toFixed(1)}s!
            </span>
            <button
              type="button"
              onClick={reset}
              className="min-h-[44px] px-7 bg-black text-white text-xs uppercase tracking-widest cursor-pointer"
            >
              Meditate Again
            </button>
          </div>
        )}
      </div>
    </WorldShell>
  );
};

/**
 * 10. absolutely_dotish — Slide your comfy armchair to catch coffee cups
 *     and dodge absurd falling nonsense!
 */
export const AbsolutelyDotishWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [playerX, setPlayerX] = useState(50);
  const [score, setScore] = useState(0);
  const [shocked, setShocked] = useState(false);
  const [items, setItems] = useState<
    Array<{ id: number; x: number; y: number; good: boolean; label: string }>
  >([]);
  const pxRef = useRef(50);
  const idRef = useRef(0);
  pxRef.current = playerX;

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const next = Math.max(8, Math.min(92, (e.clientX / Math.max(1, window.innerWidth)) * 100));
      setPlayerX(next);
    };
    window.addEventListener('pointermove', move);

    const badLabels = ['NOPE', '404', 'DRAMA', 'TAXES', 'SPAM', 'WHO?'];
    const spawn = window.setInterval(() => {
      idRef.current += 1;
      const good = Math.random() < 0.45;
      setItems((prev) => [
        ...prev.slice(-14),
        {
          id: idRef.current,
          x: 10 + Math.random() * 80,
          y: -8,
          good,
          label: good ? '☕' : badLabels[Math.floor(Math.random() * badLabels.length)],
        },
      ]);
    }, 680);

    const tick = window.setInterval(() => {
      setItems((prev) => {
        const out: typeof prev = [];
        for (const it of prev) {
          const ny = it.y + 3.2;
          if (ny > 76 && ny < 90 && Math.abs(it.x - pxRef.current) < 11) {
            if (it.good) {
              setScore((s) => s + 10);
              playCollectPearl();
            } else {
              setScore((s) => Math.max(0, s - 5));
              setShocked(true);
              playWrongBuzz();
              window.setTimeout(() => setShocked(false), 380);
            }
            continue;
          }
          if (ny < 108) out.push({ ...it, y: ny });
        }
        return out;
      });
    }, 40);

    return () => {
      window.removeEventListener('pointermove', move);
      window.clearInterval(spawn);
      window.clearInterval(tick);
    };
  }, []);

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          SCORE {score}
        </div>
      }
    >
      <div className="relative w-full h-full bg-[#f5f2eb] overflow-hidden touch-none">
        {/* Falling coffee & nonsense */}
        {items.map((it) => (
          <div
            key={it.id}
            className={`absolute px-2.5 py-1 text-xs font-bold border-2 border-black -translate-x-1/2 ${
              it.good ? 'bg-amber-200 text-lg rounded-full' : 'bg-white text-red-700'
            }`}
            style={{ left: `${it.x}%`, top: `${it.y}%` }}
          >
            {it.label}
          </div>
        ))}

        {/* Player in armchair throwing hands up */}
        <div
          className="absolute bottom-6 -translate-x-1/2 flex flex-col items-center transition-transform"
          style={{ left: `${playerX}%` }}
        >
          {shocked && (
            <span className="mb-1 px-2 py-0.5 bg-black text-white text-[10px] font-bold uppercase tracking-widest">
              ABSOLUTELY DOTISH!
            </span>
          )}
          <div className="relative w-24 h-24">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* Armchair */}
              <rect x="14" y="42" width="72" height="46" rx="12" fill="#2d2926" stroke="#000" strokeWidth="3" />
              <rect x="24" y="54" width="52" height="28" rx="6" fill="#463f3a" />
              {/* Person */}
              <circle cx="50" cy="30" r="14" fill="#fff" stroke="#000" strokeWidth="3" />
              <circle cx="45" cy="28" r="2" fill="#000" />
              <circle cx="55" cy="28" r="2" fill="#000" />
              <ellipse cx="50" cy="36" rx={shocked ? 4.5 : 3} ry={shocked ? 5 : 1.5} fill="#000" />
              {/* Hands thrown up in disbelief */}
              <path
                d={shocked ? 'M 34 50 L 10 18 M 66 50 L 90 18' : 'M 36 52 L 18 32 M 64 52 L 82 32'}
                stroke="#000"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * 11. do_i_look_amused_pope_innocent_3 — Try-not-to-laugh deadpan gag stage!
 */
const GAGS = [
  { label: 'Honk Nose', pts: 14, reply: 'Not even a blink.' },
  { label: 'Rubber Duck', pts: 18, reply: 'Is that duck… wearing a hat?' },
  { label: 'Dad Joke', pts: 12, reply: 'I am calling history.' },
  { label: 'Tiny Trombone', pts: 20, reply: 'Womp. Womp. Still stone.' },
  { label: 'Salsa Dance', pts: 24, reply: 'Wait… the eyebrow twitched.' },
  { label: 'Googly Eyes', pts: 28, reply: 'Hold on. Stay strong.' },
];

export const PopeAmusedWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [meter, setMeter] = useState(0);
  const [reply, setReply] = useState('Do I look amused?');
  const [cracked, setCracked] = useState(false);

  const tryGag = (g: (typeof GAGS)[number]) => {
    if (cracked) return;
    playSqueakPop(0.85 + Math.random() * 0.6);
    const next = Math.min(100, meter + g.pts);
    setMeter(next);
    if (next >= 100) {
      setCracked(true);
      setReply('...Okay. One tiny smirk.');
      playCorrectRiddle();
    } else {
      setReply(g.reply);
    }
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          AMUSED {meter}%
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f4efe5] px-4 py-14">
        <svg viewBox="0 0 220 220" className="w-52 h-52 mb-3">
          {/* Tall hat */}
          <path d="M 65 92 L 110 12 L 155 92 Z" fill="#fff" stroke="#111" strokeWidth="4" />
          <line x1="110" y1="30" x2="110" y2="82" stroke="#c8a352" strokeWidth="5" />
          <line x1="90" y1="54" x2="130" y2="54" stroke="#c8a352" strokeWidth="5" />
          {/* Head */}
          <ellipse cx="110" cy="134" rx="52" ry="58" fill="#fff" stroke="#111" strokeWidth="4" />
          {/* Deadpan eyebrows */}
          <line
            x1="78"
            y1={112 - (cracked ? 6 : 0)}
            x2="100"
            y2={116}
            stroke="#111"
            strokeWidth="4.5"
          />
          <line
            x1="120"
            y1={116}
            x2="142"
            y2={112 - (cracked ? 6 : 0)}
            stroke="#111"
            strokeWidth="4.5"
          />
          <circle cx="90" cy="128" r="5" fill="#111" />
          <circle cx="130" cy="128" r="5" fill="#111" />
          {/* Mouth: stone-flat until cracked! */}
          <path
            d={cracked ? 'M 88 158 Q 110 176 132 156' : 'M 88 160 L 132 160'}
            fill="none"
            stroke="#111"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Shoulders */}
          <path d="M 52 214 Q 110 182 168 214" fill="#c8a352" stroke="#111" strokeWidth="4" />
        </svg>

        <div className="mb-4 px-4 py-1.5 border-2 border-black bg-white text-sm font-bold text-black">
          &ldquo;{reply}&rdquo;
        </div>

        {/* Meter bar */}
        <div className="w-full max-w-md h-5 border-2 border-black bg-white mb-5 overflow-hidden">
          <div
            className="h-full bg-[#c8a352] transition-all duration-300"
            style={{ width: `${meter}%` }}
          />
        </div>

        {cracked ? (
          <button
            type="button"
            onClick={() => {
              setMeter(0);
              setCracked(false);
              setReply('Do I look amused?');
            }}
            className="min-h-[44px] px-7 bg-black text-white text-xs font-bold uppercase tracking-widest cursor-pointer"
          >
            Reset Stone Face
          </button>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full max-w-lg">
            {GAGS.map((g) => (
              <button
                key={g.label}
                type="button"
                onClick={() => tryGag(g)}
                className="min-h-[44px] px-4 border-2 border-black bg-white text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors cursor-pointer"
              >
                {g.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </WorldShell>
  );
};

/**
 * 12. doh_play_mad_with_me_inno — Whack-a-mischief arcade!
 *     Zap popping cheeky ghosts with a golden cross beam; spare waving capybaras!
 */
type Critter = 'ghost' | 'capybara' | 'potato' | null;

export const DohPlayMadWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [holes, setHoles] = useState<Critter[]>(Array(9).fill(null));
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const [flashIdx, setFlashIdx] = useState<number | null>(null);
  const active = timeLeft > 0;

  useEffect(() => {
    if (!active) return;
    const popTimer = window.setInterval(() => {
      setHoles(() => {
        const next: Critter[] = Array(9).fill(null);
        const count = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * 9);
          next[idx] = Math.random() < 0.65 ? 'ghost' : Math.random() < 0.5 ? 'capybara' : 'potato';
        }
        return next;
      });
    }, 950);

    const clock = window.setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);

    return () => {
      window.clearInterval(popTimer);
      window.clearInterval(clock);
    };
  }, [active]);

  const zap = (idx: number) => {
    if (!active) return;
    const c = holes[idx];
    if (!c) return;
    setFlashIdx(idx);
    window.setTimeout(() => setFlashIdx(null), 180);
    if (c === 'ghost') {
      playBanishZap();
      setScore((s) => s + 15);
    } else {
      playWrongBuzz();
      setScore((s) => Math.max(0, s - 10));
    }
    setHoles((prev) => {
      const next = [...prev];
      next[idx] = null;
      return next;
    });
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {score} PTS · {timeLeft}s
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f8f5ec] px-4">
        <div className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-black/65">
          Zap the 👻 · Spare the 🥔 &amp; 🦫
        </div>
        <div className="grid grid-cols-3 gap-4 w-full max-w-sm">
          {holes.map((c, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => zap(idx)}
              className={`aspect-square border-[3px] border-black flex items-center justify-center text-5xl transition-transform cursor-pointer ${
                flashIdx === idx
                  ? 'bg-amber-300 scale-95'
                  : 'bg-white hover:bg-amber-50'
              }`}
            >
              {c === 'ghost' ? '👻' : c === 'capybara' ? '🦫' : c === 'potato' ? '🥔' : ''}
            </button>
          ))}
        </div>
        {!active && (
          <button
            type="button"
            onClick={() => {
              setScore(0);
              setTimeLeft(25);
            }}
            className="mt-6 min-h-[44px] px-7 bg-black text-white text-xs font-bold uppercase tracking-widest cursor-pointer"
          >
            Play Again ({score} pts)
          </button>
        )}
      </div>
    </WorldShell>
  );
};

/**
 * 13. cartoon_ppl — Spring-physics reaction doodle soundboard stage!
 */
const REACTIONS = [
  { text: 'Yes you!', pitch: 1.15, emoji: '👉' },
  { text: 'huh?', pitch: 0.78, emoji: '🤷' },
  { text: 'hmm...', pitch: 0.65, emoji: '🤔' },
  { text: 'psst...', pitch: 1.35, emoji: '👀' },
  { text: 'Yas Queen', pitch: 1.28, emoji: '👑' },
  { text: 'I sorry', pitch: 0.88, emoji: '🥺' },
  { text: 'Great Job', pitch: 1.05, emoji: '👍' },
  { text: 'mhmm', pitch: 0.95, emoji: '😏' },
];

export const CartoonPplWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [popped, setPopped] = useState<number | null>(null);
  const [totalPops, setTotalPops] = useState(0);

  const hit = (idx: number) => {
    playSqueakPop(REACTIONS[idx].pitch);
    setPopped(idx);
    setTotalPops((c) => c + 1);
    window.setTimeout(() => setPopped((curr) => (curr === idx ? null : curr)), 260);
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          POPS {totalPops}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f3f3f1] px-4 py-16">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-2xl">
          {REACTIONS.map((r, idx) => (
            <button
              key={r.text}
              type="button"
              onClick={() => hit(idx)}
              className={`min-h-[120px] border-[3px] border-black bg-white flex flex-col items-center justify-center gap-2 transition-transform cursor-pointer shadow-[5px_5px_0_#111] ${
                popped === idx ? 'scale-110 -rotate-3 bg-yellow-100' : 'hover:-translate-y-1'
              }`}
              style={{ fontFamily: '"Comic Sans MS", cursive, sans-serif' }}
            >
              <span className="text-4xl">{r.emoji}</span>
              <span className="text-base font-bold text-black">{r.text}</span>
            </button>
          ))}
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * 14. cartoon_2 — Stealth Freeze Heart Delivery!
 *     Hold WALK to carry a heart across the pond; freeze immediately whenever the penguin turns!
 */
export const Cartoon2World: React.FC<WorldProps> = ({ onLeave }) => {
  const [progress, setProgress] = useState(0);
  const [deliveries, setDeliveries] = useState(0);
  const [penguinWatching, setPenguinWatching] = useState(false);
  const [busted, setBusted] = useState(false);
  const walkingRef = useRef(false);
  const watchRef = useRef(false);
  const bustedRef = useRef(false);

  watchRef.current = penguinWatching;
  bustedRef.current = busted;

  useEffect(() => {
    let toggleTimer = 0;
    const scheduleFlip = () => {
      const waitMs = watchRef.current ? 1100 + Math.random() * 900 : 1400 + Math.random() * 1400;
      toggleTimer = window.setTimeout(() => {
        setPenguinWatching((w) => !w);
        scheduleFlip();
      }, waitMs);
    };
    scheduleFlip();

    const tick = window.setInterval(() => {
      if (bustedRef.current) return;
      if (walkingRef.current) {
        if (watchRef.current) {
          setBusted(true);
          walkingRef.current = false;
          playWrongBuzz();
          return;
        }
        setProgress((p) => {
          const next = p + 1.85;
          if (next >= 100) {
            setDeliveries((d) => d + 1);
            playCollectPearl();
            return 0;
          }
          return next;
        });
      }
    }, 45);

    return () => {
      window.clearTimeout(toggleTimer);
      window.clearInterval(tick);
    };
  }, []);

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          💖 DELIVERED {deliveries}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f4f4f6] px-6 select-none">
        <div className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-black/70">
          {penguinWatching ? '👀 PENGUIN IS LOOKING — FREEZE!' : '✨ HOLD TO SNEAK HEART'}
        </div>

        {/* Stealth track across pond */}
        <div className="relative w-full max-w-xl h-44 border-[3px] border-black bg-white shadow-[8px_8px_0_#111] overflow-hidden flex items-center px-6">
          {/* Moving Duck */}
          <div
            className="absolute bottom-6 flex flex-col items-center transition-all duration-75"
            style={{ left: `${8 + progress * 0.68}%` }}
          >
            <span className="text-xl -mb-2">🎩</span>
            <span className="text-4xl">🦆💖</span>
          </div>

          {/* Watching Penguin on the right bank */}
          <div className="ml-auto flex flex-col items-center">
            <span className="text-xs font-bold mb-1">
              {penguinWatching ? '👀🔪' : '💤'}
            </span>
            <span
              className={`text-5xl transition-transform duration-150 ${
                penguinWatching ? 'scale-x-[-1]' : 'scale-x-100'
              }`}
            >
              🐧
            </span>
          </div>
        </div>

        <div className="mt-7">
          {busted ? (
            <button
              type="button"
              onClick={() => {
                setBusted(false);
                setProgress(0);
              }}
              className="min-h-[48px] px-8 bg-black text-white text-xs font-bold uppercase tracking-widest cursor-pointer"
            >
              Caught Moving! Try Again
            </button>
          ) : (
            <button
              type="button"
              onPointerDown={() => (walkingRef.current = true)}
              onPointerUp={() => (walkingRef.current = false)}
              onPointerLeave={() => (walkingRef.current = false)}
              className="min-h-[54px] px-10 border-[3px] border-black bg-amber-200 text-sm font-bold uppercase tracking-[0.2em] text-black active:scale-95 cursor-pointer shadow-[4px_4px_0_#111]"
            >
              HOLD TO SNEAK
            </button>
          )}
        </div>
      </div>
    </WorldShell>
  );
};
