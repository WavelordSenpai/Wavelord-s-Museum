import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import type { ArtworkEntry } from '../data/exhibition';
import type { WingId, WingMeta } from '../data/wingsCatalog';
import {
  attachStudioEnv,
  createContactShadowTexture,
  createSoftGlowTexture,
  createWorldRenderer,
  disposeSceneResources,
  isSoftwareGl,
  scheduleNextFrame,
} from './threeUtils';

export interface CameraPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export type MuseumRoom = string;

export interface MuseumCallbacks {
  onPointerLockChange?: (locked: boolean) => void;
  onNearArtworkChange?: (artwork: ArtworkEntry | null) => void;
  onEnterArtwork?: (artwork: ArtworkEntry, pose: CameraPose) => void;
  onRoomChange?: (room: MuseumRoom) => void;
  onSwitchWing?: (targetWing: WingId, spawnAtEnd?: boolean) => void;
}

export interface MuseumController {
  startWalk: () => void;
  setMoveInput: (x: number, y: number) => void;
  enterArtwork: (artwork: ArtworkEntry) => void;
  getPose: () => CameraPose;
  dispose: () => void;
}

function createMarbleFloorTexture(
  renderer: THREE.WebGLRenderer,
  tintHex: number
): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;

  const col = new THREE.Color(tintHex);
  const br = Math.round(col.r * 255);
  const bg = Math.round(col.g * 255);
  const bb = Math.round(col.b * 255);

  ctx.fillStyle = `rgb(${br}, ${bg}, ${bb})`;
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#2d2d2d';
  rctx.fillRect(0, 0, size, size);

  const tiles = 2;
  const step = size / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const off = ((tx + ty) % 2) * 5;
      ctx.fillStyle = `rgb(${Math.min(255, br + off)}, ${Math.min(255, bg + off)}, ${Math.min(
        255,
        bb + off + 2
      )})`;
      ctx.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4);

      for (let v = 0; v < 5; v++) {
        ctx.strokeStyle =
          v % 2 === 0 ? 'rgba(205, 190, 165, 0.065)' : 'rgba(255, 255, 255, 0.035)';
        ctx.lineWidth = 1.2 + (v % 2) * 0.8;
        ctx.beginPath();
        const sy = ty * step + ((v * 53 + tx * 31) % step);
        ctx.moveTo(tx * step, sy);
        ctx.bezierCurveTo(
          tx * step + step * 0.35,
          sy + Math.sin(v * 2 + tx) * 28,
          tx * step + step * 0.7,
          sy - Math.cos(v * 1.7 + ty) * 26,
          tx * step + step,
          sy + 14
        );
        ctx.stroke();
      }

      ctx.fillStyle = '#0c0c0f';
      ctx.fillRect(tx * step, ty * step, step, 2);
      ctx.fillRect(tx * step, ty * step, 2, step);
      rctx.fillStyle = '#a0a0a0';
      rctx.fillRect(tx * step, ty * step, step, 2);
      rctx.fillRect(tx * step, ty * step, 2, step);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 36);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 36);
  roughnessMap.anisotropy = renderer.capabilities.getMaxAnisotropy();

  return { map, roughnessMap };
}

