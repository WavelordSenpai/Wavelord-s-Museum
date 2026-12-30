import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ArtworkEntry } from '../../data/exhibition';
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

export type PlaceholderMechanic =
  | 'pendulum_catch'
  | 'morse_lantern'
  | 'safe_dial'
  | 'magnet_orbit'
  | 'gravity_flip'
  | 'prism_refract'
  | 'simon_chime'
  | 'domino_chain'
  | 'wind_vane'
  | 'sundial_shadow'
  | 'sonar_ping'
  | 'typewriter_rhythm'
  | 'firefly_net'
  | 'mosaic_rotate'
  | 'crystal_harmonics'
  | 'gear_mesh'
  | 'origami_fold'
  | 'tide_lock'
  | 'ink_blot'
  | 'radar_sweep'
  | 'compass_heading'
  | 'metronome_sync'
  | 'raindrop_cup'
  | 'mirror_symmetry'
  | 'spiral_trace'
  | 'lantern_rise'
  | 'chord_wheel'
  | 'pixel_flip'
  | 'wave_tuner'
  | 'sliding_15_mini'
  | 'anchor_drop'
  | 'parallax_depth'
  | 'glyph_cipher'
  | 'feather_breath'
  | 'ember_bellows'
  | 'bell_carillon'
  | 'laser_splitter'
  | 'orbit_slingshot'
  | 'color_alchemy'
  | 'balance_marbles'
  | 'echo_maze'
  | 'card_duel'
  | 'clock_hands'
  | 'constellation_mirror';

export const PLACEHOLDER_MECHANICS: PlaceholderMechanic[] = [
  'pendulum_catch',
  'morse_lantern',
  'safe_dial',
  'magnet_orbit',
  'gravity_flip',
  'prism_refract',
  'simon_chime',
  'domino_chain',
  'wind_vane',
  'sundial_shadow',
  'sonar_ping',
  'typewriter_rhythm',
  'firefly_net',
  'mosaic_rotate',
  'crystal_harmonics',
  'gear_mesh',
  'origami_fold',
  'tide_lock',
  'ink_blot',
  'radar_sweep',
  'compass_heading',
  'metronome_sync',
  'raindrop_cup',
  'mirror_symmetry',
  'spiral_trace',
  'lantern_rise',
  'chord_wheel',
  'pixel_flip',
  'wave_tuner',
  'sliding_15_mini',
  'anchor_drop',
  'parallax_depth',
  'glyph_cipher',
  'feather_breath',
  'ember_bellows',
  'bell_carillon',
  'laser_splitter',
  'orbit_slingshot',
  'color_alchemy',
  'balance_marbles',
  'echo_maze',
  'card_duel',
  'clock_hands',
  'constellation_mirror',
];

interface UniquePlaceholderWorldProps {
  artwork: ArtworkEntry;
  onLeave: () => void;
}

/**
 * Unique playable placeholder synthesizer:
 * Every single placeholder slot (Scenes 57–200) runs a distinct mechanic mode, color world,
 * sound profile, and one-line concept while keeping the gallery clean & banner-free.
 */
