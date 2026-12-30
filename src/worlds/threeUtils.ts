import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
})();

export function createWorldRenderer(container: HTMLElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(
    Math.max(1, container.clientWidth),
    Math.max(1, container.clientHeight)
  );
  container.appendChild(renderer.domElement);
  return renderer;
}

export function attachStudioEnv(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  blur = 0.04
): () => void {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(new RoomEnvironment(), blur);
  scene.environment = rt.texture;
  pmrem.dispose();
  return () => {
    rt.dispose();
    scene.environment = null;
  };
}

/**
 * Schedules next animation frame safely on both hardware GPUs (rAF)
 * and software WebGL (fenceSync + 80ms pause to keep UI responsive).
 */
export function scheduleNextFrame(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setHandle: (id: number, isTimeout: boolean) => void
) {
  if (!isSoftwareGl) {
    setHandle(window.requestAnimationFrame(cb), false);
    return;
  }
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || !gl.fenceSync) {
    setHandle(window.setTimeout(cb, 80), true);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
    if (state === gl.UNSIGNALED) {
      setHandle(window.setTimeout(poll, 6), true);
    } else {
      if (sync) gl.deleteSync(sync);
      setHandle(window.setTimeout(cb, 80), true);
    }
  };
  setHandle(window.setTimeout(poll, 6), true);
}

export function disposeSceneResources(scene: THREE.Scene) {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.roughnessMap) std.roughnessMap.dispose();
        if (std.normalMap) std.normalMap.dispose();
        if (std.emissiveMap) std.emissiveMap.dispose();
        m.dispose();
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Procedural Canvas Textures (zero external file fetches / zero 404s)
// ---------------------------------------------------------------------------

export function createSoftGlowTexture(
  innerRgba: string,
  midRgba: string,
  outerRgba = 'rgba(0,0,0,0)'
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.32, midRgba);
  g.addColorStop(1, outerRgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(opacity = 0.55): THREE.CanvasTexture {
  return createSoftGlowTexture(
    `rgba(0,0,0,${opacity})`,
    `rgba(0,0,0,${opacity * 0.42})`,
    'rgba(0,0,0,0)'
  );
}

export function createWoodFloorTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#241a13';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const tone = 28 + ((row * 19) % 14);
    ctx.fillStyle = `rgb(${tone + 12}, ${tone}, ${tone - 9})`;
    ctx.fillRect(0, y, 512, plankH - 2);

    // Subtle horizontal grain lines
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(0,0,0,0.18)' : 'rgba(255,220,180,0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gy = y + 3 + ((i * 11 + row * 7) % (plankH - 6));
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + ((i % 3) - 1) * 3, 340, gy - ((i % 3) - 1) * 2, 512, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = '#0e0a07';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
    const jointX = ((row * 173 + 90) % 440) + 32;
    ctx.fillRect(jointX, y, 2, plankH);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createAmpGrilleTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#141312';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = (x + y) % 16 === 0 ? '#2b2824' : '#1b1a18';
      ctx.fillRect(x, y, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Generates crisp electric guitar face texture featuring the signature "2255"
 * inscription from Claude's plan.
 */
export function createGuitar2255Texture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Rich satin sunburst / warm ebony-mahogany rock body
  const grad = ctx.createRadialGradient(256, 280, 40, 256, 260, 260);
  grad.addColorStop(0, '#c86a28');
  grad.addColorStop(0.55, '#6a2c14');
  grad.addColorStop(1, '#18110e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Cream vintage pickguard plate feel
  ctx.fillStyle = 'rgba(242, 232, 212, 0.92)';
  ctx.beginPath();
  ctx.roundRect(148, 120, 216, 290, 48);
  ctx.fill();

  // Crisp "2255" inscription on the guitar face
  ctx.fillStyle = '#141110';
  ctx.font = 'bold 84px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2255', 256, 336);

  // Subtle decorative pinstripe
  ctx.strokeStyle = 'rgba(20,17,16,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(188, 286);
  ctx.lineTo(324, 286);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createBrickWallTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#14100f';
  ctx.fillRect(0, 0, 512, 512);

  const bw = 64;
  const bh = 28;
  for (let r = 0; r < 20; r++) {
    const offset = r % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col < 10; col++) {
      const shade = 26 + (((r * 13 + col * 29) & 15) * 1.4);
      ctx.fillStyle = `rgb(${Math.round(shade + 8)}, ${Math.round(shade)}, ${Math.round(shade - 2)})`;
      ctx.fillRect(col * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
