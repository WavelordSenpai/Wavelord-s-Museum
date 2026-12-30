import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createSoftGlowTexture,
  createWoodFloorTexture,
  createWorldRenderer,
  disposeSceneResources,
  isSoftwareGl,
  scheduleNextFrame,
} from './threeUtils';
import {
  createForestFloorPbr,
  createPaleStonePbr,
  createTreeBarkPbr,
} from './pbrTextures';
import {
  playBlackoutScare,
  playDoorCreak,
  playFootstep,
  playHeartbeat,
  playWhisper,
} from './audio';

export interface WorldController {
  triggerAction: (action?: string) => void;
  setMoveInput?: (x: number, y: number) => void;
  completeNoteSequence?: () => void;
  pauseLook?: (paused: boolean) => void;
  dispose: () => void;
}

export interface SpecterCallbacks {
  onPointerLockChange?: (locked: boolean) => void;
  onStoryWord?: (text: string) => void;
  onPromptChange?: (prompt: string) => void;
  onOpenNote?: () => void;
  onBlackout?: (black: boolean) => void;
  onKickOut?: () => void;
}

const HOUSE_Z = -38;
const HOUSE_W = 8.4;
const HOUSE_D = 8.6;
const HOUSE_H = 3.8;
const DOOR_W = 1.9;
const DOOR_H = 2.65;
const DOOR_WORLD_Z = HOUSE_Z + HOUSE_D / 2;

function pathX(z: number): number {
  const fade = THREE.MathUtils.smoothstep(z, -33, -24);
  return (Math.sin(z * 0.13) * 2.5 + Math.cos(z * 0.055) * 0.85) * fade;
}

function groundHeightAt(x: number, z: number): number {
  const houseDistX = Math.max(0, Math.abs(x) - (HOUSE_W * 0.5 + 1.8));
  const houseDistZ = Math.max(0, Math.abs(z - HOUSE_Z) - (HOUSE_D * 0.5 + 2.2));
  const outsideHouse = THREE.MathUtils.smoothstep(Math.hypot(houseDistX, houseDistZ), 0, 4.5);

  const distPath = Math.abs(x - pathX(z));
  const bank = THREE.MathUtils.smoothstep(distPath, 1.8, 7.5);
  return (
    outsideHouse *
    bank *
    (Math.sin(x * 0.21) * 0.7 +
      Math.cos(z * 0.17) * 0.55 +
      Math.sin((x + z) * 0.09) * 0.35 +
      0.16)
  );
}

function buildDeadSlenderTreeGeometry(seed: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const rnd = (n: number) => {
    const x = Math.sin(seed * 73.1 + n * 41.9) * 43758.5453;
    return x - Math.floor(x);
  };

  const taperedTube = (
    pts: THREE.Vector3[],
    rStart: number,
    rEnd: number,
    tubularSegs: number,
    radialSegs: number
  ) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, tubularSegs, 1, radialSegs, false);
    const pos = geo.attributes.position;
    const center = new THREE.Vector3();
    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, center);
      const r = THREE.MathUtils.lerp(rStart, rEnd, t);
      for (let j = 0; j <= radialSegs; j++) {
        const idx = i * (radialSegs + 1) + j;
        pos.setXYZ(
          idx,
          center.x + (pos.getX(idx) - center.x) * r,
          center.y + (pos.getY(idx) - center.y) * r,
          center.z + (pos.getZ(idx) - center.z) * r
        );
      }
    }
    geo.computeVertexNormals();
    return geo;
  };

  const height = 13.0 + rnd(1) * 4.2;
  const leanX = (rnd(2) - 0.5) * 0.85;
  const leanZ = (rnd(3) - 0.5) * 0.85;
  parts.push(
    taperedTube(
      [
        new THREE.Vector3(0, -0.35, 0),
        new THREE.Vector3(leanX * 0.3, height * 0.32, leanZ * 0.25),
        new THREE.Vector3(leanX * 0.65, height * 0.68, leanZ * 0.6),
        new THREE.Vector3(leanX, height, leanZ),
      ],
      0.24,
      0.065,
      10,
      7
    )
  );

  for (let r = 0; r < 3; r++) {
    const ang = (r / 3) * Math.PI * 2 + rnd(10 + r) * 0.8;
    const rx = Math.cos(ang);
    const rz = Math.sin(ang);
    parts.push(
      taperedTube(
        [
          new THREE.Vector3(rx * 0.08, 0.72, rz * 0.08),
          new THREE.Vector3(rx * 0.44, 0.14, rz * 0.44),
          new THREE.Vector3(rx * 0.92, -0.22, rz * 0.92),
        ],
        0.11,
        0.025,
        5,
        5
      )
    );
  }

  for (let b = 0; b < 6; b++) {
    const tAttach = 0.36 + (b / 6) * 0.54;
    const ang = (b / 6) * Math.PI * 2 + rnd(20 + b) * 1.1;
    const bx = Math.cos(ang);
    const bz = Math.sin(ang);
    const base = new THREE.Vector3(leanX * tAttach, height * tAttach, leanZ * tAttach);
    const len = 1.6 + rnd(30 + b) * 1.9;
    const mid = new THREE.Vector3(
      base.x + bx * len * 0.55,
      base.y + 0.15 + (rnd(35 + b) - 0.5) * 0.5,
      base.z + bz * len * 0.55
    );
    const tip = new THREE.Vector3(
      base.x + bx * len,
      base.y - 0.15 + rnd(40 + b) * 1.05,
      base.z + bz * len
    );
    parts.push(taperedTube([base, mid, tip], 0.075, 0.015, 6, 5));

    const twigAng = ang + (rnd(50 + b) > 0.5 ? 0.65 : -0.65);
    const twigTip = new THREE.Vector3(
      mid.x + Math.cos(twigAng) * (len * 0.45),
      mid.y + 0.45 + rnd(55 + b) * 0.5,
      mid.z + Math.sin(twigAng) * (len * 0.45)
    );
    parts.push(taperedTube([mid, twigTip], 0.032, 0.009, 4, 4));
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('Failed to merge dead slender tree geometry');
  return merged;
}

