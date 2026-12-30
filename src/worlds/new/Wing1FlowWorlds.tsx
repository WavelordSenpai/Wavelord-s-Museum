import React, { useEffect, useRef, useState } from 'react';
import { WorldShell } from './WorldShell';
import {
  playBanishZap,
  playChimeSoft,
  playCollectPearl,
  playCorrectRiddle,
  playHandpanNote,
  playSqueakPop,
  playStarLock,
  playWaterRipple,
  playWrongBuzz,
} from '../audio';

interface WorldProps {
  onLeave: () => void;
}

/**
 * #3 flowing_violinist — Continuous horizontal bow-stroke synthesizer.
 * Smooth slow dragging across strings unfurls swirling silk gown lines + warm violin harmonics.
 */
export const FlowingViolinistWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [calmStrokes, setCalmStrokes] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.width = Math.max(1, canvas.clientWidth);
      h = canvas.height = Math.max(1, canvas.clientHeight);
    };
    resize();
    window.addEventListener('resize', resize);

    const swirls: Array<{ x: number; y: number; r: number; a: number; tangles: boolean }> = [];
    let lastPos: { x: number; y: number; t: number } | null = null;
    let bowX = 0.5;
    let nextSfx = 0;

    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      const px = e.clientX;
      const py = e.clientY;
      bowX = px / Math.max(1, w);
      if (lastPos) {
        const dist = Math.hypot(px - lastPos.x, py - lastPos.y);
        const dt = Math.max(8, now - lastPos.t);
        const speed = dist / dt; // px/ms
        const jerky = speed > 1.7;
        swirls.push({
          x: px,
          y: py,
          r: jerky ? 12 : 24 + Math.random() * 22,
          a: 0.9,
          tangles: jerky,
        });
        if (swirls.length > 90) swirls.shift();
        if (now > nextSfx && dist > 3) {
          nextSfx = now + 150;
          if (jerky) {
            playWrongBuzz();
          } else {
            const idx = Math.floor(bowX * 7.99);
            playHandpanNote(idx);
            setCalmStrokes((c) => c + 1);
          }
        }
      }
      lastPos = { x: px, y: py, t: now };
    };

    const onUp = () => {
      lastPos = null;
    };

    canvas.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let t = 0;
    const draw = () => {
      t += 0.02;
      ctx.fillStyle = '#faf9f5';
      ctx.fillRect(0, 0, w, h);

      // 4 taut violin strings down the center
      for (let s = 0; s < 4; s++) {
        const sx = w * 0.5 + (s - 1.5) * 26;
        const vib = Math.sin(t * 22 + s * 2) * (lastPos ? 3 : 0.4);
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, h * 0.14);
        ctx.quadraticCurveTo(sx + vib, h * 0.5, sx, h * 0.86);
        ctx.stroke();
      }

      // Blooming black ink swirls (smooth = flowing ribbon curves, jerky = jagged knots)
      for (let i = swirls.length - 1; i >= 0; i--) {
        const sw = swirls[i];
        sw.a -= 0.008;
        sw.r += sw.tangles ? 0.3 : 0.65;
        if (sw.a <= 0) {
          swirls.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = sw.tangles
          ? `rgba(140,20,20,${sw.a})`
          : `rgba(15,15,18,${sw.a * 0.78})`;
        ctx.lineWidth = sw.tangles ? 2.4 : 1.5;
        ctx.beginPath();
        if (sw.tangles) {
          ctx.moveTo(sw.x - sw.r, sw.y - 6);
          ctx.lineTo(sw.x + 8, sw.y + sw.r * 0.5);
          ctx.lineTo(sw.x - 10, sw.y + sw.r);
        } else {
          ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 1.45);
        }
        ctx.stroke();
      }

      // Straight bow guide moving smoothly across strings
      const by = h * 0.48 + Math.sin(t * 1.2) * 14;
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bowX * w - 110, by - 24);
      ctx.lineTo(bowX * w + 110, by + 24);
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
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
          BOW FLOW {calmStrokes}
        </div>
      }
    >
      <canvas ref={canvasRef} className="w-full h-full block cursor-crosshair touch-none" />
    </WorldShell>
  );
};

