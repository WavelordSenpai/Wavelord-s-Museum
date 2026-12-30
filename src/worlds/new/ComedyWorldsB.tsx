import React, { useEffect, useRef, useState } from 'react';
import { WorldShell } from './WorldShell';
import {
  playCollectPearl,
  playKiBlast,
  playKiCharge,
  playSqueakPop,
  playWrongBuzz,
  playCorrectRiddle,
} from '../audio';

interface WorldProps {
  onLeave: () => void;
}

/**
 * 15. cartoon_3 — Waterfall log rapids runner!
 *     Steer your duck log around rocks and collect apples for the vibing capybara.
 */
export const Cartoon3World: React.FC<WorldProps> = ({ onLeave }) => {
  const [lane, setLane] = useState(1); // 0, 1, 2
  const [apples, setApples] = useState(0);
  const [distance, setDistance] = useState(0);
  const [crashed, setCrashed] = useState(false);
  const [obstacles, setObstacles] = useState<Array<{ id: number; lane: number; y: number; apple: boolean }>>([]);
  const laneRef = useRef(1);
  const crashRef = useRef(false);
  const idRef = useRef(0);
  laneRef.current = lane;
  crashRef.current = crashed;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'ArrowLeft') setLane((l) => Math.max(0, l - 1));
      if (e.key === 'd' || e.key === 'ArrowRight') setLane((l) => Math.min(2, l + 1));
    };
    window.addEventListener('keydown', onKey);

    const spawn = window.setInterval(() => {
      if (crashRef.current) return;
      idRef.current += 1;
      setObstacles((prev) => [
        ...prev.slice(-10),
        { id: idRef.current, lane: Math.floor(Math.random() * 3), y: -10, apple: Math.random() < 0.45 },
      ]);
    }, 820);

    const tick = window.setInterval(() => {
      if (crashRef.current) return;
      setDistance((d) => d + 1);
      setObstacles((prev) => {
        const next: typeof prev = [];
        for (const o of prev) {
          const ny = o.y + 3.8;
          if (ny > 74 && ny < 88 && o.lane === laneRef.current) {
            if (o.apple) {
              setApples((a) => a + 1);
              playCollectPearl();
            } else {
              setCrashed(true);
              playWrongBuzz();
            }
            continue;
          }
          if (ny < 108) next.push({ ...o, y: ny });
        }
        return next;
      });
    }, 45);

    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearInterval(spawn);
      window.clearInterval(tick);
    };
  }, []);

  const lanePct = (l: number) => 24 + l * 26;

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          🍎 {apples} · {distance}m
        </div>
      }
    >
      <div className="relative w-full h-full bg-gradient-to-b from-sky-200 via-sky-300 to-cyan-500 overflow-hidden">
        {/* Rushing waterfall river lanes */}
        <div className="absolute inset-y-0 left-[12%] right-[12%] border-x-4 border-sky-900/40 bg-sky-400/55 flex">
          <div className="flex-1 border-r-2 border-dashed border-white/40" />
          <div className="flex-1 border-r-2 border-dashed border-white/40" />
          <div className="flex-1" />
        </div>

        {/* Signpost */}
        <div className="absolute top-16 right-4 px-3 py-1 bg-white border-2 border-black text-xs font-bold text-black rotate-2">
          Enjoy your trip!
        </div>

        {/* Rocks & Apples */}
        {obstacles.map((o) => (
          <div
            key={o.id}
            className="absolute -translate-x-1/2 text-4xl"
            style={{ left: `${lanePct(o.lane)}%`, top: `${o.y}%` }}
          >
            {o.apple ? '🍎' : '🪨'}
          </div>
        ))}

        {/* Duck riding log */}
        <div
          className="absolute bottom-14 -translate-x-1/2 flex flex-col items-center transition-[left] duration-150"
          style={{ left: `${lanePct(lane)}%` }}
        >
          <span className="text-4xl -mb-3">🦆</span>
          <div className="w-16 h-6 bg-amber-800 border-2 border-black rounded-full" />
        </div>

        {/* Touch lane buttons */}
        <div className="absolute bottom-3 inset-x-0 flex justify-center gap-6">
          <button
            type="button"
            onClick={() => setLane((l) => Math.max(0, l - 1))}
            className="min-h-[44px] px-6 border-2 border-black bg-white/90 text-xs font-bold uppercase cursor-pointer"
          >
            ← Left
          </button>
          <button
            type="button"
            onClick={() => setLane((l) => Math.min(2, l + 1))}
            className="min-h-[44px] px-6 border-2 border-black bg-white/90 text-xs font-bold uppercase cursor-pointer"
          >
            Right →
          </button>
        </div>

        {crashed && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-4 text-white">
            <div className="text-3xl font-bold">Ciao! ¡Hasta La Vista!</div>
            <div className="text-sm">Collected {apples} apples over {distance}m</div>
            <button
              type="button"
              onClick={() => {
                setCrashed(false);
                setApples(0);
                setDistance(0);
                setObstacles([]);
              }}
              className="min-h-[44px] px-7 bg-white text-black text-xs font-bold uppercase tracking-widest cursor-pointer"
            >
              Ride Again
            </button>
          </div>
        )}
      </div>
    </WorldShell>
  );
};

