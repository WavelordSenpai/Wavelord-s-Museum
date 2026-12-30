import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

// Fast deterministic tileable 2D hash noise for seamless procedural PBR maps
function hash2(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileNoise(u: number, v: number, freq: number, seed: number): number {
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const n00 = hash2(ix, iy, freq, seed);
  const n10 = hash2(ix + 1, iy, freq, seed);
  const n01 = hash2(ix, iy + 1, freq, seed);
  const n11 = hash2(ix + 1, iy + 1, freq, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += tileNoise(u, v, f, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / norm;
}

function heightToNormalCanvas(height: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const at = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      d[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function finalizeSet(
  albedoCanvas: HTMLCanvasElement,
  height: Float32Array,
  roughCanvas: HTMLCanvasElement,
  size: number,
  normalStrength: number,
  repeatX: number,
  repeatY: number,
  renderer: THREE.WebGLRenderer
): PbrTextureSet {
  const normalCanvas = heightToNormalCanvas(height, size, normalStrength);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const map = configure(albedoCanvas, true);
  const normalMap = configure(normalCanvas, false);
  const roughnessMap = configure(roughCanvas, false);

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Multi-channel damp forest soil, moss, fallen pine needles & pebbles.
 */
export function createForestFloorPbr(
  renderer: THREE.WebGLRenderer,
  repeatX = 18,
  repeatY = 18
): PbrTextureSet {
  const size = 256;
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const base = fbm(u, v, 6, 4, 11);
      const moss = fbm(u, v, 4, 3, 73);
      const grit = tileNoise(u, v, 48, 97);
      const pebble = Math.max(0, tileNoise(u, v, 18, 41) - 0.72) * 3.5;

      const h = base * 0.55 + grit * 0.2 + pebble * 0.35;
      height[y * size + x] = h;

      // Dark damp earth with muted cool mossy patches
      const mossMask = THREE.MathUtils.smoothstep(moss, 0.48, 0.68);
      const soilR = 26 + base * 22 + pebble * 28;
      const soilG = 23 + base * 20 + pebble * 26;
      const soilB = 20 + base * 17 + pebble * 24;

      const mossR = 22 + moss * 14;
      const mossG = 34 + moss * 22;
      const mossB = 25 + moss * 14;

      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.round(THREE.MathUtils.lerp(soilR, mossR, mossMask));
      aImg.data[idx + 1] = Math.round(THREE.MathUtils.lerp(soilG, mossG, mossMask));
      aImg.data[idx + 2] = Math.round(THREE.MathUtils.lerp(soilB, mossB, mossMask));
      aImg.data[idx + 3] = 255;

      // Wet pockets have lower roughness so lantern light catches subtle sheen!
      const wet = THREE.MathUtils.smoothstep(base, 0.25, 0.45);
      const rough = Math.round((0.54 + wet * 0.38 + mossMask * 0.08) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return finalizeSet(albedoC, height, roughC, size, 3.2, repeatX, repeatY, renderer);
}

/**
 * Deeply furrowed ancient tree bark with subtle lichen flecks.
 */
export function createTreeBarkPbr(
  renderer: THREE.WebGLRenderer,
  repeatX = 2,
  repeatY = 4
): PbrTextureSet {
  const size = 256;
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Vertically stretched bark ridges
      const warp = fbm(u, v, 4, 3, 19) * 0.09;
      const ridge = Math.abs(Math.sin((u + warp) * Math.PI * 14));
      const micro = fbm(u, v, 16, 3, 55);
      const lichen = THREE.MathUtils.smoothstep(fbm(u, v, 6, 3, 127), 0.64, 0.78);

      const h = ridge * 0.72 + micro * 0.28;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const baseR = 26 + h * 34;
      const baseG = 24 + h * 30;
      const baseB = 22 + h * 26;

      aImg.data[idx] = Math.round(THREE.MathUtils.lerp(baseR, 62, lichen * 0.55));
      aImg.data[idx + 1] = Math.round(THREE.MathUtils.lerp(baseG, 72, lichen * 0.55));
      aImg.data[idx + 2] = Math.round(THREE.MathUtils.lerp(baseB, 64, lichen * 0.55));
      aImg.data[idx + 3] = 255;

      const rough = Math.round((0.76 + (1 - h) * 0.2) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return finalizeSet(albedoC, height, roughC, size, 4.5, repeatX, repeatY, renderer);
}

/**
 * Pale weathered slate / moonstone path slabs with wet lantern highlights.
 */
export function createPaleStonePbr(
  renderer: THREE.WebGLRenderer,
  repeatX = 1,
  repeatY = 1
): PbrTextureSet {
  const size = 256;
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm(u, v, 5, 4, 211);
      const grain = tileNoise(u, v, 32, 307);
      const crack = Math.abs(fbm(u, v, 8, 2, 163) - 0.5);
      const crackDip = crack < 0.025 ? 0.35 : 1.0;

      const h = (macro * 0.7 + grain * 0.3) * crackDip;
      height[y * size + x] = h;

      const tone = 112 + macro * 68 + grain * 22;
      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.round(tone * crackDip);
      aImg.data[idx + 1] = Math.round((tone + 4) * crackDip);
      aImg.data[idx + 2] = Math.round((tone + 10) * crackDip);
      aImg.data[idx + 3] = 255;

      const rough = Math.round((0.46 + (1 - macro) * 0.38) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return finalizeSet(albedoC, height, roughC, size, 3.0, repeatX, repeatY, renderer);
}
