import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  playCrowdCheer,
  playGuitarChord,
  playMissBuzz,
  playRockDrumBeat,
} from '../worlds/audio';

interface GuitarHeroStageProps {
  onLeave: () => void;
}

interface ChartNote {
  time: number; // seconds from start when note reaches hit line
  lane: number; // 0 = Green, 1 = Red, 2 = Yellow, 3 = Blue
  hit: boolean;
  missed: boolean;
}

interface HitBurst {
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
}

interface CrowdMember {
  xNorm: number; // 0..1 across width
  row: number; // 0 back, 1 front
  scale: number;
  phase: number;
  armsUp: boolean;
  hasPhone: boolean;
  phonePhase: number;
}

const LANE_COLORS = ['#32d768', '#ff4757', '#ffd43b', '#389dff'];
const LANE_GLOW = [
  'rgba(50, 215, 104, 0.72)',
  'rgba(255, 71, 87, 0.72)',
  'rgba(255, 212, 59, 0.72)',
  'rgba(56, 157, 255, 0.72)',
];
const LANE_KEYS = ['A', 'S', 'D', 'F'];
const SONG_DURATION = 56; // ~56s high-energy rock loop
const BPM = 120;
const EIGHTH_SEC = 60 / BPM / 2;
const APPROACH_TIME = 1.65; // seconds note takes to travel top of neck -> hit line

function generateRockChart(): ChartNote[] {
  const notes: ChartNote[] = [];
  // Energetic rock riff progression across 4 lanes
  const motifs = [
    [0, -1, 1, -1, 2, -1, 1, -1],
    [0, -1, 2, -1, 3, -1, 2, -1],
    [0, 1, 2, -1, 3, -1, 2, 1],
    [3, -1, 2, -1, 1, -1, 0, -1],
    [0, 0, 2, -1, 1, 1, 3, -1],
    [0, -1, 1, 2, 3, -1, 2, 0],
  ];
  let t = 2.0;
  let bar = 0;
  while (t < SONG_DURATION - 2.2) {
    const motif = motifs[bar % motifs.length];
    for (let s = 0; s < motif.length; s++) {
      const lane = motif[s];
      if (lane >= 0) {
        notes.push({ time: t, lane, hit: false, missed: false });
      }
      t += EIGHTH_SEC;
    }
    bar += 1;
  }
  return notes;
}

/**
 * 4-LANE GUITAR HERO STAGE (wavelord_guitar_flow)
 * - First-person stage view over your perspective electric guitar neck ("2255")
 * - Solid dark human crowd silhouettes with waving raised hands & phone lights (NO bones!)
 * - 4 lanes: Green (A / ←), Red (S / ↓), Yellow (D / ↑), Blue (F / →) + direct mobile tap
 * - Synthesized rock drum loop & bassline, crowd cheers, sweeping stage spotlights
 */