/**
 * 16. chivarly_still_alive — Oversized Hands Precision Porcelain Stacker!
 *     Tap when the swinging teacup/hat passes the center line to stack politely!
 */
export const ChivalryHandsWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [stack, setStack] = useState<Array<{ x: number; icon: string }>>([]);
  const [swingX, setSwingX] = useState(50);
  const [toppled, setToppled] = useState(false);
  const swingRef = useRef(50);
  const tRef = useRef(0);
  const icons = ['🫖', '🎩', '🍵', '🌹'];

  useEffect(() => {
    const tick = window.setInterval(() => {
      if (toppled) return;
      tRef.current += 0.065;
      const nx = 50 + Math.sin(tRef.current) * 34;
      swingRef.current = nx;
      setSwingX(nx);
    }, 30);
    return () => window.clearInterval(tick);
  }, [toppled]);

  const placeItem = () => {
    if (toppled) return;
    const prevX = stack.length > 0 ? stack[stack.length - 1].x : 50;
    const diff = Math.abs(swingRef.current - prevX);
    if (diff > 15) {
      setToppled(true);
      playWrongBuzz();
      return;
    }
    playCollectPearl();
    setStack((prev) => [
      ...prev,
      { x: swingRef.current, icon: icons[prev.length % icons.length] },
    ]);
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
          STACK {stack.length}
        </div>
      }
    >
      <div
        className="relative w-full h-full bg-[#faf8f4] overflow-hidden cursor-pointer select-none flex flex-col items-center justify-end pb-14"
        onClick={placeItem}
      >
        {/* Swinging item overhead */}
        {!toppled && (
          <div
            className="absolute top-20 -translate-x-1/2 text-5xl pointer-events-none"
            style={{ left: `${swingX}%` }}
          >
            {icons[stack.length % icons.length]}
          </div>
        )}

        {/* Stacked porcelain tower */}
        <div className="relative w-full h-72 pointer-events-none">
          {stack.slice(-7).map((item, idx) => (
            <div
              key={idx}
              className="absolute -translate-x-1/2 text-4xl"
              style={{ left: `${item.x}%`, bottom: `${idx * 34}px` }}
            >
              {item.icon}
            </div>
          ))}
        </div>

        {/* Giant hands holding pedestal */}
        <div className="text-5xl select-none">🤲</div>
        <div className="mt-1 text-xs font-bold uppercase tracking-widest text-black/55">
          {toppled ? `TOPPLED AT ${stack.length}!` : 'TAP TO PLACE ON CENTER'}
        </div>

        {toppled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setStack([]);
              setToppled(false);
            }}
            className="mt-4 min-h-[44px] px-7 bg-black text-white text-xs font-bold uppercase tracking-widest cursor-pointer"
          >
            Steady Hands Again
          </button>
        )}
      </div>
    </WorldShell>
  );
};

/**
 * 17. Cum_me_ha_me_ha — Anime aura charge & blast! (Tasteful martial-arts parody)
 *     Hold to build glowing energy past thresholds, then release to unleash a shockwave beam!
 */