/**
 * #5 Flowing_Dancer — One-hand freeze breakdance room rotation.
 * Tap Space or the button when the beat ring aligns with the planted hand to rotate the room 90°!
 */
export const FlowingDancerWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [rotDeg, setRotDeg] = useState(0);
  const [ringSize, setRingSize] = useState(140);
  const [combo, setCombo] = useState(0);
  const ringRef = useRef(140);

  useEffect(() => {
    let dir = -1;
    const tick = window.setInterval(() => {
      ringRef.current += dir * 2.8;
      if (ringRef.current <= 36) dir = 1;
      if (ringRef.current >= 150) dir = -1;
      setRingSize(ringRef.current);
    }, 24);
    return () => window.clearInterval(tick);
  }, []);

  const hitBeat = () => {
    const off = Math.abs(ringRef.current - 58);
    if (off <= 24) {
      playSqueakPop(1.1 + (combo % 5) * 0.12);
      setRotDeg((r) => r + 90);
      setCombo((c) => c + 1);
    } else {
      playWrongBuzz();
      setCombo(0);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        hitBeat();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          SPIN COMBO {combo}
        </div>
      }
    >
      <div
        onClick={hitBeat}
        className="relative w-full h-full bg-[#f7f6f2] flex flex-col items-center justify-center overflow-hidden cursor-pointer select-none"
      >
        <div
          className="relative w-80 h-80 border-2 border-black/25 flex items-center justify-center transition-transform duration-500"
          style={{ transform: `rotate(${rotDeg}deg)` }}
        >
          {/* Expanding target spotlight circle */}
          <div className="w-14 h-14 rounded-full border-[3px] border-black" />
          <div
            className="absolute rounded-full border-2 border-black/60 pointer-events-none"
            style={{ width: `${ringSize}px`, height: `${ringSize}px` }}
          />
          {/* Breakdancer frozen on planted center hand */}
          <svg viewBox="0 0 180 180" className="w-56 h-56 pointer-events-none">
            <line x1="90" y1="138" x2="90" y2="96" stroke="#111" strokeWidth="5" strokeLinecap="round" />
            <circle cx="90" cy="84" r="14" fill="#fff" stroke="#111" strokeWidth="4" />
            <path d="M 90 96 L 62 42 L 42 54" fill="none" stroke="#111" strokeWidth="5" strokeLinecap="round" />
            <path d="M 90 96 L 130 48 L 150 32" fill="none" stroke="#111" strokeWidth="5" strokeLinecap="round" />
            <circle cx="90" cy="144" r="6" fill="#111" />
          </svg>
        </div>
        <span className="mt-6 text-xs tracking-[0.22em] uppercase text-black/60">
          TAP SPACE / SCREEN WHEN RING MEETS CIRCLE
        </span>
      </div>
    </WorldShell>
  );
};

/**
 * #7 Octo-Chess — Floating Chessboard on Rippling Ink Water.
 * Tap squares in Knight L-jumps to reach the glowing crown while dodging the octopus tentacle!
 */
