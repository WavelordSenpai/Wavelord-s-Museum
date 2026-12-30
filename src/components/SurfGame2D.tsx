import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  playCollectPearl,
  playSurfFinish,
  playSurfWhoosh,
  playWipeoutHit,
} from '../worlds/audio';

interface SurfGame2DProps {
  onLeave: () => void;
}

interface Collectible {
  x: number;
  v: number; // 0 = top near lip, 1 = bottom trough on wave face
  kind: 'pearl' | 'shell' | 'star';
  collected: boolean;
  bob: number;
}

interface Hazard {
  x: number;
  v: number;
  radius: number;
  hit: boolean;
}

interface SprayParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const GOAL_DISTANCE = 500;

/**
 * HIGH-QUALITY 2D SIDE-VIEW SURF GAME (wave_surfer)
 * - Iconic big curling barrel wave on the left with layered parallax ocean & sunset sky
 * - Smooth organic HD vector surfer riding strictly ON the wave face (never falls under water)
 * - Drag/swipe up-down (or W/S / Arrow keys) to carve along the wave face
 * - Collect shells, pearls, and stars (+10 each); dodge rocks to keep speed
 * - Reach 500m to finish with "You rode the wave!" + final score
 */
export const SurfGame2D: React.FC<SurfGame2DProps> = ({ onLeave }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [distance, setDistance] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    setHintVisible(true);
    const t = window.setTimeout(() => setHintVisible(false), 5500);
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

    // Game state
    let distM = 0;
    let pts = 0;
    let isDone = false;
    let surferV = 0.56; // normalized vertical position on wave face (0.18 top lip .. 0.88 trough)
    let targetV = 0.56;
    let prevV = 0.56;
    let speed = 22; // m/s scaled visually
    let slowTimer = 0;
    let shakeTimer = 0;
    let scrollX = 0;
    let spawnCollectTimer = 0.5;
    let spawnRockTimer = 1.6;
    let reportTimer = 0;
    let lastTrail = 0;
    let elapsed = 0;

    const collectibles: Collectible[] = [];
    const hazards: Hazard[] = [];
    const particles: SprayParticle[] = [];
    const keys = new Set<string>();
    let dragging = false;
    let lastPointerY = 0;

    const waveTopY = () => h * 0.29;
    const waveBotY = () => h * 0.86;
    // Surfer rides cleanly along the curved sunlit face of the wave
    const surferScreenPos = (v: number) => {
      const top = waveTopY();
      const bot = waveBotY();
      const y = top + (bot - top) * v;
      // Subtle concave pocket curve hugging the barrel on the left
      const curveX = Math.pow(1 - v, 1.8) * Math.min(72, w * 0.08);
      const x = Math.max(130, w * 0.34) - curveX * 0.25 + (v - 0.5) * 42;
      return { x, y };
    };

    // Wave-face Y helper so collectibles & rocks ride right on the same plane
    const faceY = (v: number, xOffset = 0, t = elapsed) => {
      const base = waveTopY() + (waveBotY() - waveTopY()) * v;
      return base + Math.sin(t * 2.8 + xOffset * 0.012 + v * 3) * 6;
    };

    const spawnBurst = (x: number, y: number, color: string, count = 14) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 140;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd - 60,
          vy: Math.sin(ang) * spd - 40,
          size: 2 + Math.random() * 3.8,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color,
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastPointerY = e.clientY;
      const vNorm = (e.clientY - waveTopY()) / (waveBotY() - waveTopY());
      targetV = Math.max(0.18, Math.min(0.88, vNorm));
      playSurfWhoosh(0.45);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dy = e.clientY - lastPointerY;
      lastPointerY = e.clientY;
      targetV = Math.max(0.18, Math.min(0.88, targetV + dy / (waveBotY() - waveTopY())));
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keys.add(k);
      if (k === 'escape') onLeave();
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const drawSurferSprite = (
      x: number,
      y: number,
      tilt: number,
      t: number,
      hitFlash: boolean
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);

      // Soft contact foam shadow right under the surfboard
      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.ellipse(-8, 12, 42, 7, 0.04, 0, Math.PI * 2);
      ctx.fill();

      // Sleek curved surfboard (nose pointing right into the open wave face!)
      ctx.save();
      ctx.fillStyle = hitFlash ? '#ffcfbd' : '#f7f4ee';
      ctx.strokeStyle = '#1b3644';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-42, 4);
      ctx.quadraticCurveTo(-20, -5, 16, -2);
      ctx.quadraticCurveTo(42, 0, 50, -5); // upward curved nose rocker
      ctx.quadraticCurveTo(38, 10, 6, 11);
      ctx.quadraticCurveTo(-26, 12, -42, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Classic dark racing stripe + small tail fin
      ctx.fillStyle = '#0e4c63';
      ctx.beginPath();
      ctx.moveTo(-30, 5);
      ctx.quadraticCurveTo(4, 2, 44, -2);
      ctx.quadraticCurveTo(10, 6, -30, 7);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-28, 10);
      ctx.lineTo(-37, 21);
      ctx.lineTo(-20, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Surfer body — smooth athletic silhouette (clean back, NO cape/scarf/tail)
      const crouch = Math.sin(t * 5.2) * 1.5;

      // Back & front bent legs planted solidly on board
      ctx.strokeStyle = '#162833';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Back leg
      ctx.beginPath();
      ctx.moveTo(-6, -24 + crouch);
      ctx.lineTo(-14, -10 + crouch * 0.5);
      ctx.lineTo(-18, 2);
      ctx.stroke();

      // Front leg
      ctx.beginPath();
      ctx.moveTo(2, -24 + crouch);
      ctx.lineTo(14, -12 + crouch * 0.5);
      ctx.lineTo(11, 2);
      ctx.stroke();

      // Torso leaning fluidly forward
      ctx.strokeStyle = '#1c3e52';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(-2, -25 + crouch);
      ctx.quadraticCurveTo(2, -36 + crouch, 6, -46 + crouch);
      ctx.stroke();

      // Bright coastal rashguard highlight stripe
      ctx.strokeStyle = '#f2efe9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(2, -32 + crouch);
      ctx.lineTo(8, -42 + crouch);
      ctx.stroke();

      // Outstretched balance arms
      ctx.strokeStyle = '#d9a684';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(5, -42 + crouch);
      ctx.quadraticCurveTo(-10, -41 + crouch, -23, -34 + Math.sin(t * 4) * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(7, -42 + crouch);
      ctx.quadraticCurveTo(22, -45 + crouch, 33, -40 - Math.sin(t * 4) * 2);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#d9a684';
      ctx.beginPath();
      ctx.arc(8, -55 + crouch, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Flowing windswept hair
      ctx.fillStyle = '#1b1615';
      ctx.beginPath();
      ctx.arc(6, -57 + crouch, 8.5, Math.PI * 0.85, Math.PI * 2.05);
      ctx.quadraticCurveTo(-2, -55 + crouch, -9, -50 + crouch);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    const drawParallaxBackground = (t: number) => {
      // Rich sunlit ocean-sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
      sky.addColorStop(0, '#0f3048');
      sky.addColorStop(0.45, '#2b7391');
      sky.addColorStop(0.8, '#e8b684');
      sky.addColorStop(1, '#f7dec0');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Glowing coastal sun & warm halo
      const sunX = w * 0.74;
      const sunY = h * 0.23;
      const sunHalo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 190);
      sunHalo.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
      sunHalo.addColorStop(0.28, 'rgba(255, 214, 152, 0.45)');
      sunHalo.addColorStop(1, 'rgba(255, 214, 152, 0)');
      ctx.fillStyle = sunHalo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9ea';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
      ctx.fill();

      // Parallax drifting soft clouds
      ctx.fillStyle = 'rgba(255, 246, 232, 0.42)';
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 290 - scrollX * 0.08) % (w + 300) + (w + 300)) % (w + 300) - 150;
        const cy = h * 0.1 + (i % 3) * 34;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 58 + (i % 2) * 24, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 32, cy - 8, 36, 13, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soaring distant sea gulls
      ctx.strokeStyle = 'rgba(26, 42, 54, 0.55)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const gx = ((i * 340 + 180 - scrollX * 0.15) % (w + 200) + (w + 200)) % (w + 200) - 80;
        const gy = h * 0.14 + Math.sin(t * 2 + i * 2) * 8 + i * 18;
        const wing = Math.sin(t * 6 + i * 1.8) * 5;
        ctx.beginPath();
        ctx.moveTo(gx - 10, gy + wing);
        ctx.quadraticCurveTo(gx - 4, gy - 4, gx, gy);
        ctx.quadraticCurveTo(gx + 4, gy - 4, gx + 10, gy + wing);
        ctx.stroke();
      }

      // Distant parallax headland silhouettes
      ctx.fillStyle = 'rgba(27, 68, 86, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.42);
      for (let x = 0; x <= w + 60; x += 60) {
        const worldX = x + scrollX * 0.12;
        const hy = h * 0.34 + Math.sin(worldX * 0.004) * 22 + Math.cos(worldX * 0.009) * 10;
        ctx.lineTo(x, hy);
      }
      ctx.lineTo(w, h * 0.55);
      ctx.lineTo(0, h * 0.55);
      ctx.closePath();
      ctx.fill();

      // Distant horizon sea band
      const horizonGrad = ctx.createLinearGradient(0, h * 0.34, 0, h * 0.55);
      horizonGrad.addColorStop(0, '#1e627e');
      horizonGrad.addColorStop(1, '#11435a');
      ctx.fillStyle = horizonGrad;
      ctx.fillRect(0, h * 0.34, w, h * 0.28);

      // Sun shimmer streaks on distant water
      ctx.fillStyle = 'rgba(255, 232, 185, 0.28)';
      for (let i = 0; i < 8; i++) {
        const sy = h * 0.35 + i * 6;
        const sw = 48 + i * 12 + Math.sin(t * 3 + i) * 14;
        ctx.fillRect(sunX - sw / 2, sy, sw, 2.5);
      }
    };

    const drawBigCurlingWave = (t: number) => {
      const top = waveTopY();
      const bot = waveBotY();
      const curlSpan = Math.min(w * 0.64, 580);

      // BACK WALL of the curling barrel curving UP behind & OVER the surfer
      const backWallGrad = ctx.createLinearGradient(0, top - 95, 0, h);
      backWallGrad.addColorStop(0, '#093446');
      backWallGrad.addColorStop(0.24, '#156d84');
      backWallGrad.addColorStop(0.55, '#1d8fa3');
      backWallGrad.addColorStop(0.84, '#0c4f68');
      backWallGrad.addColorStop(1, '#062636');

      ctx.fillStyle = backWallGrad;
      ctx.beginPath();
      ctx.moveTo(0, top - 95);
      // Towering barrel crest arcing RIGHT OVER the surfer's position, sloping gently down toward open sea on right
      ctx.bezierCurveTo(
        curlSpan * 0.42,
        top - 108 + Math.sin(t * 2.9) * 7,
        curlSpan * 0.85,
        top - 64 + Math.cos(t * 2.4) * 6,
        w + 40,
        top + 102
      );
      ctx.lineTo(w + 40, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Concave hollow sunlit wave face rising UNDER & BEHIND the surfer
      const pocketGrad = ctx.createLinearGradient(0, top - 30, curlSpan * 0.9, bot);
      pocketGrad.addColorStop(0, 'rgba(7, 44, 60, 0.72)');
      pocketGrad.addColorStop(0.38, 'rgba(38, 160, 178, 0.58)');
      pocketGrad.addColorStop(0.75, 'rgba(118, 218, 224, 0.34)');
      pocketGrad.addColorStop(1, 'rgba(16, 98, 122, 0.0)');
      ctx.fillStyle = pocketGrad;
      ctx.beginPath();
      ctx.moveTo(0, top - 52);
      ctx.bezierCurveTo(
        curlSpan * 0.36,
        top - 56,
        curlSpan * 0.62,
        top + 18,
        curlSpan * 0.98,
        bot + 20
      );
      ctx.lineTo(0, bot + 24);
      ctx.closePath();
      ctx.fill();

      // Curved barrel contour ribs sweeping around behind & under the surfer (real tube depth)
      ctx.strokeStyle = 'rgba(215, 250, 255, 0.22)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        const k = i / 5;
        ctx.beginPath();
        ctx.moveTo(0, top - 72 + k * (bot - top) * 0.55);
        ctx.bezierCurveTo(
          curlSpan * (0.28 + k * 0.14),
          top - 64 + k * (bot - top) * 0.52 + Math.sin(t * 2.7 + i) * 5,
          curlSpan * (0.62 + k * 0.12),
          top + k * (bot - top) * 0.72,
          w + 30,
          top + 115 + k * (bot - top) * 0.74
        );
        ctx.stroke();
      }

      // Diagonal rushing water speed lines sweeping underneath the board
      ctx.strokeStyle = 'rgba(235, 253, 255, 0.18)';
      ctx.lineWidth = 1.8;
      for (let row = 0; row < 5; row++) {
        const v = 0.42 + row * 0.12;
        ctx.beginPath();
        for (let x = 0; x <= w + 36; x += 36) {
          const slope = (x / w) * 68;
          const y = faceY(v, x + scrollX * (0.6 + v * 0.3), t) + slope;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Thick curling white BARREL LIP pitching forward ABOVE and OVER the surfer
      ctx.strokeStyle = 'rgba(248, 253, 255, 0.94)';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, top - 90);
      ctx.bezierCurveTo(
        curlSpan * 0.38,
        top - 102 + Math.sin(t * 3.1) * 6,
        curlSpan * 0.64,
        top - 58,
        curlSpan * 0.58,
        top + 16
      );
      ctx.stroke();

      // Secondary wispy breaking crest spray trailing off the overhead lip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      for (let i = 0; i < 12; i++) {
        const fx = curlSpan * 0.04 + i * (curlSpan * 0.048) + Math.sin(t * 4.8 + i) * 5;
        const fy =
          top -
          88 +
          Math.pow(i / 11, 2.2) * 102 +
          Math.cos(t * 4 + i) * 4;
        ctx.beginPath();
        ctx.arc(fx, fy, 11 + (i % 3) * 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft whitewater churn beneath the left barrel mouth
      ctx.fillStyle = 'rgba(245, 252, 255, 0.65)';
      for (let i = 0; i < 8; i++) {
        const fx = i * (curlSpan * 0.065) + Math.sin(t * 5.2 + i) * 6;
        const fy = top + 58 + (i % 3) * 18;
        ctx.beginPath();
        ctx.arc(fx, fy, 15 + (i % 3) * 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft bottom foreground seafoam ribbon
      ctx.fillStyle = 'rgba(240, 250, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.88);
      for (let x = 0; x <= w + 40; x += 36) {
        const y = h * 0.89 + Math.sin(t * 3.5 + (x + scrollX) * 0.015) * 9;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    };

    const drawCollectible = (c: Collectible, t: number) => {
      const y = faceY(c.v, c.x, t) + Math.sin(t * 4 + c.bob) * 5;
      ctx.save();
      ctx.translate(c.x, y);

      // Soft outer halo so pickups pop clearly against teal water
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      glow.addColorStop(0, c.kind === 'star' ? 'rgba(255,232,140,0.65)' : 'rgba(255,255,255,0.6)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      if (c.kind === 'pearl') {
        const pg = ctx.createRadialGradient(-4, -4, 1, 0, 0, 12);
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(0.6, '#f4e6ef');
        pg.addColorStop(1, '#c8b8d4');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
      } else if (c.kind === 'star') {
        ctx.rotate(t * 1.4 + c.bob);
        ctx.fillStyle = '#ffe06b';
        ctx.strokeStyle = '#d98f2b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 14 : 6.5;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Scallop seashell
        ctx.fillStyle = '#f8d8c4';
        ctx.strokeStyle = '#c47b62';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 2, 12, Math.PI, 0);
        ctx.lineTo(0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawRockHazard = (hz: Hazard, t: number) => {
      const y = faceY(hz.v, hz.x, t);
      ctx.save();
      ctx.translate(hz.x, y);

      // White foam churning around rock base
      ctx.fillStyle = 'rgba(240, 250, 255, 0.52)';
      ctx.beginPath();
      ctx.ellipse(2, hz.radius * 0.45, hz.radius * 1.32, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Smooth jagged dark coastal reef rock
      ctx.fillStyle = '#1b242c';
      ctx.strokeStyle = '#435866';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-hz.radius * 1.05, hz.radius * 0.4);
      ctx.lineTo(-hz.radius * 0.55, -hz.radius * 0.72);
      ctx.lineTo(hz.radius * 0.08, -hz.radius * 0.95);
      ctx.lineTo(hz.radius * 0.72, -hz.radius * 0.48);
      ctx.lineTo(hz.radius * 1.08, hz.radius * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      // Keyboard carve support
      if (keys.has('w') || keys.has('arrowup')) targetV = Math.max(0.18, targetV - dt * 1.15);
      if (keys.has('s') || keys.has('arrowdown')) targetV = Math.min(0.88, targetV + dt * 1.15);

      if (!isDone) {
        if (slowTimer > 0) {
          slowTimer = Math.max(0, slowTimer - dt);
          speed = 11.5;
        } else {
          // Slight speed bonus near the pocket lip
          const pocketBonus = (1 - surferV) * 5.5;
          speed += (21 + pocketBonus - speed) * Math.min(1, dt * 3.5);
        }

        distM = Math.min(GOAL_DISTANCE, distM + speed * dt * 0.85);
        scrollX += speed * dt * 15;

        if (distM >= GOAL_DISTANCE) {
          isDone = true;
          setDistance(GOAL_DISTANCE);
          setScore(pts);
          setFinished(true);
          playSurfFinish();
        }
      } else {
        scrollX += 65 * dt;
      }

      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

      prevV = surferV;
      surferV += (targetV - surferV) * Math.min(1, dt * 10);
      const vVel = (surferV - prevV) / Math.max(0.008, dt);
      const sPos = surferScreenPos(surferV);
      const tilt = Math.max(-0.42, Math.min(0.36, vVel * 0.34));

      // Spawn collectibles & rocks smoothly on the wave face
      if (!isDone) {
        spawnCollectTimer -= dt;
        if (spawnCollectTimer <= 0) {
          spawnCollectTimer = 0.85 + Math.random() * 0.6;
          const kinds: Array<'pearl' | 'shell' | 'star'> = ['pearl', 'shell', 'star'];
          collectibles.push({
            x: w + 48,
            v: 0.24 + Math.random() * 0.56,
            kind: kinds[Math.floor(Math.random() * kinds.length)],
            collected: false,
            bob: Math.random() * Math.PI * 2,
          });
        }

        spawnRockTimer -= dt;
        if (spawnRockTimer <= 0) {
          spawnRockTimer = 1.65 + Math.random() * 1.15;
          hazards.push({
            x: w + 64,
            v: 0.28 + Math.random() * 0.54,
            radius: 19 + Math.random() * 8,
            hit: false,
          });
        }
      }

      // Move collectibles + detect pickup
      const worldMove = speed * dt * 16;
      for (let i = collectibles.length - 1; i >= 0; i--) {
        const c = collectibles[i];
        c.x -= worldMove;
        const cy = faceY(c.v, c.x, elapsed);
        if (!c.collected && !isDone && Math.hypot(c.x - sPos.x, cy - (sPos.y - 16)) < 48) {
          c.collected = true;
          pts += 10;
          playCollectPearl();
          spawnBurst(c.x, cy, c.kind === 'star' ? '#ffe06b' : '#ffffff', 16);
        }
        if (c.collected || c.x < -80) collectibles.splice(i, 1);
      }

      // Move rocks + detect wipeout graze
      for (let i = hazards.length - 1; i >= 0; i--) {
        const hz = hazards[i];
        hz.x -= worldMove;
        const hy = faceY(hz.v, hz.x, elapsed);
        if (!hz.hit && !isDone && Math.hypot(hz.x - sPos.x, hy - sPos.y) < hz.radius + 24) {
          hz.hit = true;
          slowTimer = 1.35;
          shakeTimer = 0.28;
          playWipeoutHit();
          spawnBurst(sPos.x, sPos.y, '#e8f7ff', 22);
        }
        if (hz.x < -100) hazards.splice(i, 1);
      }

      // Flowing spray particles trailing behind board tail
      if (now - lastTrail > 34) {
        lastTrail = now;
        particles.push({
          x: sPos.x - 36,
          y: sPos.y + 8 + (Math.random() - 0.5) * 6,
          vx: -115 - Math.random() * 75,
          vy: -18 - Math.random() * 44,
          size: 2.5 + Math.random() * 4.5,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.28,
          color: 'rgba(248, 253, 255, 0.9)',
        });
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
        }
      }

      // Render full scene
      ctx.save();
      if (shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7);
      }

      drawParallaxBackground(elapsed);
      drawBigCurlingWave(elapsed);

      for (const hz of hazards) drawRockHazard(hz, elapsed);
      for (const c of collectibles) drawCollectible(c, elapsed);

      // Spray wake particles
      for (const p of particles) {
        const a = 1 - p.life / p.maxLife;
        ctx.globalAlpha = a * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + (1 - a) * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      drawSurferSprite(sPos.x, sPos.y, tilt, elapsed, slowTimer > 0.9);
      ctx.restore();

      // Throttle React HUD updates cleanly
      if (now - reportTimer > 90 && !isDone) {
        reportTimer = now;
        setDistance(Math.round(distM));
        setScore(pts);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', resize);
    };
  }, [runKey, onLeave]);

  const progressPct = Math.min(100, (distance / GOAL_DISTANCE) * 100);

  return (
    <div className="relative w-full h-full bg-[#0f3048] text-[#f4f1ec] overflow-hidden select-none touch-none zoom-enter">
      <canvas ref={canvasRef} className="block w-full h-full cursor-ns-resize" />

      {/* Clean minimal top bar (NO bottom quote bar) */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-start justify-between gap-4 px-4 pt-4">
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={onLeave}
            className="pointer-events-auto flex items-center gap-1.5 min-h-[44px] px-3.5 text-[11px] font-medium tracking-[0.08em] bg-black/50 border border-white/25 text-[#f4f1ec] hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>LEAVE</span>
          </button>

          <span
            className={`text-[11px] tracking-[0.04em] text-white/90 transition-opacity duration-700 ${
              hintVisible ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ textShadow: '0 1px 5px rgba(0,0,0,0.75)' }}
          >
            Drag / swipe up & down (or W / S) to ride the wave
          </span>
        </div>

        {/* Distance progress bar & score */}
        <div
          className="flex flex-col items-end gap-1.5 text-xs text-white tabular-nums"
          style={{
            fontFamily: 'var(--font-mono)',
            textShadow: '0 1px 6px rgba(0,0,0,0.75)',
          }}
        >
          <div>Distance: {distance}m / {GOAL_DISTANCE}m</div>
          <div className="w-40 h-2 bg-black/40 border border-white/30 overflow-hidden">
            <div
              className="h-full bg-[#e6fbff] transition-[width] duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="text-[#ffe899]">Score: {score}</div>
        </div>
      </header>

      {/* Clean finish overlay */}
      {finished && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/55 px-6 text-center">
          <h2
            className="text-3xl sm:text-4xl font-light text-white tracking-[0.04em]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            You rode the wave!
          </h2>
          <p className="text-sm text-[#ffe899] tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
            Final Score: {score}
          </p>
          <div className="flex items-center gap-3 mt-2">
            <button
              type="button"
              onClick={() => {
                setFinished(false);
                setDistance(0);
                setScore(0);
                setRunKey((k) => k + 1);
              }}
              className="min-h-[44px] px-5 text-xs tracking-[0.14em] uppercase bg-white text-black hover:bg-[#ffe899] transition-colors cursor-pointer"
            >
              Ride Again
            </button>
            <button
              type="button"
              onClick={onLeave}
              className="min-h-[44px] px-5 text-xs tracking-[0.14em] uppercase border border-white/50 text-white hover:bg-white hover:text-black transition-colors cursor-pointer"
            >
              LEAVE
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