export const PowerBeamWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [charge, setCharge] = useState(0);
  const [blasting, setBlasting] = useState(false);
  const [best, setBest] = useState(0);
  const holdRef = useRef(false);
  const chargeRef = useRef(0);
  const nextSfx = useRef(0);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (holdRef.current) {
        chargeRef.current = Math.min(100, chargeRef.current + dt * 42);
        setCharge(chargeRef.current);
        if (now > nextSfx.current) {
          playKiCharge(chargeRef.current / 100);
          nextSfx.current = now + 110;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const begin = () => {
    if (blasting) return;
    holdRef.current = true;
  };

  const release = () => {
    if (!holdRef.current) return;
    holdRef.current = false;
    const pwr = Math.round(chargeRef.current);
    if (pwr >= 15) {
      playKiBlast();
      setBest((b) => Math.max(b, pwr));
      setBlasting(true);
      window.setTimeout(() => {
        setBlasting(false);
        chargeRef.current = 0;
        setCharge(0);
      }, 900);
    } else {
      chargeRef.current = 0;
      setCharge(0);
    }
  };

  const rank =
    charge >= 90 ? 'LEVEL DAGGA!!' : charge >= 60 ? 'OVERDRIVE!' : charge >= 30 ? 'CHARGING...' : 'HOLD TO CHARGE';

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 border border-sky-400/50 bg-black/65 text-xs text-sky-200 tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          BEST {best}%
        </div>
      }
    >
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden cursor-pointer touch-none ${
          charge > 60 ? 'bg-[#081533]' : 'bg-[#050811]'
        }`}
        onPointerDown={begin}
        onPointerUp={release}
        onPointerLeave={release}
      >
        {/* Pulsing energy aura rings */}
        <div
          className="absolute rounded-full border-4 border-sky-400/70 transition-all duration-75"
          style={{
            width: `${140 + charge * 4.2}px`,
            height: `${140 + charge * 4.2}px`,
            boxShadow: `0 0 ${20 + charge * 1.4}px ${charge > 75 ? '#fbbf24' : '#38bdf8'}`,
            opacity: charge > 4 ? 0.85 : 0.25,
          }}
        />

        {/* Unleashed shockwave beam! */}
        {blasting && (
          <div className="absolute inset-y-[32%] left-0 right-0 bg-gradient-to-r from-sky-200 via-white to-amber-300 shadow-[0_0_90px_#38bdf8] animate-pulse" />
        )}

        <div className="relative z-10 text-center">
          <div className="text-6xl font-black tracking-tight text-white drop-shadow-[0_0_18px_rgba(56,189,248,0.8)]">
            {Math.round(charge)}%
          </div>
          <div
            className="mt-2 text-sm font-bold tracking-[0.26em] text-amber-300 uppercase"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {blasting ? 'BLAST UNLEASHED!' : rank}
          </div>
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * 18. black_panty — Minimalist bouncy balloon-dog & smiling mushroom doodle physics sandbox!
 */
interface DoodleCritter {
  id: number;
  kind: 'mushroom' | 'balloon';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
}

export const BalloonDoodleWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [critters, setCritters] = useState<DoodleCritter[]>([
    { id: 1, kind: 'mushroom', x: 35, y: 40, vx: 0.4, vy: -0.6, rot: 0 },
    { id: 2, kind: 'balloon', x: 65, y: 35, vx: -0.5, vy: -0.4, rot: 0 },
  ]);
  const idRef = useRef(3);

  useEffect(() => {
    const tick = window.setInterval(() => {
      setCritters((prev) =>
        prev.map((c) => {
          let x = c.x + c.vx;
          let y = c.y + c.vy;
          let vx = c.vx;
          let vy = c.vy + (c.kind === 'mushroom' ? 0.16 : -0.02);
          if (x < 8 || x > 92) {
            vx *= -0.9;
            x = Math.max(8, Math.min(92, x));
          }
          if (y > 88) {
            vy = c.kind === 'mushroom' ? -3.4 : -0.9;
            y = 88;
          }
          if (y < 12) {
            vy = 0.8;
            y = 12;
          }
          return { ...c, x, y, vx, vy, rot: c.rot + vx * 2.4 };
        })
      );
    }, 30);
    return () => window.clearInterval(tick);
  }, []);

  const spawn = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    idRef.current += 1;
    const kind = Math.random() < 0.5 ? 'mushroom' : 'balloon';
    playSqueakPop(kind === 'balloon' ? 1.35 : 0.88);
    setCritters((prev) => [
      ...prev.slice(-18),
      {
        id: idRef.current,
        kind,
        x,
        y,
        vx: (Math.random() - 0.5) * 2.2,
        vy: kind === 'mushroom' ? -3.2 : -1.4,
        rot: (Math.random() - 0.5) * 20,
      },
    ]);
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
          TAP TO SPAWN ({critters.length})
        </div>
      }
    >
      <div
        className="relative w-full h-full bg-white overflow-hidden cursor-pointer touch-none"
        onPointerDown={spawn}
      >
        {critters.map((c) => (
          <div
            key={c.id}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{
              left: `${c.x}%`,
              top: `${c.y}%`,
              transform: `translate(-50%, -50%) rotate(${c.rot}deg)`,
            }}
          >
            {c.kind === 'mushroom' ? (
              <svg viewBox="0 0 80 80" className="w-16 h-16">
                <path d="M 10 42 Q 40 2 70 42 Z" fill="#fff" stroke="#000" strokeWidth="3.2" />
                <circle cx="28" cy="28" r="5" fill="#fff" stroke="#000" strokeWidth="2.5" />
                <circle cx="52" cy="26" r="4.5" fill="#fff" stroke="#000" strokeWidth="2.5" />
                <path d="M 24 42 L 22 68 Q 40 74 58 68 L 56 42 Z" fill="#fff" stroke="#000" strokeWidth="3.2" />
                <circle cx="33" cy="54" r="2.5" fill="#000" />
                <circle cx="47" cy="54" r="2.5" fill="#000" />
                <path d="M 35 62 Q 40 66 45 62" fill="none" stroke="#000" strokeWidth="2.4" />
              </svg>
            ) : (
              <svg viewBox="0 0 110 80" className="w-24 h-16">
                <ellipse cx="26" cy="30" rx="18" ry="8" fill="#fff" stroke="#000" strokeWidth="3" />
                <ellipse cx="38" cy="18" rx="7" ry="14" transform="rotate(-12 38 18)" fill="#fff" stroke="#000" strokeWidth="3" />
                <ellipse cx="52" cy="40" rx="14" ry="7" fill="#fff" stroke="#000" strokeWidth="3" />
                <ellipse cx="74" cy="42" rx="18" ry="7" fill="#fff" stroke="#000" strokeWidth="3" />
                <ellipse cx="42" cy="58" rx="7" ry="15" fill="#fff" stroke="#000" strokeWidth="3" />
                <ellipse cx="88" cy="58" rx="7" ry="15" fill="#fff" stroke="#000" strokeWidth="3" />
                <ellipse cx="94" cy="30" rx="6" ry="11" transform="rotate(28 94 30)" fill="#fff" stroke="#000" strokeWidth="3" />
              </svg>
            )}
          </div>
        ))}
      </div>
    </WorldShell>
  );
};

/**
 * 19. Disciple_of_the_thots — Calm vs. Chaos thought bubble sorter (tasteful PG-13).
 */
const THOUGHTS = [
  { text: 'Drink some water', calm: true },
  { text: 'Take a deep breath', calm: true },
  { text: 'Call a good friend', calm: true },
  { text: 'Go see the sunlight', calm: true },
  { text: 'Text back at 3am', calm: false },
  { text: 'Buy 12 novelty mugs', calm: false },
  { text: 'Doomscroll 4 hours', calm: false },
  { text: 'Skip sleep for trivia', calm: false },
];

export const ThoughtSorterWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [flash, setFlash] = useState('');

  const cur = THOUGHTS[idx % THOUGHTS.length];

  const sort = (chooseCalm: boolean) => {
    if (chooseCalm === cur.calm) {
      playCorrectRiddle();
      setScore((s) => s + 10);
      setStreak((st) => st + 1);
      setFlash('Sorted!');
    } else {
      playWrongBuzz();
      setStreak(0);
      setFlash('Oops — noisy advisor won!');
    }
    setIdx((i) => i + 1);
    window.setTimeout(() => setFlash(''), 550);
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
          {score} PTS · STREAK {streak}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f8f7f3] px-4">
        <div className="mb-8 px-8 py-6 border-[3px] border-black rounded-3xl bg-white shadow-[8px_8px_0_#111] text-center max-w-md w-full">
          <div className="text-xs uppercase tracking-[0.22em] text-black/50 mb-2">
            Thought Bubble #{idx + 1}
          </div>
          <div className="text-2xl font-bold text-black">&ldquo;{cur.text}&rdquo;</div>
        </div>

        <div className="flex gap-5">
          <button
            type="button"
            onClick={() => sort(true)}
            className="min-h-[52px] px-7 border-[3px] border-amber-500 bg-amber-100 text-sm font-bold uppercase tracking-wider text-black hover:bg-amber-300 cursor-pointer"
          >
            ← 😇 Calm
          </button>
          <button
            type="button"
            onClick={() => sort(false)}
            className="min-h-[52px] px-7 border-[3px] border-red-600 bg-red-100 text-sm font-bold uppercase tracking-wider text-black hover:bg-red-300 cursor-pointer"
          >
            Chaos 😈 →
          </button>
        </div>

        {flash && (
          <div className="mt-5 text-xs font-bold uppercase tracking-widest text-black/70">
            {flash}
          </div>
        )}
      </div>
    </WorldShell>
  );
};