export const OctoChessWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [knight, setKnight] = useState({ r: 4, c: 0 });
  const [tentacles, setTentacles] = useState<string[]>(['2-2', '1-3']);
  const [wins, setWins] = useState(0);
  const goal = { r: 0, c: 4 };

  const isLegalKnight = (r: number, c: number) => {
    const dr = Math.abs(r - knight.r);
    const dc = Math.abs(c - knight.c);
    return (dr === 2 && dc === 1) || (dr === 1 && dc === 2);
  };

  const stepTo = (r: number, c: number) => {
    if (!isLegalKnight(r, c)) return;
    if (tentacles.includes(`${r}-${c}`)) {
      playWrongBuzz();
      setKnight({ r: 4, c: 0 });
      return;
    }
    playWaterRipple();
    if (r === goal.r && c === goal.c) {
      playCorrectRiddle();
      setWins((w) => w + 1);
      setKnight({ r: 4, c: 0 });
      return;
    }
    setKnight({ r, c });
    // Octopus moves 2 guarding tentacles nearby
    const pool: string[] = [];
    for (let i = 0; i < 2; i++) {
      const tr = Math.floor(Math.random() * 4);
      const tc = Math.floor(Math.random() * 5);
      if (!(tr === goal.r && tc === goal.c) && !(tr === r && tc === c)) {
        pool.push(`${tr}-${tc}`);
      }
    }
    setTentacles(pool);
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
          CHECKMATES {wins}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f4f6f7] px-4">
        <div className="mb-3 text-4xl">🐙</div>
        <div className="grid grid-cols-5 gap-1 border-4 border-black bg-black p-1 shadow-xl">
          {Array.from({ length: 25 }, (_, idx) => {
            const r = Math.floor(idx / 5);
            const c = idx % 5;
            const dark = (r + c) % 2 === 1;
            const here = knight.r === r && knight.c === c;
            const isGoal = goal.r === r && goal.c === c;
            const tent = tentacles.includes(`${r}-${c}`);
            const legal = isLegalKnight(r, c);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => stepTo(r, c)}
                className={`w-14 h-14 flex items-center justify-center text-2xl transition-all cursor-pointer ${
                  dark ? 'bg-[#32363d] text-white' : 'bg-[#f4f3ef] text-black'
                } ${legal ? 'ring-2 ring-inset ring-amber-400' : ''}`}
              >
                {here ? '♞' : isGoal ? '♛' : tent ? '🦑' : legal ? '·' : ''}
              </button>
            );
          })}
        </div>
        <span className="mt-4 text-xs uppercase tracking-[0.18em] text-black/60">
          TAP HIGHLIGHTED KNIGHT JUMPS TO REACH ♛
        </span>
      </div>
    </WorldShell>
  );
};

/**
 * #8 sea_horsey_knight — Heavy armor sinks while popping glowing bubbles beneath the seahorse bounces you high!
 */
export const SeaHorseyKnightWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [depth, setDepth] = useState(50);
  const [bubbles, setBubbles] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [popped, setPopped] = useState(0);
  const velRef = useRef(0);
  const depthRef = useRef(50);
  const idRef = useRef(0);

  useEffect(() => {
    const sp = window.setInterval(() => {
      idRef.current += 1;
      setBubbles((prev) => [
        ...prev.slice(-9),
        { id: idRef.current, x: 18 + Math.random() * 64, y: 92 },
      ]);
    }, 650);

    const tk = window.setInterval(() => {
      velRef.current += 0.22; // armor weight gravity
      depthRef.current = Math.max(12, Math.min(86, depthRef.current + velRef.current * 0.16));
      if (depthRef.current >= 86) velRef.current = Math.min(0, velRef.current);
      setDepth(depthRef.current);
      setBubbles((prev) => prev.map((b) => ({ ...b, y: b.y - 1.4 })).filter((b) => b.y > -8));
    }, 35);

    return () => {
      window.clearInterval(sp);
      window.clearInterval(tk);
    };
  }, []);

  const popBubble = (id: number) => {
    playSqueakPop(1.25);
    velRef.current = -10.5;
    setPopped((c) => c + 1);
    setBubbles((prev) => prev.filter((b) => b.id !== id));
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
          BUOYANCY {popped}
        </div>
      }
    >
      <div className="relative w-full h-full bg-gradient-to-b from-[#f8fafc] via-[#d9e4ec] to-[#98aebf] overflow-hidden">
        {/* Armored Seahorse Knight */}
        <div
          className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none transition-[top] duration-75"
          style={{ top: `${depth}%` }}
        >
          <span className="text-4xl">🛡️🐎🌊</span>
        </div>

        {/* Rising Interactive Bubbles */}
        {bubbles.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => popBubble(b.id)}
            className="absolute w-14 h-14 -translate-x-1/2 rounded-full border-2 border-black bg-white/75 text-xs font-bold hover:scale-110 cursor-pointer"
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
          >
            🫧
          </button>
        ))}
      </div>
    </WorldShell>
  );
};