export const GuitarHeroStage: React.FC<GuitarHeroStageProps> = ({ onLeave }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitLaneRef = useRef<((lane: number) => void) | null>(null);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [rating, setRating] = useState('');
  const [progress, setProgress] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [finished, setFinished] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    setHintVisible(true);
    const t = window.setTimeout(() => setHintVisible(false), 6000);
    return () => window.clearTimeout(t);
  }, [runKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = Math.max(1, window.innerWidth);
    let h = Math.max(1, window.innerHeight);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Populate layered dark human crowd silhouettes with waving hands & phone lights
    const crowd: CrowdMember[] = [];
    for (let row = 0; row < 2; row++) {
      const count = row === 0 ? 22 : 18;
      for (let i = 0; i < count; i++) {
        crowd.push({
          xNorm: (i + 0.5 + (Math.random() - 0.5) * 0.45) / count,
          row,
          scale: (row === 0 ? 0.78 : 1.02) * (0.9 + Math.random() * 0.22),
          phase: Math.random() * Math.PI * 2,
          armsUp: Math.random() > 0.28,
          hasPhone: Math.random() > 0.62,
          phonePhase: Math.random() * Math.PI * 2,
        });
      }
    }

    const chart = generateRockChart();
    const bursts: HitBurst[] = [];
    const laneFlash = [0, 0, 0, 0];
    const stringVib = [0, 0, 0, 0];

    let songTime = 0;
    let beatStep = 0;
    let nextBeatTime = 0.0;
    let pts = 0;
    let curCombo = 0;
    let bestCombo = 0;
    let hits = 0;
    let misses = 0;
    let stageFlash = 0;
    let ratingText = '';
    let ratingTimer = 0;
    let isDone = false;
    let reportTimer = 0;

    // Perspective guitar neck geometry helpers
    const neckGeom = () => {
      const topY = h * 0.41;
      const botY = h * 0.99;
      const hitY = h * 0.84;
      const topW = Math.min(220, w * 0.24);
      const botW = Math.min(540, w * 0.82);
      return { topY, botY, hitY, topW, botW, cx: w / 2 };
    };

    const projectLane = (lane: number, p: number) => {
      const g = neckGeom();
      // Slight perspective acceleration down the neck (0 = far nut, 1 = bottom edge)
      const persp = Math.pow(Math.max(0, p), 1.65);
      const y = g.topY + (g.botY - g.topY) * persp;
      const halfW = (g.topW + (g.botW - g.topW) * persp) / 2;
      const laneT = (lane + 0.5) / 4; // center of lane 0..3
      const x = g.cx - halfW + laneT * (halfW * 2);
      const scale = 0.42 + persp * 0.68;
      return { x, y, halfW, scale };
    };

    const hitLane = (lane: number) => {
      if (isDone) return;
      laneFlash[lane] = 1.0;
      stringVib[lane] = 1.0;

      // Find closest unhit note in this lane within timing window
      let best: ChartNote | null = null;
      let bestErr = Infinity;
      for (const n of chart) {
        if (!n.hit && !n.missed && n.lane === lane) {
          const err = Math.abs(n.time - songTime);
          if (err < bestErr) {
            bestErr = err;
            best = n;
          }
        }
      }

      const g = neckGeom();
      const hitP = Math.pow((g.hitY - g.topY) / (g.botY - g.topY), 1 / 1.65);
      const hp = projectLane(lane, hitP);

      if (best && bestErr <= 0.22) {
        best.hit = true;
        hits += 1;
        curCombo += 1;
        if (curCombo > bestCombo) bestCombo = curCombo;
        const mult = Math.min(4, 1 + Math.floor(curCombo / 8));
        const isPerfect = bestErr <= 0.1;
        pts += (isPerfect ? 100 : 50) * mult;

        stageFlash = isPerfect ? 1.0 : 0.55;
        ratingText = isPerfect ? 'PERFECT!' : 'GOOD';
        ratingTimer = 0.72;
        playGuitarChord(lane, isPerfect);

        if (isPerfect && curCombo > 0 && curCombo % 10 === 0) {
          playCrowdCheer();
        }

        bursts.push({
          x: hp.x,
          y: g.hitY,
          color: LANE_COLORS[lane],
          age: 0,
          maxAge: 0.42,
        });
      } else {
        // Stray pluck resets combo softly
        curCombo = 0;
        ratingText = 'MISS';
        ratingTimer = 0.45;
        playMissBuzz();
      }
      setScore(pts);
      setCombo(curCombo);
      setMaxCombo(bestCombo);
      setRating(ratingText);
      const total = hits + misses;
      if (total > 0) setAccuracy(Math.round((hits / total) * 100));
    };

    hitLaneRef.current = hitLane;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        onLeave();
      } else if (k === 'a' || k === 'arrowleft' || k === '1') {
        hitLane(0);
      } else if (k === 's' || k === 'arrowdown' || k === '2') {
        hitLane(1);
      } else if (k === 'd' || k === 'arrowup' || k === '3') {
        hitLane(2);
      } else if (k === 'f' || k === 'arrowright' || k === '4') {
        hitLane(3);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      // Allow clicking directly on canvas lane column
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const lane = Math.max(0, Math.min(3, Math.floor(nx * 4)));
      hitLane(lane);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);

    const drawStageAndLights = (t: number) => {
      // Deep atmospheric rock club background
      const bg = ctx.createLinearGradient(0, 0, 0, h * 0.56);
      bg.addColorStop(0, '#09070c');
      bg.addColorStop(0.55, '#190f18');
      bg.addColorStop(1, '#261419');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Sweeping overhead volumetric colored spotlights
      const beamColors = [
        'rgba(255, 86, 102, 0.16)',
        'rgba(255, 198, 92, 0.16)',
        'rgba(70, 170, 255, 0.16)',
        'rgba(74, 224, 130, 0.13)',
      ];
      for (let i = 0; i < 4; i++) {
        const bx = w * (0.14 + i * 0.24);
        const sway = Math.sin(t * (1.2 + i * 0.35) + i * 1.7) * (w * 0.12);
        const flashMult = 1 + stageFlash * 1.15;
        ctx.save();
        const beamGrad = ctx.createLinearGradient(bx, 0, bx + sway, h * 0.62);
        beamGrad.addColorStop(0, beamColors[i].replace(/[\d.]+\)$/, `${0.26 * flashMult})`));
        beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(bx - 16, -10);
        ctx.lineTo(bx + 16, -10);
        ctx.lineTo(bx + sway + 135, h * 0.64);
        ctx.lineTo(bx + sway - 135, h * 0.64);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Flanking club speaker amp cabinets (subtle dark rectangles)
      const ampW = Math.min(115, w * 0.12);
      const ampH = h * 0.28;
      for (const side of [0, 1]) {
        const ax = side === 0 ? 18 : w - ampW - 18;
        const ay = h * 0.23;
        ctx.fillStyle = '#0c0a0d';
        ctx.fillRect(ax, ay, ampW, ampH);
        ctx.strokeStyle = 'rgba(255,210,165,0.14)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ax + 6, ay + 6, ampW - 12, ampH - 12);
        // Soft subwoofer pulse rings
        const pulse = 0.8 + Math.abs(Math.sin(t * (Math.PI * 2))) * 0.2;
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.arc(ax + ampW / 2, ay + ampH * 0.35, ampW * 0.28 * pulse, 0, Math.PI * 2);
        ctx.arc(ax + ampW / 2, ay + ampH * 0.72, ampW * 0.28 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Solid dark human crowd silhouettes with waving hands + swaying phone lights! (NO bones!)
      const beatBounce = Math.abs(Math.sin((t / (60 / BPM)) * Math.PI));
      const crowdEnergy = 8 + Math.min(16, curCombo * 0.6) + stageFlash * 10;

      for (const m of crowd) {
        const cx = m.xNorm * w;
        const baseY = m.row === 0 ? h * 0.45 : h * 0.51;
        const bounce = beatBounce * crowdEnergy * (0.65 + 0.35 * Math.sin(m.phase)) * m.scale;
        const y = baseY - bounce;
        const s = m.scale;

        ctx.fillStyle = m.row === 0 ? '#0d090e' : '#050406';

        // Rounded solid torso / shoulders
        ctx.beginPath();
        ctx.ellipse(cx, y + 36 * s, 26 * s, 32 * s, 0, Math.PI, 0, false);
        ctx.lineTo(cx + 28 * s, h * 0.58);
        ctx.lineTo(cx - 28 * s, h * 0.58);
        ctx.closePath();
        ctx.fill();

        // Solid smooth head
        ctx.beginPath();
        ctx.arc(cx, y + 1 * s, 14.5 * s, 0, Math.PI * 2);
        ctx.fill();

        // Raised waving arms (organic rounded dark silhouettes)
        if (m.armsUp) {
          const wave = Math.sin(t * 5.2 + m.phase) * 9 * s;
          ctx.strokeStyle = m.row === 0 ? '#0d090e' : '#050406';
          ctx.lineWidth = 7.5 * s;
          ctx.lineCap = 'round';
          // Left raised arm
          ctx.beginPath();
          ctx.moveTo(cx - 18 * s, y + 20 * s);
          ctx.quadraticCurveTo(cx - 28 * s, y - 4 * s, cx - 22 * s + wave, y - 24 * s);
          ctx.stroke();
          // Right raised arm
          ctx.beginPath();
          ctx.moveTo(cx + 18 * s, y + 20 * s);
          ctx.quadraticCurveTo(cx + 28 * s, y - 4 * s, cx + 22 * s + wave, y - 24 * s);
          ctx.stroke();

          // Warm twinkling phone light held up in the crowd!
          if (m.hasPhone) {
            const px = cx + 22 * s + wave;
            const py = y - 26 * s;
            const twinkle = 0.65 + Math.sin(t * 3.8 + m.phonePhase) * 0.35;
            const pg = ctx.createRadialGradient(px, py, 1, px, py, 16 * s);
            pg.addColorStop(0, `rgba(255, 248, 224, ${0.95 * twinkle})`);
            pg.addColorStop(0.35, `rgba(255, 222, 168, ${0.42 * twinkle})`);
            pg.addColorStop(1, 'rgba(255,222,168,0)');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.arc(px, py, 16 * s, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fffdf4';
            ctx.fillRect(px - 2.2 * s, py - 3.2 * s, 4.4 * s, 6.4 * s);
          }
        }
      }
    };

    const drawGuitarNeck = (t: number) => {
      const g = neckGeom();

      // Subtle rosewood headstock / top rail glow
      const neckGrad = ctx.createLinearGradient(0, g.topY, 0, g.botY);
      neckGrad.addColorStop(0, '#181111');
      neckGrad.addColorStop(0.5, '#241714');
      neckGrad.addColorStop(1, '#120b0b');

      ctx.fillStyle = neckGrad;
      ctx.beginPath();
      ctx.moveTo(g.cx - g.topW / 2, g.topY);
      ctx.lineTo(g.cx + g.topW / 2, g.topY);
      ctx.lineTo(g.cx + g.botW / 2, g.botY);
      ctx.lineTo(g.cx - g.botW / 2, g.botY);
      ctx.closePath();
      ctx.fill();

      // Chrome fretboard edge bindings
      ctx.strokeStyle = 'rgba(255, 232, 198, 0.52)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(g.cx - g.topW / 2, g.topY);
      ctx.lineTo(g.cx - g.botW / 2, g.botY);
      ctx.moveTo(g.cx + g.topW / 2, g.topY);
      ctx.lineTo(g.cx + g.botW / 2, g.botY);
      ctx.stroke();

      // Scrolling horizontal metallic frets synced to song beat
      const fretSpeed = 1 / APPROACH_TIME;
      const fretCount = 10;
      for (let i = 0; i < fretCount; i++) {
        const p = ((t * fretSpeed * 2.2 + i / fretCount) % 1);
        const persp = Math.pow(p, 1.65);
        const fy = g.topY + (g.botY - g.topY) * persp;
        const hw = (g.topW + (g.botW - g.topW) * persp) / 2;
        ctx.strokeStyle = `rgba(215, 200, 185, ${0.15 + persp * 0.25})`;
        ctx.lineWidth = 1 + persp * 1.8;
        ctx.beginPath();
        ctx.moveTo(g.cx - hw, fy);
        ctx.lineTo(g.cx + hw, fy);
        ctx.stroke();
      }

      // Subtle lane dividers + vibrating metallic strings
      for (let lane = 0; lane < 4; lane++) {
        const topEdge = g.cx - g.topW / 2 + ((lane + 0.5) / 4) * g.topW;
        const botEdge = g.cx - g.botW / 2 + ((lane + 0.5) / 4) * g.botW;
        const vib = Math.sin(t * 75) * stringVib[lane] * 5;

        // Soft lane flash glow when tapped/hit
        if (laneFlash[lane] > 0.02) {
          const lxTop = g.cx - g.topW / 2 + (lane / 4) * g.topW;
          const rxTop = g.cx - g.topW / 2 + ((lane + 1) / 4) * g.topW;
          const lxBot = g.cx - g.botW / 2 + (lane / 4) * g.botW;
          const rxBot = g.cx - g.botW / 2 + ((lane + 1) / 4) * g.botW;
          ctx.fillStyle = LANE_GLOW[lane].replace(/[\d.]+\)$/, `${laneFlash[lane] * 0.28})`);
          ctx.beginPath();
          ctx.moveTo(lxTop, g.topY);
          ctx.lineTo(rxTop, g.topY);
          ctx.lineTo(rxBot, g.botY);
          ctx.lineTo(lxBot, g.botY);
          ctx.closePath();
          ctx.fill();
        }

        // String wire
        ctx.strokeStyle = laneFlash[lane] > 0.2 ? '#ffffff' : 'rgba(240, 232, 220, 0.36)';
        ctx.lineWidth = laneFlash[lane] > 0.2 ? 3 : 1.7;
        ctx.beginPath();
        ctx.moveTo(topEdge, g.topY);
        ctx.quadraticCurveTo(
          (topEdge + botEdge) / 2 + vib,
          (g.topY + g.botY) / 2,
          botEdge,
          g.botY
        );
        ctx.stroke();
      }

      // Signature subtle "2255" fret plate stamp near top of neck
      ctx.fillStyle = 'rgba(255, 228, 190, 0.24)';
      ctx.font = 'bold 14px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('2255', g.cx, g.topY - 12);

      // Glowing bottom hit-line bar + 4 receptor rings
      const hitP = Math.pow((g.hitY - g.topY) / (g.botY - g.topY), 1 / 1.65);
      const hitHalfW = (g.topW + (g.botW - g.topW) * Math.pow(hitP, 1.65)) / 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(g.cx - hitHalfW, g.hitY);
      ctx.lineTo(g.cx + hitHalfW, g.hitY);
      ctx.stroke();

      for (let lane = 0; lane < 4; lane++) {
        const rp = projectLane(lane, hitP);
        const rx = 28 * rp.scale + 8;
        const ry = 13 * rp.scale + 4;
        const active = laneFlash[lane];

        ctx.save();
        ctx.fillStyle =
          active > 0.1
            ? LANE_COLORS[lane]
            : 'rgba(18, 14, 18, 0.85)';
        ctx.strokeStyle = LANE_COLORS[lane];
        ctx.lineWidth = 3.2;
        if (active > 0.1) {
          ctx.shadowColor = LANE_COLORS[lane];
          ctx.shadowBlur = 22;
        }
        ctx.beginPath();
        ctx.ellipse(rp.x, g.hitY, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crisp lane key label
        ctx.shadowBlur = 0;
        ctx.fillStyle = active > 0.25 ? '#000000' : 'rgba(255,255,255,0.85)';
        ctx.font = 'bold 13px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(LANE_KEYS[lane], rp.x, g.hitY);
        ctx.restore();
      }
    };

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!isDone) {
        songTime += dt;

        // Play synthesized rock drum loop & bassline in lockstep with note chart
        while (nextBeatTime <= songTime) {
          playRockDrumBeat(beatStep);
          beatStep += 1;
          nextBeatTime += EIGHTH_SEC;
        }

        if (songTime >= SONG_DURATION) {
          isDone = true;
          setProgress(100);
          setFinished(true);
          playCrowdCheer();
        }
      }

      // Decay flashes & string vibrations
      stageFlash = Math.max(0, stageFlash - dt * 3.2);
      if (ratingTimer > 0) ratingTimer = Math.max(0, ratingTimer - dt);
      for (let i = 0; i < 4; i++) {
        laneFlash[i] = Math.max(0, laneFlash[i] - dt * 6.5);
        stringVib[i] = Math.max(0, stringVib[i] - dt * 5.2);
      }

      drawStageAndLights(songTime);
      drawGuitarNeck(songTime);

      // Draw falling glossy gem notes!
      const g = neckGeom();
      const hitP = Math.pow((g.hitY - g.topY) / (g.botY - g.topY), 1 / 1.65);

      for (const n of chart) {
        if (n.hit || n.missed) continue;
        const timeUntil = n.time - songTime;

        if (timeUntil < -0.24) {
          n.missed = true;
          misses += 1;
          curCombo = 0;
          ratingText = 'MISS';
          ratingTimer = 0.45;
          setCombo(0);
          setRating('MISS');
          const total = hits + misses;
          if (total > 0) setAccuracy(Math.round((hits / total) * 100));
          continue;
        }

        if (timeUntil <= APPROACH_TIME) {
          const p = ((APPROACH_TIME - timeUntil) / APPROACH_TIME) * hitP;
          const np = projectLane(n.lane, p);
          const rx = 25 * np.scale + 7;
          const ry = 11 * np.scale + 3;

          ctx.save();
          ctx.shadowColor = LANE_COLORS[n.lane];
          ctx.shadowBlur = 16;

          // Glossy 3D gem puck
          ctx.fillStyle = LANE_COLORS[n.lane];
          ctx.beginPath();
          ctx.ellipse(np.x, np.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // White glossy core reflection
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.beginPath();
          ctx.ellipse(np.x, np.y - ry * 0.22, rx * 0.56, ry * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw crisp hit ring bursts
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.age += dt;
        const p = b.age / b.maxAge;
        if (p >= 1) {
          bursts.splice(i, 1);
        } else {
          ctx.save();
          ctx.strokeStyle = b.color;
          ctx.globalAlpha = 1 - p;
          ctx.lineWidth = 4 * (1 - p);
          ctx.beginPath();
          ctx.ellipse(b.x, b.y, 26 + p * 64, 14 + p * 32, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Crisp floating center-stage hit feedback ("PERFECT!", "GOOD", "MISS")
      if (ratingTimer > 0 && ratingText) {
        ctx.save();
        ctx.font = 'bold 28px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.globalAlpha = Math.min(1, ratingTimer * 2.2);
        ctx.fillStyle =
          ratingText === 'PERFECT!'
            ? '#ffe680'
            : ratingText === 'GOOD'
              ? '#8ef5b0'
              : '#ff8a92';
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 10;
        ctx.fillText(ratingText, w / 2, h * 0.34);
        ctx.restore();
      }

      if (now - reportTimer > 120 && !isDone) {
        reportTimer = now;
        setProgress(Math.min(100, (songTime / SONG_DURATION) * 100));
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', resize);
      hitLaneRef.current = null;
    };
  }, [runKey, onLeave]);

  return (
    <div className="relative w-full h-full bg-[#09070c] text-[#f4f1ec] overflow-hidden select-none touch-none zoom-enter">
      <canvas ref={canvasRef} className="block w-full h-full cursor-pointer" />

      {/* Minimal top HUD + song progress bar (NO bottom quote bar) */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-start justify-between gap-4 px-4 pt-4">
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={onLeave}
            className="pointer-events-auto flex items-center gap-1.5 min-h-[38px] px-3 text-[11px] font-medium tracking-[0.08em] bg-black/55 border border-white/25 text-[#f4f1ec] hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>LEAVE</span>
          </button>

          <span
            className={`text-[11px] tracking-[0.04em] text-white/80 transition-opacity duration-700 ${
              hintVisible ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ textShadow: '0 1px 5px rgba(0,0,0,0.9)' }}
          >
            Keys A / S / D / F (or arrows) · Tap lanes on mobile
          </span>
        </div>

        <div
          className="flex flex-col items-end gap-1.5 text-xs text-white tabular-nums"
          style={{
            fontFamily: 'var(--font-mono)',
            textShadow: '0 1px 6px rgba(0,0,0,0.9)',
          }}
        >
          <div className="text-sm font-medium">{score}</div>
          <div className="w-36 h-1.5 bg-white/15 border border-white/25 overflow-hidden">
            <div
              className="h-full bg-[#ffd43b] transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          {combo > 1 && (
            <div className="text-[#ffd43b]">
              {combo}x combo {combo >= 8 ? `· ${Math.min(4, 1 + Math.floor(combo / 8))}x pts` : ''}
            </div>
          )}
          {rating && !finished && (
            <div className="text-[10px] tracking-[0.12em] uppercase opacity-80">
              {rating}
            </div>
          )}
        </div>
      </header>

      {/* Mobile tap hit buttons at bottom edge aligned cleanly to the 4 lanes */}
      {!finished && (
        <div className="pointer-events-auto absolute bottom-0 left-0 right-0 z-10 grid grid-cols-4 h-20 opacity-0">
          {[0, 1, 2, 3].map((lane) => (
            <button
              key={lane}
              type="button"
              aria-label={`Lane ${LANE_KEYS[lane]}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                hitLaneRef.current?.(lane);
              }}
              className="w-full h-full cursor-pointer"
            />
          ))}
        </div>
      )}

      {/* Clean Song Finish Overlay */}
      {finished && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/72 px-6 text-center">
          <h2
            className="text-3xl sm:text-4xl font-light text-white tracking-[0.04em]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Encore Complete!
          </h2>
          <div
            className="flex items-center gap-6 text-xs text-white/85 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            <span className="text-[#ffd43b]">Score: {score}</span>
            <span>Accuracy: {accuracy}%</span>
            <span>Max Combo: {maxCombo}</span>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <button
              type="button"
              onClick={() => {
                setFinished(false);
                setScore(0);
                setCombo(0);
                setMaxCombo(0);
                setProgress(0);
                setAccuracy(100);
                setRating('');
                setRunKey((k) => k + 1);
              }}
              className="min-h-[42px] px-5 text-xs tracking-[0.14em] uppercase bg-white text-black hover:bg-[#ffd43b] transition-colors cursor-pointer"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={onLeave}
              className="min-h-[42px] px-5 text-xs tracking-[0.14em] uppercase border border-white/50 text-white hover:bg-white hover:text-black transition-colors cursor-pointer"
            >
              LEAVE
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
