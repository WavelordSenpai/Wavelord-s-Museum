import React, { useEffect, useRef, useState } from 'react';
import { WorldShell } from './WorldShell';
import {
  playBanishZap,
  playChimeSoft,
  playChiselStrike,
  playCollectPearl,
  playCorrectRiddle,
  playHandpanNote,
  playKiBlast,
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
 * #38 drunk_cat — Spill-free wine glass tilt poise + jagged sky-eye shutter toggle
 */
export const DrunkCatWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [tilt, setTilt] = useState(0);
  const [eyeOpen, setEyeOpen] = useState(true);
  const [poise, setPoise] = useState(100);
  const [toastCount, setToastCount] = useState(0);
  const swayRef = useRef(0);
  const tiltRef = useRef(0);
  tiltRef.current = tilt;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let t = 0;
    const loop = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      // Cat hiccup gust pushes glass tilt away from center
      const gust = Math.sin(t * 2.1) * 14 + Math.cos(t * 3.7) * 7;
      swayRef.current = gust;
      const err = Math.abs(tiltRef.current + gust);
      setPoise((p) => {
        if (err > 28) return Math.max(0, p - dt * 26);
        return Math.min(100, p + dt * 10);
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const displayedAngle = tilt + swayRef.current * 0.45;
  const spilled = poise <= 15;

  const handleToast = () => {
    if (spilled) {
      playWrongBuzz();
      setPoise(70);
      setTilt(0);
      return;
    }
    playChimeSoft(toastCount % 5);
    setToastCount((c) => c + 1);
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
          Poise {Math.round(poise)}% · Toasts {toastCount}
        </div>
      }
    >
      <div
        className="w-full h-full flex flex-col items-center justify-center px-6 relative"
        onPointerMove={(e) => {
          const norm = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
          setTilt(norm * -36);
        }}
      >
        {/* Jagged black sky-eye peephole on right */}
        <button
          type="button"
          onClick={() => {
            playSqueakPop(eyeOpen ? 0.8 : 1.3);
            setEyeOpen((o) => !o);
          }}
          className="mb-8 w-72 h-28 relative flex items-center justify-center border-4 border-black bg-black cursor-pointer overflow-hidden transition-transform hover:scale-[1.02]"
          style={{
            clipPath:
              'polygon(2% 45%, 18% 12%, 52% 4%, 88% 14%, 98% 45%, 90% 92%, 76% 68%, 62% 94%, 46% 68%, 32% 92%, 14% 70%)',
          }}
          aria-label="Toggle sky-eye shutter"
        >
          {eyeOpen ? (
            <div className="w-full h-full bg-gradient-to-b from-[#38bdf8] via-[#bae6fd] to-[#22c55e] relative">
              <div className="w-7 h-7 rounded-full bg-[#fde047] absolute right-5 top-2 shadow-[0_0_20px_#fde047]" />
            </div>
          ) : (
            <span
              className="text-xs tracking-[0.22em] text-white/75"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              BLINK
            </span>
          )}
        </button>

        {/* MEOW sketched header + tipsy cat & interactive glass */}
        <div
          className="text-3xl tracking-[0.3em] mb-4 font-bold"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          M E O W
        </div>

        <div className="flex items-center gap-10">
          <div className="flex flex-col items-center">
            <div
              className="w-24 h-28 border-2 border-black rounded-t-full rounded-b-3xl flex flex-col items-center pt-4 bg-white transition-transform duration-100"
              style={{ transform: `rotate(${displayedAngle * 0.22}deg)` }}
            >
              <div className="flex gap-5 text-sm font-bold">
                <span>—</span>
                <span>—</span>
              </div>
              <div className="text-xs mt-1">ᴥ</div>
              <div className="mt-4 px-2 py-1 border border-black text-[10px]">
                VINO
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToast}
            className="flex flex-col items-center cursor-pointer group"
          >
            <div
              className="w-20 h-24 border-2 border-black rounded-b-full overflow-hidden relative bg-white transition-transform duration-75"
              style={{ transform: `rotate(${displayedAngle}deg)` }}
            >
              <div
                className="absolute inset-x-[-20px] bottom-0 h-12 transition-transform duration-75"
                style={{
                  backgroundColor: spilled ? '#ef4444' : '#7f1d1d',
                  transform: `rotate(${-displayedAngle * 1.1}deg)`,
                }}
              />
            </div>
            <div className="w-1.5 h-10 bg-black" />
            <div className="w-12 h-1.5 bg-black" />
            <span
              className="mt-3 text-[11px] tracking-[0.14em] uppercase border border-black px-3 py-1 group-hover:bg-black group-hover:text-white"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {spilled ? 'REFILL GLASS' : 'CLINK TOAST'}
            </span>
          </button>
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #39 expect_my_petroleum — Coffee wizard casting "Espresso Patronum!" to herd guests out Exit door
 */
export const ExpectMyPetroleumWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [guests, setGuests] = useState(() =>
    Array.from({ length: 6 }, (_, i) => ({
      id: i,
      x: 18 + (i % 3) * 14,
      y: 35 + Math.floor(i / 3) * 24,
      done: false,
    }))
  );
  const [sparkles, setSparkles] = useState<Array<{ id: number; x: number; y: number }>>([]);

  const cleared = guests.filter((g) => g.done).length;

  const shooGuest = (id: number, x: number, y: number) => {
    playBanishZap();
    setSparkles((prev) => [...prev.slice(-6), { id: Date.now() + id, x, y }]);
    setGuests((prev) =>
      prev.map((g) => (g.id === id ? { ...g, x: g.x + 22, done: g.x + 22 >= 72 } : g))
    );
  };

  const resetGuests = () => {
    playLanternChime();
    setGuests(
      Array.from({ length: 6 }, (_, i) => ({
        id: i,
        x: 18 + (i % 3) * 14,
        y: 35 + Math.floor(i / 3) * 24,
        done: false,
      }))
    );
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div className="flex items-center gap-2">
          <div
            className="px-3 py-1.5 text-xs border border-black/20 bg-white/90 text-black tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            Shown Out: {cleared} / {guests.length}
          </div>
          {cleared === guests.length && (
            <button
              type="button"
              onClick={resetGuests}
              className="px-3 py-1.5 text-xs bg-black text-white cursor-pointer"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              INVITE AGAIN
            </button>
          )}
        </div>
      }
    >
      <div className="w-full h-full relative bg-[#fdfcf8] overflow-hidden">
        {/* Exit door on right */}
        <div className="absolute right-[10%] top-[24%] w-28 h-56 border-2 border-black bg-[#f7f4ec] flex flex-col items-center justify-between py-3">
          <span
            className="text-xs font-bold tracking-[0.2em] text-red-600"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            EXIT
          </span>
          <div className="w-3 h-3 rounded-full border border-black self-end mr-3" />
          <span className="text-[10px] tracking-[0.12em] text-black/60">OPEN</span>
        </div>

        {/* Espresso wizard cup on lower center */}
        <div className="absolute left-[46%] bottom-[16%] flex flex-col items-center pointer-events-none">
          <div className="px-2 py-0.5 text-[10px] tracking-[0.14em] border border-amber-800/40 bg-amber-50 text-amber-900 mb-2">
            ESPRESSO PATRONUM
          </div>
          <div className="w-16 h-20 border-2 border-black bg-[#f5deb3] rounded-b-xl relative flex items-center justify-center">
            <div className="w-20 h-3 bg-[#8b261d] border-2 border-black -top-2 absolute rounded-sm" />
            <span className="text-sm font-bold">oo</span>
          </div>
        </div>

        {/* Guests waiting for polite dismissal */}
        {guests.map((g) => (
          <button
            key={g.id}
            type="button"
            disabled={g.done}
            onClick={() => shooGuest(g.id, g.x, g.y)}
            style={{ left: `${g.x}%`, top: `${g.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-16 h-24 border-2 border-black rounded-t-full flex flex-col items-center pt-3 transition-all duration-300 cursor-pointer ${
              g.done
                ? 'opacity-0 scale-75 pointer-events-none'
                : 'bg-white hover:-translate-y-2 hover:shadow-[4px_4px_0_#f59e0b]'
            }`}
          >
            <span className="text-xs font-bold">• •</span>
            <span className="text-[10px] mt-1">\_/</span>
            <span className="text-[9px] mt-auto pb-1 tracking-[0.1em] text-black/60">ZAP</span>
          </button>
        ))}

        {sparkles.map((s) => (
          <div
            key={s.id}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            className="pointer-events-none absolute w-14 h-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300/35 blur-md animate-ping"
          />
        ))}
      </div>
    </WorldShell>
  );
};

/**
 * #40 great_job_bruv — Giant thumbs-up heart seal document inspector
 */
export const GreatJobBruvWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [cardIndex, setCardIndex] = useState(0);
  const [stamps, setStamps] = useState<Array<'approved' | 'rejected'>>([]);
  const items = [
    'Sketch 40: Drawn on time',
    'Morning hydration check',
    'Did not eat last boba pearl',
    'Stayed unbothered all day',
    'Petted local capybara politely',
    'Finished drawing with 1 line',
  ];

  const stamp = (verdict: 'approved' | 'rejected') => {
    if (verdict === 'approved') playCorrectRiddle();
    else playChiselStrike();
    setStamps((prev) => [...prev, verdict]);
    setCardIndex((i) => (i + 1) % items.length);
  };

  const approvedCount = stamps.filter((s) => s === 'approved').length;

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-black/20 bg-white/90 text-black tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Certified Great Jobs: {approvedCount}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center gap-7 px-6 bg-[#f7f5f0]">
        <div className="w-full max-w-md border-2 border-black bg-white p-8 shadow-[8px_8px_0_#111] flex flex-col items-center gap-5">
          <span
            className="text-[11px] tracking-[0.22em] uppercase text-black/50"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            DEED #{cardIndex + 1}
          </span>
          <h2
            className="text-2xl text-center font-medium"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {items[cardIndex]}
          </h2>
          <div className="flex gap-4 w-full pt-2">
            <button
              type="button"
              onClick={() => stamp('approved')}
              className="flex-1 min-h-[48px] border-2 border-black bg-[#fef08a] hover:bg-[#fde047] font-bold tracking-[0.1em] text-xs uppercase cursor-pointer"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              STAMP HEART THUMB 👍
            </button>
            <button
              type="button"
              onClick={() => stamp('rejected')}
              className="min-h-[48px] px-4 border-2 border-black bg-white hover:bg-black hover:text-white text-xs tracking-[0.1em] uppercase cursor-pointer"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              HOLD ON
            </button>
          </div>
        </div>

        {/* Minimal line-art giant thumb badge */}
        <div className="flex gap-1.5 flex-wrap justify-center max-w-md">
          {stamps.slice(-14).map((s, idx) => (
            <span
              key={idx}
              className={`px-2 py-0.5 text-[10px] border border-black ${
                s === 'approved' ? 'bg-rose-200 text-black' : 'bg-zinc-200 text-zinc-600'
              }`}
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {s === 'approved' ? '♥ GREAT JOB' : '— REVIEW'}
            </span>
          ))}
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #41 final_blood_moon_with_erased_wolf — Blood-moon canyon resonant howl pitch harmonic waves
 */
export const BloodMoonWolfWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ringsSpawned, setRingsSpawned] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let w = (canvas.width = Math.max(1, canvas.clientWidth));
    let h = (canvas.height = Math.max(1, canvas.clientHeight));
    const onResize = () => {
      w = canvas.width = Math.max(1, canvas.clientWidth);
      h = canvas.height = Math.max(1, canvas.clientHeight);
    };
    window.addEventListener('resize', onResize);

    const waves: Array<{ r: number; alpha: number; pitch: number }> = [];
    let t = 0;
    const howl = (pitchNorm: number) => {
      waves.push({ r: 24, alpha: 0.95, pitch: pitchNorm });
      playHandpanNote(Math.min(7, Math.max(0, Math.floor((1 - pitchNorm) * 7.9))));
      setRingsSpawned((c) => c + 1);
    };

    const onDown = (e: PointerEvent) => {
      howl(e.clientY / Math.max(1, h));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') howl(0.32);
    };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);

    const loop = () => {
      t += 0.016;
      const bg = ctx.createLinearGradient(0, 0, 0, h * 0.65);
      bg.addColorStop(0, '#070102');
      bg.addColorStop(0.55, '#3b0205');
      bg.addColorStop(1, '#7f060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Glowing white-crimson moon
      const mx = w * 0.48;
      const my = h * 0.28;
      const halo = ctx.createRadialGradient(mx, my, 20, mx, my, h * 0.28);
      halo.addColorStop(0, 'rgba(255,40,40,0.85)');
      halo.addColorStop(1, 'rgba(120,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, h * 0.28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff5f5';
      ctx.beginPath();
      ctx.arc(mx, my, Math.min(w, h) * 0.085, 0, Math.PI * 2);
      ctx.fill();

      // Expanding howl rings
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        wv.r += 4.2;
        wv.alpha *= 0.985;
        ctx.strokeStyle = `rgba(255, 190, 190, ${wv.alpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(mx, my, wv.r, 0, Math.PI * 2);
        ctx.stroke();
        if (wv.alpha < 0.02) waves.splice(i, 1);
      }

      // Black canyon cliffs & pouring crimson waterfall
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, h * 0.54, w, h * 0.46);
      const wfX = w * 0.36;
      const wfW = w * 0.22;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(wfX, h * 0.54, wfW, h * 0.46);
      ctx.fillStyle = '#fca5a5';
      for (let s = 0; s < 14; s++) {
        const sx = wfX + ((s * 37) % Math.max(20, wfW - 10));
        const sy = h * 0.54 + ((t * 190 + s * 49) % (h * 0.46));
        ctx.fillRect(sx, sy, 4, 24);
      }

      // Wolf outline pacing silhouette on right ridge
      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.66, h * 0.48, 52, 22);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(w * 0.66 + 8, h * 0.48 + 7, 2.5, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-red-400/30 bg-black/75 text-red-100 tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Click or Space to howl · Echoes: {ringsSpawned}
        </div>
      }
    >
      <canvas ref={canvasRef} className="w-full h-full block cursor-pointer" />
    </WorldShell>
  );
};

/**
 * #42 huggie_wuggie — Neon chalk constellation circuit linking Wa-err, Mello Man, Pizzahme & Huggie without waking OMALAD
 */
export const HuggieWuggieWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const nodes = [
    { id: 'wa', label: 'Wa-err', x: 46, y: 22, color: '#3b82f6' },
    { id: 'mello', label: 'Mello Man', x: 18, y: 54, color: '#22d3ee' },
    { id: 'huggie', label: 'Huggie Tree', x: 76, y: 52, color: '#22c55e' },
    { id: 'pizza', label: 'Pizzahme', x: 22, y: 82, color: '#eab308' },
  ];
  const [linked, setLinked] = useState<string[]>(['wa']);
  const [omaladAwake, setOmaladAwake] = useState(false);

  const clickNode = (id: string) => {
    if (omaladAwake) return;
    if (!linked.includes(id)) {
      playStarLock(linked.length);
      setLinked((prev) => [...prev, id]);
    } else {
      playChimeSoft(1);
    }
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-white/20 bg-black/80 text-white tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Linked {linked.length} / {nodes.length} ·{' '}
          {linked.length === nodes.length ? 'CIRCUIT WARM' : 'AVOID OMALAD'}
        </div>
      }
    >
      <div className="w-full h-full bg-black relative overflow-hidden">
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {linked.slice(1).map((id, idx) => {
            const a = nodes.find((n) => n.id === linked[idx])!;
            const b = nodes.find((n) => n.id === id)!;
            return (
              <line
                key={id}
                x1={`${a.x}%`}
                y1={`${a.y}%`}
                x2={`${b.x}%`}
                y2={`${b.y}%`}
                stroke="#4ade80"
                strokeWidth="3"
                strokeDasharray="6 6"
              />
            );
          })}
        </svg>

        {/* OMALAD hazard ghost */}
        <button
          type="button"
          onClick={() => {
            playWrongBuzz();
            setOmaladAwake(true);
            window.setTimeout(() => {
              setOmaladAwake(false);
              setLinked(['wa']);
            }, 900);
          }}
          style={{ left: '72%', top: '18%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 px-4 py-3 border-2 border-red-500 text-red-400 font-bold text-xs tracking-[0.14em] cursor-pointer hover:bg-red-950/50"
        >
          {omaladAwake ? 'OMALAD WOKE UP!' : 'OMALAD (DO NOT WAKE)'}
        </button>

        {nodes.map((n) => {
          const active = linked.includes(n.id);
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => clickNode(n.id)}
              style={{
                left: `${n.x}%`,
                top: `${n.y}%`,
                borderColor: n.color,
                color: n.color,
                boxShadow: active ? `0 0 24px ${n.color}` : 'none',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 px-5 py-4 border-2 bg-black/90 text-xs tracking-[0.12em] uppercase cursor-pointer transition-transform hover:scale-105"
            >
              {n.label}
            </button>
          );
        })}
      </div>
    </WorldShell>
  );
};

/**
 * #43 dw_bruv_i_got_this — Timed shield parry vs falling stress meteors while grey cat cheers you on
 */
export const DwBruvWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [parrying, setParrying] = useState(false);
  const [blocked, setBlocked] = useState(0);
  const [meteorY, setMeteorY] = useState(12);
  const parryRef = useRef(false);
  parryRef.current = parrying;

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') setParrying(true);
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setParrying(false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);

    let y = 12;
    const id = window.setInterval(() => {
      y += 2.6;
      if (y >= 72) {
        if (parryRef.current) {
          playChiselStrike();
          setBlocked((b) => b + 1);
        } else {
          playWrongBuzz();
        }
        y = 10;
      }
      setMeteorY(y);
    }, 36);

    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.clearInterval(id);
    };
  }, []);

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-black/20 bg-white/90 text-black tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Parries: {blocked}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-between py-20 px-6 bg-white relative">
        <div className="text-center max-w-xs">
          <div className="text-xs font-bold tracking-[0.12em]">
            Cat: &ldquo;You doing well. Keep it up.&rdquo;
          </div>
        </div>

        {/* Falling stress rock */}
        <div
          style={{ top: `${meteorY}%` }}
          className="absolute left-1/2 -translate-x-1/2 px-4 py-2 border-2 border-black bg-zinc-200 text-xs font-bold tracking-[0.08em]"
        >
          MONDAY DEADLINE
        </div>

        {/* Groundhog shield protector */}
        <button
          type="button"
          onPointerDown={() => setParrying(true)}
          onPointerUp={() => setParrying(false)}
          onPointerLeave={() => setParrying(false)}
          className={`px-8 py-4 border-2 border-black text-xs tracking-[0.14em] uppercase font-bold transition-colors cursor-pointer ${
            parrying ? 'bg-amber-300 text-black scale-105' : 'bg-white text-black hover:bg-zinc-100'
          }`}
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {parrying ? 'SHIELD UP — DW BRUV!' : 'HOLD SPACE / CLICK TO PARRY'}
        </button>
      </div>
    </WorldShell>
  );
};

/**
 * #44 Esc_to_forest_button — Giant isometric Esc keycap island diorama tuner
 */
export const EscIslandWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [season, setSeason] = useState<'Night' | 'Aurora' | 'Snow' | 'Campfire'>('Night');
  const [presses, setPresses] = useState(0);
  const [depressed, setDepressed] = useState(false);

  const cycleKey = () => {
    const order: Array<'Night' | 'Aurora' | 'Snow' | 'Campfire'> = [
      'Night',
      'Aurora',
      'Snow',
      'Campfire',
    ];
    playLanternChime();
    setDepressed(true);
    window.setTimeout(() => setDepressed(false), 160);
    setPresses((p) => p + 1);
    setSeason(order[(order.indexOf(season) + 1) % order.length]);
  };

  const bgClass =
    season === 'Night'
      ? 'bg-[#090d16] text-white'
      : season === 'Aurora'
      ? 'bg-[#042f2e] text-emerald-100'
      : season === 'Snow'
      ? 'bg-[#f1f5f9] text-slate-900'
      : 'bg-[#1f1309] text-amber-100';

  return (
    <WorldShell
      onLeave={onLeave}
      dark={season !== 'Snow'}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-current/25 bg-black/40 tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Mode: {season} · Esc Presses {presses}
        </div>
      }
    >
      <div className={`w-full h-full flex flex-col items-center justify-center transition-colors duration-700 ${bgClass}`}>
        <button
          type="button"
          onClick={cycleKey}
          className={`w-72 h-56 border-4 border-current rounded-xl flex flex-col justify-between p-6 shadow-[12px_16px_0_rgba(0,0,0,0.45)] transition-transform duration-100 cursor-pointer ${
            depressed ? 'translate-y-2 scale-[0.98]' : 'hover:-translate-y-1'
          }`}
        >
          <div className="flex justify-between items-start w-full">
            <span className="text-lg font-bold tracking-[0.1em]" style={{ fontFamily: 'var(--font-mono)' }}>
              Esc
            </span>
            <span className="text-xs opacity-75">☾ 🌲 ⛺</span>
          </div>
          <div className="flex items-center justify-between text-xs opacity-90 pt-6">
            <span>🔥 Campfire</span>
            <span>🎣 Dock</span>
          </div>
        </button>
        <p className="mt-8 text-xs tracking-[0.18em] uppercase opacity-75" style={{ fontFamily: 'var(--font-mono)' }}>
          PRESS THE GIANT ESC KEY TO SHIFT SANCTUARY
        </p>
      </div>
    </WorldShell>
  );
};

/**
 * #45 i_got_yuh_back_bruv — Venn-lens optical scanner moving overlapping sad/happy discs
 */
export const GotYuhBackWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [lensX, setLensX] = useState(50);
  const [aligned, setAligned] = useState(0);
  const [target, setTarget] = useState(64);

  const checkAlign = (nx: number) => {
    setLensX(nx);
    if (Math.abs(nx - target) < 4) {
      playCorrectRiddle();
      setAligned((c) => c + 1);
      setTarget(20 + ((target * 37) % 60));
    }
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
          Blindspots Covered: {aligned}
        </div>
      }
    >
      <div
        className="w-full h-full flex flex-col items-center justify-center relative bg-white overflow-hidden"
        onPointerMove={(e) => {
          checkAlign((e.clientX / Math.max(1, window.innerWidth)) * 100);
        }}
      >
        <div className="relative w-80 h-44 flex items-center justify-center">
          <div
            style={{ left: `${target - 14}%` }}
            className="w-36 h-36 rounded-full border-4 border-black flex items-center justify-center absolute -translate-x-1/2"
          >
            <span className="text-xl font-bold">:(</span>
          </div>
          <div
            style={{ left: `${lensX}%` }}
            className="w-36 h-36 rounded-full border-4 border-black bg-amber-200/35 flex items-center justify-center absolute -translate-x-1/2 pointer-events-none"
          >
            <span className="text-xl font-bold">:)</span>
          </div>
        </div>
        <p className="mt-8 text-xs tracking-[0.14em] uppercase" style={{ fontFamily: 'var(--font-mono)' }}>
          GLIDE CURSOR LEFT/RIGHT TO ALIGN THE VENN BUDDIES
        </p>
      </div>
    </WorldShell>
  );
};

/**
 * #46 full_beach_1 — Sunset Cove horizon slider dragging the giant sun over silhouette palms
 */
export const SunsetCoveWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [sunPct, setSunPct] = useState(28);
  const [ripples, setRipples] = useState(0);

  return (
    <WorldShell
      onLeave={onLeave}
      dark={sunPct > 65}
      hud={
        <div
          className="px-3 py-1.5 text-xs border border-current/25 bg-black/35 text-white tabular-nums"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          Twilight {sunPct}% · Shimmers {ripples}
        </div>
      }
    >
      <div
        className="w-full h-full relative overflow-hidden flex flex-col justify-end"
        style={{
          background:
            sunPct < 55
              ? 'linear-gradient(to bottom, #4b5563 0%, #fb923c 58%, #f43f5e 100%)'
              : 'linear-gradient(to bottom, #1e1b4b 0%, #9d174d 62%, #ea580c 100%)',
        }}
        onClick={() => {
          playWaterRipple();
          setRipples((r) => r + 1);
        }}
      >
        {/* Giant white setting sun */}
        <div
          style={{ top: `${sunPct}%` }}
          className="w-40 h-40 rounded-full bg-white shadow-[0_0_60px_rgba(255,255,255,0.85)] absolute left-1/2 -translate-x-1/2 transition-all duration-75"
        />

        {/* Silhouette sea */}
        <div className="h-[28%] w-full bg-gradient-to-b from-white/25 to-black/80 relative z-10 border-t border-white/40 flex items-center justify-center">
          <div className="w-32 h-1.5 bg-white/70 rounded-full" />
        </div>

        {/* Sunset altitude slider */}
        <div
          className="absolute bottom-6 inset-x-0 z-20 flex justify-center px-6"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="range"
            min={16}
            max={74}
            value={sunPct}
            onChange={(e) => setSunPct(Number(e.target.value))}
            aria-label="Sunset height"
            className="w-64 accent-white cursor-pointer"
          />
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #47 gayness_yuh_like_thatt_ent — Dual concentric ring disco pose-freeze timing game
 */
export const DanceFloorBounceWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [ringScale, setRingScale] = useState(1.6);
  const [combo, setCombo] = useState(0);
  const scaleRef = useRef(1.6);
  scaleRef.current = ringScale;

  useEffect(() => {
    let s = 1.6;
    const id = window.setInterval(() => {
      s -= 0.032;
      if (s < 0.45) s = 1.6;
      setRingScale(s);
    }, 28);
    return () => window.clearInterval(id);
  }, []);

  const hitPose = () => {
    const err = Math.abs(scaleRef.current - 1.0);
    if (err < 0.22) {
      playKiBlast();
      setCombo((c) => c + 1);
    } else {
      playWrongBuzz();
      setCombo(0);
    }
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
          Pose Streak: {combo}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f9fafb]">
        <div className="relative w-64 h-64 flex items-center justify-center">
          <div className="w-36 h-36 rounded-full border-4 border-black" />
          <div
            style={{ transform: `scale(${ringScale})` }}
            className="w-36 h-36 rounded-full border-2 border-rose-500 absolute pointer-events-none"
          />
          <button
            type="button"
            onClick={hitPose}
            className="w-24 h-24 rounded-full border-2 border-black bg-[#fef08a] hover:bg-[#fde047] font-bold text-xs tracking-[0.12em] cursor-pointer z-10"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            POSE!
          </button>
        </div>
      </div>
    </WorldShell>
  );
};