/**
 * #9 dragon_flow — Circular Orbit Uncoiler. Trace full orbits around the dragon's watching eye.
 */
export const DragonFlowWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [orbits, setOrbits] = useState(0);
  const [angleSum, setAngleSum] = useState(0);
  const [eyeAngle, setEyeAngle] = useState(0);
  const prevAng = useRef<number | null>(null);
  const accRef = useRef(0);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const ang = Math.atan2(e.clientY - cy, e.clientX - cx);
    setEyeAngle((ang * 180) / Math.PI);
    if (prevAng.current !== null) {
      let da = ang - prevAng.current;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      accRef.current += Math.abs(da);
      setAngleSum(Math.min(100, Math.round((accRef.current / (Math.PI * 2)) * 100)));
      if (accRef.current >= Math.PI * 2) {
        accRef.current = 0;
        setOrbits((o) => o + 1);
        playChimeSoft(orbits);
      }
    }
    prevAng.current = ang;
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
          COILS {orbits} ({angleSum}%)
        </div>
      }
    >
      <div
        onPointerMove={onMove}
        className="w-full h-full flex flex-col items-center justify-center bg-[#f6f6f4] touch-none"
      >
        <div
          className="relative w-72 h-72 rounded-full border-4 border-dashed border-black flex items-center justify-center transition-transform duration-150"
          style={{ transform: `rotate(${orbits * 45 + angleSum * 3.6}deg)` }}
        >
          <span className="text-7xl">🐉</span>
          <div
            className="absolute -top-4 px-2 py-0.5 bg-black text-white text-[10px] font-bold tracking-widest"
            style={{ transform: `rotate(${-eyeAngle}deg)` }}
          >
            WHISKER ARC
          </div>
        </div>
        <span className="mt-6 text-xs uppercase tracking-[0.2em] text-black/60">
          TRACE CIRCLES AROUND THE COIL TO UNCOIL
        </span>
      </div>
    </WorldShell>
  );
};

/**
 * #10 flowing_surfer — Drag across inked ocean swells to paint fading wind-wake ribbons.
 */
export const FlowingSurferWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ribbons, setRibbons] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let w = (canvas.width = Math.max(1, canvas.clientWidth));
    let h = (canvas.height = Math.max(1, canvas.clientHeight));
    const onResize = () => {
      w = canvas.width = Math.max(1, canvas.clientWidth);
      h = canvas.height = Math.max(1, canvas.clientHeight);
    };
    window.addEventListener('resize', onResize);

    const trail: Array<{ x: number; y: number; a: number }> = [];
    let raf = 0;
    let t = 0;
    let nextTick = 0;

    const addPt = (e: PointerEvent) => {
      trail.push({ x: e.clientX, y: e.clientY, a: 1 });
      if (trail.length > 75) trail.shift();
      const now = performance.now();
      if (now > nextTick) {
        nextTick = now + 220;
        playWaterRipple();
        setRibbons((r) => r + 1);
      }
    };
    canvas.addEventListener('pointermove', addPt);

    const draw = () => {
      t += 0.03;
      ctx.fillStyle = '#fcfbf8';
      ctx.fillRect(0, 0, w, h);

      // Moving black swell ribbons
      ctx.strokeStyle = 'rgba(20,20,24,0.28)';
      ctx.lineWidth = 2;
      for (let row = 0; row < 7; row++) {
        const by = h * (0.25 + row * 0.11);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const y = by + Math.sin(x * 0.012 - t + row) * 26;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Carved user ink ribbon wake
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1];
        const p1 = trail[i];
        p1.a -= 0.014;
        if (p1.a <= 0) continue;
        ctx.strokeStyle = `rgba(0,0,0,${p1.a})`;
        ctx.lineWidth = 3.5 * p1.a + 1;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointermove', addPt);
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
          CARVES {ribbons}
        </div>
      }
    >
      <canvas ref={canvasRef} className="w-full h-full block cursor-pointer touch-none" />
    </WorldShell>
  );
};

