import React, { useEffect, useRef, useState } from 'react';
import { playPaperTear, playWhisper } from '../worlds/audio';

interface ReactivePoetryOverlayProps {
  onComplete: () => void;
}

interface Glyph {
  char: string;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  lineIdx: number;
  isFirstLetter: boolean;
  falling: boolean;
  fallDelay: number;
  opacity: number;
}

interface FogPuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

interface BloodSpot {
  x: number;
  y: number;
  targetR: number;
  r: number;
  speed: number;
  lobes: Array<{ ang: number; dist: number; scale: number }>;
}

const STAGE_LINES: Record<number, string[]> = {
  0: [
    'Time folds into itself.',
    'Whispers of forgotten dreams.',
    'The house remembers you.',
    "Don't look behind you.",
  ],
  1: ["No. Don't leave me."],
  2: [
    'Heard you knocking.',
    'Every step brought you near.',
    "Light won't keep it out.",
    "Please don't turn around.",
    'My voice is in the walls.',
    'Every door remembers you.',
  ],
  3: ["You're not going anywhere."],
};

/**
 * Enhanced Interactive Shifting Poetry Note with the 3-Try Exit Refusal Sequence:
 * - Stage 0: Artist's poem, mouse pushes letters away, click scrambles + whispers + flickers
 * - Try 1: Letters fly apart and reformulate into "No. Don't leave me."
 * - Try 2: Trailing letters fall/fade leaving vertical acrostic "HELP ME" + spreading dark red blood spots on paper
 * - Try 3: Letters shake violently, paper tears with sound, text becomes "You're not going anywhere." -> lets you leave
 */