function createWallTexture(
  renderer: THREE.WebGLRenderer,
  wallHexCss: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = wallHexCss;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 360; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const s = 14 + (i % 18);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.016)' : 'rgba(0,0,0,0.025)';
    ctx.fillRect(x, y, s, s * 0.6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createPlaqueTexture(
  renderer: THREE.WebGLRenderer,
  artwork: ArtworkEntry,
  visited: boolean,
  accentHex: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  const accentCss = `#${new THREE.Color(accentHex).getHexString()}`;

  ctx.fillStyle = '#0f0f12';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 132);

  ctx.fillStyle = accentCss;
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`W${artwork.wing} · SCENE #${String(artwork.index).padStart(3, '0')}`, 24, 34);

  ctx.textAlign = 'right';
  if (visited) {
    ctx.fillStyle = '#e6c87a';
    ctx.fillText('VISITED', 488, 34);
  } else if (artwork.worldStatus === 'FULL WORLD') {
    ctx.fillStyle = '#86efac';
    ctx.fillText('FULL WORLD', 488, 34);
  } else if (artwork.worldStatus === 'PLACEHOLDER - TO BE UPGRADED') {
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('PLACEHOLDER', 488, 34);
  } else {
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('COMING SOON', 488, 34);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f6f2ea';
  const len = artwork.displayName.length;
  const fontSize = len > 32 ? 17 : len > 22 ? 21 : 26;
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(artwork.displayName, 256, 78);

  ctx.fillStyle = '#bfb9af';
  ctx.font = 'italic 15px "DM Sans", sans-serif';
  const card =
    artwork.museumCard.length > 48
      ? `${artwork.museumCard.slice(0, 46)}…`
      : artwork.museumCard;
  ctx.fillText(card, 256, 114);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createArchSignTexture(
  renderer: THREE.WebGLRenderer,
  title: string,
  subtitle: string,
  accentHex: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  const accentCss = `#${new THREE.Color(accentHex).getHexString()}`;
  ctx.fillStyle = '#111114';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 1004, 172);

  ctx.textAlign = 'center';
  ctx.fillStyle = accentCss;
  ctx.font = '600 48px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(title, 512, 90);

  ctx.fillStyle = '#c8c2b8';
  ctx.font = '500 23px "IBM Plex Mono", monospace';
  ctx.fillText(subtitle, 512, 144);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/**
 * Generates clean archival typography plate for non-uploaded slots:
 * - Placeholder slots (#57–#200): Clean exhibition title + palette swatches + PLACEHOLDER — TO BE UPGRADED
 * - Coming Soon slots (#201–#365): Empty recessed frame labeled COMING SOON — EMPTY FRAME
 */
function createArchivalPlateTexture(
  renderer: THREE.WebGLRenderer,
  artwork: ArtworkEntry,
  accentHex: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 450;
  const ctx = c.getContext('2d')!;
  const accentCss = `#${new THREE.Color(accentHex).getHexString()}`;

  if (artwork.worldStatus === 'COMING SOON') {
    ctx.fillStyle = '#12110f';
    ctx.fillRect(0, 0, 360, 450);
    ctx.strokeStyle = 'rgba(200,163,82,0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 320, 410);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8e8677';
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.fillText(`SCENE ${artwork.index}`, 180, 195);
    ctx.fillStyle = '#c9b896';
    ctx.font = '600 20px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('COMING SOON', 180, 232);
    ctx.fillStyle = '#6f695d';
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillText('EMPTY FRAME', 180, 260);
  } else {
    const bg = artwork.palette[0] || '#14151a';
    const ink = artwork.polarity === 'dark' ? '#f6f2ea' : '#141416';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 360, 450);
    ctx.strokeStyle = accentCss;
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 324, 414);

    // Subtle geometric crest matching placeholder color mood
    ctx.fillStyle = artwork.palette[2] || accentCss;
    ctx.beginPath();
    ctx.arc(180, 148, 42, 0, Math.PI * 2);
    ctx.fill();

    // Swatch strip
    artwork.palette.forEach((sw, idx) => {
      ctx.fillStyle = sw;
      ctx.fillRect(80 + idx * 42, 224, 34, 10);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    ctx.font = '600 24px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(artwork.displayName.slice(0, 24), 180, 282);

    ctx.fillStyle = artwork.palette[2] || accentCss;
    ctx.font = '600 12px "IBM Plex Mono", monospace';
    ctx.fillText(`SCENE #${String(artwork.index).padStart(3, '0')}`, 180, 320);
    ctx.fillText('PLACEHOLDER — TO BE UPGRADED', 180, 344);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface PortraitNode {
  artwork: ArtworkEntry;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  frameMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshBasicMaterial;
  worldCenter: THREE.Vector3;
  normal: THREE.Vector3;
  standPos: THREE.Vector3;
}

interface PortalNode {
  targetWing: WingId;
  spawnAtEnd: boolean;
  hitMesh: THREE.Mesh;
  zThreshold: number;
  direction: 'south' | 'north';
}

/**
 * Builds one complete 50-frame (or 15-frame in Wing 8) First-Person 3D Museum Wing
 * with unique architectural wall/floor styling, overhead entrance signage,
 * walkable PREV / NEXT wing portal arches, velvet ropes, gold frames, and plaques.
 */
export function mountVirtualMuseum(
  container: HTMLElement,
  wingMeta: WingMeta,
  artworks: ArtworkEntry[],
  visitedIds: Set<string>,
  initialPose: CameraPose | null,
  skipWelcomeOrbit: boolean,
  callbacks: MuseumCallbacks
): MuseumController {
  const renderer = createWorldRenderer(container);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(wingMeta.fogHex);
  scene.fog = new THREE.FogExp2(wingMeta.fogHex, 0.015);

  const disposeEnv = attachStudioEnv(renderer, scene, 0.07);

  const width = Math.max(1, container.clientWidth);
  const height = Math.max(1, container.clientHeight);
  const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 160);

  // Corridor spans from Entrance Lobby z = 8 northward to WING_END
  const perSide = Math.ceil(artworks.length / 2); // 25 for full wing, 8 for Wing 8
  const spacing = 4.6;
  const startZ = -10.0;
  const corridorEndZ = startZ - Math.max(1, perSide) * spacing - 4.0;
  const lobbyNorthZ = -4.0;
  const lobbySouthZ = 9.0;

  const startPose: CameraPose = initialPose ?? {
    x: 0,
    y: 1.72,
    z: 4.5,
    yaw: 0,
    pitch: 0.02,
  };
  camera.position.set(startPose.x, startPose.y, startPose.z);
  const euler = new THREE.Euler(startPose.pitch, startPose.yaw, 0, 'YXZ');
  camera.quaternion.setFromEuler(euler);

  const controls = new PointerLockControls(camera, renderer.domElement);
  const onLock = () => callbacks.onPointerLockChange?.(true);
  const onUnlock = () => callbacks.onPointerLockChange?.(false);
  controls.addEventListener('lock', onLock);
  controls.addEventListener('unlock', onUnlock);

  // Wing ambient & directional lighting (dimmed ~50% for atmospheric gallery focus)
  scene.add(new THREE.HemisphereLight(wingMeta.spotHex, wingMeta.wallHex, 0.32));
  scene.add(new THREE.AmbientLight(wingMeta.spotHex, 0.14));

  const floorTex = createMarbleFloorTexture(renderer, wingMeta.floorTintHex);
  const wallTex = createWallTexture(renderer, wingMeta.wallHexCss);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    roughnessMap: floorTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.24,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x050710,
    roughness: 0.92,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: wingMeta.accentHex,
    roughness: 0.28,
    metalness: 0.88,
  });
  const woodBenchMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    roughness: 0.45,
    metalness: 0.06,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x161414,
    roughness: 0.52,
    metalness: 0.08,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0x5c1820,
    roughness: 0.78,
    metalness: 0.05,
  });
  const shadowTex = createContactShadowTexture(0.55);

  const HALL_HALF = 7.4;
  const HALL_H = 5.8;
  const totalLength = lobbySouthZ - corridorEndZ;
  const midZ = (lobbySouthZ + corridorEndZ) / 2;

  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(HALL_HALF * 2 + 2, totalLength + 4),
    floorMat
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, midZ);
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const addWall = (w: number, h: number, x: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), wallMat);
    panel.position.y = h / 2;
    g.add(panel);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.22, 0.42), brassMat);
    base.position.y = 0.11;
    g.add(base);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.14, 0.42), brassMat);
    crown.position.y = h - 0.07;
    g.add(crown);
    scene.add(g);
  };

  // West & East gallery walls
  addWall(totalLength, HALL_H, -HALL_HALF, midZ, Math.PI / 2);
  addWall(totalLength, HALL_H, HALL_HALF, midZ, -Math.PI / 2);
  // South & North end walls
  addWall(HALL_HALF * 2, HALL_H, 0, lobbySouthZ, 0);
  addWall(HALL_HALF * 2, HALL_H, 0, corridorEndZ, 0);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(HALL_HALF * 2 + 0.5, totalLength + 0.5),
    ceilingMat
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, HALL_H, midZ);
  scene.add(ceiling);

  // Overhead wing entrance arch beam at z = lobbyNorthZ (-4.0)
  for (const s of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.1, 0.55), brassMat);
    pillar.position.set(s * 5.1, 2.55, lobbyNorthZ);
    scene.add(pillar);
  }
  const archHeader = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.5, 0.45), wallMat);
  archHeader.position.set(0, 5.15, lobbyNorthZ);
  scene.add(archHeader);

  const entranceSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.28),
    new THREE.MeshBasicMaterial({
      map: createArchSignTexture(
        renderer,
        `${wingMeta.label} — ${wingMeta.rangeLabel}`,
        wingMeta.subtitle,
        wingMeta.accentHex
      ),
    })
  );
  entranceSign.position.set(0, 4.95, lobbyNorthZ + 0.28);
  scene.add(entranceSign);

  // Muted warm recessed ceiling sconces + reduced point lights (no bright white blocks)
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0x261e12,
    emissive: wingMeta.spotHex,
    emissiveIntensity: 0.22,
    roughness: 0.6,
  });
  for (let z = 4; z >= corridorEndZ + 5; z -= 10) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.8), stripMat);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(0, HALL_H - 0.04, z);
    scene.add(strip);

    const railLight = new THREE.PointLight(
      wingMeta.spotHex,
      isSoftwareGl ? 5.2 : 7.5,
      18,
      1.5
    );
    railLight.position.set(0, HALL_H - 0.65, z);
    scene.add(railLight);
  }

  // Sculptural benches spaced cleanly down the center
  const benchRects: Array<{ x: number; z: number; hw: number; hd: number }> = [];
  const addBench = (x: number, z: number, len = 3.4) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.PI / 2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.92), woodBenchMat);
    base.position.y = 0.42;
    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(len - 0.08, 0.11, 0.86),
      leatherMat
    );
    cushion.position.y = 0.52;
    g.add(base, cushion);
    for (const lx of [-len * 0.4, len * 0.4]) {
      for (const lz of [-0.34, 0.34]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), brassMat);
        leg.position.set(lx, 0.21, lz);
        g.add(leg);
      }
    }
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(len + 0.9, 1.8),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.01;
    g.add(sh);
    scene.add(g);
    benchRects.push({ x, z, hw: 0.9, hd: len / 2 + 0.45 });
  };

  for (let bz = -18; bz > corridorEndZ + 10; bz -= 22) {
    addBench(0, bz);
  }

  // Portal arches between Previous / Next Wing
  const portals: PortalNode[] = [];
  const portalHitMeshes: THREE.Mesh[] = [];

  const addPortalArch = (
    targetWing: WingId,
    zPos: number,
    rotY: number,
    label: string,
    sub: string,
    direction: 'south' | 'north',
    spawnAtEnd: boolean
  ) => {
    const g = new THREE.Group();
    g.position.set(0, 0, zPos);
    g.rotation.y = rotY;
    scene.add(g);

    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), brassMat);
      p.position.set(s * 2.1, 1.9, 0);
      g.add(p);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.35, 0.36), brassMat);
    lintel.position.set(0, 3.9, 0);
    g.add(lintel);

    const doorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.65),
      new THREE.MeshBasicMaterial({
        color: wingMeta.accentHex,
        transparent: true,
        opacity: 0.07,
      })
    );
    doorGlow.position.set(0, 1.85, 0.05);
    g.add(doorGlow);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.3, 0.82),
      new THREE.MeshBasicMaterial({
        map: createArchSignTexture(renderer, label, sub, wingMeta.accentHex),
      })
    );
    plaque.position.set(0, 4.55, 0.12);
    g.add(plaque);

    const hitMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 4.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(0, 2.0, 0.25);
    hitMesh.userData = { targetWing, spawnAtEnd };
    g.add(hitMesh);
    portalHitMeshes.push(hitMesh);

    portals.push({
      targetWing,
      spawnAtEnd,
      hitMesh,
      zThreshold: zPos,
      direction,
    });
  };

  if (wingMeta.id > 1) {
    const prevWing = (wingMeta.id - 1) as WingId;
    addPortalArch(
      prevWing,
      lobbySouthZ - 0.55,
      0,
      `← ENTER WING ${prevWing}`,
      'WALK THROUGH OR CLICK ARCH',
      'south',
      true
    );
  }
  if (wingMeta.id < 8) {
    const nextWing = (wingMeta.id + 1) as WingId;
    addPortalArch(
      nextWing,
      corridorEndZ + 0.55,
      0,
      `ENTER WING ${nextWing} →`,
      'WALK THROUGH OR CLICK ARCH',
      'north',
      false
    );
  }

  // Portraits: West (1..perSide), East (perSide+1..count)
  const loader = new THREE.TextureLoader();
  const spotlightGlowTex = createSoftGlowTexture(
    'rgba(255,216,158,0.10)',
    'rgba(255,195,120,0.015)'
  );
  const portraitNodes: PortraitNode[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  const frameGeomMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e17,
    roughness: 0.85,
    metalness: 0.08,
  });
  const backingGeomCache = new Map<string, THREE.PlaneGeometry>();
  const getPlane = (w: number, h: number) => {
    const key = `${w.toFixed(2)}x${h.toFixed(2)}`;
    if (!backingGeomCache.has(key)) backingGeomCache.set(key, new THREE.PlaneGeometry(w, h));
    return backingGeomCache.get(key)!;
  };

  artworks.forEach((artwork, idx) => {
    const onWest = idx < perSide;
    const slot = onWest ? idx : idx - perSide;
    const z = startZ - slot * spacing;
    const wallX = onWest ? -HALL_HALF + 0.22 : HALL_HALF - 0.22;
    const rotY = onWest ? Math.PI / 2 : -Math.PI / 2;
    const normal = new THREE.Vector3(onWest ? 1 : -1, 0, 0);

    const group = new THREE.Group();
    group.position.set(wallX, 2.55, z);
    group.rotation.y = rotY;
    scene.add(group);

    const aspect = artwork.width / artwork.height;
    let drawW = 2.05;
    let drawH = drawW / aspect;
    if (drawH > 2.38) {
      drawH = 2.38;
      drawW = drawH * aspect;
    }

    const matW = drawW + 0.2;
    const matH = drawH + 0.2;
    const matMesh = new THREE.Mesh(getPlane(matW, matH), frameGeomMat);
    matMesh.position.z = 0.04;
    group.add(matMesh);

    const artTex = artwork.src
      ? loader.load(artwork.src, (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        })
      : createArchivalPlateTexture(renderer, artwork, wingMeta.accentHex);
    artTex.colorSpace = THREE.SRGBColorSpace;

    const artMesh = new THREE.Mesh(
      getPlane(drawW, drawH),
      new THREE.MeshBasicMaterial({ map: artTex })
    );
    artMesh.position.z = 0.055;
    group.add(artMesh);

    const frameThick = 0.13;
    const frameDepth = 0.1;
    const frameMat = new THREE.MeshStandardMaterial({
      color: wingMeta.accentHex,
      emissive: 0x3b2c0c,
      emissiveIntensity: 0.08,
      roughness: 0.28,
      metalness: 0.88,
    });

    const topRail = new THREE.Mesh(
      new THREE.BoxGeometry(matW + frameThick * 2, frameThick, frameDepth),
      frameMat
    );
    topRail.position.set(0, matH / 2 + frameThick / 2, 0.06);
    const botRail = topRail.clone();
    botRail.position.y = -(matH / 2 + frameThick / 2);
    const leftRail = new THREE.Mesh(
      new THREE.BoxGeometry(frameThick, matH, frameDepth),
      frameMat
    );
    leftRail.position.set(-(matW / 2 + frameThick / 2), 0, 0.06);
    const rightRail = leftRail.clone();
    rightRail.position.x = matW / 2 + frameThick / 2;
    group.add(topRail, botRail, leftRail, rightRail);

    const glowMat = new THREE.MeshBasicMaterial({
      color: wingMeta.spotHex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowBacking = new THREE.Mesh(
      getPlane(matW + frameThick * 3.4, matH + frameThick * 3.4),
      glowMat
    );
    glowBacking.position.z = 0.02;
    group.add(glowBacking);

    const spotSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: spotlightGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    spotSprite.position.set(0, matH / 2 + 0.65, 0.25);
    spotSprite.scale.set(2.9, 2.0, 1);
    group.add(spotSprite);

    const plaqueTex = createPlaqueTexture(
      renderer,
      artwork,
      visitedIds.has(artwork.id),
      wingMeta.accentHex
    );
    const plaque = new THREE.Mesh(
      getPlane(2.05, 0.58),
      new THREE.MeshBasicMaterial({ map: plaqueTex })
    );
    plaque.position.set(0, -(matH / 2 + frameThick + 0.46), 0.06);
    group.add(plaque);

    const hitMesh = new THREE.Mesh(
      getPlane(matW + 0.45, matH + 1.25),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(0, -0.25, 0.14);
    hitMesh.userData = { artwork };
    group.add(hitMesh);
    hitMeshes.push(hitMesh);

    const worldCenter = new THREE.Vector3(
      wallX + normal.x * 0.25,
      2.55,
      z + normal.z * 0.25
    );
    const standPos = new THREE.Vector3(
      wallX + normal.x * 3.1,
      1.72,
      z + normal.z * 3.1
    );

    portraitNodes.push({
      artwork,
      group,
      hitMesh,
      frameMat,
      glowMat,
      worldCenter,
      normal,
      standPos,
    });
  });

  // Velvet ropes along both sides
  for (const side of [-1, 1]) {
    const rx = side * (HALL_HALF - 1.45);
    const posts = perSide + 1;
    for (let i = 0; i < posts; i++) {
      const pz = startZ + 2.3 - i * spacing;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.04, 0.92, 8),
        brassMat
      );
      post.position.set(rx, 0.46, pz);
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 0.045, 10),
        brassMat
      );
      base.position.set(rx, 0.022, pz);
      scene.add(post, base);

      if (i < posts - 1) {
        const nextZ = pz - spacing;
        const ropeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(rx, 0.86, pz),
          new THREE.Vector3(rx, 0.63, (pz + nextZ) / 2),
          new THREE.Vector3(rx, 0.86, nextZ),
        ]);
        const rope = new THREE.Mesh(
          new THREE.TubeGeometry(ropeCurve, 8, 0.025, 5, false),
          ropeMat
        );
        scene.add(rope);
      }
    }
  }

  // First-person movement, drag-look, raycast click, portal walk-through
  let started = skipWelcomeOrbit;
  let switchTriggered = false;
  let portalGraceTimer = 1.0; // 1s grace on arrival so user doesn't instantly re-trigger portal
  const keys = new Set<string>();
  const moveVec = new THREE.Vector2(0, 0);
  const velVec = new THREE.Vector2(0, 0);
  const forwardDir = new THREE.Vector3();
  const rightDir = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const ptrNdc = new THREE.Vector2();

  let dragLook: { x: number; y: number } | null = null;
  let dragMoved = false;
  let bobPhase = 0;
  let lastNearId: string | null = null;
  let zoomingTo: PortraitNode | null = null;
  let zoomProgress = 0;
  const zoomStartPos = new THREE.Vector3();
  const zoomStartQuat = new THREE.Quaternion();
  const zoomTargetQuat = new THREE.Quaternion();
  const tmpMat = new THREE.Matrix4();

  const getPose = (): CameraPose => {
    euler.setFromQuaternion(camera.quaternion, 'YXZ');
    return {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      yaw: euler.y,
      pitch: euler.x,
    };
  };

  const triggerZoomEnter = (artwork: ArtworkEntry) => {
    if (zoomingTo) return;
    const node = portraitNodes.find((p) => p.artwork.id === artwork.id);
    if (!node) return;
    zoomingTo = node;
    zoomProgress = 0;
    velVec.set(0, 0);
    keys.clear();
    if (controls.isLocked) controls.unlock();
    zoomStartPos.copy(camera.position);
    zoomStartQuat.copy(camera.quaternion);
    tmpMat.lookAt(node.standPos, node.worldCenter, camera.up);
    zoomTargetQuat.setFromRotationMatrix(tmpMat);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!started || zoomingTo) return;
    if (e.pointerType === 'mouse' && !controls.isLocked) {
      try {
        Promise.resolve(renderer.domElement.requestPointerLock?.()).catch(() => {});
      } catch {
        // Fallback drag look
      }
    }
    dragLook = { x: e.clientX, y: e.clientY };
    dragMoved = false;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!started || zoomingTo || controls.isLocked || !dragLook) return;
    const dx = e.clientX - dragLook.x;
    const dy = e.clientY - dragLook.y;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    euler.setFromQuaternion(camera.quaternion, 'YXZ');
    euler.y -= dx * 0.004;
    euler.x = THREE.MathUtils.clamp(euler.x - dy * 0.0034, -0.85, 0.85);
    camera.quaternion.setFromEuler(euler);
    dragLook = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!started || zoomingTo) return;
    if (!dragMoved) {
      const rect = renderer.domElement.getBoundingClientRect();
      if (controls.isLocked) {
        ptrNdc.set(0, 0);
      } else {
        ptrNdc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
      }
      raycaster.setFromCamera(ptrNdc, camera);
      const portalHits = raycaster.intersectObjects(portalHitMeshes, false);
      if (portalHits.length > 0 && portalHits[0].distance < 18 && !switchTriggered) {
        switchTriggered = true;
        const { targetWing, spawnAtEnd } = portalHits[0].object.userData as {
          targetWing: WingId;
          spawnAtEnd: boolean;
        };
        callbacks.onSwitchWing?.(targetWing, spawnAtEnd);
        dragLook = null;
        return;
      }

      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0 && hits[0].distance < 12) {
        const aw = hits[0].object.userData.artwork as ArtworkEntry;
        if (aw) triggerZoomEnter(aw);
      }
    }
    dragLook = null;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if ((k === 'e' || k === 'enter') && started && !zoomingTo && lastNearId) {
      const node = portraitNodes.find((p) => p.artwork.id === lastNearId);
      if (node) triggerZoomEnter(node.artwork);
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const onResize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  let disposed = false;
  let handleId = 0;
  let isTimeout = false;
  let last = performance.now();
  let elapsed = 0;

  const setHandle = (id: number, t: boolean) => {
    handleId = id;
    isTimeout = t;
  };

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    if (portalGraceTimer > 0) portalGraceTimer = Math.max(0, portalGraceTimer - dt);

    if (!started) {
      camera.position.set(Math.sin(elapsed * 0.25) * 1.1, 1.85, 5.2);
      camera.lookAt(0, 2.4, -14);
    } else if (zoomingTo) {
      zoomProgress = Math.min(1, zoomProgress + dt * 1.85);
      const ease = THREE.MathUtils.smoothstep(zoomProgress, 0, 1);
      const targetPos = zoomingTo.worldCenter
        .clone()
        .addScaledVector(zoomingTo.normal, 0.35);
      camera.position.lerpVectors(zoomStartPos, targetPos, ease);
      camera.quaternion.slerpQuaternions(zoomStartQuat, zoomTargetQuat, ease);

      if (zoomProgress >= 1) {
        const chosen = zoomingTo.artwork;
        const returnPose: CameraPose = {
          x: zoomingTo.standPos.x,
          y: 1.72,
          z: zoomingTo.standPos.z,
          yaw: Math.atan2(
            zoomingTo.standPos.x - zoomingTo.worldCenter.x,
            zoomingTo.standPos.z - zoomingTo.worldCenter.z
          ),
          pitch: 0.04,
        };
        zoomingTo = null;
        callbacks.onEnterArtwork?.(chosen, returnPose);
      }
    } else {
      let inputFwd = moveVec.y;
      let inputStrafe = moveVec.x;
      if (keys.has('w') || keys.has('arrowup')) inputFwd += 1;
      if (keys.has('s') || keys.has('arrowdown')) inputFwd -= 1;
      if (keys.has('d') || keys.has('arrowright')) inputStrafe += 1;
      if (keys.has('a') || keys.has('arrowleft')) inputStrafe -= 1;

      const sprint = keys.has('shift') ? 1.85 : 1.0;
      const len = Math.hypot(inputFwd, inputStrafe);
      const nx = len > 1 ? inputStrafe / len : inputStrafe;
      const ny = len > 1 ? inputFwd / len : inputFwd;

      velVec.x = THREE.MathUtils.damp(velVec.x, nx * 9.5 * sprint, 7.5, dt);
      velVec.y = THREE.MathUtils.damp(velVec.y, ny * 9.5 * sprint, 7.5, dt);

      const speed = Math.hypot(velVec.x, velVec.y);
      if (speed > 0.04) {
        camera.getWorldDirection(forwardDir);
        forwardDir.y = 0;
        if (forwardDir.lengthSq() > 0.0001) forwardDir.normalize();
        else forwardDir.set(0, 0, -1);
        rightDir.crossVectors(forwardDir, camera.up).normalize();

        let nextX =
          camera.position.x + (forwardDir.x * velVec.y + rightDir.x * velVec.x) * dt;
        let nextZ =
          camera.position.z + (forwardDir.z * velVec.y + rightDir.z * velVec.x) * dt;

        // Smooth corridor collision between velvet ropes
        nextX = THREE.MathUtils.clamp(nextX, -(HALL_HALF - 1.95), HALL_HALF - 1.95);
        nextZ = THREE.MathUtils.clamp(nextZ, corridorEndZ + 1.0, lobbySouthZ - 1.0);

        for (const b of benchRects) {
          if (Math.abs(nextX - b.x) < b.hw && Math.abs(nextZ - b.z) < b.hd) {
            if (Math.abs(camera.position.x - b.x) >= b.hw) nextX = camera.position.x;
            else nextZ = camera.position.z;
          }
        }

        camera.position.x = nextX;
        camera.position.z = nextZ;
        bobPhase += dt * (5.2 + speed * 0.25);

        // Walk-through Wing Portal detection!
        if (!switchTriggered && portalGraceTimer <= 0 && Math.abs(nextX) < 2.2) {
          for (const pt of portals) {
            if (pt.direction === 'north' && nextZ <= pt.zThreshold + 1.45) {
              switchTriggered = true;
              callbacks.onSwitchWing?.(pt.targetWing, pt.spawnAtEnd);
              break;
            }
            if (pt.direction === 'south' && nextZ >= pt.zThreshold - 1.45) {
              switchTriggered = true;
              callbacks.onSwitchWing?.(pt.targetWing, pt.spawnAtEnd);
              break;
            }
          }
        }
      }

      const targetY = 1.72 + (speed > 0.12 ? Math.sin(bobPhase) * 0.018 : 0);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 8, dt);

      let closest: PortraitNode | null = null;
      let bestScore = Infinity;
      camera.getWorldDirection(forwardDir);

      for (const node of portraitNodes) {
        const dx = node.worldCenter.x - camera.position.x;
        const dz = node.worldCenter.z - camera.position.z;
        const dist = Math.hypot(dx, dz);
        const dirDot =
          (dx * forwardDir.x + dz * forwardDir.z) / Math.max(0.001, dist);
        const isNear = dist < 5.6 && dirDot > 0.25;

        node.frameMat.emissiveIntensity = THREE.MathUtils.damp(
          node.frameMat.emissiveIntensity,
          isNear ? 0.42 : 0.08,
          6,
          dt
        );
        node.glowMat.opacity = THREE.MathUtils.damp(
          node.glowMat.opacity,
          isNear ? 0.10 : 0.0,
          6,
          dt
        );

        if (isNear) {
          const score = dist - dirDot * 1.6;
          if (score < bestScore) {
            bestScore = score;
            closest = node;
          }
        }
      }

      const nearId = closest ? closest.artwork.id : null;
      if (nearId !== lastNearId) {
        lastNearId = nearId;
        callbacks.onNearArtworkChange?.(closest ? closest.artwork : null);
      }
    }

    renderer.render(scene, camera);
    scheduleNextFrame(renderer, tick, setHandle);
  };

  scheduleNextFrame(renderer, tick, setHandle);

  return {
    startWalk: () => {
      started = true;
      camera.position.set(startPose.x, startPose.y, startPose.z);
      euler.set(startPose.pitch, startPose.yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(euler);
    },
    setMoveInput: (x: number, y: number) => {
      moveVec.set(x, y);
    },
    enterArtwork: (artwork: ArtworkEntry) => {
      triggerZoomEnter(artwork);
    },
    getPose,
    dispose: () => {
      disposed = true;
      if (controls.isLocked) controls.unlock();
      controls.removeEventListener('lock', onLock);
      controls.removeEventListener('unlock', onUnlock);
      controls.dispose();
      if (isTimeout) window.clearTimeout(handleId);
      else window.cancelAnimationFrame(handleId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      floorTex.map.dispose();
      floorTex.roughnessMap.dispose();
      wallTex.dispose();
      shadowTex.dispose();
      spotlightGlowTex.dispose();
      disposeEnv();
      disposeSceneResources(scene);
      try {
        renderer.forceContextLoss();
      } catch {
        // Ignore if already lost
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