/**
 * #11 wave_flow_surfer — Parallel hatch-line barrel perspective!
 * Hold pointer/Space to tuck tight into the closing wave lines; release to burst through the barrel mouth.
 */
export const WaveFlowSurferWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [tuck, setTuck] = useState(0); // 0..100
  const [bursts, setBursts] = useState(0);
  const holdRef = useRef(false);
  const tuckRef = useRef(0);

  useEffect(() => {
    const tk = window.setInterval(() => {
      tuckRef.current = holdRef.current
        ? Math.min(100, tuckRef.current + 3.2)
        : Math.max(0, tuckRef.current - 4.5);
      setTuck(tuckRef.current);
    }, 30);
    return () => window.clearInterval(tk);
  }, []);

  const startHold = () => {
    holdRef.current = true;
  };
  const releaseHold = () => {
    if (holdRef.current && tuckRef.current >= 70) {
      playWaterRipple();
      setBursts((b) => b + 1);
    }
    holdRef.current = false;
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
          BARRELS {bursts}
        </div>
      }
    >
      <div
        onPointerDown={startHold}
        onPointerUp={releaseHold}
        onPointerLeave={releaseHold}
        className="w-full h-full bg-white flex flex-col items-center justify-center cursor-pointer select-none overflow-hidden"
      >
        <svg viewBox="0 0 320 320" className="w-[min(86vw,440px)] h-auto">
          {Array.from({ length: 16 }, (_, i) => {
            const rad = 148 - i * (8 - tuck * 0.04);
            return (
              <circle
                key={i}
                cx={160 + tuck * 0.2}
                cy={160}
                r={Math.max(12, rad)}
                fill="none"
                stroke="#111"
                strokeWidth={1.6}
                strokeDasharray="18 6"
                transform={`rotate(${i * 12 + tuck * 1.4} 160 160)`}
              />
            );
          })}
          <circle cx={160 + tuck * 0.2} cy={160} r={Math.max(12, 46 - tuck * 0.3)} fill="#fff" stroke="#000" strokeWidth="2.5" />
        </svg>
        <span className="mt-4 text-xs uppercase tracking-[0.2em] text-black/65">
          HOLD TO TUCK INTO THE HATCH BARREL · RELEASE AT 70%+
        </span>
      </div>
    </WorldShell>
  );
};

/**
 * #12 tribal_echidna — Walk from tail tip to shoulder: tap each glowing spiral node in sequence to reveal her story!
 */
const ECHIDNA_VERSES = [
  'The first coil stays silent.',
  'Long black ink falls behind the storm.',
  'Monsters keep no mirrors in the cave.',
  'Only footsteps remember which way home lies.',
  'She turns when every swirl is lit.',
];

export const TribalEchidnaWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [litCount, setLitCount] = useState(0);

  const stepNode = (idx: number) => {
    if (idx === litCount) {
      playStarLock(idx);
      setLitCount((c) => c + 1);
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
          COILS {litCount} / {ECHIDNA_VERSES.length}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f9f8f5] px-6">
        <div className="relative w-full max-w-md h-80 flex flex-col justify-between items-center py-4">
          {ECHIDNA_VERSES.map((line, i) => {
            const lit = i < litCount;
            const next = i === litCount;
            const offset = Math.sin(i * 1.4) * 58;
            return (
              <button
                key={i}
                type="button"
                onClick={() => stepNode(i)}
                style={{ transform: `translateX(${offset}px)` }}
                className={`px-4 py-2 border-2 border-black text-xs transition-all cursor-pointer ${
                  lit
                    ? 'bg-black text-white'
                    : next
                    ? 'bg-amber-200 text-black scale-105 font-bold'
                    : 'bg-white text-black/40'
                }`}
              >
                {lit ? line : `SWIRL ${i + 1}`}
              </button>
            );
          })}
        </div>
        {litCount >= ECHIDNA_VERSES.length && (
          <button
            type="button"
            onClick={() => setLitCount(0)}
            className="mt-4 min-h-[44px] px-6 border-2 border-black bg-white text-xs font-bold uppercase tracking-widest cursor-pointer"
          >
            Walk Tail Again
          </button>
        )}
      </div>
    </WorldShell>
  );
};

