import React, { useEffect, useRef, useState } from 'react';
import { WorldShell } from './WorldShell';
import {
  playBanishZap,
  playChimeSoft,
  playChiselStrike,
  playCollectPearl,
  playCorrectRiddle,
  playHandpanNote,
  playLanternChime,
  playSqueakPop,
  playStarLock,
  playWaterRipple,
  playWrongBuzz,
} from '../audio';

interface WorldProps {
  onLeave: () => void;
}

/**
 * #48 girl_by_mountain — Interactive mountain mist brush + sapphire lake shimmer
 */
export const GirlByMountainWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [mists, setMists] = useState([true, true, true, true, true]);
  const [ripples, setRipples] = useState(0);

  const cleared = mists.filter((m) => !m).length;

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-black/20 bg-white/90 text-black tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Mist Cleared: {cleared}/5 · Water Notes: {ripples}
        </div>
      }
    >
      <div
        className="w-full h-full relative overflow-hidden bg-gradient-to-b from-[#cbd5e1] via-[#38bdf8] to-[#1e3a8a]"
        onClick={() => {
          playWaterRipple();
          setRipples((r) => r + 1);
        }}
      >
        {/* Alpine mountain ridge silhouette */}
        <svg className="absolute bottom-[28%] right-0 w-[68%] h-[42%] pointer-events-none" viewBox="0 0 400 200">
          <polygon points="0,200 120,40 240,140 340,25 400,200" fill="#64748b" opacity="0.65" />
          <polygon points="80,200 210,70 400,200" fill="#475569" opacity="0.85" />
        </svg>

        {/* Emerald meadow edge */}
        <div className="absolute bottom-0 right-0 w-[62%] h-[28%] bg-gradient-to-t from-[#14532d] to-[#22c55e] rounded-tl-[80px] pointer-events-none" />

        {/* Interactive sweepable cloud bands */}
        <div className="absolute top-[16%] inset-x-0 flex justify-around px-6 z-10">
          {mists.map((dense, i) => (
            <button
              key={i}
              type="button"
              onPointerEnter={() => {
                if (dense) {
                  playChimeSoft(i);
                  setMists((prev) => prev.map((v, idx) => (idx === i ? false : v)));
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                playChimeSoft(i);
                setMists((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
              }}
              className={`w-28 h-20 rounded-full transition-all duration-700 cursor-pointer ${
                dense ? 'bg-white/90 blur-md scale-110' : 'bg-white/10 blur-sm scale-75'
              }`}
              aria-label={`Sweep alpine mist ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #49 i_go_give_yuh_sum_to_cry_about_inno — POWAAAA hamster vs Great Mourning tea cat decibel gauge
 */
export const GreatMourningWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [db, setDb] = useState(42);
  const [sipStreak, setSipStreak] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setDb((d) => Math.max(0, d - 1.8));
    }, 60);
    return () => window.clearInterval(id);
  }, []);

  const yell = () => {
    playSqueakPop(0.7 + (db / 100) * 0.8);
    setDb((d) => {
      const next = Math.min(100, d + 14);
      if (next >= 48 && next <= 74) setSipStreak((s) => s + 1);
      return next;
    });
  };

  const inZone = db >= 48 && db <= 74;

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-black/20 bg-white/90 text-black tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Zone Matches: {sipStreak}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center gap-8 px-6 bg-white">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-[0.14em]" style={{ fontFamily: 'var(--font-mono)' }}>
            POWAAAA!!
          </h2>
          <p className="text-xs text-black/60 mt-1">
            Keep screaming volume in the amber &ldquo;Great Mourning&rdquo; tea sweet spot
          </p>
        </div>

        {/* Vertical gauge */}
        <div className="w-72 h-8 border-2 border-black relative bg-zinc-100 overflow-hidden">
          <div className="absolute left-[48%] width-[26%] w-[26%] inset-y-0 bg-amber-300/60 border-x border-amber-700" />
          <div
            style={{ width: `${db}%` }}
            className={`h-full transition-all duration-75 ${inZone ? 'bg-emerald-600' : 'bg-rose-600'}`}
          />
        </div>

        <button
          type="button"
          onClick={yell}
          className="min-h-[48px] px-8 border-2 border-black bg-rose-100 hover:bg-rose-200 font-bold text-xs tracking-[0.16em] cursor-pointer"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          SCREAM &ldquo;POWAAAA&rdquo;
        </button>
      </div>
    </WorldShell>
  );
};

/**
 * #50 facial_expressions_1 — Mix 2 emotion spice tokens into the steaming mug for comic glow combos
 */
export const FacialExpressionsWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const spices = ['Smug', 'Hyper', 'Sleepy', 'Panicked', 'Comfy', 'On-Fire'] as const;
  const [cup, setCup] = useState<string[]>([]);
  const [comboLabel, setComboLabel] = useState('Pick 2 moods to brew a reaction');

  const pickSpice = (s: string) => {
    playSqueakPop(1 + spices.indexOf(s as (typeof spices)[number]) * 0.12);
    setCup((prev) => {
      const next = prev.length >= 2 ? [s] : [...prev, s];
      if (next.length === 2) {
        playLanternChime();
        setComboLabel(`Brewed: ${next[0]} + ${next[1]} Tea!`);
      } else {
        setComboLabel(`Added ${s} — pick 1 more`);
      }
      return next;
    });
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-black/20 bg-white/90 text-black"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {comboLabel}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center gap-8 px-6 bg-[#fffdfb]">
        <div className="flex gap-2.5 flex-wrap justify-center max-w-md">
          {spices.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => pickSpice(s)}
              className="px-4 py-2 border-2 border-black bg-white hover:bg-amber-100 text-xs font-bold tracking-[0.08em] cursor-pointer"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Steaming glow mug */}
        <div
          className={`w-36 h-36 rounded-2xl border-4 border-black flex items-center justify-center text-center p-3 transition-all duration-300 ${
            cup.length === 2
              ? 'bg-gradient-to-tr from-rose-300 via-purple-200 to-sky-300 shadow-[0_0_32px_rgba(236,72,153,0.45)]'
              : 'bg-zinc-100'
          }`}
        >
          <span className="text-xs font-bold" style={{ fontFamily: 'var(--font-mono)' }}>
            {cup.length === 0 ? 'EMPTY CUP' : cup.join(' + ')}
          </span>
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #51 i_have_several_quesitons — Rotate raised-hand prism angle so yellow skeleton beam ricochets to hit red heart
 */
export const SeveralQuestionsWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [angle, setAngle] = useState(20);
  const [hits, setHits] = useState(0);
  const aligned = Math.abs(angle - 45) <= 6;

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-black/20 bg-white/90 text-black tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Heart Hits: {hits}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center gap-6 px-6 bg-white">
        <div className="w-80 h-56 border-2 border-black relative bg-[#fafafa] overflow-hidden">
          <div className="absolute left-4 bottom-3 text-xs font-bold">SKELETON BEAM</div>
          <div
            className={`absolute right-5 top-5 w-10 h-10 rounded-full flex items-center justify-center text-white text-sm ${
              aligned ? 'bg-red-600 scale-125' : 'bg-red-400'
            } transition-transform`}
          >
            ♥
          </div>
          {/* Yellow beam path */}
          <svg className="w-full h-full">
            <line x1="25" y1="200" x2="160" y2="85" stroke="#eab308" strokeWidth="6" />
            <line
              x1="160"
              y1="85"
              x2={160 + Math.cos((angle * Math.PI) / 180) * 180}
              y2={85 - Math.sin((angle * Math.PI) / 180) * 120}
              stroke="#eab308"
              strokeWidth="6"
            />
          </svg>
        </div>

        <input
          type="range"
          min={-25}
          max={85}
          value={angle}
          onChange={(e) => setAngle(Number(e.target.value))}
          aria-label="Prism angle"
          className="w-64 accent-amber-500 cursor-pointer"
        />

        <button
          type="button"
          onClick={() => {
            if (aligned) {
              playCorrectRiddle();
              setHits((h) => h + 1);
            } else {
              playWrongBuzz();
            }
          }}
          className="min-h-[44px] px-7 border-2 border-black bg-[#fef08a] text-xs font-bold tracking-[0.14em] cursor-pointer"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          FIRE UNLIMITED POWAAA ({angle}°)
        </button>
      </div>
    </WorldShell>
  );
};

/**
 * #52 6.27.26_hexagonal_fun — Interactive luminous stained-glass neon decagon wheel
 */
export const HexagonalFunWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [rot, setRot] = useState(0);
  const [lit, setLit] = useState<boolean[]>(() => Array(10).fill(false));

  const colors = [
    '#06b6d4',
    '#14b8a6',
    '#ec4899',
    '#fb7185',
    '#2563eb',
    '#7c3aed',
    '#ef4444',
    '#65a30d',
    '#facc15',
    '#fb923c',
  ];

  const toggleSlice = (i: number) => {
    playHandpanNote(i % 8);
    setLit((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
    setRot((r) => r + 36);
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-white/25 bg-black/80 text-white tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Petals Lit: {lit.filter(Boolean).length} / 10
        </div>
      }
    >
      <div className="w-full h-full bg-black flex flex-col items-center justify-center gap-6">
        <div
          style={{ transform: `rotate(${rot}deg)` }}
          className="w-80 h-80 relative flex items-center justify-center transition-transform duration-500"
        >
          {colors.map((c, i) => {
            const ang = (i / 10) * Math.PI * 2;
            const x = 140 + Math.cos(ang) * 112;
            const y = 140 + Math.sin(ang) * 112;
            return (
              <button
                key={i}
                type="button"
                onClick={() => toggleSlice(i)}
                style={{
                  left: `${x}px`,
                  top: `${y}px`,
                  borderColor: c,
                  backgroundColor: lit[i] ? c : 'rgba(0,0,0,0.85)',
                  boxShadow: lit[i] ? `0 0 24px ${c}` : 'none',
                }}
                className="w-12 h-12 rounded-full border-2 -translate-x-1/2 -translate-y-1/2 absolute cursor-pointer transition-all"
                aria-label={`Spirograph node ${i + 1}`}
              />
            );
          })}
          <div className="w-20 h-20 rounded-full border-2 border-purple-400 bg-purple-950/60 flex items-center justify-center text-purple-200 text-lg">
            ♥
          </div>
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #53 fishing_scene — Moonlit cobalt cove cast-and-reel constellation catch beneath glowing white moon
 */
export const MoonlitFishingWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [state, setState] = useState<'idle' | 'waiting' | 'bite'>('idle');
  const [catches, setCatches] = useState<string[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const pool = ['Starlight Koi', 'Crescent Ray', 'Moon Pearl', 'Driftwood Lantern', 'Silver Minnow'];

  const interactLine = () => {
    if (state === 'idle') {
      playWaterRipple();
      setState('waiting');
      timerRef.current = window.setTimeout(() => {
        playLanternChime();
        setState('bite');
      }, 1200);
    } else if (state === 'bite') {
      playCollectPearl();
      const caught = pool[catches.length % pool.length];
      setCatches((prev) => [caught, ...prev]);
      setState('idle');
    } else {
      playWrongBuzz();
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setState('idle');
    }
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-sky-300/30 bg-black/70 text-sky-100 tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Catches: {catches.length}
        </div>
      }
    >
      <div className="w-full h-full bg-gradient-to-b from-[#09123b] via-[#0c4a6e] to-[#082f49] flex flex-col items-center justify-center gap-6 px-6">
        <div className="w-28 h-28 rounded-full bg-white shadow-[0_0_50px_rgba(255,255,255,0.8)]" />
        <button
          type="button"
          onClick={interactLine}
          className={`min-h-[48px] px-8 border-2 text-xs tracking-[0.16em] uppercase font-bold cursor-pointer transition-all ${
            state === 'bite'
              ? 'border-amber-300 bg-amber-300 text-black animate-bounce'
              : 'border-white/40 bg-black/45 text-white hover:bg-white hover:text-black'
          }`}
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {state === 'idle' ? 'CAST LINE' : state === 'waiting' ? 'WATCHING FLOAT...' : 'REEL NOW!'}
        </button>
        {catches[0] && (
          <div className="text-xs text-sky-200 tracking-[0.1em]" style={{ fontFamily: 'var(--font-mono)' }}>
            Latest catch: {catches[0]}
          </div>
        )}
      </div>
    </WorldShell>
  );
};

/**
 * #54 I_shall_not_spare_thy_enemies_gently — Plumed capybara knight high/low directional parry duel
 */
export const CapybaraKnightWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [incoming, setIncoming] = useState<'HIGH' | 'LOW'>('HIGH');
  const [parries, setParries] = useState(0);

  const defend = (stance: 'HIGH' | 'LOW') => {
    if (stance === incoming) {
      playChiselStrike();
      setParries((p) => p + 1);
    } else {
      playWrongBuzz();
    }
    setIncoming(Math.random() > 0.5 ? 'HIGH' : 'LOW');
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-black/20 bg-white/90 text-black tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Shield Parries: {parries}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center gap-7 px-6 bg-[#fcfaf5]">
        <div className="px-5 py-3 border-2 border-black bg-amber-100 text-xs font-bold tracking-[0.16em]" style={{ fontFamily: 'var(--font-mono)' }}>
          INCOMING ARROW: {incoming} LANE
        </div>
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => defend('HIGH')}
            className="min-h-[48px] px-6 border-2 border-black bg-white hover:bg-black hover:text-white text-xs font-bold tracking-[0.12em] cursor-pointer"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            PARRY HIGH
          </button>
          <button
            type="button"
            onClick={() => defend('LOW')}
            className="min-h-[48px] px-6 border-2 border-black bg-white hover:bg-black hover:text-white text-xs font-bold tracking-[0.12em] cursor-pointer"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            GUARD KNEES
          </button>
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #55 i_like_yuh_and_i_gone_have_yuh — Sweeping golden cross beam holding back creeping purple pests
 */
export const GoldenCrossWardWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [pests, setPests] = useState([
    { id: 1, x: 78, y: 32 },
    { id: 2, x: 84, y: 65 },
    { id: 3, x: 22, y: 28 },
    { id: 4, x: 18, y: 68 },
  ]);
  const [warded, setWarded] = useState(0);

  const repel = (id: number) => {
    playBanishZap();
    setWarded((w) => w + 1);
    setPests((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, x: 12 + Math.random() * 76, y: 18 + Math.random() * 64 }
          : p
      )
    );
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-amber-600/30 bg-white/90 text-black tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Ward Strikes: {warded}
        </div>
      }
    >
      <div className="w-full h-full relative bg-white overflow-hidden flex items-center justify-center">
        <div className="w-24 h-24 rounded-full border-4 border-amber-500 bg-amber-100/70 flex items-center justify-center font-bold text-amber-700 text-2xl shadow-[0_0_32px_rgba(245,158,11,0.45)] pointer-events-none">
          ✚
        </div>
        {pests.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => repel(p.id)}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-4 py-3 rounded-full border-2 border-purple-600 bg-purple-100 text-purple-800 text-xs font-bold cursor-pointer hover:scale-110 transition-all"
          >
            SHHHH!
          </button>
        ))}
      </div>
    </WorldShell>
  );
};

/**
 * #56 I_will_be_your_problematic_solution — Dual-panel clover soothe meter (gentle hover calms; fast snaps make capybara glare)
 */
export const ProblematicSolutionWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [calm, setCalm] = useState(50);
  const [angry, setAngry] = useState(false);
  const lastRef = useRef<{ x: number; y: number; t: number } | null>(null);

  const onMove = (e: React.PointerEvent) => {
    const now = performance.now();
    const prev = lastRef.current;
    if (prev) {
      const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
      const dt = Math.max(8, now - prev.t);
      const speed = dist / dt;
      if (speed > 1.45) {
        if (!angry) playWrongBuzz();
        setAngry(true);
        setCalm((c) => Math.max(0, c - 4));
      } else {
        if (angry && Math.random() > 0.7) playChimeSoft(2);
        setAngry(false);
        setCalm((c) => Math.min(100, c + 1.4));
      }
    }
    lastRef.current = { x: e.clientX, y: e.clientY, t: now };
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-black/20 bg-white/90 text-black tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Serenity {Math.round(calm)}%
        </div>
      }
    >
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-6 px-6 bg-white"
        onPointerMove={onMove}
      >
        <div className="w-72 border-2 border-black p-6 text-center bg-[#f8fafc] transition-all">
          <div className="text-lg font-bold tracking-[0.04em]" style={{ fontFamily: 'var(--font-display)' }}>
            {angry ? '😠 "I will be your problematic solution."' : '😊 "be nice to yourself"'}
          </div>
          <p className="text-xs text-black/60 mt-2">
            {angry ? 'Too fast! Move slowly and gently.' : 'Gentle slow cursor movements keep clovers calm.'}
          </p>
        </div>
        <div className="w-72 h-4 border-2 border-black bg-white">
          <div
            style={{ width: `${calm}%` }}
            className={`h-full transition-all duration-100 ${angry ? 'bg-red-600' : 'bg-emerald-500'}`}
          />
        </div>
      </div>
    </WorldShell>
  );
};
