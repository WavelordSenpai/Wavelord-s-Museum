import React, { useEffect, useRef, useState } from 'react';
import { WorldShell } from './WorldShell';
import {
  playHandpanNote,
  playStarLock,
  playWaterRipple,
  playChimeSoft,
} from '../audio';

interface WorldProps {
  onLeave: () => void;
}

/**
 * 1. bamboo_final_scene — Luminous neon-emerald full moon over dark rippling sea
 *    framed by swaying bamboo silhouettes. Tap/drag to ripple emerald water & guide lantern boat.
 */
export const BambooMoonWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ripplesCount, setRipplesCount] = useState(0);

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

    const stars = Array.from({ length: 75 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.56,
      r: 0.7 + Math.random() * 1.6,
      ph: Math.random() * Math.PI * 2,
    }));

    const ripples: Array<{ x: number; y: number; r: number; alpha: number }> = [];
    const boat = { x: 0.5, tx: 0.5 };
    let lastRippleSound = 0;

    const spawnRipple = (px: number, py: number) => {
      if (py < h * 0.5) return;
      ripples.push({ x: px, y: py, r: 6, alpha: 0.9 });
      boat.tx = Math.max(0.15, Math.min(0.85, px / Math.max(1, w)));
      const now = performance.now();
      if (now - lastRippleSound > 160) {
        playWaterRipple();
        lastRippleSound = now;
        setRipplesCount((c) => c + 1);
      }
    };

    const onDown = (e: PointerEvent) => spawnRipple(e.clientX, e.clientY);
    const onMove = (e: PointerEvent) => {
      if (e.buttons === 1 || e.pointerType === 'touch') {
        if (Math.random() < 0.25) spawnRipple(e.clientX, e.clientY);
      }
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);

    let t = 0;
    const draw = () => {
      if (w <= 0 || h <= 0) {
        raf = requestAnimationFrame(draw);
        return;
      }
      t += 0.016;
      const horizon = h * 0.58;

      // Deep emerald night sky
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, '#010804');
      sky.addColorStop(0.55, '#042412');
      sky.addColorStop(1, '#0b512a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizon);

      // Stars
      for (const s of stars) {
        const a = 0.4 + Math.sin(t * 2.1 + s.ph) * 0.35;
        ctx.fillStyle = `rgba(220,255,235,${a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Luminous emerald moon + halo
      const mx = w * 0.5;
      const my = horizon - h * 0.2;
      const halo = ctx.createRadialGradient(mx, my, 20, mx, my, h * 0.36);
      halo.addColorStop(0, 'rgba(130,255,175,0.92)');
      halo.addColorStop(0.28, 'rgba(40,225,115,0.34)');
      halo.addColorStop(1, 'rgba(10,90,40,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, h * 0.36, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#dfffeb';
      ctx.beginPath();
      ctx.arc(mx, my, Math.min(w, h) * 0.095, 0, Math.PI * 2);
      ctx.fill();

      // Emerald rippling ocean
      const sea = ctx.createLinearGradient(0, horizon, 0, h);
      sea.addColorStop(0, '#0c5c2f');
      sea.addColorStop(0.45, '#053118');
      sea.addColorStop(1, '#021208');
      ctx.fillStyle = sea;
      ctx.fillRect(0, horizon, w, h - horizon);

      // Shimmering moon reflection bands
      for (let i = 0; i < 28; i++) {
        const p = i / 28;
        const y = horizon + 6 + p * (h - horizon - 12);
        const bw = (22 + p * 180) * (0.85 + Math.sin(t * 2.5 + i * 0.9) * 0.18);
        const drift = Math.sin(t * 1.4 + i * 0.7) * 14 * p;
        ctx.fillStyle = `rgba(110,255,165,${0.32 * (1 - p * 0.75)})`;
        ctx.fillRect(mx - bw / 2 + drift, y, bw, 2.5 + p * 4);
      }

      // Interactive water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.r += 2.6;
        r.alpha -= 0.012;
        if (r.alpha <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(165,255,200,${r.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Floating glowing paper lantern boat
      boat.x += (boat.tx - boat.x) * 0.03;
      const bx = boat.x * w;
      const by = horizon + (h - horizon) * 0.48 + Math.sin(t * 2.1) * 4;
      const boatGlow = ctx.createRadialGradient(bx, by - 12, 2, bx, by - 12, 48);
      boatGlow.addColorStop(0, 'rgba(235,255,215,0.85)');
      boatGlow.addColorStop(1, 'rgba(40,220,120,0)');
      ctx.fillStyle = boatGlow;
      ctx.beginPath();
      ctx.arc(bx, by - 12, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#072211';
      ctx.beginPath();
      ctx.moveTo(bx - 24, by);
      ctx.lineTo(bx + 24, by);
      ctx.lineTo(bx + 15, by + 11);
      ctx.lineTo(bx - 15, by + 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#eafff0';
      ctx.beginPath();
      ctx.arc(bx, by - 9, 7, 0, Math.PI * 2);
      ctx.fill();

      // Silhouetted bamboo / palm fronds framing left & right edges
      ctx.strokeStyle = '#010703';
      ctx.fillStyle = '#010703';
      const drawFrond = (baseX: number, baseY: number, dir: number, height: number, swaySeed: number) => {
        const sway = Math.sin(t * 0.9 + swaySeed) * 14 * dir;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(baseX + dir * 40, baseY - height * 0.55, baseX + dir * 130 + sway, baseY - height);
        ctx.stroke();
        for (let k = 1; k <= 9; k++) {
          const f = k / 10;
          const px = baseX + dir * (130 * f) + sway * f;
          const py = baseY - height * f;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + dir * 32, py + 8, px + dir * 56, py + 28);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px - dir * 18, py + 14, px - dir * 34, py + 32);
          ctx.stroke();
        }
      };
      drawFrond(-10, h + 10, 1, h * 0.85, 0);
      drawFrond(25, h + 10, 1, h * 0.55, 1.8);
      drawFrond(w + 10, h + 10, -1, h * 0.82, 0.9);
      drawFrond(w - 30, h + 10, -1, h * 0.52, 2.7);

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 bg-black/55 border border-emerald-400/35 text-xs text-emerald-200 tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          RIPPLES {ripplesCount}
        </div>
      }
    >
      <canvas ref={canvasRef} className="w-full h-full block cursor-pointer touch-none" />
    </WorldShell>
  );
};

/**
 * 2. candlelit_lady — Pitch-black chalk sculpture with flickering candle flame
 *    and dripping white chalk wax. Move to sway flame; tap to flare & drip wax.
 */
export const CandlelitLadyWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [flareCount, setFlareCount] = useState(0);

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

    let targetSway = 0;
    let sway = 0;
    let flare = 0;
    let localFlares = 0;
    const drips: Array<{ x: number; y: number; len: number; speed: number; maxLen: number }> = [];
    const embers: Array<{ x: number; y: number; vx: number; vy: number; a: number }> = [];

    const addDrip = () => {
      const side = (Math.random() - 0.5) * 145;
      drips.push({
        x: side,
        y: 0,
        len: 8,
        speed: 0.4 + Math.random() * 0.9,
        maxLen: 36 + Math.random() * 125,
      });
    };
    for (let i = 0; i < 6; i++) addDrip();

    const onMove = (e: PointerEvent) => {
      targetSway = ((e.clientX / Math.max(1, w)) - 0.5) * 2.2;
    };
    const onDown = () => {
      flare = 1.0;
      playChimeSoft(localFlares++);
      setFlareCount(localFlares);
      addDrip();
      addDrip();
      const cx = w / 2;
      const fy = h * 0.25;
      for (let i = 0; i < 16; i++) {
        embers.push({
          x: cx + (Math.random() - 0.5) * 18,
          y: fy,
          vx: (Math.random() - 0.5) * 2.2,
          vy: -1.4 - Math.random() * 2.6,
          a: 1,
        });
      }
    };

    window.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);

    let t = 0;
    const draw = () => {
      if (w <= 0 || h <= 0) {
        raf = requestAnimationFrame(draw);
        return;
      }
      t += 0.04;
      sway += (targetSway - sway) * 0.07;
      flare = Math.max(0, flare - 0.025);

      ctx.fillStyle = '#030304';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const headY = h * 0.48;
      const flameX = cx + sway * 18 + Math.sin(t * 2.3) * 4;
      const flameY = headY - 125;

      // Soft warm-white chalk aura from candle flame
      const glowR = 210 + flare * 160 + Math.sin(t * 3.1) * 10;
      const glow = ctx.createRadialGradient(flameX, flameY, 8, flameX, flameY, glowR);
      glow.addColorStop(0, 'rgba(255,255,255,0.42)');
      glow.addColorStop(0.45, 'rgba(220,220,220,0.09)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(flameX, flameY, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Chalk silhouette shoulders & bust
      ctx.strokeStyle = `rgba(245,245,245,${0.72 + flare * 0.25})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 56, headY + 78);
      ctx.lineTo(cx - 60, headY + 135);
      ctx.quadraticCurveTo(cx - 125, headY + 150, cx - 135, headY + 190);
      ctx.quadraticCurveTo(cx, headY + 215, cx + 135, headY + 190);
      ctx.quadraticCurveTo(cx + 125, headY + 150, cx + 60, headY + 135);
      ctx.lineTo(cx + 56, headY + 78);
      ctx.stroke();

      // Face contour (white chalk on black)
      ctx.beginPath();
      ctx.moveTo(cx - 82, headY - 40);
      ctx.quadraticCurveTo(cx - 78, headY + 86, cx, headY + 104);
      ctx.quadraticCurveTo(cx + 78, headY + 86, cx + 82, headY - 40);
      ctx.stroke();

      // Melted top rim of candle head
      ctx.fillStyle = '#08080a';
      ctx.beginPath();
      ctx.ellipse(cx, headY - 40, 84, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f2f2f2';
      ctx.lineWidth = 3;
      ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.ellipse(cx, headY - 40, 84 - Math.abs(i) * 10, 20 - Math.abs(i) * 2.5, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,255,255,${0.25})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Dripping white chalk wax
      ctx.lineCap = 'round';
      for (const d of drips) {
        if (d.len < d.maxLen) d.len += d.speed * (1 + flare * 1.4);
        else if (Math.random() < 0.006) {
          d.len = 6;
          d.x = (Math.random() - 0.5) * 145;
        }
        const dx = cx + d.x;
        const dy = headY - 32;
        ctx.strokeStyle = '#ececec';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx + Math.sin(t + d.x) * 2, dy + d.len);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(dx + Math.sin(t + d.x) * 2, dy + d.len, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lips & chalk nose shadow
      ctx.strokeStyle = '#f2f2f2';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 26, headY + 46);
      ctx.quadraticCurveTo(cx, headY + 34, cx + 26, headY + 46);
      ctx.quadraticCurveTo(cx, headY + 60, cx - 26, headY + 46);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, headY - 8);
      ctx.lineTo(cx - 10, headY + 20);
      ctx.lineTo(cx + 10, headY + 20);
      ctx.stroke();

      // Wick
      ctx.strokeStyle = '#e5e5e5';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, headY - 40);
      ctx.lineTo(cx + sway * 6, headY - 82);
      ctx.stroke();

      // Flickering chalk flame
      const fScale = 1 + flare * 0.55 + Math.sin(t * 4.5) * 0.08;
      ctx.save();
      ctx.translate(cx + sway * 6, headY - 82);
      ctx.rotate(sway * 0.25 + Math.sin(t * 2.5) * 0.05);
      ctx.scale(fScale, fScale);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-24, -22, -20, -68, 0, -96);
      ctx.bezierCurveTo(20, -68, 24, -22, 0, 0);
      ctx.fill();
      ctx.fillStyle = '#111114';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.bezierCurveTo(-10, -24, -8, -46, 0, -62);
      ctx.bezierCurveTo(8, -46, 10, -24, 0, -10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -28, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rising chalk embers
      for (let i = embers.length - 1; i >= 0; i--) {
        const em = embers[i];
        em.x += em.vx + sway * 0.5;
        em.y += em.vy;
        em.a -= 0.015;
        if (em.a <= 0) {
          embers.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(255,255,255,${em.a})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, 2.2, 0, Math.PI * 2);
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
          className="px-3 py-1.5 bg-black/70 border border-white/25 text-xs tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          FLARES {flareCount}
        </div>
      }
    >
      <canvas ref={canvasRef} className="w-full h-full block cursor-pointer touch-none" />
    </WorldShell>
  );
};