/**
 * #13 snake_charmer_woman — Gentle slow cursor sway opens hair strands; fast jerks startle the bright eye!
 */
export const SnakeCharmerWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [calmPct, setCalmPct] = useState(0);
  const [startled, setStartled] = useState(false);
  const lastRef = useRef<{ x: number; y: number; t: number } | null>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const now = performance.now();
    if (lastRef.current) {
      const dist = Math.hypot(e.clientX - lastRef.current.x, e.clientY - lastRef.current.y);
      const speed = dist / Math.max(8, now - lastRef.current.t);
      if (speed > 1.45) {
        setStartled(true);
        playWrongBuzz();
        setCalmPct((c) => Math.max(0, c - 12));
        window.setTimeout(() => setStartled(false), 450);
      } else if (dist > 2) {
        setCalmPct((c) => Math.min(100, c + 1.4));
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
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          TRANCE {Math.round(calmPct)}%
        </div>
      }
    >
      <div
        onPointerMove={onMove}
        className={`w-full h-full flex flex-col items-center justify-center transition-colors duration-300 touch-none ${
          startled ? 'bg-red-100' : 'bg-[#f4f3ef]'
        }`}
      >
        <div className="relative w-64 h-64 rounded-full border-4 border-black bg-white flex flex-col items-center justify-center">
          <div className="text-6xl">{startled ? '🐍💢' : '🐍✨'}</div>
          <div className="mt-3 text-xs font-bold uppercase tracking-widest text-black/70">
            {startled ? 'TOO FAST!' : calmPct >= 100 ? 'SERPENT CHARMED' : 'SWAY SLOWLY TO CHARM'}
          </div>
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #14 weeping_woman — Dual Mask Perspective Switcher (Winged Mask vs Horned Mask).
 */
export const WeepingWomanWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [mask, setMask] = useState<'none' | 'winged' | 'horned'>('none');
  const [triedWinged, setTriedWinged] = useState(false);
  const [triedHorned, setTriedHorned] = useState(false);

  const selectMask = (m: 'winged' | 'horned') => {
    setMask(m);
    playChimeSoft(m === 'winged' ? 4 : 1);
    if (m === 'winged') setTriedWinged(true);
    if (m === 'horned') setTriedHorned(true);
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark={mask === 'horned'}
      hud={
        <div
          className="px-3 py-1.5 border border-current/30 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {triedWinged && triedHorned ? 'BOTH FACES SEEN' : 'TRY BOTH MASKS'}
        </div>
      }
    >
      <div
        className={`w-full h-full flex flex-col items-center justify-center px-6 transition-colors duration-500 ${
          mask === 'horned'
            ? 'bg-[#0b0b0f] text-[#eee]'
            : mask === 'winged'
            ? 'bg-[#fdfcf7] text-[#141414]'
            : 'bg-[#d8d8d6] text-[#111]'
        }`}
      >
        <div className="max-w-md text-center mb-8">
          <div className="text-5xl mb-4">
            {mask === 'horned' ? '👹🕊️' : mask === 'winged' ? '🪽🕊️' : '🎭'}
          </div>
          <p className="text-xl italic" style={{ fontFamily: 'var(--font-display)' }}>
            {mask === 'horned'
              ? 'Through the dark horned mask, every shadow keeps a secret.'
              : mask === 'winged'
              ? 'Through the pale winged mask, even sorrow feels weightless.'
              : 'Two masks rest in your hands. Neither is wrong.'}
          </p>
        </div>

        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => selectMask('winged')}
            className="min-h-[46px] px-6 border-2 border-current bg-white text-black text-xs font-bold uppercase tracking-widest cursor-pointer"
          >
            🪽 Pale Winged Mask {triedWinged ? '✓' : ''}
          </button>
          <button
            type="button"
            onClick={() => selectMask('horned')}
            className="min-h-[46px] px-6 border-2 border-current bg-black text-white text-xs font-bold uppercase tracking-widest cursor-pointer"
          >
            👹 Dark Horned Mask {triedHorned ? '✓' : ''}
          </button>
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #15 samurai_wavelord — Hold SHEATHE while wind ribbons roar across screen until everything settles dead silent!
 */
export const SamuraiWavelordWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [sheathe, setSheathe] = useState(0); // 0..100
  const [calmed, setCalmed] = useState(false);
  const holdRef = useRef(false);

  useEffect(() => {
    const tk = window.setInterval(() => {
      if (calmed) return;
      setSheathe((s) => {
        const next = holdRef.current ? Math.min(100, s + 2.4) : Math.max(0, s - 3.5);
        if (next >= 100 && !calmed) {
          setCalmed(true);
          playCorrectRiddle();
        }
        return next;
      });
    }, 35);
    return () => window.clearInterval(tk);
  }, [calmed]);

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {calmed ? 'WIND STILLED' : `SHEATHE ${Math.round(sheathe)}%`}
        </div>
      }
    >
      <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#f6f5f0] overflow-hidden select-none">
        {!calmed &&
          Array.from({ length: 8 }, (_, i) => (
            <div
              key={i}
              className="absolute h-0.5 bg-black/40 animate-pulse"
              style={{
                width: `${90 + i * 24}px`,
                top: `${15 + i * 10}%`,
                left: `${(i * 19 + Math.round(sheathe)) % 80}%`,
              }}
            />
          ))}
        <div className="text-7xl mb-4">⚔️</div>
        <div className="w-64 h-3 border-2 border-black bg-white mb-6">
          <div className="h-full bg-black transition-all duration-75" style={{ width: `${sheathe}%` }} />
        </div>
        {calmed ? (
          <button
            type="button"
            onClick={() => {
              setCalmed(false);
              setSheathe(0);
            }}
            className="min-h-[44px] px-7 bg-black text-white text-xs font-bold uppercase tracking-widest cursor-pointer"
          >
            Draw Again
          </button>
        ) : (
          <button
            type="button"
            onPointerDown={() => (holdRef.current = true)}
            onPointerUp={() => (holdRef.current = false)}
            onPointerLeave={() => (holdRef.current = false)}
            className="min-h-[48px] px-8 border-2 border-black bg-white text-xs font-bold uppercase tracking-[0.2em] cursor-pointer"
          >
            HOLD TO SHEATHE BLADE
          </button>
        )}
      </div>
    </WorldShell>
  );
};