export const ReactivePoetryOverlay: React.FC<ReactivePoetryOverlayProps> = ({
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stage, setStage] = useState(0); // 0 = initial, 1 = try 1, 2 = try 2 (HELP ME), 3 = try 3 (tear)
  const [canFinalExit, setCanFinalExit] = useState(false);

  const stageRef = useRef(0);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });
  const flickerRef = useRef(0);
  const tearRef = useRef(0);
  const shakeRef = useRef(0);
  const stageTimeRef = useRef(0);
  const glyphsRef = useRef<Glyph[]>([]);
  const fogRef = useRef<FogPuff[]>([]);
  const bloodRef = useRef<BloodSpot[]>([]);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  const buildLayoutForStage = (targetStage: number, scatter = false) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const lines = STAGE_LINES[targetStage] || STAGE_LINES[0];
    const fontSize =
      targetStage === 1 || targetStage === 3
        ? Math.max(22, Math.min(44, Math.floor(w / 18)))
        : Math.max(16, Math.min(31, Math.floor(w / 26)));
    const lineGap = targetStage === 2 ? fontSize * 1.68 : fontSize * 1.9;
    ctx.font = `${fontSize}px "Courier New", Courier, monospace`;

    const startY = h / 2 - ((lines.length - 1) * lineGap) / 2;
    const next: Glyph[] = [];

    lines.forEach((line, lineIdx) => {
      const totalW = ctx.measureText(line).width;
      // Align left edge neatly on acrostic stage 2 so H E L P M E reads vertically straight down!
      let cursorX = targetStage === 2 ? w / 2 - Math.min(260, w * 0.34) : w / 2 - totalW / 2;
      const y = startY + lineIdx * lineGap;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        const cw = ctx.measureText(ch).width;
        const hx = cursorX + cw / 2;
        const ang = Math.random() * Math.PI * 2;
        const dist = scatter ? 160 + Math.random() * 280 : 0;
        next.push({
          char: ch,
          homeX: hx,
          homeY: y,
          x: hx + (scatter ? Math.cos(ang) * dist : 0),
          y: y + (scatter ? Math.sin(ang) * dist : 0),
          vx: scatter ? Math.cos(ang) * (140 + Math.random() * 220) : 0,
          vy: scatter ? Math.sin(ang) * (140 + Math.random() * 220) : 0,
          angle: scatter ? (Math.random() - 0.5) * 2.2 : 0,
          vAngle: scatter ? (Math.random() - 0.5) * 6 : 0,
          lineIdx,
          isFirstLetter: i === 0,
          falling: targetStage === 2 && i > 0 && ch !== ' ',
          fallDelay: 0.75 + i * 0.08 + lineIdx * 0.14 + Math.random() * 0.65,
          opacity: 1,
        });
        cursorX += cw;
      }
    });

    glyphsRef.current = next;
    stageTimeRef.current = 0;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctxRef.current = ctx;

    const initFog = (w: number, h: number) => {
      fogRef.current = Array.from({ length: 16 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 140 + Math.random() * 210,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 6,
        alpha: 0.032 + Math.random() * 0.04,
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildLayoutForStage(stageRef.current, false);
      if (fogRef.current.length === 0) initFog(w, h);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      stageTimeRef.current += dt;
      const w = window.innerWidth;
      const h = window.innerHeight;

      flickerRef.current = Math.max(0, flickerRef.current - dt * 2.1);
      shakeRef.current = Math.max(0, shakeRef.current - dt * 0.8);
      if (stageRef.current === 3) {
        tearRef.current = Math.min(1, tearRef.current + dt * 2.8);
      }

      // Dark #121212 base with eerie flicker pulse
      const flickWave =
        flickerRef.current > 0
          ? Math.sin(now * 0.09) * flickerRef.current * 0.42
          : 0;
      const bgLum = Math.max(6, Math.min(145, Math.round(18 + flickWave * 165)));
      ctx.fillStyle = `rgb(${bgLum}, ${bgLum}, ${bgLum + 1})`;
      ctx.fillRect(0, 0, w, h);

      // Slow drifting fog behind the text
      for (const p of fogRef.current) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < -p.r) p.x = w + p.r;
        if (p.x > w + p.r) p.x = -p.r;
        if (p.y < -p.r) p.y = h + p.r;
        if (p.y > h + p.r) p.y = -p.r;

        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(210, 214, 224, ${p.alpha})`);
        g.addColorStop(1, 'rgba(18, 18, 18, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dark red blood spots slowly spreading on paper during Try 2 & Try 3 (atmospheric, not gore)
      for (const spot of bloodRef.current) {
        spot.r = Math.min(spot.targetR, spot.r + spot.speed * dt);
        ctx.save();
        const grad = ctx.createRadialGradient(spot.x, spot.y, spot.r * 0.1, spot.x, spot.y, spot.r);
        grad.addColorStop(0, 'rgba(84, 10, 14, 0.78)');
        grad.addColorStop(0.55, 'rgba(62, 7, 10, 0.56)');
        grad.addColorStop(1, 'rgba(42, 4, 6, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
        ctx.fill();
        for (const l of spot.lobes) {
          ctx.beginPath();
          ctx.arc(
            spot.x + Math.cos(l.ang) * spot.r * l.dist,
            spot.y + Math.sin(l.ang) * spot.r * l.dist,
            spot.r * l.scale,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.restore();
      }

      // Soft dark vignette
      const vig = ctx.createRadialGradient(
        w / 2,
        h / 2,
        Math.min(w, h) * 0.18,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.72
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.78)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Subtle jagged paper tear crack down the sheet on Try 3!
      if (tearRef.current > 0.01) {
        const len = tearRef.current * h;
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.96)';
        ctx.lineWidth = 7 + tearRef.current * 14;
        ctx.beginPath();
        ctx.moveTo(w * 0.52, -10);
        for (let y = 0; y <= len; y += 28) {
          const jag = Math.sin(y * 0.09) * 18 + Math.cos(y * 0.21) * 9;
          ctx.lineTo(w * 0.52 + jag, y);
        }
        ctx.stroke();

        ctx.strokeStyle = 'rgba(235, 225, 210, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Draw Courier poem glyphs with push/spring physics, tremble, glow & acrostic fall
      const s = stageRef.current;
      const fontSize =
        s === 1 || s === 3
          ? Math.max(22, Math.min(44, Math.floor(w / 18)))
          : Math.max(16, Math.min(31, Math.floor(w / 26)));
      ctx.font = `${fontSize}px "Courier New", Courier, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const repulseRadius = 115;

      for (const gl of glyphsRef.current) {
        if (gl.char === ' ') continue;

        const isFallingNow = gl.falling && stageTimeRef.current > gl.fallDelay;

        if (isFallingNow) {
          gl.vy += 180 * dt;
          gl.vx += (Math.random() - 0.5) * 40 * dt;
          gl.vAngle += (gl.x > w / 2 ? 0.8 : -0.8) * dt;
          gl.x += gl.vx * dt;
          gl.y += gl.vy * dt;
          gl.angle += gl.vAngle * dt;
          gl.opacity = Math.max(0, gl.opacity - dt * 0.52);
        } else {
          const dxp = gl.x - px;
          const dyp = gl.y - py;
          const distP = Math.hypot(dxp, dyp);
          let nearShake = 0;

          if (pointerRef.current.active && distP < repulseRadius && distP > 0.01) {
            const strength = 1 - distP / repulseRadius;
            gl.vx += (dxp / distP) * strength * 1350 * dt;
            gl.vy += (dyp / distP) * strength * 1350 * dt;
            gl.vAngle += (dxp > 0 ? 1 : -1) * strength * 3.8 * dt;
            nearShake = strength * 2.5;
          }

          const homeDx = gl.homeX - gl.x;
          const homeDy = gl.homeY - gl.y;
          const distHome = Math.hypot(homeDx, homeDy);

          gl.vx += homeDx * 16.5 * dt;
          gl.vy += homeDy * 16.5 * dt;
          gl.vAngle += -gl.angle * 15.0 * dt;

          const damp = Math.pow(0.085, dt);
          gl.vx *= damp;
          gl.vy *= damp;
          gl.vAngle *= damp;

          gl.x += gl.vx * dt;
          gl.y += gl.vy * dt;
          gl.angle += gl.vAngle * dt;

          const tremor = nearShake + flickerRef.current * 4 + (s === 3 ? 3.2 + shakeRef.current * 3 : 0);
          const jx = (Math.random() - 0.5) * tremor;
          const jy = (Math.random() - 0.5) * tremor;
          const glowAmt = Math.min(1, distHome / 36 + nearShake * 0.28);
          const acrosticHighlight = s === 2 && gl.isFirstLetter;

          ctx.save();
          ctx.translate(gl.x + jx, gl.y + jy);
          ctx.rotate(gl.angle);

          if (glowAmt > 0.06 || acrosticHighlight || s === 3) {
            ctx.shadowColor = acrosticHighlight
              ? 'rgba(255, 195, 195, 0.92)'
              : s === 3
                ? 'rgba(255, 225, 225, 0.78)'
                : `rgba(245, 248, 255, ${glowAmt * 0.9})`;
            ctx.shadowBlur = acrosticHighlight ? 18 : 10 + glowAmt * 18;
          }

          if (acrosticHighlight) {
            ctx.fillStyle = `rgba(255, 232, 232, ${gl.opacity})`;
          } else {
            const bright = Math.round(212 + glowAmt * 43);
            ctx.fillStyle = `rgba(${bright}, ${bright}, ${Math.min(255, bright + 4)}, ${gl.opacity * 0.9})`;
          }
          ctx.fillText(gl.char, 0, 0);
          ctx.restore();
          continue;
        }

        if (gl.opacity > 0.02) {
          ctx.save();
          ctx.translate(gl.x, gl.y);
          ctx.rotate(gl.angle);
          ctx.fillStyle = `rgba(185, 185, 190, ${gl.opacity * 0.75})`;
          ctx.fillText(gl.char, 0, 0);
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const triggerScramble = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (const gl of glyphsRef.current) {
      if (gl.falling && stageTimeRef.current > gl.fallDelay) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = 220 + Math.random() * 480;
      gl.vx += Math.cos(ang) * spd + (Math.random() - 0.5) * (w * 0.16);
      gl.vy += Math.sin(ang) * spd + (Math.random() - 0.5) * (h * 0.14);
      gl.vAngle += (Math.random() - 0.5) * 14;
    }
    flickerRef.current = 1.0;
    playWhisper();
  };

  const spawnBloodSpots = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const spots: BloodSpot[] = [];
    const positions = [
      [w * 0.22, h * 0.28, 72],
      [w * 0.76, h * 0.68, 92],
      [w * 0.28, h * 0.74, 58],
      [w * 0.72, h * 0.25, 48],
    ];
    for (const [x, y, targetR] of positions) {
      spots.push({
        x,
        y,
        targetR,
        r: 4,
        speed: 14 + Math.random() * 10,
        lobes: Array.from({ length: 4 }, (_, i) => ({
          ang: i * 1.6 + Math.random() * 0.8,
          dist: 0.45 + Math.random() * 0.35,
          scale: 0.38 + Math.random() * 0.28,
        })),
      });
    }
    bloodRef.current = spots;
  };

  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  const handleExitAttempt = (e: React.MouseEvent) => {
    e.stopPropagation();
    const cur = stageRef.current;

    if (cur === 0) {
      // Try 1: Letter spreads apart and reformulates into "No. Don't leave me."
      stageRef.current = 1;
      setStage(1);
      flickerRef.current = 1.0;
      playWhisper();
      buildLayoutForStage(1, true);
    } else if (cur === 1) {
      // Try 2: Letters fade/fall leaving acrostic "HELP ME" + spreading dark red blood on paper
      stageRef.current = 2;
      setStage(2);
      flickerRef.current = 0.9;
      playWhisper();
      spawnBloodSpots();
      buildLayoutForStage(2, false);
    } else if (cur === 2) {
      // Try 3: Letters shake, paper tears, whisper -> "You're not going anywhere." -> then door opens
      stageRef.current = 3;
      setStage(3);
      flickerRef.current = 1.0;
      shakeRef.current = 1.0;
      playPaperTear();
      playWhisper();
      buildLayoutForStage(3, true);
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = window.setTimeout(() => {
        setCanFinalExit(true);
      }, 1500);
    } else if (canFinalExit) {
      onComplete();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#121212] select-none touch-none overflow-hidden"
      onPointerMove={(e) => {
        pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
      }}
      onPointerDown={(e) => {
        pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
        triggerScramble();
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      style={{ fontFamily: '"Courier New", Courier, monospace' }}
    >
      <canvas ref={canvasRef} className="block w-full h-full cursor-pointer" />

      {/* Minimal top status & hint */}
      <div className="pointer-events-none fixed top-5 left-0 right-0 flex flex-col items-center gap-1 px-6 text-center">
        <span className="text-xs tracking-[0.2em] uppercase text-[#d8dce4]/65">
          {stage === 0 ? 'READING...' : stage === 2 ? 'HELP ME' : ''}
        </span>
        <span className="text-[11px] tracking-[0.1em] text-[#c8ccd4]/42">
          Move to push letters · Click to scramble
        </span>
      </div>

      {/* EXIT / LEAVE button — triggers the 3-stage refusal before releasing you */}
      {(stage < 3 || canFinalExit) && (
        <div className="fixed bottom-12 left-0 right-0 flex justify-center">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleExitAttempt}
            className="min-h-[44px] px-7 text-xs tracking-[0.22em] uppercase border border-white/45 bg-black/75 text-[#f4f1ec] hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            {canFinalExit ? 'EXIT HOUSE' : 'LEAVE'}
          </button>
        </div>
      )}
    </div>
  );
};
