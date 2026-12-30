import React, { useEffect, useRef, useState } from 'react';
import { WorldShell } from './WorldShell';
import {
  playChiselStrike,
  playCorrectRiddle,
  playWrongBuzz,
  playChimeSoft,
} from '../audio';

interface WorldProps {
  onLeave: () => void;
}

/**
 * 5. creator_captivus — Tap/click cracked marble slabs to chisel flying shards
 *    and free the glowing golden inner sculptor breaking out of the stone.
 */
export const CreatorCaptivusWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const totalTiles = 25;
  const [cracked, setCracked] = useState<boolean[]>(() => Array(totalTiles).fill(false));
  const [shards, setShards] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const shardId = useRef(0);

  const cleared = cracked.filter(Boolean).length;
  const freed = cleared >= totalTiles;

  const strikeTile = (idx: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (cracked[idx]) return;
    playChiselStrike();
    setCracked((prev) => {
      const next = [...prev];
      next[idx] = true;
      return next;
    });
    const rect = e.currentTarget.getBoundingClientRect();
    shardId.current += 1;
    const id = shardId.current;
    setShards((prev) => [
      ...prev.slice(-14),
      { id, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    ]);
    window.setTimeout(() => {
      setShards((prev) => prev.filter((s) => s.id !== id));
    }, 520);
  };

  const reset = () => setCracked(Array(totalTiles).fill(false));

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 bg-black/65 border border-white/25 text-xs tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {freed ? 'FREED!' : `CHISEL ${cleared} / ${totalTiles}`}
        </div>
      }
    >
      <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#121215] px-4">
        <div className="relative w-[min(86vw,440px)] aspect-square border-4 border-[#6c6c75] bg-[#1e1d1c] overflow-hidden shadow-2xl">
          {/* Glowing inner figure revealed beneath marble */}
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#fff2c2_0%,#c8a352_38%,#1b1917_85%)]">
            <svg viewBox="0 0 200 200" className="w-4/5 h-4/5">
              <circle cx="100" cy="48" r="22" fill="#181614" />
              <path
                d="M 62 175 L 70 92 Q 100 66 130 92 L 138 175 Z"
                fill="#181614"
              />
              <path d="M 70 95 L 36 62" stroke="#181614" strokeWidth="14" strokeLinecap="round" />
              <path d="M 130 95 L 164 56" stroke="#181614" strokeWidth="14" strokeLinecap="round" />
            </svg>
            <span
              className="text-xs tracking-[0.26em] uppercase text-[#181614] font-bold"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              CREATOR CAPTIVUS
            </span>
          </div>

          {/* 5x5 interactive cracked marble grid */}
          <div className="relative z-10 grid grid-cols-5 grid-rows-5 w-full h-full">
            {cracked.map((broken, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => strikeTile(idx, e)}
                aria-label={`Chisel marble tile ${idx + 1}`}
                className={`border border-black/25 transition-all duration-300 cursor-pointer ${
                  broken
                    ? 'opacity-0 scale-50 pointer-events-none'
                    : 'bg-gradient-to-br from-[#e2e2e6] via-[#c7c7cf] to-[#9d9da6] hover:brightness-110 active:scale-90'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Flying marble dust sparks */}
        {shards.map((s) => (
          <div
            key={s.id}
            className="pointer-events-none fixed w-6 h-6 bg-white/90 rotate-45 animate-ping z-40"
            style={{ left: s.x - 12, top: s.y - 12 }}
          />
        ))}

        {freed && (
          <button
            type="button"
            onClick={reset}
            className="mt-6 min-h-[42px] px-7 border border-[#d8b768] bg-black text-xs tracking-[0.2em] uppercase text-[#f4e4b5] hover:bg-[#d8b768] hover:text-black transition-colors cursor-pointer"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            Carve Again
          </button>
        )}
      </div>
    </WorldShell>
  );
};

/**
 * 6. Angelic_Demonic_Natural_Compromise — Dual Light & Shadow Eclipse Veil Alignment.
 *    Drag the twilight divider & rotate the inner sigil until opposing angelic & shadow nodes harmonise.
 */
export const AngelicDemonicWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [veilPos, setVeilPos] = useState(25); // 0..100
  const [angle, setAngle] = useState(0); // 0..360
  const [targetVeil] = useState(() => 48 + Math.round(Math.random() * 8));
  const [targetAngle] = useState(() => 180);
  const [aligned, setAligned] = useState(false);

  const veilDiff = Math.abs(veilPos - targetVeil);
  const angleDiff = Math.min(Math.abs(angle - targetAngle), 360 - Math.abs(angle - targetAngle));
  const harmony = Math.max(
    0,
    Math.round(100 - veilDiff * 1.4 - angleDiff * 0.45)
  );

  useEffect(() => {
    if (!aligned && harmony >= 94) {
      setAligned(true);
      playCorrectRiddle();
    }
  }, [harmony, aligned]);

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 bg-black/65 border border-white/25 text-xs tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {aligned ? 'COMPROMISE REACHED' : `HARMONY ${harmony}%`}
        </div>
      }
    >
      <div
        className="relative w-full h-full flex flex-col items-center justify-center px-6"
        style={{
          background: `linear-gradient(90deg, #07070a 0%, #17171f ${veilPos - 6}%, #e8e5dc ${veilPos + 6}%, #f5f3ec 100%)`,
        }}
      >
        {/* Sacred dual eclipse tree emblem */}
        <div className="relative w-64 h-64 rounded-full border-2 border-white/40 bg-black/45 flex items-center justify-center shadow-2xl overflow-hidden">
          <div
            className="w-44 h-44 flex items-center justify-center transition-transform duration-100"
            style={{ transform: `rotate(${angle}deg)` }}
          >
            <svg viewBox="0 0 200 200" className="w-full h-full">
              <circle cx="100" cy="100" r="88" fill="none" stroke="#c8a352" strokeWidth="2.5" strokeDasharray="8 5" />
              <path d="M 100 16 L 100 184" stroke="#d8b768" strokeWidth="2" />
              <path d="M 100 100 Q 52 58 34 38 M 100 100 Q 52 142 34 162" fill="none" stroke="#f5f5f5" strokeWidth="6" strokeLinecap="round" />
              <path d="M 100 100 Q 148 58 166 38 M 100 100 Q 148 142 166 162" fill="none" stroke="#18181c" strokeWidth="6" strokeLinecap="round" />
              <circle cx="34" cy="38" r="8" fill="#ffffff" />
              <circle cx="166" cy="162" r="8" fill="#18181c" stroke="#c8a352" strokeWidth="2" />
            </svg>
          </div>
          {aligned && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45">
              <span className="text-xs tracking-[0.26em] uppercase text-[#f6d88a]" style={{ fontFamily: 'var(--font-mono)' }}>
                ROOTS HELD
              </span>
            </div>
          )}
        </div>

        {/* Dual optical veil & sigil rotation controls */}
        <div className="mt-7 w-full max-w-md flex flex-col gap-4 bg-black/70 border border-white/20 p-5 text-white">
          <label className="flex flex-col gap-1.5 text-[11px] tracking-[0.18em] uppercase">
            <span>Twilight Veil Split ({veilPos}%)</span>
            <input
              type="range"
              min={5}
              max={95}
              value={veilPos}
              onChange={(e) => setVeilPos(Number(e.target.value))}
              className="w-full accent-[#c8a352] cursor-pointer"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[11px] tracking-[0.18em] uppercase">
            <span>Sigil Rotation ({angle}°)</span>
            <input
              type="range"
              min={0}
              max={360}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="w-full accent-white cursor-pointer"
            />
          </label>
          {aligned && (
            <button
              type="button"
              onClick={() => {
                setVeilPos(15);
                setAngle(30);
                setAligned(false);
              }}
              className="min-h-[40px] bg-[#c8a352] text-black text-xs font-bold uppercase tracking-widest cursor-pointer"
            >
              Shift Veil Again
            </button>
          )}
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * 7. Chiron_and_Sphinx_meets_modern_homo_sapien — Five classic riddles at the sandstone gate.
 */
const RIDDLES = [
  {
    q: 'What walks on four legs in the morning, two at noon, and three in the evening?',
    options: ['A human', 'A sleepy centaur', 'Ask the chatbot'],
    answer: 0,
    note: 'Morning, noon, and evening mark a lifetime.',
  },
  {
    q: 'The more of me there is, the less you see. What am I?',
    options: ['A selfie stick', 'Darkness', 'Mirror polish'],
    answer: 1,
    note: 'Even the Sphinx squinted.',
  },
  {
    q: 'I have cities, but no houses; rivers, but no water. What am I?',
    options: ['A desert mirage', 'A map', 'A podcast'],
    answer: 1,
    note: 'Chiron taps the star atlas approvingly.',
  },
  {
    q: 'What is always coming, yet never arrives?',
    options: ['Tomorrow', 'My charger', 'Monday twice'],
    answer: 0,
    note: 'Time keeps its own quiet riddle.',
  },
  {
    q: 'I speak without a mouth and hear without ears. What am I?',
    options: ['An echo', 'A marble bust', 'A phone notification'],
    answer: 0,
    note: 'Is múinteoir an chréacht — the wound is a teacher.',
  },
];

export const ChironSphinxWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [step, setStep] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [done, setDone] = useState(false);

  const cur = RIDDLES[step];

  const pick = (idx: number) => {
    if (done) return;
    if (idx === cur.answer) {
      playCorrectRiddle();
      setFeedback(cur.note);
      window.setTimeout(() => {
        if (step < RIDDLES.length - 1) {
          setStep((s) => s + 1);
          setFeedback('');
        } else {
          setDone(true);
        }
      }, 950);
    } else {
      playWrongBuzz();
      setFeedback('The Sphinx blinks slowly. Try again.');
    }
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 bg-black/65 border border-[#c8a352]/45 text-xs text-[#f0dca4] tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          RIDDLE {Math.min(step + 1, RIDDLES.length)} / {RIDDLES.length}
        </div>
      }
    >
      <div
        className="w-full h-full flex flex-col items-center justify-center px-6"
        style={{
          background:
            'linear-gradient(180deg, #1d1510 0%, #3d2a1b 58%, #140f0b 100%)',
        }}
      >
        <div className="w-full max-w-xl border border-[#c8a352]/55 bg-black/55 p-7 text-center">
          <div
            className="text-[11px] tracking-[0.26em] uppercase text-[#d8b768] mb-4"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {done ? 'GATE OPENED' : 'GATE OF CHIRON & THE SPHINX'}
          </div>
          {done ? (
            <>
              <h2 className="text-3xl text-[#f7f0e0] mb-3" style={{ fontFamily: 'var(--font-display)' }}>
                Wisdom Outlasts the Selfie
              </h2>
              <p className="text-sm text-[#d4cbb8] mb-6 italic">
                &ldquo;Is múinteoir an chréacht — The Wound is a teacher.&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setStep(0);
                  setFeedback('');
                  setDone(false);
                }}
                className="min-h-[42px] px-7 bg-[#c8a352] text-black text-xs tracking-[0.2em] uppercase cursor-pointer"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                Ask Again
              </button>
            </>
          ) : (
            <>
              <p
                className="text-2xl sm:text-3xl text-[#f7f1e3] leading-snug mb-6"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                &ldquo;{cur.q}&rdquo;
              </p>
              <div className="flex flex-col gap-3">
                {cur.options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => pick(idx)}
                    className="min-h-[44px] px-5 border border-[#c8a352]/45 bg-[#1b1510]/85 text-sm text-[#f4ede0] hover:bg-[#c8a352] hover:text-black transition-colors cursor-pointer"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {feedback && (
                <p className="mt-4 text-xs text-[#e6c87a] tracking-wide">{feedback}</p>
              )}
            </>
          )}
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * 8. dedsert_2 — Painterly purple/violet/orange twilight desert horizon.
 *    Tap anywhere to launch shooting stars with soft chimes; move cursor to drift dunes.
 */