/**
 * #16 meditative_warrior — True Zero-Input Stillness Test: DO NOT MOVE OR CLICK for 8 seconds to clear the clouds.
 */
export const MeditativeWarriorWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [stillSecs, setStillSecs] = useState(0);
  const [disturbed, setDisturbed] = useState(false);

  useEffect(() => {
    const disturb = () => {
      setStillSecs(0);
      setDisturbed(true);
      window.setTimeout(() => setDisturbed(false), 320);
    };
    window.addEventListener('pointermove', disturb);
    window.addEventListener('keydown', disturb);
    const tk = window.setInterval(() => {
      setStillSecs((s) => {
        const next = Math.min(8, s + 0.1);
        if (s < 8 && next >= 8) playCorrectRiddle();
        return next;
      });
    }, 100);
    return () => {
      window.removeEventListener('pointermove', disturb);
      window.removeEventListener('keydown', disturb);
      window.clearInterval(tk);
    };
  }, []);

  const clear = stillSecs >= 8;
  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-bold tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {clear ? 'STILLNESS REACHED' : `STILL ${stillSecs.toFixed(1)}s / 8.0s`}
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f4f4f1] px-6 text-center">
        <div
          className="text-6xl transition-all duration-700 mb-4"
          style={{ filter: `blur(${Math.max(0, 8 - stillSecs)}px)` }}
        >
          🧘🗡️☁️
        </div>
        <div className="text-sm font-bold uppercase tracking-[0.22em] text-black/70">
          {clear
            ? 'THE CLOUDS PART AROUND THE BLADE'
            : disturbed
            ? 'STIRRED! HANDS OFF FOR 8 SECONDS'
            : 'DO NOT TOUCH OR MOVE THE CURSOR'}
        </div>
      </div>
    </WorldShell>
  );
};