/**
 * 3. Alchemical_Musician — Playable 8-note harmonic handpan mandala synthesizer.
 * Tap glowing tone fields or press keys 1–8 to trigger resonant steel-drum chords & blooming rings.
 */
const NOTE_LABELS = ['D3', 'A3', 'C4', 'D4', 'E4', 'F4', 'A4', 'C5'];

export const AlchemicalMusicianWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [activeNote, setActiveNote] = useState<number | null>(null);
  const [pulses, setPulses] = useState<Array<{ id: number; idx: number; ts: number }>>([]);
  const [notesPlayed, setNotesPlayed] = useState(0);
  const pulseId = useRef(0);

  const strike = (idx: number) => {
    playHandpanNote(idx);
    setActiveNote(idx);
    setNotesPlayed((c) => c + 1);
    pulseId.current += 1;
    const id = pulseId.current;
    setPulses((prev) => [...prev.slice(-10), { id, idx, ts: Date.now() }]);
    window.setTimeout(() => {
      setActiveNote((curr) => (curr === idx ? null : curr));
    }, 280);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 8) strike(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 bg-black/65 border border-[#c8a352]/50 text-xs text-[#e8cf88] tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          NOTES {notesPlayed} · KEYS 1–8
        </div>
      }
    >
      <div
        className="relative w-full h-full flex items-center justify-center overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #241b13 0%, #0d0a08 62%, #050404 100%)',
        }}
      >
        {/* Slowly spinning sacred geometry octagram */}
        <svg
          viewBox="0 0 500 500"
          className="w-[min(86vw,86vh)] h-[min(86vw,86vh)] overflow-visible"
        >
          <g className="origin-center animate-[spin_60s_linear_infinite]">
            <circle cx="250" cy="250" r="228" fill="none" stroke="rgba(216,183,104,0.32)" strokeWidth="1.5" />
            <circle cx="250" cy="250" r="196" fill="none" stroke="rgba(216,183,104,0.22)" strokeWidth="1" strokeDasharray="6 6" />
            <rect x="98" y="98" width="304" height="304" fill="none" stroke="rgba(216,183,104,0.26)" strokeWidth="1.4" />
            <rect
              x="98"
              y="98"
              width="304"
              height="304"
              fill="none"
              stroke="rgba(216,183,104,0.26)"
              strokeWidth="1.4"
              transform="rotate(45 250 250)"
            />
          </g>

          {/* Expanding harmonic pulses */}
          {pulses.map((p) => {
            const ang = (p.idx / 8) * Math.PI * 2 - Math.PI / 2;
            const px = 250 + Math.cos(ang) * 112;
            const py = 250 + Math.sin(ang) * 112;
            return (
              <circle
                key={p.id}
                cx={px}
                cy={py}
                r="24"
                fill="none"
                stroke="#f0d48a"
                strokeWidth="2.5"
                className="animate-ping opacity-70"
              />
            );
          })}

          {/* Handpan steel shell */}
          <circle cx="250" cy="250" r="172" fill="#181512" stroke="#c8a352" strokeWidth="4" />
          <circle cx="250" cy="250" r="160" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />

          {/* Center ding note */}
          <g className="cursor-pointer" onClick={() => strike(0)}>
            <circle
              cx="250"
              cy="250"
              r="38"
              fill={activeNote === 0 ? '#d8b768' : '#26201a'}
              stroke="#d8b768"
              strokeWidth="2.5"
            />
            <text
              x="250"
              y="255"
              textAnchor="middle"
              fill={activeNote === 0 ? '#111' : '#e8cf88'}
              fontSize="14"
              fontFamily="monospace"
            >
              π · {NOTE_LABELS[0]}
            </text>
          </g>

          {/* Outer 7 harmonic tone fields */}
          {NOTE_LABELS.slice(1).map((label, i) => {
            const noteIdx = i + 1;
            const ang = (i / 7) * Math.PI * 2 - Math.PI / 2;
            const tx = 250 + Math.cos(ang) * 108;
            const ty = 250 + Math.sin(ang) * 108;
            const active = activeNote === noteIdx;
            return (
              <g key={label} className="cursor-pointer" onClick={() => strike(noteIdx)}>
                <circle
                  cx={tx}
                  cy={ty}
                  r={active ? 34 : 30}
                  fill={active ? '#e6c87a' : '#211c17'}
                  stroke="#c8a352"
                  strokeWidth={active ? 3.5 : 2}
                />
                <text
                  x={tx}
                  y={ty + 5}
                  textAnchor="middle"
                  fill={active ? '#111' : '#ede3cf'}
                  fontSize="13"
                  fontFamily="monospace"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </WorldShell>
  );
};

/**
 * 4. Celestial_Cartographer — Interactive star observatory & constellation connect puzzle.
 * Tap stars in order (1 → N) to chart the sky under the brass 2255 compass!
 */
const CONSTELLATIONS = [
  {
    name: 'THE COMPASS · 2255',
    pts: [
      { x: 50, y: 20 },
      { x: 72, y: 50 },
      { x: 50, y: 80 },
      { x: 28, y: 50 },
      { x: 50, y: 20 },
    ],
  },
  {
    name: 'THE DRIFTING DIPPER',
    pts: [
      { x: 20, y: 34 },
      { x: 35, y: 30 },
      { x: 48, y: 38 },
      { x: 60, y: 44 },
      { x: 78, y: 42 },
      { x: 80, y: 62 },
      { x: 60, y: 60 },
    ],
  },
  {
    name: 'THE PHOENIX ARC',
    pts: [
      { x: 22, y: 68 },
      { x: 38, y: 44 },
      { x: 50, y: 24 },
      { x: 62, y: 44 },
      { x: 78, y: 68 },
      { x: 50, y: 54 },
    ],
  },
];

export const CelestialCartographerWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [chartIdx, setChartIdx] = useState(0);
  const [connected, setConnected] = useState(0);
  const [done, setDone] = useState(false);

  const chart = CONSTELLATIONS[chartIdx];

  const handleStarClick = (idx: number) => {
    if (done) return;
    if (idx === connected) {
      playStarLock(idx);
      const next = connected + 1;
      setConnected(next);
      if (next >= chart.pts.length) {
        if (chartIdx < CONSTELLATIONS.length - 1) {
          window.setTimeout(() => {
            setChartIdx((c) => c + 1);
            setConnected(0);
          }, 900);
        } else {
          setDone(true);
        }
      }
    }
  };

  const reset = () => {
    setChartIdx(0);
    setConnected(0);
    setDone(false);
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 bg-black/65 border border-[#d6b46c]/45 text-xs text-[#f0dca4] tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {done ? 'ATLAS COMPLETE' : `${chart.name} (${connected}/${chart.pts.length})`}
        </div>
      }
    >
      <div
        className="relative w-full h-full flex items-center justify-center"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, #16223e 0%, #090e1c 65%, #03050b 100%)',
        }}
      >
        <svg viewBox="0 0 100 100" className="w-[min(92vw,92vh)] h-[min(92vw,92vh)]">
          {/* Brass astrolabe compass rings */}
          <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(214,180,108,0.22)" strokeWidth="0.3" />
          <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(214,180,108,0.16)" strokeWidth="0.25" strokeDasharray="1.5 1.5" />
          <line x1="6" y1="50" x2="94" y2="50" stroke="rgba(214,180,108,0.1)" strokeWidth="0.2" />
          <line x1="50" y1="6" x2="50" y2="94" stroke="rgba(214,180,108,0.1)" strokeWidth="0.2" />

          {/* Ghost constellation guide */}
          {chart.pts.map((pt, i) => {
            if (i === 0) return null;
            const prev = chart.pts[i - 1];
            const lit = i < connected;
            return (
              <line
                key={i}
                x1={prev.x}
                y1={prev.y}
                x2={pt.x}
                y2={pt.y}
                stroke={lit ? '#f6d88a' : 'rgba(214,180,108,0.2)'}
                strokeWidth={lit ? 0.65 : 0.25}
                strokeDasharray={lit ? undefined : '1 1.4'}
              />
            );
          })}

          {/* Interactive stars */}
          {chart.pts.map((pt, i) => {
            const isNext = i === connected && !done;
            const isLit = i < connected;
            return (
              <g key={i} className="cursor-pointer" onClick={() => handleStarClick(i)}>
                {isNext && (
                  <circle cx={pt.x} cy={pt.y} r="4.8" fill="none" stroke="#f6d88a" strokeWidth="0.4" opacity="0.8">
                    <animate attributeName="r" values="3.2;6.2;3.2" dur="1.6s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isLit ? 2.1 : isNext ? 2.6 : 1.7}
                  fill={isLit ? '#fff5d2' : isNext ? '#ffd97a' : '#8aa2ce'}
                />
                <text
                  x={pt.x}
                  y={pt.y - 3.6}
                  textAnchor="middle"
                  fill={isNext ? '#ffe8a8' : 'rgba(255,255,255,0.55)'}
                  fontSize="2.8"
                  fontFamily="monospace"
                >
                  {i + 1}
                </text>
              </g>
            );
          })}
        </svg>

        {done && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 gap-4 px-4 text-center">
            <h2 className="text-3xl text-[#f6e3aa]" style={{ fontFamily: 'var(--font-display)' }}>
              Constellations Mapped
            </h2>
            <p className="text-sm text-[#d6dde8]">
              &ldquo;You must dream with your feet moving.&rdquo;
            </p>
            <button
              type="button"
              onClick={reset}
              className="min-h-[42px] px-6 border border-[#d6b46c] bg-[#141926] text-xs tracking-[0.2em] uppercase text-[#f6e3aa] hover:bg-[#d6b46c] hover:text-black transition-colors cursor-pointer"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Chart Again
            </button>
          </div>
        )}
      </div>
    </WorldShell>
  );
};