export const TwilightDesertWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [starsCount, setStarsCount] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.width = canvas.clientWidth;
      h = canvas.height = canvas.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const meteors: Array<{ x: number; y: number; vx: number; vy: number; life: number }> = [];
    const fireflies = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: 0.55 + Math.random() * 0.4,
      ph: Math.random() * 6.28,
    }));
    let pan = 0;
    let targetPan = 0;
    let chimeIdx = 0;

    const onMove = (e: PointerEvent) => {
      targetPan = ((e.clientX / Math.max(1, w)) - 0.5) * 44;
    };
    const onDown = (e: PointerEvent) => {
      meteors.push({
        x: e.clientX,
        y: Math.min(e.clientY, h * 0.52),
        vx: -8 - Math.random() * 4,
        vy: 3.5 + Math.random() * 2.5,
        life: 1,
      });
      playChimeSoft(chimeIdx++);
      setStarsCount((c) => c + 1);
    };

    window.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);

    let t = 0;
    const draw = () => {
      if (w <= 0 || h <= 0) {
        raf = requestAnimationFrame(draw);
        return;
      }
      t += 0.015;
      pan += (targetPan - pan) * 0.04;

      // Painted violet -> magenta -> warm orange twilight sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      sky.addColorStop(0, '#180d32');
      sky.addColorStop(0.38, '#5a246d');
      sky.addColorStop(0.7, '#c74f63');
      sky.addColorStop(1, '#f4a261');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Soft dusk sun glow
      const sx = w * 0.5 - pan * 0.4;
      const sy = h * 0.58;
      const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, h * 0.34);
      sg.addColorStop(0, 'rgba(255,226,184,0.85)');
      sg.addColorStop(1, 'rgba(244,162,97,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, h * 0.34, 0, Math.PI * 2);
      ctx.fill();

      // Shooting stars
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life -= 0.022;
        if (m.life <= 0) {
          meteors.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(255,244,220,${m.life})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 8, m.y - m.vy * 8);
        ctx.stroke();
      }

      // Layered magenta/purple dunes
      const drawDune = (baseY: number, amp: number, color: string, shift: number) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 18) {
          const y = baseY + Math.sin((x + shift) * 0.0055) * amp + Math.cos((x + shift) * 0.011) * (amp * 0.35);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      };
      drawDune(h * 0.66, 26, '#481c52', pan * 0.5);
      drawDune(h * 0.74, 32, '#291032', pan * 1.0);
      drawDune(h * 0.84, 24, '#130719', pan * 1.6);

      // Saguaro cactus silhouettes
      const drawCactus = (cx: number, cy: number, s: number) => {
        ctx.fillStyle = '#0e0514';
        ctx.beginPath();
        ctx.roundRect(cx - 8 * s, cy - 110 * s, 16 * s, 120 * s, 8 * s);
        ctx.roundRect(cx - 32 * s, cy - 72 * s, 28 * s, 12 * s, 6 * s);
        ctx.roundRect(cx - 32 * s, cy - 98 * s, 12 * s, 34 * s, 6 * s);
        ctx.roundRect(cx + 6 * s, cy - 60 * s, 26 * s, 12 * s, 6 * s);
        ctx.roundRect(cx + 20 * s, cy - 90 * s, 12 * s, 40 * s, 6 * s);
        ctx.fill();
      };
      drawCactus(w * 0.24 - pan * 1.5, h * 0.83, 1.05);
      drawCactus(w * 0.78 - pan * 1.4, h * 0.82, 0.82);

      // Warm twilight fireflies
      for (const f of fireflies) {
        const a = 0.25 + Math.sin(t * 2.4 + f.ph) * 0.45;
        if (a <= 0.05) continue;
        ctx.fillStyle = `rgba(255,214,140,${a})`;
        ctx.beginPath();
        ctx.arc(f.x * w + Math.sin(t + f.ph) * 14, f.y * h + Math.cos(t * 1.3 + f.ph) * 8, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 bg-black/55 border border-[#f4a261]/45 text-xs text-[#ffe0bd] tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          STARS {starsCount}
        </div>
      }
    >
      <canvas ref={canvasRef} className="w-full h-full block cursor-pointer touch-none" />
    </WorldShell>
  );
};