function buildHandheldLamp() {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26282e,
    roughness: 0.45,
    metalness: 0.85,
  });

  const capProfile = [
    new THREE.Vector2(0.0, 0.19),
    new THREE.Vector2(0.025, 0.17),
    new THREE.Vector2(0.088, 0.11),
    new THREE.Vector2(0.118, 0.095),
    new THREE.Vector2(0.0, 0.095),
  ];
  group.add(new THREE.Mesh(new THREE.LatheGeometry(capProfile, 8), ironMat));

  const baseProfile = [
    new THREE.Vector2(0.0, -0.145),
    new THREE.Vector2(0.088, -0.12),
    new THREE.Vector2(0.096, -0.095),
    new THREE.Vector2(0.0, -0.095),
  ];
  group.add(new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 8), ironMat));

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), ironMat);
    bar.position.set(Math.cos(a) * 0.078, 0, Math.sin(a) * 0.078);
    group.add(bar);
  }

  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.032, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe4bc })
  );
  flame.scale.set(0.7, 1.45, 0.7);
  group.add(flame);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowTexture('rgba(255,228,185,0.68)', 'rgba(220,185,135,0.14)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(0.68, 0.68, 1);
  group.add(halo);

  const nearFill = new THREE.PointLight(0xffdcb0, 4.2, 5.2, 2.0);
  group.add(nearFill);

  return { group, flame, halo, nearFill };
}

/**
 * Dark slender silhouette entity + reaching hand for the ending cutscene.
 */
function buildSlenderEntity() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x09090c,
    roughness: 0.75,
    metalness: 0.1,
  });

  // Unnaturally tall slender torso & elongated legs
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 1.75, 10), bodyMat);
  torso.position.y = 1.9;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 14), bodyMat);
  head.scale.set(0.86, 1.24, 0.88);
  head.position.y = 3.05;
  group.add(head);

  // Subtle pale featureless face rim catching your lamp light up close
  const paleFace = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xbac0c8, roughness: 0.88 })
  );
  paleFace.scale.set(0.76, 1.08, 0.42);
  paleFace.position.set(0, 3.05, 0.17);
  group.add(paleFace);

  // Long thin limbs
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 1.25, 8), bodyMat);
    leg.position.set(s * 0.12, 0.62, 0);
    group.add(leg);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.036, 1.75, 8), bodyMat);
    arm.position.set(s * 0.34, 1.85, 0.04);
    arm.rotation.z = s * 0.08;
    group.add(arm);
  }

  return group;
}

function buildReachingHand() {
  const hand = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x050507 });

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), mat);
  palm.scale.set(1.0, 1.15, 0.35);
  hand.add(palm);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.9, 8), mat);
  wrist.position.y = -0.52;
  hand.add(wrist);

  // 5 long grasping fingers splayed toward the lens
  const angles = [-0.62, -0.28, 0.0, 0.28, 0.56];
  const lens = [0.28, 0.4, 0.44, 0.38, 0.3];
  angles.forEach((a, i) => {
    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, lens[i], 6), mat);
    finger.position.set(Math.sin(a) * 0.2, 0.22 + Math.cos(a) * 0.18, 0.04);
    finger.rotation.z = -a;
    finger.rotation.x = 0.22;
    hand.add(finger);
  });

  return hand;
}

/**
 * WANDERING SPECTER — FULL INTERACTIVE HORROR STORY
 * A) Smooth gliding walk, tiny gentle head bob
 * B) Closed front door — must tap to open with slow creak before walking inside
 * C) Folded letter on table — floats up & unfolds in 3D, "TAP TO OPEN LETTER" -> "READING..."
 * D) Reactive Poetry 3-try exit refusal (in ReactivePoetryOverlay)
 * E) Changed darker/twisted forest outside -> light stops -> locked look cutscene ->
 *    lamp blackouts + teleporting entity + reaching hand -> blackout kickout to museum
 */