/**
 * #17 reaper_flow_state — Turn/Flip the White-on-Black Hourglass to pulse the suspended heart & rewind embers.
 */
export const ReaperFlowStateWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [flipped, setFlipped] = useState(false);
  const [sand, setSand] = useState(80);
  const [turns, setTurns] = useState(0);

  useEffect(() => {
    const tk = window.setInterval(() => {
      setSand((s) => (flipped ? Math.min(100, s + 0.9) : Math.max(0, s - 0.9)));
    }, 50);
    return () => window.clearInterval(tk);
  }, [flipped]);

  const turnGlass = () => {
    setFlipped((f) => !f);
    setTurns((t) => t + 1);
    playBanishZap();
  };

  return (
    <WorldShell
      onLeave={onLeave}
      dark
      hud={
        <div
          className="px-3 py-1.5 border border-white/25 bg-black/70 text-xs tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          TURNS {turns} · {Math.round(sand)}%
        </div>
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#060608] text-white px-6">
        <div
          className="transition-transform duration-700 mb-6 flex flex-col items-center"
          style={{ transform: `rotate(${flipped ? 180 : 0}deg)` }}
        >
          <div className="w-36 h-48 border-2 border-white/80 rounded-3xl flex flex-col items-center justify-between p-4 bg-black">
            <div className="text-xs tracking-widest text-white/60">SAND</div>
            <div className="text-4xl animate-pulse">🤍</div>
            <div className="w-full bg-white/80 transition-all" style={{ height: `${Math.max(8, sand * 0.4)}px` }} />
          </div>
        </div>
        <button
          type="button"
          onClick={turnGlass}
          className="min-h-[46px] px-7 border border-white/60 bg-white/10 text-xs uppercase tracking-[0.22em] hover:bg-white hover:text-black transition-colors cursor-pointer"
        >
          ⏳ TURN HOURGLASS
        </button>
      </div>
    </WorldShell>
  );
};

/**
 * #18 perpetua — Swipe / Click upward to add rotational velocity to Perpetua's calligraphy ribbon spiral.
 */
export const PerpetuaWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [rpm, setRpm] = useState(0);
  const [angle, setAngle] = useState(0);
  const velRef = useRef(1.2);

  useEffect(() => {
    const tk = window.setInterval(() => {
      velRef.current = Math.max(0.8, velRef.current * 0.985);
      setAngle((a) => a + velRef.current * 4);
      setRpm(Math.round(velRef.current * 14));
    }, 30);
    return () => window.clearInterval(tk);
  }, []);

  const spinBoost = () => {
    velRef.current = Math.min(14, velRef.current + 2.2);
    playCollectPearl();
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
          SPIRAL {rpm} RPM
        </div>
      }
    >
      <div
        onClick={spinBoost}
        className="w-full h-full flex flex-col items-center justify-center bg-[#f9f8f4] cursor-pointer select-none"
      >
        <div
          className="relative w-64 h-64 flex items-center justify-center"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <path d="M 100 100 C 140 20, 190 90, 120 140 C 50 180, 10 90, 80 40" fill="none" stroke="#111" strokeWidth="7" strokeLinecap="round" />
            <path d="M 100 100 C 60 180, 10 110, 80 60 C 150 20, 190 110, 120 160" fill="none" stroke="#111" strokeWidth="4" strokeLinecap="round" />
            <circle cx="100" cy="100" r="10" fill="#111" />
          </svg>
        </div>
        <div className="mt-4 text-xs tracking-[0.26em] uppercase text-black/65">
          TAP REPEATEDLY TO SPIN · ELEGANTIA AETERNA
        </div>
      </div>
    </WorldShell>
  );
};