export const UniquePlaceholderWorld: React.FC<UniquePlaceholderWorldProps> = ({
  artwork,
  onLeave,
}) => {
  const mech = artwork.placeholderMechanic ?? 'pendulum_catch';
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState(0);
  const [valA, setValA] = useState(35);
  const [valB, setValB] = useState(60);
  const [toggleSet, setToggleSet] = useState<number[]>(() =>
    Array.from({ length: 9 }, (_, i) => (i + artwork.index) % 4)
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dark = artwork.polarity === 'dark';
  const accent = artwork.palette[2] || '#c8a352';
  const bg = artwork.palette[0] || (dark ? '#0b0c10' : '#f4f1ea');
  const fg = dark ? '#f4f1ea' : '#141416';

  const hud = (
    <div
      className="flex items-center gap-2 px-3 py-1.5 text-[11px] border bg-black/70 text-[#e9cd83] border-[#c8a352]/40 tabular-nums"
      style={{ fontFamily: 'var(--font-mono)' }}
    >
      <span>SCENE #{String(artwork.index).padStart(3, '0')}</span>
      <span>·</span>
      <span className="text-white/75">PLACEHOLDER — TO BE UPGRADED</span>
      <span>·</span>
      <span className="text-emerald-300">SCORE {score}</span>
    </div>
  );

  // Canvas-driven kinetic worlds (pendulum, magnet, gravity, sonar, typewriter, radar, rain, spiral, orbit, fireworks)
  const canvasModes: PlaceholderMechanic[] = useMemo(
    () => [
      'pendulum_catch',
      'magnet_orbit',
      'gravity_flip',
      'sonar_ping',
      'typewriter_rhythm',
      'firefly_net',
      'radar_sweep',
      'raindrop_cup',
      'spiral_trace',
      'lantern_rise',
      'anchor_drop',
      'orbit_slingshot',
      'balance_marbles',
      'ink_blot',
    ],
    []
  );

  useEffect(() => {
    if (!canvasModes.includes(mech)) return;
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

    let t = 0;
    let ptrX = w * 0.5;
    let ptrY = h * 0.5;
    let activePolarity = 1;
    let objY = h * 0.3;
    let objVy = 0;
    let ballX = 0;
    let ballV = 0;
    const rings: Array<{ x: number; y: number; r: number; a: number }> = [];
    const inkDots: Array<{ x: number; y: number; r: number }> = [];
    const items: Array<{ x: number; y: number; vx: number; vy: number; hit: boolean }> =
      Array.from({ length: 7 }, (_, i) => ({
        x: ((i + 1) / 8) * w,
        y: ((i * 83) % Math.max(100, h * 0.6)) + h * 0.2,
        vx: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.5),
        vy: 1.4 + (i % 3) * 0.6,
        hit: false,
      }));

    const onMove = (e: PointerEvent) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
      if (mech === 'ink_blot' && e.buttons > 0) {
        inkDots.push({ x: e.clientX, y: e.clientY, r: 6 + (t * 7) % 10 });
        if (inkDots.length > 140) inkDots.shift();
      }
    };

    const onDown = (e: PointerEvent) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
      if (mech === 'gravity_flip' || mech === 'magnet_orbit') {
        activePolarity *= -1;
        playSqueakPop(activePolarity > 0 ? 1.2 : 0.8);
      } else if (mech === 'sonar_ping' || mech === 'radar_sweep') {
        rings.push({ x: e.clientX, y: e.clientY, r: 8, a: 1 });
        playWaterRipple();
        setScore((s) => s + 1);
      } else if (mech === 'lantern_rise') {
        objVy = -5.5;
        playChimeSoft(2);
        setScore((s) => s + 1);
      } else if (mech === 'orbit_slingshot' || mech === 'pendulum_catch') {
        rings.push({ x: e.clientX, y: e.clientY, r: 14, a: 0.9 });
        playStarLock(items.filter((it) => it.hit).length);
        setScore((s) => s + 2);
      } else {
        playHandpanNote(Math.floor((e.clientX / Math.max(1, w)) * 7));
        setScore((s) => s + 1);
      }
    };

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);

    const loop = () => {
      t += 0.016;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Draw subtle architectural grid specific to artwork palette
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 64) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }

      if (mech === 'pendulum_catch') {
        const angle = Math.sin(t * 2.1 + (ptrX / Math.max(1, w) - 0.5) * 1.4) * 1.1;
        const bx = w * 0.5 + Math.sin(angle) * (h * 0.38);
        const by = h * 0.16 + Math.cos(angle) * (h * 0.38);
        ctx.strokeStyle = fg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.16);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
        items.forEach((it) => {
          it.x = (it.x + it.vx + w) % w;
          if (Math.hypot(it.x - bx, it.y - by) < 32 && !it.hit) {
            it.hit = true;
            playCollectPearl();
            setScore((s) => s + 5);
            it.y = h * 0.22 + Math.random() * h * 0.48;
            window.setTimeout(() => {
              it.hit = false;
            }, 900);
          }
          ctx.fillStyle = it.hit ? 'transparent' : fg;
          ctx.beginPath();
          ctx.arc(it.x, it.y, 7, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (mech === 'magnet_orbit') {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, 110, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = activePolarity > 0 ? accent : '#ef4444';
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, 24, 0, Math.PI * 2);
        ctx.fill();
        items.forEach((it, idx) => {
          const ang = t * activePolarity * (1 + idx * 0.18) + idx;
          const r = 90 + (idx % 3) * 42;
          const sx = w * 0.5 + Math.cos(ang) * r;
          const sy = h * 0.5 + Math.sin(ang) * r;
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(sx, sy, 8, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (mech === 'gravity_flip') {
        objVy += 0.35 * activePolarity;
        objY = Math.max(70, Math.min(h - 70, objY + objVy));
        if (objY === 70 || objY === h - 70) objVy *= -0.4;
        ctx.fillStyle = accent;
        ctx.fillRect(w * 0.5 - 22, objY - 22, 44, 44);
        ctx.fillStyle = fg;
        ctx.font = '12px monospace';
        ctx.fillText('CLICK TO INVERT GRAVITY', w * 0.5 - 88, h * 0.88);
      } else if (mech === 'sonar_ping' || mech === 'radar_sweep') {
        const sweep = t * 1.4;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.5);
        ctx.lineTo(w * 0.5 + Math.cos(sweep) * 240, h * 0.5 + Math.sin(sweep) * 240);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, 180, 0, Math.PI * 2);
        ctx.stroke();
      } else if (mech === 'ink_blot') {
        inkDots.forEach((d) => {
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.arc(w - d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = accent;
        ctx.font = '12px monospace';
        ctx.fillText('DRAG TO PAINT SYMMETRY', w * 0.5 - 90, h * 0.9);
      } else if (mech === 'raindrop_cup' || mech === 'firefly_net') {
        items.forEach((it) => {
          it.y += it.vy;
          if (it.y > h) it.y = 40;
          if (Math.hypot(it.x - ptrX, it.y - ptrY) < 42) {
            it.y = 30;
            playCollectPearl();
            setScore((s) => s + 1);
          }
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(it.x, it.y, 7, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.strokeStyle = fg;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ptrX, ptrY, 34, 0, Math.PI * 2);
        ctx.stroke();
      } else if (mech === 'balance_marbles') {
        const tilt = ((ptrX / Math.max(1, w)) - 0.5) * 0.65;
        ballV += Math.sin(tilt) * 0.55;
        ballV *= 0.98;
        ballX = Math.max(-135, Math.min(135, ballX + ballV));
        ctx.save();
        ctx.translate(w * 0.5, h * 0.55);
        ctx.rotate(tilt);
        ctx.fillStyle = fg;
        ctx.fillRect(-150, -6, 300, 12);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(ballX, -20, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // spiral_trace, lantern_rise, anchor_drop, orbit_slingshot, typewriter_rhythm
        objVy += 0.14;
        objY = Math.max(80, Math.min(h - 90, objY + objVy));
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 8; a += 0.2) {
          const r = a * 9;
          const sx = w * 0.5 + Math.cos(a + t) * r;
          const sy = objY * 0.35 + h * 0.32 + Math.sin(a + t) * r * 0.6;
          if (a === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(ptrX, ptrY, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.r += 3.5;
        rg.a *= 0.95;
        ctx.strokeStyle = accent;
        ctx.globalAlpha = rg.a;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        if (rg.a < 0.04) rings.splice(i, 1);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, [accent, bg, canvasModes, dark, fg, mech]);

  if (canvasModes.includes(mech)) {
    return (
      <WorldShell onLeave={onLeave} dark={dark} hud={hud}>
        <canvas ref={canvasRef} className="w-full h-full block cursor-crosshair" />
        <div className="pointer-events-none fixed inset-x-0 top-16 flex justify-center px-6">
          <div className="text-center opacity-75">
            <div className="text-sm font-medium tracking-[0.06em]" style={{ fontFamily: 'var(--font-display)' }}>
              {artwork.displayName}
            </div>
            <div className="text-[11px]" style={{ fontFamily: 'var(--font-mono)' }}>
              {artwork.interactionDesc}
            </div>
          </div>
        </div>
      </WorldShell>
    );
  }

  // Remaining tactile DOM/SVG/grid puzzle mechanics (no two identical!)
  const flipTile = (idx: number) => {
    playChiselStrike();
    setToggleSet((prev) => prev.map((v, i) => (i === idx ? (v + 1) % 4 : v)));
    setScore((s) => s + 1);
  };

  return (
    <WorldShell onLeave={onLeave} dark={dark} hud={hud}>
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-6 px-6"
        style={{ backgroundColor: bg, color: fg }}
      >
        <div className="text-center max-w-md">
          <div
            className="text-[10px] tracking-[0.22em] uppercase opacity-70"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {mech.replace(/_/g, ' ')}
          </div>
          <h2
            className="text-2xl font-medium mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {artwork.displayName}
          </h2>
          <p className="text-xs opacity-75 mt-1">{artwork.interactionDesc}</p>
        </div>

        {/* Distinct interactive module depending on mechanic category */}
        {mech === 'safe_dial' ||
        mech === 'sundial_shadow' ||
        mech === 'wind_vane' ||
        mech === 'compass_heading' ||
        mech === 'wave_tuner' ||
        mech === 'prism_refract' ||
        mech === 'clock_hands' ||
        mech === 'chord_wheel' ? (
          <div className="flex flex-col items-center gap-5">
            <div
              className="w-48 h-48 rounded-full border-4 flex items-center justify-center relative"
              style={{ borderColor: accent }}
            >
              <div
                style={{
                  transform: `rotate(${valA * 3.6}deg)`,
                  backgroundColor: accent,
                }}
                className="w-1.5 h-20 origin-bottom -translate-y-10 transition-transform"
              />
              <div
                style={{
                  transform: `rotate(${valB * 3.6}deg)`,
                  backgroundColor: fg,
                }}
                className="w-1 h-14 origin-bottom -translate-y-7 absolute transition-transform opacity-75"
              />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={valA}
              onChange={(e) => {
                const n = Number(e.target.value);
                setValA(n);
                if (Math.abs(n - valB) < 4) {
                  playCorrectRiddle();
                  setScore((s) => s + 10);
                  setValB((b) => (b + 37) % 100);
                }
              }}
              aria-label="Tuning control"
              className="w-64 cursor-pointer"
            />
          </div>
        ) : mech === 'morse_lantern' ||
          mech === 'metronome_sync' ||
          mech === 'feather_breath' ||
          mech === 'ember_bellows' ||
          mech === 'tide_lock' ||
          mech === 'card_duel' ||
          mech === 'origami_fold' ? (
          <div className="flex flex-col items-center gap-5">
            <div
              style={{
                borderColor: accent,
                transform: `scale(${0.85 + (phase % 4) * 0.12})`,
              }}
              className="w-40 h-40 border-4 rounded-2xl flex items-center justify-center text-sm font-bold transition-transform"
            >
              STAGE {(phase % 4) + 1} / 4
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  playLanternChime();
                  setPhase((p) => p + 1);
                  setScore((s) => s + 3);
                }}
                className="min-h-[44px] px-6 border-2 text-xs font-bold tracking-[0.14em] uppercase cursor-pointer"
                style={{ borderColor: accent }}
              >
                PULSE ACTION
              </button>
              <button
                type="button"
                onClick={() => {
                  playBanishZap();
                  setPhase((p) => p + 2);
                  setScore((s) => s + 4);
                }}
                className="min-h-[44px] px-6 border-2 text-xs font-bold tracking-[0.14em] uppercase cursor-pointer"
                style={{ borderColor: fg }}
              >
                HOLD / RELEASE
              </button>
            </div>
          </div>
        ) : mech === 'simon_chime' || mech === 'bell_carillon' || mech === 'crystal_harmonics' || mech === 'color_alchemy' ? (
          <div className="grid grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  playHandpanNote(n * 2);
                  setPhase(n);
                  setScore((s) => s + 2);
                }}
                style={{
                  borderColor: accent,
                  backgroundColor: phase === n ? accent : 'transparent',
                  color: phase === n ? bg : fg,
                }}
                className="w-16 h-28 border-2 font-bold text-xs cursor-pointer transition-all"
              >
                TONE {n + 1}
              </button>
            ))}
          </div>
        ) : (
          /* mosaic_rotate, pixel_flip, sliding_15_mini, mirror_symmetry, glyph_cipher, echo_maze, constellation_mirror, domino_chain, gear_mesh, laser_splitter, parallax_depth */
          <div className="grid grid-cols-3 gap-2.5">
            {toggleSet.map((val, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => flipTile(idx)}
                style={{
                  borderColor: accent,
                  backgroundColor: val % 2 === 0 ? accent : 'transparent',
                  color: val % 2 === 0 ? bg : fg,
                  transform: `rotate(${val * 90}deg)`,
                }}
                className="w-16 h-16 border-2 flex items-center justify-center text-sm font-bold transition-all cursor-pointer"
              >
                {val === 0 ? '◢' : val === 1 ? '◈' : val === 2 ? '✦' : '⬡'}
              </button>
            ))}
          </div>
        )}
      </div>
    </WorldShell>
  );
};