export function mountWanderingSpecterWorld(
  container: HTMLElement,
  callbacks: SpecterCallbacks
): WorldController {
  const renderer = createWorldRenderer(container);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010102);
  const fog = new THREE.FogExp2(0x010102, 0.088);
  scene.fog = fog;

  const width = Math.max(1, container.clientWidth);
  const height = Math.max(1, container.clientHeight);
  const camera = new THREE.PerspectiveCamera(62, width / height, 0.08, 90);
  camera.position.set(pathX(6), 1.66, 6);

  const controls = new PointerLockControls(camera, renderer.domElement);
  const onLock = () => callbacks.onPointerLockChange?.(true);
  const onUnlock = () => callbacks.onPointerLockChange?.(false);
  controls.addEventListener('lock', onLock);
  controls.addEventListener('unlock', onUnlock);

  const ambient = new THREE.AmbientLight(0x10141c, 0.055);
  scene.add(ambient);

  // Handheld spotlight cone following camera look strictly
  const beamLight = new THREE.SpotLight(0xffe7c2, 58, 25, 0.44, 0.62, 1.55);
  beamLight.position.set(0.28, -0.18, -0.15);
  beamLight.target.position.set(0, -0.05, -10);
  beamLight.castShadow = !isSoftwareGl;
  beamLight.shadow.mapSize.set(1024, 1024);
  beamLight.shadow.bias = -0.0012;
  beamLight.shadow.normalBias = 0.025;
  camera.add(beamLight, beamLight.target);

  const coneGeo = new THREE.ConeGeometry(2.8, 12, 24, 1, true);
  coneGeo.translate(0, -6, 0);
  coneGeo.rotateX(Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffe8c8,
    transparent: true,
    opacity: 0.032,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beamCone = new THREE.Mesh(coneGeo, coneMat);
  beamCone.position.set(0.28, -0.2, -0.55);
  camera.add(beamCone);

  const lamp = buildHandheldLamp();
  lamp.group.position.set(0.36, -0.32, -0.68);
  camera.add(lamp.group);

  // Reaching hand attached to camera (hidden until final cutscene climax!)
  const reachingHand = buildReachingHand();
  reachingHand.position.set(0.05, -0.95, -0.65);
  reachingHand.visible = false;
  camera.add(reachingHand);

  scene.add(camera);

  // PBR textures
  const floorPbr = createForestFloorPbr(renderer, 18, 18);
  const barkPbr = createTreeBarkPbr(renderer, 1, 5);
  const stonePbr = createPaleStonePbr(renderer, 1, 1);
  const houseWoodTex = createWoodFloorTexture(renderer);

  // Forest floor terrain
  const groundGeo = new THREE.PlaneGeometry(120, 120, 64, 64);
  groundGeo.rotateX(-Math.PI / 2);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    gPos.setY(i, groundHeightAt(gPos.getX(i), gPos.getZ(i)));
  }
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(
    groundGeo,
    new THREE.MeshStandardMaterial({
      color: 0x565a62,
      map: floorPbr.map,
      normalMap: floorPbr.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: floorPbr.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
    })
  );
  ground.receiveShadow = true;
  scene.add(ground);

  // Winding pale stepping-stone path (shifts eerily when forest changes!)
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xbac0c9,
    map: stonePbr.map,
    normalMap: stonePbr.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: stonePbr.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
  });
  const slabShape = new THREE.Shape();
  slabShape.absellipse(0, 0, 0.92, 0.48, 0, Math.PI * 2, false, 0);
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 8,
  });
  slabGeo.rotateX(-Math.PI / 2);
  slabGeo.computeVertexNormals();

  const slabTransforms: Array<{ x: number; y: number; z: number; ry: number; s: number }> = [];
  const slabCount = 44;
  const slabs = new THREE.InstancedMesh(slabGeo, stoneMat, slabCount);
  slabs.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slabCount; i++) {
    const z = 8 - i * 0.95;
    if (z < DOOR_WORLD_Z + 0.6) continue;
    const x = pathX(z) + Math.sin(i * 1.7) * 0.24;
    const y = groundHeightAt(x, z) - 0.02;
    const ry = Math.sin(i * 1.2) * 0.22;
    const s = 0.78 + (i % 4) * 0.08;
    slabTransforms.push({ x, y, z, ry, s });
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, 1, s * 0.95);
    dummy.updateMatrix();
    slabs.setMatrixAt(slabTransforms.length - 1, dummy.matrix);
  }
  slabs.count = slabTransforms.length;
  slabs.computeBoundingSphere();
  scene.add(slabs);

  // Tall thin LEAFLESS Slender Man dead trees (kept inside forestGroup so they twist later!)
  const forestGroup = new THREE.Group();
  scene.add(forestGroup);
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d42,
    map: barkPbr.map,
    normalMap: barkPbr.normalMap,
    normalScale: new THREE.Vector2(1.8, 1.8),
    roughnessMap: barkPbr.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
  });

  const treeInstances: THREE.InstancedMesh[] = [];
  const treeBaseData: Array<Array<{ x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; sy: number; side: number }>> = [];
  const treeVariants = [
    buildDeadSlenderTreeGeometry(2.1),
    buildDeadSlenderTreeGeometry(6.8),
    buildDeadSlenderTreeGeometry(11.4),
  ];
  const perVariant = 38;
  treeVariants.forEach((geo, vIdx) => {
    const inst = new THREE.InstancedMesh(geo, barkMat, perVariant);
    inst.castShadow = true;
    inst.receiveShadow = true;
    const data: typeof treeBaseData[number] = [];
    for (let i = 0; i < perVariant; i++) {
      const idx = i * 3 + vIdx;
      const z = 14 - (idx / (perVariant * 3)) * 68 + ((idx * 17) % 10) * 0.22;
      const side = idx % 2 === 0 ? -1 : 1;
      const dist = 2.6 + ((idx * 29) % 175) * 0.09;
      let x = pathX(z) + side * dist;
      if (
        Math.abs(z - HOUSE_Z) < HOUSE_D * 0.5 + 3.0 &&
        Math.abs(x) < HOUSE_W * 0.5 + 3.2
      ) {
        x = side * (HOUSE_W * 0.5 + 3.8 + (idx % 6) * 0.9);
      }
      const s = 0.85 + ((idx * 19) % 38) * 0.015;
      const sy = s * (0.95 + (idx % 3) * 0.1);
      const y = groundHeightAt(x, z) - 0.1;
      const rx = ((idx % 5) - 2) * 0.014;
      const ry = idx * 2.1;
      const rz = ((idx % 7) - 3) * 0.014;
      data.push({ x, y, z, rx, ry, rz, s, sy, side });
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.set(s, sy, s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.computeBoundingSphere();
    treeInstances.push(inst);
    treeBaseData.push(data);
    forestGroup.add(inst);
  });

  // Low drifting mist
  const mistTex = createSoftGlowTexture('rgba(130,140,158,0.12)', 'rgba(60,68,82,0.03)');
  const mistSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 18; i++) {
    const z = 8 - i * 3.0;
    const x = pathX(z) + (i % 2 === 0 ? -3.0 : 3.0);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    sp.position.set(x, groundHeightAt(x, z) + 0.9, z);
    sp.scale.set(8.5, 2.7, 1);
    mistSprites.push(sp);
    scene.add(sp);
  }

  // Distant light orb that approaches slowly outside after reading the letter!
  const distantLight = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowTexture('rgba(235,244,255,0.9)', 'rgba(170,192,225,0.22)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  distantLight.position.set(0, 1.85, -14);
  distantLight.scale.set(2.4, 2.4, 1);
  distantLight.visible = false;
  scene.add(distantLight);

  // Dark slender entity (appears in the final outside teleport cutscene!)
  const entity = buildSlenderEntity();
  entity.visible = false;
  scene.add(entity);

  // =========================================================================
  // ABANDONED HOUSE (Closed Door -> Tap to Open -> Table -> Floating Letter)
  // =========================================================================
  const houseGroup = new THREE.Group();
  houseGroup.position.set(0, 0, HOUSE_Z);
  scene.add(houseGroup);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x3b332d,
    map: houseWoodTex,
    roughness: 0.94,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1a1716, roughness: 0.96 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x221c18, roughness: 0.92 });

  const houseFloor = new THREE.Mesh(
    new THREE.BoxGeometry(HOUSE_W, 0.16, HOUSE_D),
    new THREE.MeshStandardMaterial({ color: 0x4b4036, map: houseWoodTex, roughness: 0.88 })
  );
  houseFloor.position.y = 0.06;
  houseFloor.receiveShadow = true;
  houseGroup.add(houseFloor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(HOUSE_W, HOUSE_H, 0.24), wallMat);
  backWall.position.set(0, HOUSE_H / 2, -HOUSE_D / 2);
  houseGroup.add(backWall);

  for (const s of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.24, HOUSE_H, HOUSE_D), wallMat);
    sw.position.set(s * (HOUSE_W / 2), HOUSE_H / 2, 0);
    houseGroup.add(sw);
  }

  const sideFrontW = (HOUSE_W - DOOR_W) / 2;
  for (const s of [-1, 1]) {
    const fw = new THREE.Mesh(new THREE.BoxGeometry(sideFrontW, HOUSE_H, 0.24), wallMat);
    fw.position.set(s * (DOOR_W / 2 + sideFrontW / 2), HOUSE_H / 2, HOUSE_D / 2);
    houseGroup.add(fw);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, HOUSE_H - DOOR_H, 0.24), wallMat);
  lintel.position.set(0, DOOR_H + (HOUSE_H - DOOR_H) / 2, HOUSE_D / 2);
  houseGroup.add(lintel);

  for (const s of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, DOOR_H, 0.34), trimMat);
    jamb.position.set(s * (DOOR_W / 2), DOOR_H / 2, HOUSE_D / 2);
    houseGroup.add(jamb);
  }
  const headerTrim = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.28, 0.14, 0.34), trimMat);
  headerTrim.position.set(0, DOOR_H, HOUSE_D / 2);
  houseGroup.add(headerTrim);

  // CLOSED hinged door — player MUST tap it to swing it open with a slow creak!
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-DOOR_W / 2, 0, HOUSE_D / 2);
  const doorSlab = new THREE.Mesh(
    new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x2d221b, map: houseWoodTex, roughness: 0.9 })
  );
  doorSlab.position.set(DOOR_W / 2, DOOR_H / 2, 0);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x9b845c, metalness: 0.85, roughness: 0.32 })
  );
  knob.position.set(DOOR_W - 0.22, 1.12, 0.08);
  doorSlab.add(knob);
  doorPivot.add(doorSlab);
  doorPivot.rotation.y = 0; // STARTS FULLY CLOSED!
  houseGroup.add(doorPivot);

  for (const s of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(HOUSE_W * 0.62, 0.2, HOUSE_D + 1.1), roofMat);
    roof.position.set(s * (HOUSE_W * 0.24), HOUSE_H + 0.72, 0);
    roof.rotation.z = s * -0.34;
    houseGroup.add(roof);
  }
  const frontPorch = new THREE.Mesh(new THREE.BoxGeometry(HOUSE_W * 0.85, 0.16, 1.8), trimMat);
  frontPorch.position.set(0, 0.02, HOUSE_D / 2 + 0.9);
  houseGroup.add(frontPorch);

  // Subtle hanging bare bulb inside house
  const bulbCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), trimMat);
  bulbCord.position.set(0, HOUSE_H - 0.55, 0.2);
  houseGroup.add(bulbCord);
  const bulbMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd79e })
  );
  bulbMesh.position.set(0, HOUSE_H - 1.12, 0.2);
  houseGroup.add(bulbMesh);
  const houseBulbLight = new THREE.PointLight(0xffcb82, 15, 15, 1.65);
  houseBulbLight.position.set(0, HOUSE_H - 1.25, 0.2);
  houseGroup.add(houseBulbLight);

  // Faint slit glow peeking under the closed door to draw you forward
  const underDoorGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowTexture('rgba(255,205,130,0.48)', 'rgba(180,120,60,0.08)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  underDoorGlow.position.set(0, 0.22, HOUSE_D / 2 + 0.22);
  underDoorGlow.scale.set(2.8, 0.65, 1);
  houseGroup.add(underDoorGlow);

  // ONE TABLE inside
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0, 0.14, -0.5);
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x3b2c22, map: houseWoodTex, roughness: 0.85 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 1.15), tableMat);
  top.position.y = 0.86;
  tableGroup.add(top);
  for (const lx of [-0.78, 0.78]) {
    for (const lz of [-0.42, 0.42]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.86, 0.09), tableMat);
      leg.position.set(lx, 0.43, lz);
      tableGroup.add(leg);
    }
  }
  houseGroup.add(tableGroup);

  // FOLDED LETTER on the table — floats up & unfolds smoothly when tapped!
  const letterGroup = new THREE.Group();
  letterGroup.position.set(0, 0.92, -0.42);
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xf4eee2,
    emissive: 0xd8d0be,
    emissiveIntensity: 0.48,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const centerSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.38), paperMat);
  centerSheet.rotation.x = -Math.PI / 2;
  letterGroup.add(centerSheet);

  // Hinged left & right letter flaps that unfold flat in mid-air
  const leftFlapPivot = new THREE.Group();
  leftFlapPivot.position.set(-0.13, 0.004, 0);
  const leftFlap = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.38), paperMat);
  leftFlap.position.set(0.07, 0.001, 0);
  leftFlap.rotation.x = -Math.PI / 2;
  leftFlapPivot.add(leftFlap);
  leftFlapPivot.rotation.z = 0.04; // folded over!
  letterGroup.add(leftFlapPivot);

  const rightFlapPivot = new THREE.Group();
  rightFlapPivot.position.set(0.13, 0.006, 0);
  const rightFlap = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.38), paperMat);
  rightFlap.position.set(-0.07, 0.001, 0);
  rightFlap.rotation.x = -Math.PI / 2;
  rightFlapPivot.add(rightFlap);
  rightFlapPivot.rotation.z = -0.04; // folded over!
  letterGroup.add(rightFlapPivot);

  const letterHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowTexture('rgba(255,248,225,0.58)', 'rgba(220,210,190,0.1)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  letterHalo.position.set(0, 0.18, 0);
  letterHalo.scale.set(0.9, 0.9, 1);
  letterGroup.add(letterHalo);
  houseGroup.add(letterGroup);

  // =========================================================================
  // STATE: Smooth glide, door open, floating letter, twisted outside, cutscene
  // =========================================================================
  const keys = new Set<string>();
  const moveVec = new THREE.Vector2(0, 0);
  const velVec = new THREE.Vector2(0, 0); // damped glide velocity!
  const forwardDir = new THREE.Vector3();
  const rightDir = new THREE.Vector3();
  const moveEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  let lookPaused = false;
  let doorOpened = false;
  let doorTargetAngle = 0;
  let letterOpening = false;
  let letterAnimT = 0;
  let noteCompleted = false;
  let worldChanged = false;
  let cutsceneActive = false;
  let cutscenePhase:
    | 'none'
    | 'light_approach'
    | 'wait_dark'
    | 'teleport'
    | 'hand'
    | 'done' = 'none';
  let cutsceneTimer = 0;
  let teleportStep = 0;
  let cutsceneBaseYaw = 0;
  let cutsceneYawOffset = 0;
  let lampPower = 1.0;

  let bobPhase = 0;
  let lastStepSin = 0;
  let heartbeatAccum = 0;
  let lastPrompt = '';
  let nearDoor = false;
  let nearLetter = false;
  let dragLook: { x: number; y: number } | null = null;
  let dragMoved = false;

  const setPrompt = (p: string) => {
    if (p === lastPrompt) return;
    lastPrompt = p;
    callbacks.onPromptChange?.(p);
  };

  const triggeredStories = new Set<string>();
  const sayStory = (id: string, text: string, withWhisper = false) => {
    if (triggeredStories.has(id)) return;
    triggeredStories.add(id);
    callbacks.onStoryWord?.(text);
    if (withWhisper) playWhisper();
  };

  const startStoryTimer = window.setTimeout(() => {
    if (disposed) return;
    sayStory('start', 'Follow the pale path…');
  }, 550);
  let kickOutTimer: number | null = null;

  const transformOutsideWorld = () => {
    if (worldChanged) return;
    worldChanged = true;
    // Darker, thicker fog!
    fog.density = 0.118;

    // Twist all trees ominously leaning over the path
    treeInstances.forEach((inst, vIdx) => {
      const data = treeBaseData[vIdx];
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(d.rx + (i % 2 === 0 ? 0.12 : -0.1), d.ry + 0.55, d.rz - d.side * 0.16);
        dummy.scale.set(d.s * 1.08, d.sy * 1.12, d.s * 1.08);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    });

    // Shift stone stepping path eerily crooked
    slabTransforms.forEach((st, i) => {
      dummy.position.set(st.x + Math.sin(i * 2.3) * 0.65, st.y, st.z);
      dummy.rotation.set(0.06 * Math.sin(i), st.ry + (i % 2 === 0 ? 0.6 : -0.6), 0.05);
      dummy.scale.set(st.s * 0.9, 1, st.s * 0.9);
      dummy.updateMatrix();
      slabs.setMatrixAt(i, dummy.matrix);
    });
    slabs.instanceMatrix.needsUpdate = true;
  };

  const startCutscene = () => {
    if (cutsceneActive) return;
    cutsceneActive = true;
    cutscenePhase = 'light_approach';
    cutsceneTimer = 0;
    teleportStep = 0;
    velVec.set(0, 0);
    keys.clear();
    if (controls.isLocked) controls.unlock();
    setPrompt('');

    // Face straight down the changed dark forest path
    moveEuler.set(0, Math.PI, 0, 'YXZ'); // looking south (+Z) away from house!
    cutsceneBaseYaw = Math.PI;
    cutsceneYawOffset = 0;
    camera.quaternion.setFromEuler(moveEuler);

    distantLight.visible = true;
    distantLight.position.set(0, 1.85, camera.position.z + 21);
    sayStory('outside_changed', 'Something is wrong out here…', true);
  };

  const tryInteract = (): boolean => {
    if (lookPaused || cutsceneActive || letterOpening) return false;
    if (nearDoor && !doorOpened) {
      doorOpened = true;
      doorTargetAngle = 1.65;
      playDoorCreak();
      setPrompt('');
      sayStory('door_open', 'The door gives way…');
      return true;
    }
    if (nearLetter && !noteCompleted) {
      letterOpening = true;
      letterAnimT = 0;
      velVec.set(0, 0);
      keys.clear();
      playWhisper();
      setPrompt('READING...');
      if (controls.isLocked) controls.unlock();
      return true;
    }
    return false;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (lookPaused) return;
    if (!cutsceneActive && e.pointerType === 'mouse' && !controls.isLocked && !nearDoor && !nearLetter) {
      try {
        Promise.resolve(renderer.domElement.requestPointerLock?.()).catch(() => {});
      } catch {
        // Fallback drag look handles restricted iframes automatically
      }
    }
    dragLook = { x: e.clientX, y: e.clientY };
    dragMoved = false;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (lookPaused || (!dragLook && !controls.isLocked)) return;

    if (cutsceneActive) {
      // During cutscene: head can only turn slightly left/right!
      if (!dragLook) return;
      const dx = e.clientX - dragLook.x;
      cutsceneYawOffset = THREE.MathUtils.clamp(cutsceneYawOffset - dx * 0.0022, -0.28, 0.28);
      moveEuler.set(0, cutsceneBaseYaw + cutsceneYawOffset, 0, 'YXZ');
      camera.quaternion.setFromEuler(moveEuler);
      dragLook = { x: e.clientX, y: e.clientY };
      return;
    }

    if (controls.isLocked || !dragLook) return;
    const dx = e.clientX - dragLook.x;
    const dy = e.clientY - dragLook.y;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    moveEuler.setFromQuaternion(camera.quaternion, 'YXZ');
    moveEuler.y -= dx * 0.0042;
    moveEuler.x = THREE.MathUtils.clamp(moveEuler.x - dy * 0.0036, -0.95, 0.95);
    camera.quaternion.setFromEuler(moveEuler);
    dragLook = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = () => {
    if (lookPaused) return;
    if (!dragMoved || controls.isLocked) {
      tryInteract();
    }
    dragLook = null;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (lookPaused) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === 'e' || k === ' ' || k === 'enter') {
      if (tryInteract()) e.preventDefault();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.key.toLowerCase());
  };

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

  const noteWorldPos = new THREE.Vector3(0, 0.92, HOUSE_Z - 0.42);
  const teleportDistances = [16.5, 10.5, 5.2, 1.55];

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;

    const insideHouse =
      Math.abs(camera.position.x) < HOUSE_W * 0.5 - 0.2 &&
      Math.abs(camera.position.z - HOUSE_Z) < HOUSE_D * 0.5 - 0.15;

    // A) SILKY SMOOTH GLIDING WALK (zero jerky steps!)
    if (!lookPaused && !letterOpening && !cutsceneActive) {
      let inputFwd = moveVec.y;
      let inputStrafe = moveVec.x;
      if (keys.has('w') || keys.has('arrowup')) inputFwd += 1;
      if (keys.has('s') || keys.has('arrowdown')) inputFwd -= 1;
      if (keys.has('d') || keys.has('arrowright')) inputStrafe += 1;
      if (keys.has('a') || keys.has('arrowleft')) inputStrafe -= 1;

      const sprint = keys.has('shift') ? 1.38 : 1.0;
      const len = Math.hypot(inputFwd, inputStrafe);
      const nx = len > 1 ? inputStrafe / len : inputStrafe;
      const ny = len > 1 ? inputFwd / len : inputFwd;

      // Damped silky velocity glide
      velVec.x = THREE.MathUtils.damp(velVec.x, nx * 3.6 * sprint, 4.8, dt);
      velVec.y = THREE.MathUtils.damp(velVec.y, ny * 3.6 * sprint, 4.8, dt);

      const moveSpeed = Math.hypot(velVec.x, velVec.y);
      if (moveSpeed > 0.04) {
        camera.getWorldDirection(forwardDir);
        forwardDir.y = 0;
        if (forwardDir.lengthSq() > 0.0001) forwardDir.normalize();
        else forwardDir.set(0, 0, -1);
        rightDir.crossVectors(forwardDir, camera.up).normalize();

        let nextX = camera.position.x + (forwardDir.x * velVec.y + rightDir.x * velVec.x) * dt;
        let nextZ = camera.position.z + (forwardDir.z * velVec.y + rightDir.z * velVec.x) * dt;

        const wasInside = camera.position.z < DOOR_WORLD_Z;
        const inDoorOpening = doorOpened && Math.abs(nextX) <= DOOR_W * 0.5 - 0.22;

        if (!doorOpened && nextZ < DOOR_WORLD_Z + 0.72) {
          // Solid closed-door collision until player taps the door to open it
          nextZ = Math.max(nextZ, DOOR_WORLD_Z + 0.74);
          nextX = THREE.MathUtils.clamp(nextX, -2.8, 2.8);
        } else if (wasInside) {
          // Inside house bounds — allow smooth passage straight through the open doorway
          nextX = THREE.MathUtils.clamp(nextX, -HOUSE_W * 0.5 + 0.65, HOUSE_W * 0.5 - 0.65);
          if (inDoorOpening) {
            nextZ = Math.max(nextZ, HOUSE_Z - HOUSE_D * 0.5 + 0.75);
          } else {
            nextZ = THREE.MathUtils.clamp(nextZ, HOUSE_Z - HOUSE_D * 0.5 + 0.75, DOOR_WORLD_Z - 0.34);
          }
        } else {
          // Outside forest path bounds — allow stepping smoothly inside through the open doorway
          if (inDoorOpening && nextZ < DOOR_WORLD_Z + 0.4) {
            nextX = THREE.MathUtils.clamp(nextX, -(DOOR_W * 0.5 - 0.22), DOOR_W * 0.5 - 0.22);
            nextZ = Math.max(nextZ, HOUSE_Z - HOUSE_D * 0.5 + 0.75);
          } else {
            const cx = pathX(nextZ);
            nextX = THREE.MathUtils.clamp(nextX, cx - 3.6, cx + 3.6);
            nextZ = THREE.MathUtils.clamp(nextZ, DOOR_WORLD_Z + 0.38, 10);
          }
        }

        camera.position.x = nextX;
        camera.position.z = nextZ;

        // Tiny subtle floating bob + soft footsteps
        bobPhase += dt * (4.6 + moveSpeed * 0.5);
        const s = Math.sin(bobPhase);
        if (lastStepSin <= 0 && s > 0) {
          playFootstep(insideHouse);
        }
        lastStepSin = s;
      }

      const nowInside =
        Math.abs(camera.position.x) < HOUSE_W * 0.5 - 0.2 &&
        Math.abs(camera.position.z - HOUSE_Z) < HOUSE_D * 0.5 - 0.15;
      const baseY = (nowInside ? 0.14 : groundHeightAt(camera.position.x, camera.position.z)) + 1.66;
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        baseY + (moveSpeed > 0.1 ? Math.sin(bobPhase) * 0.022 : 0),
        7,
        dt
      );
    }

    // C) Floating + Unfolding 3D LETTER Animation!
    if (letterOpening) {
      letterAnimT = Math.min(1, letterAnimT + dt * 0.78);
      const ease = THREE.MathUtils.smoothstep(letterAnimT, 0, 1);

      // Float gracefully up from table toward your eyes
      const targetPos = new THREE.Vector3(0, 1.52, camera.position.z - 0.88);
      letterGroup.position.lerpVectors(
        new THREE.Vector3(0, 0.92, -0.42),
        houseGroup.worldToLocal(targetPos.clone()),
        ease
      );
      letterGroup.rotation.x = ease * (Math.PI / 2 - 0.08);
      letterGroup.scale.setScalar(1 + ease * 0.72);

      // Unfold both paper flaps wide open!
      leftFlapPivot.rotation.z = THREE.MathUtils.lerp(0.04, Math.PI, ease);
      rightFlapPivot.rotation.z = THREE.MathUtils.lerp(-0.04, -Math.PI, ease);

      if (letterAnimT >= 1) {
        letterOpening = false;
        callbacks.onOpenNote?.();
      }
    }

    // Trigger outside changed forest + entity cutscene when stepping back OUTSIDE after reading!
    if (noteCompleted && !cutsceneActive && camera.position.z > DOOR_WORLD_Z + 1.4) {
      startCutscene();
    }

    // E) ENTITY TELEPORT CUTSCENE -> REACHING HAND -> BLACKOUT KICKOUT
    if (cutsceneActive) {
      cutsceneTimer += dt;
      if (cutscenePhase === 'light_approach') {
        // Pale distant light slowly drifts toward player, then STOPS
        distantLight.position.z = THREE.MathUtils.damp(
          distantLight.position.z,
          camera.position.z + 11.5,
          0.9,
          dt
        );
        if (cutsceneTimer > 2.6) {
          cutscenePhase = 'wait_dark';
          cutsceneTimer = 0;
          distantLight.visible = false;
          entity.visible = true;
          entity.position.set(0, 0, camera.position.z + teleportDistances[0]);
          entity.rotation.y = Math.PI;
          playHeartbeat(0.75);
        }
      } else if (cutscenePhase === 'wait_dark') {
        // Lamp goes OUT!
        lampPower = 0.02;
        if (cutsceneTimer > 0.65) {
          playBlackoutScare(0.4 + teleportStep * 0.2);
          entity.position.set(
            (teleportStep % 2 === 0 ? -0.3 : 0.3) * (1 - teleportStep * 0.25),
            0,
            camera.position.z + teleportDistances[teleportStep]
          );
          cutscenePhase = 'teleport';
          cutsceneTimer = 0;
        }
      } else if (cutscenePhase === 'teleport') {
        // Lamp flickers back ON showing the entity teleported closer!
        lampPower = cutsceneTimer < 0.14 && Math.sin(elapsed * 70) > 0 ? 0.2 : 1.15;
        if (cutsceneTimer > (teleportStep === teleportDistances.length - 1 ? 0.72 : 1.05)) {
          teleportStep += 1;
          if (teleportStep < teleportDistances.length) {
            cutscenePhase = 'wait_dark';
            cutsceneTimer = 0;
            playHeartbeat(0.75 + teleportStep * 0.08);
          } else {
            cutscenePhase = 'hand';
            cutsceneTimer = 0;
            reachingHand.visible = true;
            playBlackoutScare(1.0);
          }
        }
      } else if (cutscenePhase === 'hand') {
        // Dark reaching hand lunges up toward the camera!
        reachingHand.position.y = THREE.MathUtils.damp(reachingHand.position.y, -0.04, 8.5, dt);
        reachingHand.position.z = THREE.MathUtils.damp(reachingHand.position.z, -0.34, 8.5, dt);
        lampPower = 0.9;
        if (cutsceneTimer > 0.72) {
          cutscenePhase = 'done';
          lampPower = 0;
          callbacks.onBlackout?.(true);
          kickOutTimer = window.setTimeout(() => {
            if (disposed) return;
            callbacks.onKickOut?.();
          }, 1150);
        }
      }
    }

    // Smooth slow door swing
    doorPivot.rotation.y = THREE.MathUtils.damp(doorPivot.rotation.y, doorTargetAngle, 1.45, dt);
    underDoorGlow.visible = !doorOpened;

    // Lamp flicker & lighting intensity
    const naturalFlick = 1 + Math.sin(elapsed * 7.8) * 0.03 + Math.cos(elapsed * 12.9) * 0.02;
    const effPower = lampPower * naturalFlick;
    beamLight.intensity = 58 * effPower;
    lamp.nearFill.intensity = 4.2 * effPower;
    lamp.halo.scale.setScalar(0.68 * Math.max(0.05, effPower));
    coneMat.opacity = 0.03 * effPower;

    lamp.group.position.x = 0.36 + Math.sin(bobPhase * 0.5) * 0.015;
    lamp.group.position.y = -0.32 + Math.sin(elapsed * 1.3) * 0.006;

    houseBulbLight.intensity = noteCompleted
      ? (Math.sin(elapsed * 34) > 0.2 ? 22 : 2.5)
      : 15 * (0.92 + Math.sin(elapsed * 10.5) * 0.08);

    // Proximity prompts
    if (!letterOpening && !cutsceneActive && !lookPaused) {
      const distDoor = Math.hypot(camera.position.x, camera.position.z - DOOR_WORLD_Z);
      const distNote = Math.hypot(camera.position.x - noteWorldPos.x, camera.position.z - noteWorldPos.z);

      nearDoor = !doorOpened && distDoor < 3.4;
      nearLetter = doorOpened && !noteCompleted && insideHouse && distNote < 3.4;

      if (nearDoor) setPrompt('TAP TO OPEN DOOR');
      else if (nearLetter) setPrompt('TAP TO OPEN LETTER');
      else setPrompt('');

      if (insideHouse && !noteCompleted) {
        sayStory('inside', 'One table. One letter.', true);
      }

      // Proximity heartbeat inside the house & near the door
      if (distNote < 20) {
        const closeness = THREE.MathUtils.clamp(1 - (distNote - 2) / 18, 0, 1);
        const bpm = noteCompleted ? 108 : 56 + closeness * 48;
        heartbeatAccum += dt;
        if (heartbeatAccum >= 60 / bpm) {
          heartbeatAccum = 0;
          playHeartbeat(0.28 + closeness * 0.65);
        }
      }
    }

    letterHalo.scale.setScalar(nearLetter ? 1.15 + Math.sin(elapsed * 4.5) * 0.14 : 0.78);

    // Drift low forest mist
    mistSprites.forEach((sp, i) => {
      sp.position.x += Math.sin(elapsed * 0.12 + i) * dt * 0.11;
    });

    renderer.render(scene, camera);
    scheduleNextFrame(renderer, tick, setHandle);
  };

  scheduleNextFrame(renderer, tick, setHandle);

  return {
    triggerAction: () => {
      tryInteract();
    },
    setMoveInput: (x: number, y: number) => {
      moveVec.set(x, y);
    },
    pauseLook: (paused: boolean) => {
      lookPaused = paused;
      if (paused && controls.isLocked) controls.unlock();
      if (paused) keys.clear();
    },
    completeNoteSequence: () => {
      noteCompleted = true;
      letterGroup.visible = false;
      doorTargetAngle = 2.0;
      transformOutsideWorld();
      playDoorCreak();
      playWhisper();
      setPrompt('');
      sayStory('leave_house', 'Go back outside…', true);
    },
    dispose: () => {
      disposed = true;
      window.clearTimeout(startStoryTimer);
      if (kickOutTimer !== null) window.clearTimeout(kickOutTimer);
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
      floorPbr.dispose();
      barkPbr.dispose();
      stonePbr.dispose();
      houseWoodTex.dispose();
      mistTex.dispose();
      disposeSceneResources(scene);
      try {
        renderer.forceContextLoss();
      } catch {
        // Ignore if context already lost
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
