import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GameAudio } from './audio.js?v=21';
import { buildGrandHorKhamComplex } from './buildings.js?v=21';
import { EntityManager, createHeadgear, attachThaiWarriorArmor } from './entities.js?v=21';
import { WildlifeManager } from './wildlife.js';
import { buildAyutthayaRiverAndVillage } from './ayutthaya.js?v=21';
import { buildAyutthayaLivingWorld } from './ayutthaya_life.js?v=21';
import { buildCaribbeanWorld } from './caribbean.js?v=21';
import { buildNarokDimension } from './narok.js?v=21';
import { buildHorseMesh } from './mounts.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { VFXManager } from './vfx.js?v=21';
import { createDetailedThaiSword, createDetailedFlintlockGun, createDetailedBow } from './weapons.js?v=2';
import { loadAllExternalAssets } from './assets_loader.js?v=21';
import { createSuryaChakraModel, createCosmicSkyDome } from './models_fx.js?v=21';

// ============================================================================
// 1. FALLBACK PROCEDURAL TEXTURES
// ============================================================================
function createCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const textures = {
  grass: createCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#2d4521';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = `rgb(${32 + Math.floor(Math.random() * 34)},${55 + Math.floor(Math.random() * 48)},${18 + Math.floor(Math.random() * 20)})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 2, 2 + Math.random() * 4);
    }
  }, 40, 40),
  plaster: createCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(0, 0, s, s);
  }, 6, 2),
  thaiRoof: createCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#8a1414';
    ctx.fillRect(0, 0, s, s);
  }, 4, 3),
  goldLeaf: createCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#d9a432';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 3500; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 238, 160, 0.38)' : 'rgba(155, 102, 16, 0.32)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 4, 4);
    }
  }, 3, 3),
  courtyard: createCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#cfc7b8';
    ctx.fillRect(0, 0, s, s);
  }, 18, 18),
};

// ============================================================================
// 2. SCENE, RENDERER (FULL HD / HiDPI), CAMERA & LIGHTING
// ============================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(80, window.innerWidth / window.innerHeight, 0.1, 1400);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
container.appendChild(renderer.domElement);

let _lastShadowBake = 0;
let _shadowBakeTimer = null;
function requestShadowBake(force = false) {
  if (!renderer.shadowMap.enabled) return;
  const now = performance.now();
  if (force || now - _lastShadowBake >= 250) {
    if (_shadowBakeTimer) { clearTimeout(_shadowBakeTimer); _shadowBakeTimer = null; }
    renderer.shadowMap.needsUpdate = true;
    _lastShadowBake = now;
  } else if (!_shadowBakeTimer) {
    _shadowBakeTimer = setTimeout(() => {
      _shadowBakeTimer = null;
      if (renderer.shadowMap.enabled) {
        renderer.shadowMap.needsUpdate = true;
        _lastShadowBake = performance.now();
      }
    }, Math.max(20, 250 - (now - _lastShadowBake)));
  }
}

// AAA Post-Processing Pipeline (Half-Res HDR Cinematic Bloom + ACES OutputPass!)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth / 2)), Math.max(1, Math.floor(window.innerHeight / 2))),
  0.18, 0.45, 0.94
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
let bloomEnabled = true;

// Real-Time Sky IBL Reflections (PMREMGenerator — makes gold, brass, water & armor gleam!)
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
const skyEnvScene = new THREE.Scene();
const skyEnv = new Sky();
skyEnv.scale.setScalar(200);
skyEnvScene.add(skyEnv);
let currentEnvRT = null;

const sky = new Sky();
sky.scale.setScalar(1000);
scene.add(sky);

const cosmicSkyDome = createCosmicSkyDome();
scene.add(cosmicSkyDome);

const fog = new THREE.FogExp2(0xd9a878, 0.0018);
scene.fog = fog;

const sunLight = new THREE.DirectionalLight(0xffcf87, 3.1);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 360;
const shadowD = 125;
sunLight.shadow.camera.left = -shadowD;
sunLight.shadow.camera.right = shadowD;
sunLight.shadow.camera.top = shadowD;
sunLight.shadow.camera.bottom = -shadowD;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.05;
scene.add(sunLight);

const hemiLight = new THREE.HemisphereLight(0xffdfb0, 0x2c3b22, 0.9);
scene.add(hemiLight);

// AAA Shadowless Cool-Sky Rim Light for crisp 3D silhouette separation (zero FPS cost!)
const rimLight = new THREE.DirectionalLight(0x90c2ff, 0.72);
rimLight.position.set(-85, 62, 110);
scene.add(rimLight);

// Lightweight Floating Golden Sun-Dust / Incense Motes (1 draw call!)
const dustCount = 180;
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  dustPos[i * 3] = (Math.random() - 0.5) * 90;
  dustPos[i * 3 + 1] = 1.5 + Math.random() * 14;
  dustPos[i * 3 + 2] = -95 + Math.random() * 140;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const sunDustPoints = new THREE.Points(
  dustGeo,
  new THREE.PointsMaterial({ color: 0xffe49e, size: 0.22, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
);
scene.add(sunDustPoints);

const flashlight = new THREE.SpotLight(0xfff4d6, 0, 58, Math.PI / 5.5, 0.45, 1.4);
camera.add(flashlight);
camera.add(flashlight.target);
flashlight.target.position.set(0, 0, -1);
scene.add(camera);

// ============================================================================
// 3. DEFORMABLE TERRAIN (REAL-TIME CRATERS!)
// ============================================================================
const craters = [];
function trailCenterX(z) {
  if (z < -6) return 0;
  return Math.sin(z * 0.055) * 8.0 + Math.sin(z * 0.022) * 4.0;
}

function getBaseTerrainHeight(x, z) {
  const palaceMaskX = THREE.MathUtils.smoothstep(Math.abs(x), 54, 76);
  const palaceMaskZ = z < -6 ? THREE.MathUtils.smoothstep(z, -20, -4) : 1.0;
  const palaceBlend = Math.max(palaceMaskX, palaceMaskZ);
  let h = Math.sin(x * 0.035) * Math.cos(z * 0.032) * 3.5 + Math.sin(x * 0.08 + z * 0.06) * 1.0;
  const distToTrail = Math.abs(x - trailCenterX(z));
  if (z > -20) {
    const trailFlatten = 1.0 - THREE.MathUtils.smoothstep(distToTrail, 2.5, 8.0);
    h = THREE.MathUtils.lerp(h, Math.max(0.2, h * 0.15), trailFlatten);
  }
  const base = THREE.MathUtils.lerp(0.8, Math.max(-1.0, h), palaceBlend);
  if (x > 110) {
    const seaDrop = THREE.MathUtils.smoothstep(x, 110, 145);
    return THREE.MathUtils.lerp(base, -8.0, seaDrop);
  }
  return base;
}

function getTerrainHeight(x, z) {
  let y = getBaseTerrainHeight(x, z);
  for (let i = 0; i < craters.length; i++) {
    const c = craters[i];
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.radius * 1.25) {
      const t = d / c.radius;
      if (t < 1.0) y -= Math.cos(t * Math.PI * 0.5) * c.depth;
      else y += Math.sin(((t - 1.0) / 0.25) * Math.PI) * c.depth * 0.22;
    }
  }
  return y;
}

const terrainGeo = new THREE.PlaneGeometry(1000, 1000, 128, 128); // Massive 1000x1000 deformable world!
terrainGeo.rotateX(-Math.PI / 2);
const posAttr = terrainGeo.attributes.position;
const colAttr = new THREE.Float32BufferAttribute(new Float32Array(posAttr.count * 3), 3);
const cGrass = new THREE.Color(0x3b5829), cTrail = new THREE.Color(0x8c7355), cPlaza = new THREE.Color(0xbdb4a2), tmpCol = new THREE.Color();

for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i), z = posAttr.getZ(i);
  posAttr.setY(i, getBaseTerrainHeight(x, z));
  const inPalace = Math.abs(x) < 55 && z < -10 && z > -116;
  const distTrail = Math.abs(x - trailCenterX(z));
  if (inPalace) tmpCol.copy(cPlaza);
  else if (z > -16 && distTrail < 4.2) tmpCol.copy(cTrail).lerp(cGrass, THREE.MathUtils.smoothstep(distTrail, 1.8, 4.2));
  else tmpCol.copy(cGrass);
  colAttr.setXYZ(i, tmpCol.r, tmpCol.g, tmpCol.b);
}
terrainGeo.setAttribute('color', colAttr);
terrainGeo.computeVertexNormals();

const terrainMesh = new THREE.Mesh(
  terrainGeo,
  new THREE.MeshStandardMaterial({ map: textures.grass, vertexColors: true, roughness: 0.92 })
);
terrainMesh.receiveShadow = true;
scene.add(terrainMesh);

function createTerrainCratersBatch(craterSpecs) {
  if (!craterSpecs || craterSpecs.length === 0) return;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < craterSpecs.length; i++) {
    const s = craterSpecs[i];
    const cx = s.center.x;
    const cz = s.center.z;
    const rMax = s.radius * 1.25;
    craters.push({ x: cx, z: cz, radius: s.radius, depth: s.depth });
    if (cx - rMax < minX) minX = cx - rMax;
    if (cx + rMax > maxX) maxX = cx + rMax;
    if (cz - rMax < minZ) minZ = cz - rMax;
    if (cz + rMax > maxZ) maxZ = cz + rMax;
  }

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i), vz = posAttr.getZ(i);
    if (vx < minX || vx > maxX || vz < minZ || vz > maxZ) continue;
    let affected = false;
    let maxScorch = 0;
    for (let j = 0; j < craterSpecs.length; j++) {
      const s = craterSpecs[j];
      const d = Math.hypot(vx - s.center.x, vz - s.center.z);
      if (d < s.radius * 1.25) {
        affected = true;
        const sc = 1 - Math.min(1, d / s.radius);
        if (sc > maxScorch) maxScorch = sc;
      }
    }
    if (affected) {
      posAttr.setY(i, getTerrainHeight(vx, vz));
      colAttr.setXYZ(
        i,
        THREE.MathUtils.lerp(colAttr.getX(i), 0.14, maxScorch * 0.85),
        THREE.MathUtils.lerp(colAttr.getY(i), 0.11, maxScorch * 0.85),
        THREE.MathUtils.lerp(colAttr.getZ(i), 0.09, maxScorch * 0.85)
      );
    }
  }
  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;
  terrainGeo.computeVertexNormals();
  if (palace && palace.updateCourtyardCraters) {
    palace.updateCourtyardCraters(getTerrainHeight, craterSpecs);
  }
  if (ayutthaya?.deformMoatForCraters) {
    ayutthaya.deformMoatForCraters(craterSpecs);
  }
  // Flood deep blast craters with realistic reflective water flowing in!
  if (ayutthaya?.waterMaterial) {
    craterSpecs.forEach((s) => {
      const bottomY = getTerrainHeight(s.center.x, s.center.z);
      if (bottomY < -0.35 && s.radius >= 5.0) {
        const poolY = Math.min(ayutthaya.waterLevel ?? 0.42, bottomY + Math.max(0.85, s.depth * 0.55));
        const pool = new THREE.Mesh(
          new THREE.CircleGeometry(s.radius * 0.88, 22),
          ayutthaya.waterMaterial
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(s.center.x, poolY, s.center.z);
        scene.add(pool);
        craterWaterPools.push({ mesh: pool, x: s.center.x, z: s.center.z, r: s.radius * 0.88, y: poolY });
      }
    });
  }
}

function createTerrainCrater(center, radius = 7.5, depth = 2.2) {
  createTerrainCratersBatch([{ center, radius, depth }]);
}

// ============================================================================
// 4. ASYNC WORLD INITIALIZATION WITH ALL REAL POLY HAVEN & GLB MODELS
// ============================================================================
let palace = null;
let ayutthaya = null;
let ayutthayaLife = null;
let caribbean = null;
let narok = null;
const playerKnockbackVel = new THREE.Vector3();
const dimensionFadeEl = document.getElementById('dimension-fade');
let entities = null;
let wildlife = null;
let playerAvatar = null;
let tpAvatar = null;
let isThirdPerson = false;
let cityBarrierActive = false;
let flightUnlocked = false;
let isFlying = false;
let secretAltarPos = null;
let secretAltarRing = null;
const craterWaterPools = [];
const underwaterTintEl = document.getElementById('underwater-tint');
let wasUnderwater = false;
const _savedCamPos = new THREE.Vector3();
let beamChargeState = null;
let suryaChargeState = null;
let cosmicSkyFade = 0;
let savedPresetBeforeSurya = 'golden';
const destructibleTrees = [];
const treeCountEl = document.getElementById('tree-count');
const killCountEl = document.getElementById('kill-count');
const destroyCountEl = document.getElementById('destroy-count');
const allyCountEl = document.getElementById('ally-count');
const songBar = document.getElementById('song-bar');
const songLyric = document.getElementById('song-lyric');
const eventToast = document.getElementById('event-toast');
const screenFlash = document.getElementById('screen-flash');
const btnStart = document.getElementById('btn-start');

let kills = 0, destroyedBuildings = 0, destroyedTrees = 0, shakeIntensity = 0, toastTimer = null;

function getWalkableGroundY(x, z) {
  if (narok?.isActive && narok.isActive()) return narok.getGroundY(x, z);
  if (x > 115 && caribbean?.getShipDeckInfo && !caribbean.isSailingPlayerShip()) {
    const deck = caribbean.getShipDeckInfo(x, z);
    if (deck) return deck.deckY;
  }
  if (x > 115 && caribbean?.getIslandGroundY) {
    const islY = caribbean.getIslandGroundY(x, z);
    if (islY !== null) return islY;
  }
  if (ayutthaya?.isOnBridge && ayutthaya.isOnBridge(x, z)) return 0.95;
  if (palace) {
    const structY = palace.getStructureFloorY(x, z);
    if (structY !== null) return structY;
  }
  return getTerrainHeight(x, z);
}

const audio = new GameAudio();
const vfx = new VFXManager(scene, getWalkableGroundY);
audio.onLyricChange = (line) => { songLyric.textContent = line; };

const _isTouchDefault = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const defaultUiPrefs = { gfxMode: _isTouchDefault ? 'balanced' : 'aaa', npMode: 'important', npScale: 1.0, toast: true, hints: true, voice: true, minimal: false };
let uiPrefs = { ...defaultUiPrefs };
try {
  const saved = JSON.parse(localStorage.getItem('horkham_ui_prefs') || 'null');
  if (saved && typeof saved === 'object') uiPrefs = { ...defaultUiPrefs, ...saved };
} catch {}

function saveUiPrefs() {
  try { localStorage.setItem('horkham_ui_prefs', JSON.stringify(uiPrefs)); } catch {}
}

function applyGraphicsQuality(mode = 'aaa') {
  renderer.setPixelRatio(1);
  if (mode === 'aaa') {
    renderer.shadowMap.enabled = true;
    sunLight.castShadow = true;
    if (sunLight.shadow.mapSize.x !== 2048) {
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.map?.dispose();
      sunLight.shadow.map = null;
    }
    bloomEnabled = true;
  } else if (mode === 'balanced') {
    renderer.shadowMap.enabled = true;
    sunLight.castShadow = true;
    if (sunLight.shadow.mapSize.x !== 1024) {
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.map?.dispose();
      sunLight.shadow.map = null;
    }
    bloomEnabled = false;
  } else {
    renderer.shadowMap.enabled = false;
    sunLight.castShadow = false;
    bloomEnabled = false;
  }
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
  requestShadowBake(true);
}

function applyUiPrefs() {
  applyGraphicsQuality(uiPrefs.gfxMode || 'aaa');
  audio.setVoiceEnabled(uiPrefs.voice);
  if (entities?.applyNameplateSettings) {
    entities.applyNameplateSettings(uiPrefs.npMode, uiPrefs.npScale);
  }
  hud?.classList.toggle('minimal-hud', !!uiPrefs.minimal);
  hud?.classList.toggle('hide-hints', !uiPrefs.hints);
  if (!uiPrefs.toast) eventToast.classList.add('hidden');
  document.querySelectorAll('#seg-gfx-mode button').forEach((b) => b.classList.toggle('active', b.dataset.val === (uiPrefs.gfxMode || 'aaa')));
  document.querySelectorAll('#seg-np-mode button').forEach((b) => b.classList.toggle('active', b.dataset.val === uiPrefs.npMode));
  document.querySelectorAll('#seg-np-size button').forEach((b) => b.classList.toggle('active', Number(b.dataset.val) === Number(uiPrefs.npScale)));
  const setT = (id, val) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('on', !!val);
    el.textContent = val ? 'เปิด' : 'ปิด';
  };
  setT('toggle-toast', uiPrefs.toast);
  setT('toggle-hints', uiPrefs.hints);
  setT('toggle-voice', uiPrefs.voice);
  setT('toggle-minimal', uiPrefs.minimal);
}

function showToast(msg) {
  if (!uiPrefs.toast) return;
  eventToast.textContent = msg;
  eventToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => eventToast.classList.add('hidden'), 2600);
}
function flashScreen(color, opacity = 0.45) {
  screenFlash.style.background = color;
  screenFlash.style.opacity = opacity;
  setTimeout(() => { screenFlash.style.opacity = 0; }, 110);
}

// First-person weapon holder
const weaponHolder = new THREE.Group();
camera.add(weaponHolder);
const swordVM = createDetailedThaiSword(0.82);
swordVM.position.set(0.42, -0.36, -0.68);
swordVM.rotation.set(-0.35, -0.25, 0.18);
weaponHolder.add(swordVM);

let gunVM = createDetailedFlintlockGun(0.95);
gunVM.position.set(0.32, -0.28, -0.58);
gunVM.visible = false;
let muzzleFlash = gunVM.getObjectByName('muzzleFlash');
weaponHolder.add(gunVM);

const orbVM = new THREE.Mesh(
  new THREE.SphereGeometry(0.11, 14, 14),
  new THREE.MeshBasicMaterial({ color: 0x7df3ff, transparent: true, opacity: 0.85 })
);
orbVM.position.set(0.38, -0.28, -0.62);
orbVM.visible = false;
weaponHolder.add(orbVM);

// Weapon 5: Royal Golden Bow (ธนูหลวง — unlocked after seizing the throne!)
const bowVM = new THREE.Group();
const bowBody = createDetailedBow(0.75);
bowBody.rotation.z = 0.15;
bowVM.add(bowBody);
const nockedArrow = new THREE.Mesh(
  new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6),
  new THREE.MeshBasicMaterial({ color: 0xffe484 })
);
nockedArrow.rotation.x = Math.PI / 2;
nockedArrow.position.set(0, 0, -0.2);
bowVM.add(nockedArrow);
bowVM.position.set(0.36, -0.24, -0.58);
bowVM.visible = false;
weaponHolder.add(bowVM);

// Weapon 6: Surya Chakra (สุริยจักร — พรสุริยเทพ!)
const suryaChakraVM = createSuryaChakraModel(0.22);
suryaChakraVM.group.position.set(0.34, -0.22, -0.58);
suryaChakraVM.group.rotation.x = Math.PI / 2;
suryaChakraVM.group.visible = false;
weaponHolder.add(suryaChakraVM.group);

let royalGearUnlocked = false;
let playerHorse = null;
let isRidingHorse = false;
const playerArrows = [];

// Weapon Lightning Infusion Visuals (Press R!)
let weaponInfused = false;
const infuseSparks = new THREE.Group();
for (let i = 0; i < 6; i++) {
  const sp = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.032, 0),
    new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffffff : 0x6bf0ff })
  );
  infuseSparks.add(sp);
}
infuseSparks.visible = false;
weaponHolder.add(infuseSparks);

let activeWeapon = 1, weaponAnim = 0;
function selectWeapon(num) {
  if (num === 5 && !royalGearUnlocked) {
    showToast('🏹 ยึดบัลลังก์ (กด G) เพื่อปลดล็อกธนูหลวงและม้าทรง!');
    return;
  }
  activeWeapon = num;
  swordVM.visible = num === 1;
  gunVM.visible = num === 2;
  orbVM.visible = num === 3 || num === 4;
  bowVM.visible = num === 5;
  suryaChakraVM.group.visible = num === 6;
  if (num === 3) orbVM.material.color.setHex(0x7df3ff);
  if (num === 4) orbVM.material.color.setHex(0xff5a1f);
  [1, 2, 3, 4, 5, 6].forEach((n) => {
    const el = document.getElementById(`slot-${n}`);
    if (el) el.classList.toggle('selected', n === num);
  });
}

function updateWeaponSlotLabels() {
  const s1 = document.querySelector('#slot-1 .power-name');
  const s2 = document.querySelector('#slot-2 .power-name');
  const s3 = document.querySelector('#slot-3 .power-name');
  const s4 = document.querySelector('#slot-4 .power-name');
  const s5 = document.querySelector('#slot-5 .power-name');
  if (weaponInfused) {
    if (s1) s1.textContent = '⚔️🔥 ดาบเพลิงสายฟ้า';
    if (s2) s2.textContent = '🔫⚡ ปืนสายฟ้าแผ่';
    if (s3) s3.textContent = '⚡⚡ มหาบีมสายฟ้าล้างเมือง';
    if (s4) s4.textContent = '☄️🔥 อุกาบาตฝนเพลิงยักษ์';
    if (s5) s5.textContent = '🏹⚡ ธนูศักดิ์สิทธิ์ (สายฟ้าพระอินทร์)';
  } else {
    if (s1) s1.textContent = '⚔️ ดาบหลวง';
    if (s2) s2.textContent = '🔫 ปืนคาบศิลา';
    if (s3) s3.textContent = '⚡ สายฟ้าฟาด';
    if (s4) s4.textContent = '☄️ พลังทำลายล้าง';
    if (s5) s5.textContent = '🏹 ธนูหลวง';
  }
}

function toggleWeaponInfusion() {
  weaponInfused = !weaponInfused;
  infuseSparks.visible = weaponInfused;
  updateWeaponSlotLabels();
  if (weaponInfused) {
    audio.playLightning();
    flashScreen('rgba(100, 235, 255, 0.35)', 0.35);
    showToast('⚡ เติมพลังสายฟ้าใส่อาวุธแล้ว! (3: มหาบีมล้างเมือง / 4: ฝนเพลิงอุกาบาตยักษ์)');
  } else {
    showToast('ปิดพลังสายฟ้าเคลือบอาวุธ');
  }
}

function seededRand(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

let instTrunk = null, instCanopy1 = null, instCanopy2 = null;
const dummyTree = new THREE.Object3D();

function destroyTreesInRadius(center, radius) {
  let changed = false;
  for (let i = 0; i < destructibleTrees.length; i++) {
    const t = destructibleTrees[i];
    if (!t.alive) continue;
    if (Math.hypot(t.x - center.x, t.z - center.z) <= radius) {
      t.alive = false;
      destroyedTrees++;
      treeCountEl.textContent = destroyedTrees;
      dummyTree.position.set(0, -100, 0);
      dummyTree.scale.set(0, 0, 0);
      dummyTree.updateMatrix();
      instTrunk.setMatrixAt(i, dummyTree.matrix);
      instCanopy1.setMatrixAt(i, dummyTree.matrix);
      instCanopy2.setMatrixAt(i, dummyTree.matrix);
      vfx.spawnTreeDestruction(new THREE.Vector3(t.x, t.y, t.z));
      changed = true;
    }
  }
  if (changed && instTrunk) {
    instTrunk.instanceMatrix.needsUpdate = true;
    instCanopy1.instanceMatrix.needsUpdate = true;
    instCanopy2.instanceMatrix.needsUpdate = true;
  }
}

async function initWorld() {
  btnStart.textContent = '⏳ กำลังโหลดโมเดล 3D จริง...';
  btnStart.disabled = true;

  const externalAssets = await loadAllExternalAssets();
  vfx.setExternalTextures(externalAssets.textures);

  // Build Seated Player Sovereign Avatar for 3rd-Person Throne Camera!
  if (externalAssets.soldierGLTF) {
    const avatarGroup = new THREE.Group();
    const model = SkeletonUtils.clone(externalAssets.soldierGLTF.scene);
    model.rotation.y = Math.PI; // Face +Z away from throne backrest!
    model.scale.setScalar(1.16);
    const goldCrimson = new THREE.Color(0xffc436);
    model.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = false;
        c.material = c.material.clone();
        c.material.color.lerp(goldCrimson, 0.62);
      }
    });
    avatarGroup.add(model);

    // Initialize rest pose once via mixer.update(0), then bend legs into seated posture
    const mixer = new THREE.AnimationMixer(model);
    const idleClip = externalAssets.soldierGLTF.animations.find((a) => a.name === 'Idle') || externalAssets.soldierGLTF.animations[0];
    if (idleClip) {
      mixer.clipAction(idleClip).play();
      mixer.update(0);
    }

    let headBone = null, rightHandBone = null;
    let lUpLeg = null, rUpLeg = null, lLeg = null, rLeg = null;
    model.traverse((node) => {
      if (!node.isBone) return;
      if (node.name.includes('Head') && !headBone) headBone = node;
      if (node.name.includes('RightHand') && !rightHandBone) rightHandBone = node;
      if (node.name.includes('LeftUpLeg') && !lUpLeg) lUpLeg = node;
      if (node.name.includes('RightUpLeg') && !rUpLeg) rUpLeg = node;
      if (node.name.includes('LeftLeg') && !lLeg) lLeg = node;
      if (node.name.includes('RightLeg') && !rLeg) rLeg = node;
    });

    // Natural seated bend on Mixamo hips/knees
    if (lUpLeg) lUpLeg.rotation.x = -1.45;
    if (rUpLeg) rUpLeg.rotation.x = -1.45;
    if (lLeg) lLeg.rotation.x = 1.45;
    if (rLeg) rLeg.rotation.x = 1.45;

    if (headBone) {
      const crown = createHeadgear('crown');
      crown.scale.setScalar(104); // 1.15x grand sovereign crown
      crown.position.set(0, 8, 0);
      headBone.add(crown);
    }
    if (rightHandBone) {
      const royalSword = createDetailedThaiSword(1.05);
      royalSword.rotation.set(Math.PI / 2, 0, 0);
      royalSword.scale.multiplyScalar(92);
      rightHandBone.add(royalSword);
    }

    avatarGroup.visible = false;
    scene.add(avatarGroup);
    playerAvatar = avatarGroup;

    // Build Standing Animated 3rd-Person Avatar (toggle with C!) — uses realistic human_male.glb!
    const tpGroup = new THREE.Group();
    const useHumanTp = !!externalAssets.humanMaleGLTF;
    const tpModel = SkeletonUtils.clone(useHumanTp ? externalAssets.humanMaleGLTF.scene : externalAssets.soldierGLTF.scene);
    tpModel.rotation.y = Math.PI;
    tpModel.scale.setScalar(1.14);
    tpModel.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = false;
        const mName = c.material?.name || '';
        if (useHumanTp && /Headwear/i.test(mName)) { c.visible = false; return; }
        c.material = c.material.clone();
        if (!useHumanTp || /Outfit|Footwear|Body/i.test(mName)) {
          c.material.color.lerp(goldCrimson, useHumanTp ? 0.52 : 0.6);
        }
      }
    });
    if (useHumanTp) attachThaiWarriorArmor(tpModel, { roleColor: 0x8a1814, isRoyal: true });
    tpGroup.add(tpModel);
    const tpMixer = new THREE.AnimationMixer(tpModel);
    const tpActions = {};
    if (useHumanTp && externalAssets.soldierGLTF?.animations) {
      const boneNames = new Set();
      tpModel.traverse((n) => { if (n.name) boneNames.add(n.name); });
      const qRoot = externalAssets.soldierGLTF.scene.children[0]?.quaternion?.clone()
        || new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
      const qTmp = new THREE.Quaternion();
      externalAssets.soldierGLTF.animations.forEach((clip) => {
        if (clip.name === 'TPose') return;
        const tracks = [];
        clip.tracks.forEach((tr) => {
          if (!tr.name.endsWith('.quaternion')) return;
          const stripped = tr.name.replace(/^mixamorig:?/, '');
          const nodeName = stripped.split('.')[0];
          if (!boneNames.has(nodeName)) return;
          const c = tr.clone();
          c.name = stripped;
          if (nodeName === 'Hips') {
            for (let i = 0; i < c.values.length; i += 4) {
              qTmp.set(c.values[i], c.values[i + 1], c.values[i + 2], c.values[i + 3]);
              qTmp.premultiply(qRoot);
              c.values[i] = qTmp.x;
              c.values[i + 1] = qTmp.y;
              c.values[i + 2] = qTmp.z;
              c.values[i + 3] = qTmp.w;
            }
          }
          tracks.push(c);
        });
        if (tracks.length > 0) {
          const retargeted = new THREE.AnimationClip(clip.name, clip.duration, tracks);
          tpActions[clip.name] = tpMixer.clipAction(retargeted);
        }
      });
    } else {
      externalAssets.soldierGLTF.animations.forEach((clip) => { tpActions[clip.name] = tpMixer.clipAction(clip); });
    }
    if (tpActions['Idle']) tpActions['Idle'].play();
    let tpHead = null, tpHand = null;
    tpModel.traverse((n) => {
      if (!n.isBone) return;
      if (n.name.includes('Head') && !tpHead) tpHead = n;
      if (n.name.includes('RightHand') && !tpHand) tpHand = n;
    });
    const tpBoneScale = useHumanTp ? 1.0 : 92;
    if (tpHead) {
      const cMesh = createHeadgear('crown');
      cMesh.scale.setScalar(useHumanTp ? 0.96 : 102);
      cMesh.position.set(0, useHumanTp ? 0.05 : 8, useHumanTp ? 0.01 : 0);
      tpHead.add(cMesh);
    }
    if (tpHand) {
      const sMesh = createDetailedThaiSword(1.05);
      sMesh.rotation.set(Math.PI / 2, 0, 0);
      sMesh.scale.multiplyScalar(tpBoneScale);
      tpHand.add(sMesh);
    }
    tpGroup.visible = false;
    scene.add(tpGroup);
    tpAvatar = { group: tpGroup, model: tpModel, mixer: tpMixer, actions: tpActions, currentAnim: 'Idle' };
  }

  // Upgrade FPS Gun Viewmodel to REAL photoscanned Poly Haven Rifle!
  if (externalAssets.models.rifle) {
    weaponHolder.remove(gunVM);
    gunVM = new THREE.Group();
    const realRifle = externalAssets.models.rifle.clone(true);
    realRifle.scale.setScalar(1.35);
    realRifle.rotation.set(0, Math.PI / 2, 0);
    gunVM.add(realRifle);
    muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0 })
    );
    muzzleFlash.position.set(0, 0.14, -0.95);
    gunVM.add(muzzleFlash);
    gunVM.position.set(0.32, -0.34, -0.58);
    gunVM.visible = activeWeapon === 2;
    weaponHolder.add(gunVM);
  }

  // Build Grand Hor Kham Palace with real Poly Haven cannons, royal chair, lanterns & PBR textures!
  palace = buildGrandHorKhamComplex(scene, textures, 0.8, externalAssets);

  // Build Ayutthaya-style River Moat, Bridges & Destructible Riverside Thai Stilt Houses!
  ayutthaya = buildAyutthayaRiverAndVillage(scene, palace.mats, 0.8);
  ayutthaya.houses.forEach((h) => {
    palace.destructibles.push(h);
    if (h.colliders) h.colliders.forEach((c) => palace.colliders.push(c));
  });

  // Build Narok Underworld Dimension (hidden until Divine Wrath drags player to Hell!)
  narok = buildNarokDimension(scene, externalAssets, vfx, audio, {
    showToast,
    onKill: () => { kills++; killCountEl.textContent = kills; },
    onPlayerKnockback: (impulse) => {
      playerKnockbackVel.add(impulse);
      shakeIntensity = Math.max(shakeIntensity, 1.3);
      flashScreen('rgba(255, 65, 25, 0.55)', 0.45);
    },
  });

  // Build Living Ayutthaya Island Community (Market, Food Stalls, Rice Paddies, Boats, Temple & Monks, Village Clinic!)
  ayutthayaLife = buildAyutthayaLivingWorld(scene, palace.mats, externalAssets, getTerrainHeight, ayutthaya);

  // Build Caribbean Ocean, Islands, Sea Fortresses, Pirate & Navy Fleets & Summonable Ship!
  caribbean = buildCaribbeanWorld(scene, externalAssets, vfx, audio, {
    showToast,
    onKill: () => { kills++; killCountEl.textContent = kills; },
    onTsunamiRingSweep: (origin, radius, power) => {
      // 360° circular wave sweeps INLAND destroying buildings, uprooting trees, and sweeping people!
      const samples = 12;
      for (let i = 0; i < samples; i++) {
        const ang = (i / samples) * Math.PI * 2;
        const wx = origin.x + Math.cos(ang) * radius;
        const wz = origin.z + Math.sin(ang) * radius;
        const pt = new THREE.Vector3(wx, getTerrainHeight(wx, wz), wz);
        damageBuildingsInRadius(pt, 18, Math.round(700 * power), false, true, 'divine');
        destroyTreesInRadius(pt, 18);
        if (entities) entities.damageEnemiesInRadius(pt, 18, Math.round(320 * power), 'divine');
        if (wildlife) wildlife.damageInRadius(pt, 18, Math.round(320 * power));
      }
      shakeIntensity = Math.max(shakeIntensity, 0.55);
    },
  });

  // Populate ULTRA-FAST InstancedMesh Forest (420 Destructible Trees across vast landmass in just 3 draw calls = 60 FPS!)
  const rand = seededRand(2026);
  for (let i = 0; i < 420; i++) {
    const x = -280 + rand() * 380, z = -260 + rand() * 520;
    if (x > 105) continue;
    if (Math.abs(x) < 58 && z < -6 && z > -118) continue;
    if (z < 20 && z > -18 && Math.abs(x) < 20) continue;
    if (z >= -16 && Math.abs(x - trailCenterX(z)) < 7.0) continue;
    destructibleTrees.push({ x, y: getTerrainHeight(x, z), z, s: 0.8 + rand() * 1.15, rot: rand() * Math.PI * 2, alive: true });
  }

  const tGeo = new THREE.CylinderGeometry(0.28, 0.52, 6.0, 6); tGeo.translate(0, 3.0, 0);
  const c1Geo = new THREE.ConeGeometry(3.4, 6.4, 6); c1Geo.translate(0, 7.0, 0);
  const c2Geo = new THREE.ConeGeometry(2.4, 5.6, 6); c2Geo.translate(0, 10.4, 0);
  instTrunk = new THREE.InstancedMesh(tGeo, new THREE.MeshStandardMaterial({ color: 0x452e1d, roughness: 0.95 }), destructibleTrees.length);
  instCanopy1 = new THREE.InstancedMesh(c1Geo, new THREE.MeshStandardMaterial({ color: 0x26481f, roughness: 0.88 }), destructibleTrees.length);
  instCanopy2 = new THREE.InstancedMesh(c2Geo, new THREE.MeshStandardMaterial({ color: 0x356129, roughness: 0.84 }), destructibleTrees.length);
  destructibleTrees.forEach((t, i) => {
    dummyTree.position.set(t.x, t.y - 0.2, t.z);
    dummyTree.rotation.set(0, t.rot, 0);
    dummyTree.scale.set(t.s, t.s * 1.05, t.s);
    dummyTree.updateMatrix();
    instTrunk.setMatrixAt(i, dummyTree.matrix);
    instCanopy1.setMatrixAt(i, dummyTree.matrix);
    instCanopy2.setMatrixAt(i, dummyTree.matrix);
  });
  scene.add(instTrunk, instCanopy1, instCanopy2);

  // Build Secret Forest Celestial Shrine (จุดลับในป่า: แท่นอัญเชิญ 5 มหาเทพ & ปลดล็อกบิน!)
  {
    const saX = -64, saZ = 44;
    const saY = getTerrainHeight(saX, saZ);
    secretAltarPos = new THREE.Vector3(saX, saY, saZ);
    const altarGroup = new THREE.Group();
    altarGroup.position.set(saX, saY, saZ);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.8, 0.4, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b2c5e, roughness: 0.55, metalness: 0.45 })
    );
    disc.position.y = 0.2;
    altarGroup.add(disc);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.16, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd966, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.65;
    altarGroup.add(outerRing);
    secretAltarRing = outerRing;

    const crystalColors = [0xffa812, 0x38bdf8, 0xa855f7, 0x60a5fa, 0xfde047];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const cr = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshBasicMaterial({ color: crystalColors[i] })
      );
      cr.position.set(Math.cos(a) * 3.4, 1.8, Math.sin(a) * 3.4);
      altarGroup.add(cr);
    }

    const skyPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 2.2, 75, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffdf7a,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    skyPillar.position.y = 37.5;
    altarGroup.add(skyPillar);
    scene.add(altarGroup);
  }

  // Spawn Rigged GLB Characters with Tactical AI Callbacks
  entities = new EntityManager(scene, getWalkableGroundY, audio, vfx, {
    onKill: (enemy) => {
      kills++;
      killCountEl.textContent = kills;
      if (enemy.type === 'king') showToast('👑 เจ้าหลวงหอคำสิ้นพระชนม์แล้ว!');
    },
    onPlayerHit: () => {
      flashScreen('radial-gradient(circle, transparent 48%, rgba(255, 210, 75, 0.5) 100%)', 0.6);
    },
    onGroundImpact: (impactPos, radius, depth) => {
      createTerrainCrater(impactPos, radius, depth);
      destroyTreesInRadius(impactPos, radius + 2);
    },
    onAllyChange: (aliveAllies) => {
      allyCountEl.textContent = aliveAllies;
    },
    onGateDamage: (dmg, hitPos) => {
      if (palace?.cityGateRec && !palace.cityGateRec.destroyed) {
        damageSpecificBuilding(palace.cityGateRec, dmg, hitPos);
      }
    },
    onPurohitWallDamage: (center, radius, dmg) => {
      // Purohit magic ONLY damages city walls, NEVER Hor Kham or props!
      damageBuildingsInRadius(center, radius, dmg, true, false, 'magic');
    },
    onInvaderBuildingDamage: (center, radius, dmg, tier = 'normal') => {
      // Invader war elephants & cannonballs destroy riverside houses & city walls (Mahabharata = divine!)
      if (!palace) return;
      palace.destructibles.forEach((b) => {
        if (!b.destroyed && (b.isRiversideHouse || b.isCityWall)) {
          if (b.worldPos.distanceTo(center) <= radius + b.radius) {
            damageSpecificBuilding(b, dmg, center, false, tier);
          }
        }
      });
    },
    onBossCityDamage: (center, radius, dmg, tier = 'divine', sourcePos = null) => {
      // Mahabharata bosses destroy ALL city buildings, palaces, chedis, walls, gate & trees (unless barrier blocks!)
      damageBuildingsInRadius(center, radius, dmg, false, false, tier, sourcePos);
      if (!(cityBarrierActive && isInsideCityPoint(center) && sourcePos && !isInsideCityPoint(sourcePos))) {
        destroyTreesInRadius(center, radius * 0.85);
      }
    },
    onThroneSeized: () => {
      // Restore full city, craters, and trees!
      if (palace && palace.restoreFullCity) palace.restoreFullCity();
      resetTerrainAndTrees();
      destroyedBuildings = 0;
      destroyCountEl.textContent = '0';

      // Unlock Royal Bow (5) & spawn Royal White Warhorse (X)!
      royalGearUnlocked = true;
      const s5 = document.getElementById('slot-5');
      if (s5) s5.classList.remove('locked-slot');
      if (!playerHorse) {
        playerHorse = buildHorseMesh(0xf5f0e6);
        const hy = getWalkableGroundY(6.5, -58);
        playerHorse.group.position.set(6.5, hy, -58);
        scene.add(playerHorse.group);
      }
      showToast('✨ เมืองได้รับการฟื้นฟูทั้งหมด! ปลดล็อก 🏹 ธนูหลวง (กด 5) และ 🐎 ม้าทรงเจ้าหลวง (กด X)');
    },
    onKingJudgmentPrompt: () => {
      if (controls.isLocked) controls.unlock();
      const modal = document.getElementById('king-choice-modal');
      if (modal) modal.classList.remove('hidden');
    },
    onDivineWrathStart: () => {
      // Blood-crimson apocalypse sky eclipse!
      fog.color.setHex(0x4a0808);
      fog.density = 0.0052;
      sunLight.color.setHex(0xff3318);
      sunLight.intensity = 2.4;
      flashScreen('rgba(255, 25, 10, 0.85)', 0.9);
      shakeIntensity = 2.8;
    },
    onWrathDefeated: () => {
      applyPreset('golden');
      flashScreen('rgba(255, 245, 200, 0.85)', 0.9);
      shakeIntensity = 1.4;
    },
    onPlayerDivineLaunch: (impulse) => {
      playerKnockbackVel.copy(impulse);
      isRidingHorse = false;
      isSeatedOnThrone = false;
      shakeIntensity = Math.max(shakeIntensity, 1.9);
      flashScreen('rgba(255, 50, 15, 0.65)', 0.55);
    },
    onEnterNarok: () => {
      if (dimensionFadeEl) dimensionFadeEl.classList.add('active');
      setTimeout(() => {
        if (!narok) return;
        narok.enter();
        if (caribbean?.setVisible) caribbean.setVisible(false);
        if (ayutthayaLife?.setVisible) ayutthayaLife.setVisible(false);
        if (terrainMesh) terrainMesh.visible = false;
        if (instTrunk) instTrunk.visible = false;
        if (instCanopy1) instCanopy1.visible = false;
        if (instCanopy2) instCanopy2.visible = false;
        const sp = narok.getSpawnPos();
        camera.position.copy(sp);
        playerKnockbackVel.set(0, 0, 0);
        isFlying = false;
        isRidingHorse = false;
        isSeatedOnThrone = false;
        fog.color.setHex(0x1f0506);
        fog.density = 0.0095;
        sunLight.color.setHex(0xff5a22);
        sunLight.intensity = 1.6;
        setTimeout(() => { if (dimensionFadeEl) dimensionFadeEl.classList.remove('active'); }, 600);
      }, 900);
    },
    onSingerKilled: () => {
      singerAliveForBgm = false;
      if (!mahabharataBgmActive) setYoutubeBgm(null);
    },
    onSingerRevived: () => {
      singerAliveForBgm = true;
      if (!mahabharataBgmActive && !ytBgmMuted) setYoutubeBgm(SINGER_YT_ID);
    },
    onDeityWorldDamage: (pos, radius, bDmg, craterR, craterD, originPos) => {
      damageBuildingsInRadius(pos, radius, bDmg, false, true, 'divine', originPos);
      destroyTreesInRadius(pos, radius);
      createTerrainCrater(pos, craterR, craterD);
      shakeIntensity = Math.max(shakeIntensity, 1.1);
    },
    onMahabharataSpawn: () => {
      mahabharataBgmActive = true;
      currentBgmTrack = 'mahabharata';
      setYoutubeBgm(MAHABHARATA_YT_ID);
      audio.setSingerVolume(0);
      showToast('⚡🏹 มหาสงครามมหาภารตะ! อรชุน กรรณะ อัศวัตถามา และภีษมะ ปรากฏกาย!');
    },
    onMahabharataDefeated: () => {
      mahabharataBgmActive = false;
      currentBgmTrack = null;
      setYoutubeBgm(null);
      audio.playSuryaCharge?.(1.6);
      flashScreen('rgba(255, 236, 150, 0.72)', 0.72);
      showToast('✨🌌 มหาศึกสิ้นสุด! ท้องฟ้าแหวกเปิดสวรรค์ แสงทองสาดลงมา เหล่ามหาเทพเสด็จคืนสู่สรวงสวรรค์!');
    },
    showToast,
  });
  await entities.loadAndSpawn(palace, externalAssets, ayutthaya);

  // Spawn wild forest animals (กวางป่า, เสือโคร่ง, หมูป่า)
  wildlife = new WildlifeManager(scene, getWalkableGroundY, vfx, () => {
    kills++;
    killCountEl.textContent = kills;
  });
  wildlife.spawnAll();

  applyPreset('golden');
  requestShadowBake(true);
  btnStart.textContent = 'เข้าสู่สมรภูมิหอคำ';
  btnStart.disabled = false;
}

// ============================================================================
// 5. COMBAT & GOD POWERS
// ============================================================================
const raycaster = new THREE.Raycaster();
function getAimTargetPoint(maxDist = 140) {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (let i = 0; i < hits.length; i++) {
    const obj = hits[i].object;
    if (obj === sky || obj.type === 'Sprite' || obj.type === 'Points' || obj.parent === weaponHolder || obj.parent?.parent === weaponHolder) continue;
    if (hits[i].distance > 1.2 && hits[i].distance <= maxDist) return hits[i].point;
  }
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const fallback = camera.position.clone().addScaledVector(dir, 60);
  fallback.y = getWalkableGroundY(fallback.x, fallback.z);
  return fallback;
}

function isInsideCityPoint(p) {
  return !!p && Math.abs(p.x) <= 55 && p.z <= -10.5 && p.z >= -117;
}

let lastFortressToast = 0;
function damageSpecificBuilding(b, dmg, hitPos, silentBatch = false, tier = 'normal', sourcePos = null) {
  if (!b || b.destroyed) return;
  if (cityBarrierActive && isInsideCityPoint(b.worldPos) && sourcePos && !isInsideCityPoint(sourcePos)) {
    if (!silentBatch) {
      vfx.spawnSparks(hitPos || b.worldPos, 12, 12, 0x7df3ff);
      const now = performance.now();
      if (now - lastFortressToast > 2600) {
        lastFortressToast = now;
        showToast('🛡️ บาเรียศักดิ์สิทธิ์ปกป้องเมืองไว้ 100%! (ทำลายได้จากข้างในหรือยกเลิกที่หอเทวาลัย)');
      }
    }
    return;
  }
  let finalDmg = dmg;
  if (b.isFortressWall) {
    if (tier === 'normal') {
      finalDmg = 0;
      if (!silentBatch) {
        vfx.spawnSparks(hitPos || b.worldPos, 8, 9, 0xffe066);
        const now = performance.now();
        if (now - lastFortressToast > 2600) {
          lastFortressToast = now;
          showToast('🏰 กำแพงเมืองแข็งแกร่งเกินไป! อาวุธธรรมดาทำลายไม่ได้ ต้องพังประตูเมืองหรือใช้พลังเทพเจ้า!');
        }
      }
      return;
    } else if (tier === 'magic') {
      finalDmg = dmg * 0.15;
    }
  } else if (palace && b === palace.cityGateRec) {
    if (tier === 'normal') finalDmg = dmg * 0.35;
    else if (tier === 'magic') finalDmg = dmg * 0.40;
  }
  b.hp -= finalDmg;
  if (b.hp <= 0) {
    b.destroyed = true;
    b.group.visible = false;
    requestShadowBake();
    b.colliders.forEach((c) => {
      const idx = palace.colliders.indexOf(c);
      if (idx !== -1) palace.colliders.splice(idx, 1);
    });
    destroyedBuildings++;
    destroyCountEl.textContent = destroyedBuildings;
    if (!silentBatch && entities && (entities.deitiesSummoned || entities.deitiesAscendedOnce) && !entities.deityWrathActive && !narok?.isActive()) {
      entities.recordPlayerSin(b.worldPos.clone(), 'city_building');
    }
    if (!silentBatch) {
      audio.playExplosion(true);
      vfx.spawnExplosion(b.worldPos, b.radius * 1.15, true);
      vfx.spawnBuildingCollapseRubble?.(b.worldPos, b.radius, !!b.isFortressWall);
      createTerrainCrater(b.worldPos, Math.min(10, b.radius * 0.75), 1.6);
      shakeIntensity = Math.max(shakeIntensity, 1.25);
      showToast(b === palace.cityGateRec ? '🚪 ประตูเมืองหอคำถูกทำลายแล้ว! กองทัพบุกเข้าเมือง!' : `💥 ${b.name} พังทลายระเบิดเป็นจุณ!`);
    } else if (vfx.spawnBuildingCollapseRubble) {
      vfx.spawnBuildingCollapseRubble(b.worldPos, Math.min(8, b.radius), !!b.isFortressWall);
    }
  } else if (!silentBatch) {
    vfx.spawnSparks(hitPos || b.worldPos, 8, 9, 0xffaa33);
    if (finalDmg >= 12) showToast(`🔥 ${b.name} เหลือความทนทาน ${Math.max(0, Math.round((b.hp / b.maxHp) * 100))}%`);
  }
}

function damageBuildingsInRadius(center, radius, dmg, onlyCityWalls = false, silentBatch = false, tier = 'normal', sourcePos = null) {
  if (!palace) return;
  palace.destructibles.forEach((b) => {
    if (b.destroyed) return;
    if (onlyCityWalls && !b.isCityWall) return;
    if (b.worldPos.distanceTo(center) <= radius + b.radius) {
      damageSpecificBuilding(b, dmg, center, silentBatch, tier, sourcePos);
    }
  });
}

function toggleThirdPerson() {
  isThirdPerson = !isThirdPerson;
  weaponHolder.visible = !isThirdPerson && !isSeatedOnThrone;
  if (tpAvatar) tpAvatar.group.visible = isThirdPerson && !isSeatedOnThrone;
  showToast(isThirdPerson ? '🎥 มุมมองบุคคลที่ 3 (กด C เพื่อสลับกลับ)' : '👁️ มุมมองบุคคลที่ 1');
}

function returnFromNarok() {
  if (!narok?.isActive()) return;
  if (dimensionFadeEl) dimensionFadeEl.classList.add('active');
  setTimeout(() => {
    narok.exit();
    if (caribbean?.setVisible) caribbean.setVisible(true);
    if (ayutthayaLife?.setVisible) ayutthayaLife.setVisible(true);
    if (terrainMesh) terrainMesh.visible = true;
    if (instTrunk) instTrunk.visible = true;
    if (instCanopy1) instCanopy1.visible = true;
    if (instCanopy2) instCanopy2.visible = true;
    if (palace?.restoreFullCity) palace.restoreFullCity();
    resetTerrainAndTrees();
    destroyedBuildings = 0;
    destroyCountEl.textContent = '0';
    if (entities) {
      entities.playerSinCount = 0;
      entities.deityWrathActive = false;
      entities.reviveAllAllies();
    }
    camera.position.set(0, getWalkableGroundY(0, 44) + 1.85, 44);
    playerKnockbackVel.set(0, 0, 0);
    applyPreset('golden');
    showToast('✨👑 กลับคืนสู่โลกมนุษย์แล้ว! พระนครฟื้นฟูสมบูรณ์และบาปกรรมได้รับการชำระ!');
    setTimeout(() => { if (dimensionFadeEl) dimensionFadeEl.classList.remove('active'); }, 600);
  }, 850);
}

function prayAtDevalaya() {
  if (!entities || !palace) return;

  if (narok?.isActive()) {
    if (narok.isAtEscapePortal(camera.position) || narok.getStatusLabel().includes('เปิดแล้ว')) {
      returnFromNarok();
    } else {
      showToast('🔥 ต้องเอาชนะพญายมราชก่อน จึงจะเปิดประตูหวนคืนโลกมนุษย์ได้!');
    }
    return;
  }

  // Check Secret Forest Celestial Shrine FIRST (summon 5 supreme deities & unlock divine flight!)
  if (secretAltarPos && camera.position.distanceTo(secretAltarPos) <= 10.5) {
    const summoned = entities.summonFiveDeities(secretAltarPos);
    flightUnlocked = true;
    isFlying = true;
    audio.playSuryaCharge(1.2);
    audio.playLightning(0.8);
    flashScreen('rgba(255, 224, 120, 0.55)', 0.55);
    showToast(summoned
      ? '✨🌌 อัญเชิญ 5 มหาเทพ (สุริยเทพ อินทรเทพ มหาเทพ นารายัน พรหม) สำเร็จ! คุณได้รับพรลอยตัว/บินได้แล้ว! (มองขึ้น+เดินหน้า หรือ Space ขึ้น / Ctrl ลง)'
      : '☁️ เปิดโหมดลอยตัว/บินแล้ว! (มองขึ้น+เดินหน้า หรือกด Space ขึ้น / Ctrl ลง)');
    return;
  }

  const dPos = palace.devalayaPos;
  const dist = dPos ? camera.position.distanceTo(dPos) : 999;
  if (dist <= 11.5) {
    entities.reviveAllAllies();
    cityBarrierActive = !cityBarrierActive;
    if (palace.cityBarrierMesh) palace.cityBarrierMesh.visible = cityBarrierActive;
    entities.setCityBarrier(cityBarrierActive);
    flashScreen('rgba(110, 240, 255, 0.45)', 0.5);
    audio.playLightning(0.4);
    audio.playVoice?.('shrine_blessing', 10000);
    showToast(cityBarrierActive
      ? '🙏✨ ขอพรเทวรูปสำเร็จ! ชุบชีวิตทหาร ชาวบ้าน และฝ่ายในทุกคนบนโลก & กางบาเรียศักดิ์สิทธิ์ป้องกันเมือง 100%!'
      : '🙏 ชุบชีวิตทหาร ชาวบ้าน และฝ่ายในทุกคนบนโลก & ยกเลิกบาเรียป้องกันเมืองแล้ว');
  } else if (cityBarrierActive) {
    cityBarrierActive = false;
    if (palace.cityBarrierMesh) palace.cityBarrierMesh.visible = false;
    entities.setCityBarrier(false);
    showToast('🛡️ ยกเลิกบาเรียป้องกันเมืองแล้ว');
  } else {
    showToast('🏛️ เข้าหอเทวาลัย (ซ้ายหน้าลานวัง) เพื่อชุบชีวิตทุกคน & กางบาเรีย — หรือค้นหาจุดลับในป่าตะวันตก!');
  }
}

function restoreCityNow() {
  if (!palace) return;
  if (palace.restoreFullCity) palace.restoreFullCity();
  resetTerrainAndTrees();
  requestShadowBake(true);
  destroyedBuildings = 0;
  destroyCountEl.textContent = '0';
  flashScreen('rgba(255, 226, 130, 0.42)', 0.45);
  showToast('✨ ฟื้นฟูเมือง กำแพง ประตู และป่าไม้ทั้งหมดกลับมาเหมือนเดิมแล้ว!');
}

function resetTerrainAndTrees() {
  craters.length = 0;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), z = posAttr.getZ(i);
    posAttr.setY(i, getBaseTerrainHeight(x, z));
    const inPalace = Math.abs(x) < 55 && z < -10 && z > -116;
    const distTrail = Math.abs(x - trailCenterX(z));
    if (inPalace) tmpCol.copy(cPlaza);
    else if (z > -16 && distTrail < 4.2) tmpCol.copy(cTrail).lerp(cGrass, THREE.MathUtils.smoothstep(distTrail, 1.8, 4.2));
    else tmpCol.copy(cGrass);
    colAttr.setXYZ(i, tmpCol.r, tmpCol.g, tmpCol.b);
  }
  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;
  terrainGeo.computeVertexNormals();

  destructibleTrees.forEach((t, i) => {
    t.alive = true;
    dummyTree.position.set(t.x, t.y - 0.2, t.z);
    dummyTree.rotation.set(0, t.rot, 0);
    dummyTree.scale.set(t.s, t.s * 1.05, t.s);
    dummyTree.updateMatrix();
    if (instTrunk) instTrunk.setMatrixAt(i, dummyTree.matrix);
    if (instCanopy1) instCanopy1.setMatrixAt(i, dummyTree.matrix);
    if (instCanopy2) instCanopy2.setMatrixAt(i, dummyTree.matrix);
  });
  if (instTrunk) {
    instTrunk.instanceMatrix.needsUpdate = true;
    instCanopy1.instanceMatrix.needsUpdate = true;
    instCanopy2.instanceMatrix.needsUpdate = true;
  }
  if (ayutthaya?.resetMoat) ayutthaya.resetMoat();
  if (vfx?.clearSettledRuins) vfx.clearSettledRuins();
  craterWaterPools.forEach((p) => { scene.remove(p.mesh); p.mesh.geometry.dispose(); });
  craterWaterPools.length = 0;
  destroyedTrees = 0;
  treeCountEl.textContent = '0';
  requestShadowBake(true);
}

function attackBow() {
  if (!entities) return;
  weaponAnim = 1.0;
  audio.playArrowWhoosh();
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const origin = camera.position.clone().addScaledVector(dir, 0.85);
  const arrowMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 1.45, 6),
    new THREE.MeshBasicMaterial({ color: weaponInfused ? 0x7df3ff : 0xffdf78 })
  );
  arrowMesh.rotation.x = Math.PI / 2;
  arrowMesh.position.copy(origin);
  scene.add(arrowMesh);
  playerArrows.push({
    mesh: arrowMesh,
    vel: dir.clone().multiplyScalar(82),
    infused: weaponInfused,
    life: 3.5,
  });
}

function toggleMountHorse() {
  if (!royalGearUnlocked || !playerHorse) {
    showToast('🐎 ยึดบัลลังก์ (กด G) เพื่อปลดล็อกม้าทรงเจ้าหลวง!');
    return;
  }
  if (isSeatedOnThrone) {
    showToast('กรุณาลุกจากบัลลังก์ (กด G) ก่อนขึ้นม้าทรง');
    return;
  }
  isRidingHorse = !isRidingHorse;
  if (isRidingHorse) {
    showToast('🐎 ขึ้นประทับม้าทรงเจ้าหลวงแล้ว! (Shift ควบเร็ว / กด 5 ยิงธนูบนหลังม้า / กด X ลงม้า)');
  } else {
    showToast('ลงจากม้าทรงเจ้าหลวง');
  }
}

function attackSword() {
  if (!entities) return;
  weaponAnim = 1.0;
  audio.playSwordSwing();
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const slashCenter = camera.position.clone().addScaledVector(dir, 2.7);
  vfx.spawnSlashArc(slashCenter, camera.rotation.y, weaponInfused ? 0xff7722 : 0xffe484);
  vfx.spawnSparks(slashCenter, 10, 8, weaponInfused ? 0xff6622 : 0xffe484);

  let hitAny = false;
  entities.enemies.forEach((e) => {
    if (!e.alive) return;
    if (e.group.position.distanceTo(slashCenter) < 3.8) {
      // Infused Sword: leaves diagonal burning fire-slash wound on the exact hit spot!
      entities.damageEnemy(e, weaponInfused ? 135 : 95, weaponInfused, weaponInfused ? 'magic' : 'normal');
      hitAny = true;
    }
  });
  if (hitAny) audio.playSwordClash();
  if (entities.villagers) {
    entities.villagers.forEach((v) => {
      if (v.alive && v.group.position.distanceTo(slashCenter) < 3.8) {
        entities.damageVillager(v, weaponInfused ? 135 : 95, 'player');
      }
    });
  }
  if (narok?.isActive()) narok.damageInRadius(slashCenter, 4.8, weaponInfused ? 185 : 125);
  if (wildlife) wildlife.damageInRadius(slashCenter, 3.8, weaponInfused ? 135 : 95);
  if (caribbean?.damageShipCrewInRadius) caribbean.damageShipCrewInRadius(slashCenter, 4.2, weaponInfused ? 135 : 95);
  damageBuildingsInRadius(slashCenter, 2.8, weaponInfused ? 55 : 32, false, false, weaponInfused ? 'magic' : 'normal');
  destroyTreesInRadius(slashCenter, 3.0);
}

function attackGun() {
  if (!entities) return;
  weaponAnim = 1.0;
  muzzleFlash.material.opacity = 1.0;
  const muzzleWorld = new THREE.Vector3();
  muzzleFlash.getWorldPosition(muzzleWorld);
  const target = getAimTargetPoint(150);

  if (weaponInfused) {
    // Lightning-Infused Gun: Fires Expanding Forked Lightning Fan across target!
    audio.playLightning();
    flashScreen('rgba(110, 235, 255, 0.35)', 0.35);
    shakeIntensity = Math.max(shakeIntensity, 0.38);
    vfx.spawnExpandingLightningShot(muzzleWorld, target);
    entities.damageEnemiesInRadius(target, 7.5, 165, 'magic');
    if (narok?.isActive()) narok.damageInRadius(target, 8.5, 220);
    if (wildlife) wildlife.damageInRadius(target, 7.5, 165);
    if (caribbean?.damageShipsInRadius) caribbean.damageShipsInRadius(target, 7.5, 220);
    damageBuildingsInRadius(target, 5.5, 70, false, false, 'magic');
    destroyTreesInRadius(target, 5.5);
  } else {
    audio.playGunshot(true);
    shakeIntensity = Math.max(shakeIntensity, 0.22);
    vfx.spawnTracer(muzzleWorld, target, 0xffe484, 0.14);
    vfx.spawnSmokePlume(muzzleWorld, 4, 0.9, 2.2, 0xdedbd5);
    vfx.spawnSparks(target, 12, 12, 0xffcc55);
    entities.damageEnemiesInRadius(target, 2.4, 130, 'normal');
    if (narok?.isActive()) narok.damageInRadius(target, 4.2, 165);
    if (wildlife) wildlife.damageInRadius(target, 2.6, 130);
    if (caribbean?.damageShipCrewInRadius) caribbean.damageShipCrewInRadius(target, 3.2, 130);
    damageBuildingsInRadius(target, 2.4, 38, false, false, 'normal');
    destroyTreesInRadius(target, 2.0);
  }
}

function fireMegaLightningBeamNow() {
  const beamOrigin = camera.position.clone().add(new THREE.Vector3(0, -0.25, 0));
  const beamDir = new THREE.Vector3();
  camera.getWorldDirection(beamDir);

  audio.playMegaBeamRoar(1.6);
  flashScreen('rgba(160, 248, 255, 0.85)', 0.85);
  shakeIntensity = 2.0;

  vfx.spawnMegaBeamVFX(beamOrigin, beamDir, 220, 1.5);

  const craterSpecs = [];
  for (let dist = 6; dist <= 218; dist += 7) {
    const pt = beamOrigin.clone().addScaledVector(beamDir, dist);
    const groundY = getTerrainHeight(pt.x, pt.z);
    if (pt.y <= groundY + 26) {
      const groundPt = new THREE.Vector3(pt.x, groundY, pt.z);
      damageBuildingsInRadius(groundPt, 16, 99999, false, true, 'divine');
      entities.damageEnemiesInRadius(groundPt, 16, 99999, 'divine');
      if (wildlife) wildlife.damageInRadius(groundPt, 16, 99999);
      destroyTreesInRadius(groundPt, 16);
      craterSpecs.push({ center: groundPt, radius: 11.5, depth: 3.2 });
      if (dist % 21 === 6) {
        vfx.spawnPersistentFirePatch(groundPt, 2.2, 7.0);
        vfx.spawnExplosion(groundPt, 10, false);
      }
      if (caribbean?.damageShipsInRadius) caribbean.damageShipsInRadius(groundPt, 18, 520);
    }
  }
  const beamEnd = beamOrigin.clone().addScaledVector(beamDir, 90);
  if (caribbean?.spawnTsunamiWave && (beamEnd.x > 100 || beamOrigin.x > 100)) {
    caribbean.spawnTsunamiWave(beamEnd, beamDir.x || 1, beamDir.z, 1.1);
    audio.playVoice?.('tsunami', 14000);
    showToast('🌊⚡ มหาบีมสายฟ้าปลุกคลื่นยักษ์สึนามิถล่มกองเรือ!!');
  }
  createTerrainCratersBatch(craterSpecs);
  showToast('⚡⚡ มหาบีมสายฟ้ากวาดล้างทุกสิ่งเป็นทางยาวพินาศสิ้น!');
}

function castMegaLightningBeam() {
  if (!entities || beamChargeState) return;
  beamChargeState = { timer: 1.15 };
  audio.playBeamCharge(1.15);
  showToast('⚡ กำลังชาร์จมหาบีมสายฟ้าล้างเมือง...');
}

function castLightning() {
  if (!entities) return;
  if (weaponInfused) {
    castMegaLightningBeam();
    return;
  }
  weaponAnim = 0.8;
  const target = getAimTargetPoint(135);
  audio.playLightning();
  audio.playVoice?.('lightning', 14000);
  flashScreen('rgba(140, 235, 255, 0.45)', 0.42);
  shakeIntensity = Math.max(shakeIntensity, 0.6);

  vfx.spawnBranchingLightning(target);
  entities.damageEnemiesInRadius(target, 12, 180, 'magic');
  if (narok?.isActive()) narok.damageInRadius(target, 14, 280);
  if (wildlife) wildlife.damageInRadius(target, 12, 180);
  if (caribbean?.damageShipsInRadius) caribbean.damageShipsInRadius(target, 12, 260);
  damageBuildingsInRadius(target, 10, 95, false, false, 'magic');
  destroyTreesInRadius(target, 9);
  createTerrainCrater(target, 4.2, 1.0);
}

function castApocalypseMeteorStorm() {
  if (!entities) return;
  const epicenter = getAimTargetPoint(160);
  if (epicenter.z < 0) {
    epicenter.x = THREE.MathUtils.lerp(epicenter.x, 0, 0.45);
    epicenter.z = THREE.MathUtils.lerp(epicenter.z, -62, 0.45);
  }
  epicenter.y = getTerrainHeight(epicenter.x, epicenter.z);

  flashScreen('rgba(255, 80, 10, 0.65)', 0.7);
  audio.playExplosion(true);
  showToast('☄️🔥 มหาเวทย์ฝนเพลิงและอุกาบาตยักษ์ถล่มเมือง!!');

  // 18 secondary fire-rain meteors over 2.6 seconds
  for (let i = 0; i < 18; i++) {
    const delayMs = i * (2600 / 18) + Math.random() * 140;
    setTimeout(() => {
      if (!entities) return;
      const hitPt = new THREE.Vector3(
        epicenter.x + (Math.random() - 0.5) * 96,
        0,
        epicenter.z + (Math.random() - 0.5) * 96
      );
      hitPt.y = getTerrainHeight(hitPt.x, hitPt.z);
      const startPos = new THREE.Vector3(hitPt.x - 28, hitPt.y + 95, hitPt.z + 25);
      const r = 1.6 + Math.random() * 1.0;
      vfx.spawnMeteor(startPos, hitPt, r, 68, (pt) => {
        audio.playExplosion(false);
        vfx.spawnExplosion(pt, 10, false);
        vfx.spawnPersistentFirePatch(pt, 2.0, 8.0);
        damageBuildingsInRadius(pt, 14, 400, false, false, 'divine');
        entities.damageEnemiesInRadius(pt, 14, 500, 'divine');
        if (wildlife) wildlife.damageInRadius(pt, 14, 500);
        destroyTreesInRadius(pt, 14);
        createTerrainCrater(pt, 7.5, 2.2);
        shakeIntensity = Math.max(shakeIntensity, 0.8);
      });
    }, delayMs);
  }

  // 1 colossal 16m-radius molten city-sinking asteroid!
  const giantStart = new THREE.Vector3(epicenter.x - 35, epicenter.y + 155, epicenter.z + 35);
  vfx.spawnMeteor(giantStart, epicenter, 16, 76, (pt) => {
    audio.playExplosion(true);
    audio.playMegaBeamRoar(1.4);
    flashScreen('rgba(255, 220, 160, 0.95)', 0.95);
    shakeIntensity = 2.8;
    vfx.spawnExplosion(pt, 42, true);
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2;
      const fp = new THREE.Vector3(pt.x + Math.cos(a) * 26, getTerrainHeight(pt.x + Math.cos(a) * 26, pt.z + Math.sin(a) * 26), pt.z + Math.sin(a) * 26);
      vfx.spawnPersistentFirePatch(fp, 3.0, 10.0);
    }
    damageBuildingsInRadius(pt, 98, 999999, false, true, 'divine');
    entities.damageEnemiesInRadius(pt, 98, 999999, 'divine');
    if (wildlife) wildlife.damageInRadius(pt, 98, 999999);
    if (caribbean?.damageShipsInRadius) caribbean.damageShipsInRadius(pt, 105, 99999);
    if (caribbean?.spawnTsunamiWave) {
      caribbean.spawnTsunamiWave(pt, 1, 0, 1.8);
      caribbean.spawnTsunamiWave(pt, 0.8, 0.6, 1.5);
      audio.playVoice?.('tsunami', 12000);
    }
    destroyTreesInRadius(pt, 98);
    createTerrainCratersBatch([{ center: pt, radius: 64, depth: 12.0 }]);
    showToast('☄️🌊💥 อุกาบาตยักษ์ถล่ม! ปลุกสึนามิยักษ์ซัดมหาสมุทรและกองเรือ!');
  });
}

function castDestructionBlast() {
  if (!entities) return;
  if (weaponInfused) {
    castApocalypseMeteorStorm();
    return;
  }
  weaponAnim = 1.0;
  const target = getAimTargetPoint(145);
  audio.playExplosion(true);
  flashScreen('rgba(255, 115, 35, 0.55)', 0.52);
  shakeIntensity = Math.max(shakeIntensity, 1.25);

  vfx.spawnExplosion(target, 14, true);
  entities.damageEnemiesInRadius(target, 20, 400, 'magic');
  if (narok?.isActive()) narok.damageInRadius(target, 22, 520);
  if (wildlife) wildlife.damageInRadius(target, 20, 400);
  if (caribbean?.damageShipsInRadius) caribbean.damageShipsInRadius(target, 22, 480);
  if (caribbean?.spawnTsunamiWave && (target.x > 80 || Math.abs(target.z) < 28 || Math.abs(target.x) > 48)) {
    caribbean.spawnTsunamiWave(target, 1, 0, 0.95);
    audio.playVoice?.('tsunami', 16000);
    showToast('🌊💥 แรงระเบิดปลุกคลื่นยักษ์สึนามิวงกลม 360° ซัดทะลักขึ้นบก!!');
  }
  damageBuildingsInRadius(target, 15, 260, false, false, 'magic');
  destroyTreesInRadius(target, 16);
  createTerrainCrater(target, 9.5, 2.6);
}

// Weapon 6 / Key V: พรของสุริยเทพ — สุริยจักร (Surya Chakra Ultimate!)
function castSuryaChakra() {
  if (!entities || suryaChargeState) return;
  selectWeapon(6);
  savedPresetBeforeSurya = presetKeys[presetIdx] || 'golden';
  suryaChargeState = { timer: 2.4, duration: 2.4 };
  cosmicSkyFade = 0;
  cosmicSkyDome.visible = true;
  audio.playSuryaCharge(2.4);
  audio.playVoice?.('surya_chakra', 12000);
  showToast('☀️ จักรวาลหมุนบนฟ้า! กำลังชาร์จสุริยจักร พรแห่งสุริยเทพ...');
}

function launchSuryaChakraNow() {
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const origin = camera.position.clone().addScaledVector(dir, 2.8);
  audio.playMegaBeamRoar(1.2);
  flashScreen('rgba(255, 210, 95, 0.65)', 0.6);
  shakeIntensity = Math.max(shakeIntensity, 1.8);
  showToast('☀️🔥 ขว้างสุริยจักรแล้ว!');

  vfx.spawnFlyingSuryaChakra(
    origin,
    dir,
    48,
    115,
    getWalkableGroundY,
    (pt) => {
      audio.playExplosion(false);
      vfx.spawnExplosion(pt, 16, true);
      damageBuildingsInRadius(pt, 18, 99999, false, true, 'divine');
      entities.damageEnemiesInRadius(pt, 18, 99999, 'divine');
      if (wildlife) wildlife.damageInRadius(pt, 18, 99999);
      if (caribbean?.damageShipsInRadius) caribbean.damageShipsInRadius(pt, 20, 9999);
      destroyTreesInRadius(pt, 18);
      createTerrainCrater(pt, 9.0, 2.5);
      shakeIntensity = Math.max(shakeIntensity, 1.4);
    },
    (pt) => {
      audio.playNuclearBoom();
      flashScreen('rgba(255, 245, 200, 0.98)', 1.0);
      shakeIntensity = 3.5;
      damageBuildingsInRadius(pt, 85, 999999, false, true, 'divine');
      entities.damageEnemiesInRadius(pt, 85, 999999, 'divine');
      if (narok?.isActive()) narok.damageInRadius(pt, 95, 4500);
      if (wildlife) wildlife.damageInRadius(pt, 85, 999999);
      if (caribbean?.damageShipsInRadius) caribbean.damageShipsInRadius(pt, 95, 99999);
      if (caribbean?.spawnTsunamiWave) {
        caribbean.spawnTsunamiWave(pt, 1, 0.15, 1.6);
        caribbean.spawnTsunamiWave(pt, 0.85, -0.5, 1.4);
        audio.playVoice?.('tsunami', 12000);
      }
      destroyTreesInRadius(pt, 85);
      createTerrainCratersBatch([{ center: pt, radius: 56, depth: 13.0 }]);
      showToast('☀️🌊💥 สุริยจักรระเบิดนิวเคลียร์ & ปลุกสึนามิยักษ์ถล่มมหาสมุทร!');
      cosmicSkyFade = 4.5;
    }
  );
}

// ============================================================================
// 6. TIME OF DAY PRESETS
// ============================================================================
const presetKeys = ['golden', 'morning', 'noon', 'night'];
let presetIdx = 0;
const presets = {
  golden: { name: 'แสงเย็นสีทอง', elevation: 10, azimuth: 205, turbidity: 8.5, rayleigh: 2.8, mie: 0.006, sunColor: 0xffb866, sunInt: 3.2, hemiSky: 0xffd29d, hemiGround: 0x2a3520, hemiInt: 0.9, fogColor: 0xd9a878, fogDensity: 0.0018, exposure: 1.05, lampInt: 14 },
  morning: { name: 'หมอกยามเช้า', elevation: 16, azimuth: 110, turbidity: 5.5, rayleigh: 1.9, mie: 0.008, sunColor: 0xfff0d4, sunInt: 2.4, hemiSky: 0xcbe3ff, hemiGround: 0x354730, hemiInt: 1.05, fogColor: 0xc8d8df, fogDensity: 0.0028, exposure: 1.0, lampInt: 4 },
  noon: { name: 'กลางวันแจ่มใส', elevation: 58, azimuth: 165, turbidity: 3.0, rayleigh: 1.2, mie: 0.003, sunColor: 0xffffff, sunInt: 3.4, hemiSky: 0x99ccff, hemiGround: 0x3a4d2c, hemiInt: 1.1, fogColor: 0xbdd5e8, fogDensity: 0.0012, exposure: 0.95, lampInt: 0 },
  night: { name: 'กลางคืนประดับไฟ', elevation: -4, azimuth: 210, turbidity: 10, rayleigh: 0.6, mie: 0.005, sunColor: 0x6c88c4, sunInt: 0.4, hemiSky: 0x1e2c4a, hemiGround: 0x0d120c, hemiInt: 0.48, fogColor: 0x0c1322, fogDensity: 0.0028, exposure: 0.92, lampInt: 44 },
};
const timeLabel = document.getElementById('time-label');
function applyPreset(key) {
  const p = presets[key];
  if (!p) return;
  presetIdx = presetKeys.indexOf(key);
  const u = sky.material.uniforms;
  u['turbidity'].value = p.turbidity; u['rayleigh'].value = p.rayleigh; u['mieCoefficient'].value = p.mie; u['mieDirectionalG'].value = 0.82;
  const sunVec = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - p.elevation), THREE.MathUtils.degToRad(p.azimuth));
  u['sunPosition'].value.copy(sunVec);
  // Rebake real-time sky IBL reflection cubemap so gold, brass, water & armor reflect the current sky!
  try {
    const eu = skyEnv.material.uniforms;
    eu['turbidity'].value = p.turbidity; eu['rayleigh'].value = p.rayleigh; eu['mieCoefficient'].value = p.mie; eu['mieDirectionalG'].value = 0.82;
    eu['sunPosition'].value.copy(sunVec);
    const nextRT = pmremGenerator.fromScene(skyEnvScene, 0.04);
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = nextRT;
    scene.environment = currentEnvRT.texture;
  } catch {}
  sunLight.position.copy(sunVec).multiplyScalar(140); sunLight.color.setHex(p.sunColor); sunLight.intensity = p.sunInt;
  hemiLight.color.setHex(p.hemiSky); hemiLight.groundColor.setHex(p.hemiGround); hemiLight.intensity = p.hemiInt;
  fog.color.setHex(p.fogColor); fog.density = p.fogDensity; renderer.toneMappingExposure = p.exposure;
  if (palace) {
    palace.palaceLights.forEach((pl) => { pl.light.intensity = pl.alwaysOn ? Math.max(20, p.lampInt) : p.lampInt; });
  }
  timeLabel.textContent = p.name;
  requestShadowBake(true);
  document.querySelectorAll('.time-btn').forEach((b) => b.classList.toggle('active', b.dataset.preset === key));
}
applyPreset('golden');

// ============================================================================
// 7. INPUT, CONTROLS & MAIN LOOP
// ============================================================================
const controls = new PointerLockControls(camera, document.body);
camera.position.set(0, getWalkableGroundY(0, 44) + 1.85, 44);
camera.lookAt(0, 14, -80);

const overlay = document.getElementById('overlay');
const hud = document.getElementById('hud');
const crosshair = document.getElementById('crosshair');
const compassDir = document.getElementById('compass-dir');
const locationLabel = document.getElementById('location-label');
const fpsLabel = document.getElementById('fps-label');

let hudHidden = false, flashlightOn = false, isSeatedOnThrone = false;
let throneZoomDist = 0;
const keys = {};

// Mobile Touch Controls (COD Mobile / Roblox style)
const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
let mobileMode = isTouchDevice;
let mobilePlayActive = false;
const mobileControlsEl = document.getElementById('mobile-controls');
const btnMobileToggle = document.getElementById('btn-mobile-toggle');
let mobileMoveF = 0, mobileMoveR = 0, mobileSprint = false;
let mobileYaw = 0, mobilePitch = 0;
const isPlaying = () => controls.isLocked || mobilePlayActive;

function updateMobileToggleLabel() {
  if (btnMobileToggle) {
    btnMobileToggle.textContent = mobileMode ? '📱 โหมดมือถือ: เปิดอยู่' : '📱 โหมดมือถือ (Touch)';
  }
}
updateMobileToggleLabel();

function performPrimaryAttack() {
  if (caribbean?.isSailingPlayerShip && caribbean.isSailingPlayerShip()) {
    caribbean.firePlayerShipBroadsides();
    return;
  }
  if (activeWeapon === 1) attackSword();
  else if (activeWeapon === 2) attackGun();
  else if (activeWeapon === 3) castLightning();
  else if (activeWeapon === 4) castDestructionBlast();
  else if (activeWeapon === 5) attackBow();
  else if (activeWeapon === 6) castSuryaChakra();
}

function enterMenu() {
  mobilePlayActive = false;
  if (controls.isLocked) controls.unlock();
  overlay.classList.remove('hidden');
  hud.classList.add('hidden');
  crosshair.classList.add('hidden');
  if (mobileControlsEl) mobileControlsEl.classList.add('hidden');
}

function toggleThroneMode() {
  if (!entities) return;
  isSeatedOnThrone = !isSeatedOnThrone;
  entities.setThroneMode(isSeatedOnThrone);
  weaponHolder.visible = !isSeatedOnThrone;
  const throneFloorY = getWalkableGroundY(0, -86.5);
  if (isSeatedOnThrone) {
    throneZoomDist = 0;
    if (playerAvatar) {
      playerAvatar.position.set(0, throneFloorY + 0.82, -86.75);
      playerAvatar.visible = false;
    }
    camera.position.set(0, throneFloorY + 2.8, -86.4);
    camera.lookAt(0, throneFloorY + 1.4, -78.5);
    showToast('👑 ประทับพระราชบัลลังก์! ทหารส่วนใหญ่แปรพักตร์ ลากเจ้าหลวงประหาร แล้วออกกวาดล้างฝ่ายจงรักภักดีและฝ่ายในทั้งหมด');
  } else {
    throneZoomDist = 0;
    if (playerAvatar) playerAvatar.visible = false;
    camera.position.set(0, getWalkableGroundY(0, -82) + 1.85, -82);
    showToast('ลุกออกจากพระราชบัลลังก์');
  }
}

window.addEventListener('wheel', (e) => {
  if (!isSeatedOnThrone || !isPlaying()) return;
  const throneFloorY = getWalkableGroundY(0, -86.5);
  const prevZoom = throneZoomDist;
  throneZoomDist = THREE.MathUtils.clamp(throneZoomDist + e.deltaY * 0.008, 0, 12);
  if (prevZoom < 0.6 && throneZoomDist >= 0.6) {
    camera.position.set(2.4, throneFloorY + 3.1, -82.0);
    camera.lookAt(0, throneFloorY + 2.0, -86.75);
  } else if (throneZoomDist < 0.6) {
    throneZoomDist = 0;
    if (playerAvatar) playerAvatar.visible = false;
    camera.position.set(0, throneFloorY + 2.8, -86.4);
    camera.lookAt(0, throneFloorY + 1.4, -78.5);
  }
}, { passive: true });

// Hidden YouTube Audio BGM Controller (Singer -> Stop on Death -> Mahabharata!)
const SINGER_YT_ID = '7ZMKhnHJfCM';
const MAHABHARATA_YT_ID = 'WS-yrDtl1L8';
let currentBgmTrack = null;
let ytBgmMuted = false;
let singerAliveForBgm = true;
let mahabharataBgmActive = false;

function setYoutubeBgm(videoId) {
  const ytFrame = document.getElementById('yt-bgm');
  if (!ytFrame) return;
  if (videoId && !ytBgmMuted) {
    ytFrame.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&loop=1&playlist=${videoId}`;
  } else {
    ytFrame.src = '';
  }
}

function startActiveYoutubeBgm() {
  audio.setSingerVolume(0);
  if (mahabharataBgmActive) {
    currentBgmTrack = 'mahabharata';
    setYoutubeBgm(MAHABHARATA_YT_ID);
  } else if (singerAliveForBgm) {
    currentBgmTrack = 'singer';
    setYoutubeBgm(SINGER_YT_ID);
  }
}

btnStart.addEventListener('click', () => {
  audio.init();
  audio.playVoice?.('battle_start', 60000);
  if (!currentBgmTrack) startActiveYoutubeBgm();
  if (mobileMode) {
    mobilePlayActive = true;
    camera.rotation.order = 'YXZ';
    mobileYaw = camera.rotation.y;
    mobilePitch = camera.rotation.x;
    overlay.classList.add('hidden');
    if (!hudHidden) { hud.classList.remove('hidden'); }
    crosshair.classList.remove('hidden');
    if (mobileControlsEl) mobileControlsEl.classList.remove('hidden');
  } else {
    controls.lock();
  }
});
document.getElementById('btn-restore-city')?.addEventListener('click', () => restoreCityNow());
document.getElementById('btn-restart-game')?.addEventListener('click', () => window.location.reload());
document.getElementById('hud-btn-ship')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const res = caribbean?.summonOrTogglePlayerShip(camera.position);
  if (res?.boarded) audio.playVoice?.('sail_caribbean', 20000);
});
document.getElementById('hud-btn-cam')?.addEventListener('click', (e) => { e.stopPropagation(); toggleThirdPerson(); });
document.getElementById('hud-btn-pray')?.addEventListener('click', (e) => { e.stopPropagation(); prayAtDevalaya(); });
document.getElementById('hud-btn-restore')?.addEventListener('click', (e) => { e.stopPropagation(); restoreCityNow(); });
document.getElementById('hud-btn-restart')?.addEventListener('click', (e) => { e.stopPropagation(); window.location.reload(); });
document.getElementById('hud-btn-menu')?.addEventListener('click', (e) => { e.stopPropagation(); enterMenu(); });
document.getElementById('hud-btn-menu-mini')?.addEventListener('click', (e) => { e.stopPropagation(); enterMenu(); });

const kingModal = document.getElementById('king-choice-modal');
document.getElementById('btn-king-spare')?.addEventListener('click', (e) => {
  e.stopPropagation();
  kingModal?.classList.add('hidden');
  entities?.resolveKingJudgment('spare');
});
document.getElementById('btn-king-execute')?.addEventListener('click', (e) => {
  e.stopPropagation();
  kingModal?.classList.add('hidden');
  entities?.resolveKingJudgment('execute');
});

const spawnerPanel = document.getElementById('enemy-spawner-panel');
const openSpawner = (e) => {
  e?.stopPropagation();
  if (controls.isLocked) controls.unlock();
  spawnerPanel?.classList.remove('hidden');
};
const closeSpawner = (e) => { e?.stopPropagation(); spawnerPanel?.classList.add('hidden'); };
document.getElementById('hud-btn-spawn')?.addEventListener('click', openSpawner);
document.getElementById('btn-open-spawner')?.addEventListener('click', openSpawner);
document.getElementById('spawner-close')?.addEventListener('click', closeSpawner);
spawnerPanel?.addEventListener('click', (e) => { if (e.target === spawnerPanel) closeSpawner(); });
document.querySelectorAll('.wave-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.init();
    closeSpawner();
    entities?.spawnEnemyWaveByTier?.(btn.dataset.tier);
  });
});

const uiPanel = document.getElementById('ui-settings-panel');
const openUiSettings = (e) => { e?.stopPropagation(); applyUiPrefs(); uiPanel?.classList.remove('hidden'); };
const closeUiSettings = (e) => { e?.stopPropagation(); uiPanel?.classList.add('hidden'); };
document.getElementById('hud-btn-ui')?.addEventListener('click', openUiSettings);
document.getElementById('hud-btn-ui-mini')?.addEventListener('click', openUiSettings);
document.getElementById('btn-ui-settings')?.addEventListener('click', openUiSettings);
document.getElementById('ui-settings-close')?.addEventListener('click', closeUiSettings);
uiPanel?.addEventListener('click', (e) => { if (e.target === uiPanel) closeUiSettings(); });
document.querySelectorAll('#seg-gfx-mode button').forEach((b) => {
  b.addEventListener('click', () => { uiPrefs.gfxMode = b.dataset.val; saveUiPrefs(); applyUiPrefs(); });
});
document.querySelectorAll('#seg-np-mode button').forEach((b) => {
  b.addEventListener('click', () => { uiPrefs.npMode = b.dataset.val; saveUiPrefs(); applyUiPrefs(); });
});
document.querySelectorAll('#seg-np-size button').forEach((b) => {
  b.addEventListener('click', () => { uiPrefs.npScale = Number(b.dataset.val); saveUiPrefs(); applyUiPrefs(); });
});
document.getElementById('toggle-toast')?.addEventListener('click', () => { uiPrefs.toast = !uiPrefs.toast; saveUiPrefs(); applyUiPrefs(); });
document.getElementById('toggle-hints')?.addEventListener('click', () => { uiPrefs.hints = !uiPrefs.hints; saveUiPrefs(); applyUiPrefs(); });
document.getElementById('toggle-voice')?.addEventListener('click', () => { uiPrefs.voice = !uiPrefs.voice; saveUiPrefs(); applyUiPrefs(); });
document.getElementById('toggle-minimal')?.addEventListener('click', () => { uiPrefs.minimal = !uiPrefs.minimal; saveUiPrefs(); applyUiPrefs(); });
applyUiPrefs();
btnMobileToggle?.addEventListener('click', () => {
  mobileMode = !mobileMode;
  updateMobileToggleLabel();
  showToast(mobileMode ? '📱 เปิดโหมดทัชสกรีนมือถือแล้ว! กดเข้าสู่สมรภูมิเพื่อเริ่มเล่น' : '🖥️ เปลี่ยนกลับเป็นโหมดเมาส์/คีย์บอร์ด');
});
[1, 2, 3, 4, 5, 6].forEach((n) => {
  document.getElementById(`slot-${n}`)?.addEventListener('click', (e) => { e.stopPropagation(); selectWeapon(n); });
});

// Wire Left Virtual Joystick (multi-touch by identifier)
{
  const joyZone = document.getElementById('joy-zone');
  const joyKnob = document.getElementById('joy-knob');
  let joyTouchId = null;
  let joyCenterX = 0, joyCenterY = 0;
  const maxR = 42;
  if (joyZone && joyKnob) {
    joyZone.addEventListener('touchstart', (e) => {
      if (joyTouchId !== null) return;
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      const rect = joyZone.getBoundingClientRect();
      joyCenterX = rect.left + rect.width / 2;
      joyCenterY = rect.top + rect.height / 2;
      e.preventDefault();
    }, { passive: false });
    joyZone.addEventListener('touchmove', (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier !== joyTouchId) continue;
        let dx = t.clientX - joyCenterX;
        let dy = t.clientY - joyCenterY;
        const d = Math.hypot(dx, dy);
        if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        mobileMoveR = dx / maxR;
        mobileMoveF = -dy / maxR;
        mobileSprint = d / maxR > 0.85;
        e.preventDefault();
      }
    }, { passive: false });
    const resetJoy = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyTouchId) {
          joyTouchId = null;
          joyKnob.style.transform = 'translate(0px, 0px)';
          mobileMoveF = 0; mobileMoveR = 0; mobileSprint = false;
        }
      }
    };
    joyZone.addEventListener('touchend', resetJoy);
    joyZone.addEventListener('touchcancel', resetJoy);
  }
}

// Wire Right Touch-Look Drag Pad (COD Mobile / Roblox camera look)
{
  const lookPad = document.getElementById('look-pad');
  let lookTouchId = null, lastX = 0, lastY = 0;
  if (lookPad) {
    lookPad.addEventListener('touchstart', (e) => {
      if (lookTouchId !== null) return;
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lastX = t.clientX; lastY = t.clientY;
      e.preventDefault();
    }, { passive: false });
    lookPad.addEventListener('touchmove', (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier !== lookTouchId) continue;
        const dx = t.clientX - lastX;
        const dy = t.clientY - lastY;
        lastX = t.clientX; lastY = t.clientY;
        camera.rotation.order = 'YXZ';
        mobileYaw -= dx * 0.0055;
        mobilePitch = THREE.MathUtils.clamp(mobilePitch - dy * 0.005, -1.35, 1.35);
        camera.rotation.y = mobileYaw;
        camera.rotation.x = mobilePitch;
        e.preventDefault();
      }
    }, { passive: false });
    const resetLook = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === lookTouchId) lookTouchId = null;
      }
    };
    lookPad.addEventListener('touchend', resetLook);
    lookPad.addEventListener('touchcancel', resetLook);
  }
}

// Wire Mobile Action Buttons
const bindMobileBtn = (id, fn) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); audio.init(); fn(); }, { passive: false });
  el.addEventListener('click', (e) => { e.stopPropagation(); audio.init(); fn(); });
};
bindMobileBtn('m-fire', () => performPrimaryAttack());
bindMobileBtn('m-jump', () => {
  if (isFlying) {
    camera.position.y = Math.min(95, camera.position.y + 4.5);
  } else if (isGrounded) {
    velocityY = isRidingHorse ? 9.2 : 7.8;
    isGrounded = false;
  }
});
bindMobileBtn('m-infuse', () => toggleWeaponInfusion());
bindMobileBtn('m-blast', () => castDestructionBlast());
const mobileDrawer = document.getElementById('mobile-drawer');
const toggleMobileDrawer = () => mobileDrawer?.classList.toggle('hidden');
bindMobileBtn('m-drawer-toggle', toggleMobileDrawer);
bindMobileBtn('m-surya', () => { mobileDrawer?.classList.add('hidden'); castSuryaChakra(); });
bindMobileBtn('m-throne', () => { mobileDrawer?.classList.add('hidden'); toggleThroneMode(); });
bindMobileBtn('m-horse', () => { mobileDrawer?.classList.add('hidden'); toggleMountHorse(); });
bindMobileBtn('m-cam', () => { mobileDrawer?.classList.add('hidden'); toggleThirdPerson(); });
bindMobileBtn('m-pray', () => { mobileDrawer?.classList.add('hidden'); prayAtDevalaya(); });
bindMobileBtn('m-ship', () => {
  mobileDrawer?.classList.add('hidden');
  const res = caribbean?.summonOrTogglePlayerShip(camera.position);
  if (res?.boarded) audio.playVoice?.('sail_caribbean', 20000);
});
bindMobileBtn('m-restore', () => { mobileDrawer?.classList.add('hidden'); restoreCityNow(); });
bindMobileBtn('m-spawn', () => { mobileDrawer?.classList.add('hidden'); openSpawner(); });
bindMobileBtn('m-ui', () => { mobileDrawer?.classList.add('hidden'); openUiSettings(); });

document.getElementById('btn-fullscreen').addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
});
document.querySelectorAll('.time-btn').forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));

controls.addEventListener('lock', () => {
  overlay.classList.add('hidden');
  if (!hudHidden) { hud.classList.remove('hidden'); }
  crosshair.classList.remove('hidden');
});
controls.addEventListener('unlock', () => {
  if (!mobilePlayActive) {
    overlay.classList.remove('hidden'); hud.classList.add('hidden'); crosshair.classList.add('hidden');
  }
});

window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('mousedown', (e) => {
  if (!controls.isLocked) return;
  if (e.button === 0) {
    performPrimaryAttack();
  } else if (e.button === 2) {
    castDestructionBlast();
  }
});

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Digit1') selectWeapon(1);
  if (e.code === 'Digit2') selectWeapon(2);
  if (e.code === 'Digit3') selectWeapon(3);
  if (e.code === 'Digit4') selectWeapon(4);
  if (e.code === 'Digit5') selectWeapon(5);
  if (e.code === 'Digit6') selectWeapon(6);
  if (e.code === 'KeyP' && isPlaying()) restoreCityNow();
  if (e.code === 'KeyC' && isPlaying()) toggleThirdPerson();
  if (e.code === 'KeyB' && isPlaying()) prayAtDevalaya();
  if (e.code === 'KeyN' && isPlaying()) {
    const res = caribbean?.summonOrTogglePlayerShip(camera.position);
    if (res?.boarded) audio.playVoice?.('sail_caribbean', 20000);
  }
  if (e.code === 'KeyV' && isPlaying()) castSuryaChakra();
  if (e.code === 'KeyX' && isPlaying()) toggleMountHorse();
  if (e.code === 'KeyQ' && isPlaying()) castLightning();
  if (e.code === 'KeyE' && isPlaying()) castDestructionBlast();
  if (e.code === 'KeyR' && isPlaying()) toggleWeaponInfusion();
  if (e.code === 'KeyG' && isPlaying()) toggleThroneMode();
  if (e.code === 'KeyT') applyPreset(presetKeys[(presetIdx + 1) % presetKeys.length]);
  if (e.code === 'KeyF') { flashlightOn = !flashlightOn; flashlight.intensity = flashlightOn ? 34 : 0; }
  if (e.code === 'KeyM') {
    audio.setMuted(!audio.muted);
    ytBgmMuted = audio.muted;
    const activeId = mahabharataBgmActive ? MAHABHARATA_YT_ID : (singerAliveForBgm ? SINGER_YT_ID : null);
    setYoutubeBgm(activeId);
    showToast(audio.muted ? '🔇 ปิดเสียง' : '🔊 เปิดเสียงเพลงและสงคราม');
  }
  if (e.code === 'KeyU' && isPlaying()) { hudHidden = !hudHidden; hud.classList.toggle('hidden', hudHidden); crosshair.classList.toggle('hidden', hudHidden); }
  if (e.code === 'KeyH') { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); }
});
document.addEventListener('keyup', (e) => { keys[e.code] = false; });

window.addEventListener('resize', () => {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
});

function hitsWall(x, z, playerY = 1.8) {
  if (!palace) return false;
  // Walk freely along top of battlement walls after climbing stairs!
  if (playerY >= 0.8 + (palace.wallH || 6.2) - 0.6) return false;
  const r = 0.6;
  for (let i = 0; i < palace.colliders.length; i++) {
    const c = palace.colliders[i];
    if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
  }
  return false;
}

const clock = new THREE.Clock();
const forwardVec = new THREE.Vector3(), rightVec = new THREE.Vector3(), moveVec = new THREE.Vector3();
let velocityY = 0, isGrounded = true, bobTimer = 0, lastStep = 0, frames = 0, fpsTimer = 0, landingDip = 0, horseWalkPhase = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  frames++; fpsTimer += dt;
  if (fpsTimer >= 0.5) { fpsLabel.textContent = `${Math.round(frames / fpsTimer)} FPS`; frames = 0; fpsTimer = 0; }

  if (weaponAnim > 0) weaponAnim = Math.max(0, weaponAnim - dt * 5.2);
  if (muzzleFlash) muzzleFlash.material.opacity = Math.max(0, muzzleFlash.material.opacity - dt * 14);
  if (beamChargeState) {
    beamChargeState.timer -= dt;
    orbVM.visible = true;
    orbVM.material.color.setHex(0xc8fbff);
    orbVM.scale.setScalar(1.8 + Math.sin(clock.elapsedTime * 38) * 0.5);
    shakeIntensity = Math.max(shakeIntensity, 0.25);
    if (beamChargeState.timer <= 0) {
      beamChargeState = null;
      orbVM.visible = activeWeapon === 3 || activeWeapon === 4;
      fireMegaLightningBeamNow();
    }
  } else if (activeWeapon === 1) {
    swordVM.rotation.x = -0.35 - Math.sin(weaponAnim * Math.PI) * 1.45;
    swordVM.rotation.z = 0.18 + Math.sin(weaponAnim * Math.PI) * 0.95;
  } else if (activeWeapon === 2) {
    gunVM.position.z = -0.58 + weaponAnim * 0.14;
    gunVM.rotation.x = weaponAnim * 0.22;
  } else if (activeWeapon === 5) {
    bowVM.position.z = -0.58 + weaponAnim * 0.1;
    bowVM.rotation.x = -weaponAnim * 0.18;
  } else if (activeWeapon === 6) {
    suryaChakraVM.update(dt, suryaChargeState ? 30 : 12);
    const s = suryaChargeState ? (1.0 + (1 - suryaChargeState.timer / suryaChargeState.duration) * 1.45) : 1.0;
    suryaChakraVM.group.scale.setScalar(s);
  } else {
    orbVM.scale.setScalar(1 + Math.sin(clock.elapsedTime * 8) * 0.12 + weaponAnim * 0.45);
  }

  // Surya Chakra charge-up: earthquake shake + darkening sky into rotating cosmic dome!
  if (suryaChargeState) {
    suryaChargeState.timer -= dt;
    const progress = 1 - Math.max(0, suryaChargeState.timer) / suryaChargeState.duration;
    cosmicSkyDome.visible = true;
    cosmicSkyDome.material.opacity = THREE.MathUtils.lerp(cosmicSkyDome.material.opacity, 0.96, dt * 3.0);
    cosmicSkyDome.rotation.y += dt * 0.35;
    cosmicSkyDome.rotation.z += dt * 0.12;
    sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, 0.28, dt * 2.5);
    hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, 0.22, dt * 2.5);
    fog.color.lerp(new THREE.Color(0x050614), dt * 2.5);
    shakeIntensity = Math.max(shakeIntensity, 0.35 + progress * 0.95);
    if (suryaChargeState.timer <= 0) {
      suryaChargeState = null;
      suryaChakraVM.group.scale.setScalar(1.0);
      launchSuryaChakraNow();
    }
  } else if (cosmicSkyFade > 0) {
    cosmicSkyFade -= dt;
    cosmicSkyDome.rotation.y += dt * 0.25;
    cosmicSkyDome.material.opacity = Math.max(0, (cosmicSkyFade / 4.5) * 0.96);
    if (cosmicSkyFade <= 0) {
      cosmicSkyDome.visible = false;
      cosmicSkyDome.material.opacity = 0;
      applyPreset(savedPresetBeforeSurya);
    }
  } else if (cosmicSkyDome.visible) {
    cosmicSkyDome.rotation.y += dt * 0.25;
  }

  // Update flying player golden arrows (Royal Bow!)
  for (let i = playerArrows.length - 1; i >= 0; i--) {
    const pa = playerArrows[i];
    pa.life -= dt;
    pa.vel.y -= 11.5 * dt;
    pa.mesh.position.addScaledVector(pa.vel, dt);
    pa.mesh.lookAt(pa.mesh.position.clone().add(pa.vel));
    if (pa.infused && Math.random() < 0.45) {
      vfx.spawnSparks(pa.mesh.position, 2, 4, Math.random() < 0.5 ? 0x7df3ff : 0xffe066);
    }

    let hit = false;
    if (entities) {
      for (let j = 0; j < entities.enemies.length; j++) {
        const e = entities.enemies[j];
        if (!e.alive) continue;
        if (pa.mesh.position.distanceTo(e.group.position.clone().add(new THREE.Vector3(0, 1.3, 0))) < 1.8) {
          entities.damageEnemy(e, pa.infused ? 520 : 125, pa.infused, pa.infused ? 'divine' : 'normal');
          hit = true;
          break;
        }
      }
      if (!hit && entities.villagers) {
        entities.villagers.forEach((v) => {
          if (!hit && v.alive && pa.mesh.position.distanceTo(v.group.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < 1.5) {
            entities.damageVillager(v, pa.infused ? 520 : 125);
            hit = true;
          }
        });
      }
    }
    if (!hit && wildlife) {
      const before = wildlife.animals.filter((a) => a.alive).length;
      wildlife.damageInRadius(pa.mesh.position, 1.6, pa.infused ? 520 : 125);
      if (wildlife.animals.filter((a) => a.alive).length < before) hit = true;
    }
    if (pa.mesh.position.y <= getWalkableGroundY(pa.mesh.position.x, pa.mesh.position.z) + 0.1 || pa.life <= 0) {
      hit = true;
    }
    if (hit) {
      if (pa.infused && entities) {
        const hitPos = pa.mesh.position.clone();
        vfx.spawnIndraLightningSpread(hitPos);
        audio.playLightning(0.9);
        flashScreen('rgba(130, 240, 255, 0.35)', 0.28);
        shakeIntensity = Math.max(shakeIntensity, 0.7);
        entities.damageEnemiesInRadius(hitPos, 16, 340, 'divine');
        entities.applyShockBurnInRadius(hitPos, 16, 4.8);
        if (wildlife) wildlife.damageInRadius(hitPos, 16, 340);
        damageBuildingsInRadius(hitPos, 12, 160, false, false, 'magic');
        destroyTreesInRadius(hitPos, 12);
      }
      scene.remove(pa.mesh);
      playerArrows.splice(i, 1);
    }
  }

  if (weaponInfused) {
    const basePos = activeWeapon === 1 ? swordVM.position : activeWeapon === 2 ? gunVM.position : orbVM.position;
    infuseSparks.position.copy(basePos);
    infuseSparks.children.forEach((sp, idx) => {
      const a = clock.elapsedTime * 12 + idx * 1.1;
      sp.position.set(Math.cos(a) * 0.16, Math.sin(a * 1.4) * 0.28 + 0.18, Math.sin(a) * 0.16);
      sp.visible = Math.random() > 0.25;
    });
  }

  if (isPlaying() && isSeatedOnThrone) {
    const throneFloorY = getWalkableGroundY(0, -86.5);
    const pivot = new THREE.Vector3(0, throneFloorY + 2.05, -86.75);
    if (playerAvatar) playerAvatar.position.set(0, throneFloorY + 0.82, -86.75);

    if (throneZoomDist >= 0.6) {
      if (playerAvatar) playerAvatar.visible = true;
      const lookDir = new THREE.Vector3();
      camera.getWorldDirection(lookDir);
      camera.position.copy(pivot).addScaledVector(lookDir, -throneZoomDist);
      camera.position.y = Math.max(throneFloorY + 0.65, camera.position.y);
      if (!palace?.hkRec?.destroyed) {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -10.0, 10.0);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -87.5, -69.5);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, throneFloorY + 0.65, throneFloorY + 8.8);
      }
    } else {
      if (playerAvatar) playerAvatar.visible = false;
      camera.position.set(0, throneFloorY + 2.8, -86.4);
    }
  } else if (isPlaying() && !isSeatedOnThrone) {
    const moveF = ((keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0)) + mobileMoveF;
    const moveR = ((keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0)) + mobileMoveR;
    const isMoving = Math.abs(moveF) > 0.08 || Math.abs(moveR) > 0.08;
    // Carry player smoothly when standing on ANY moving ship deck!
    const shipDeck = (camera.position.x > 115 && caribbean?.getShipDeckInfo && !caribbean.isSailingPlayerShip())
      ? caribbean.getShipDeckInfo(camera.position.x, camera.position.z)
      : null;
    if (shipDeck) {
      camera.position.x += shipDeck.dx;
      camera.position.z += shipDeck.dz;
    }

    // Apply Divine Wrath / Lord Yama knockback launch physics!
    if (playerKnockbackVel.lengthSq() > 0.25) {
      camera.position.addScaledVector(playerKnockbackVel, dt);
      playerKnockbackVel.x *= Math.max(0, 1 - dt * 1.4);
      playerKnockbackVel.z *= Math.max(0, 1 - dt * 1.4);
      playerKnockbackVel.y -= 24.0 * dt;
      const floorNow = getWalkableGroundY(camera.position.x, camera.position.z) + 1.82;
      if (camera.position.y < floorNow) {
        camera.position.y = floorNow;
        if (playerKnockbackVel.y < 0) playerKnockbackVel.y = 0;
      }
    }

    const inFloodedCrater = narok?.isActive() ? null : craterWaterPools.find((p) => Math.hypot(camera.position.x - p.x, camera.position.z - p.z) <= p.r);
    const inRiver = !narok?.isActive() && !!(ayutthaya?.isInRiver && ayutthaya.isInRiver(camera.position.x, camera.position.z));
    const inOcean = !narok?.isActive() && !!(caribbean?.isInOcean && caribbean.isInOcean(camera.position.x, camera.position.z) && !caribbean.isSailingPlayerShip());
    const inWater = !shipDeck && (inRiver || inOcean || !!inFloodedCrater);
    const activeWaterLevel = inFloodedCrater ? inFloodedCrater.y : (inOcean ? caribbean.seaLevel : (ayutthaya?.waterLevel ?? 0.42));
    if (inWater && isRidingHorse) {
      isRidingHorse = false;
      showToast('🌊 ลงจากม้าเพื่อว่ายน้ำข้ามน้ำ!');
    }
    if (isFlying && isRidingHorse) isRidingHorse = false;
    const isSprinting = ((keys['ShiftLeft'] || keys['ShiftRight']) || mobileSprint) && isMoving && !inWater;
    const speed = isFlying ? (isSprinting ? 28.0 : 16.0) : (inWater ? 3.2 : (isRidingHorse ? (isSprinting ? 24.0 : 15.0) : (isSprinting ? 16.5 : 8.5)));
    const eyeHeight = isRidingHorse ? 2.95 : 1.82;

    // Realistic dynamic FOV kick (wider base FOV 80°!)
    const targetFov = isSprinting ? 88 : (isRidingHorse && isMoving ? 85 : 80);
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 7);
      camera.updateProjectionMatrix();
    }

    if (narok?.isActive()) {
      locationLabel.textContent = narok.getStatusLabel();
      if (narok.isAtEscapePortal(camera.position)) returnFromNarok();
    } else if (caribbean?.isSailingPlayerShip && caribbean.isSailingPlayerShip()) {
      caribbean.update(dt, camera.position, moveF, moveR);
      const helm = caribbean.getPlayerShipHelmPos();
      if (helm) camera.position.copy(helm);
      locationLabel.textContent = '⛵ แล่นเรือสำเภา (แคริบเบียน)';
    } else if (isFlying) {
      // Full 3D flight along look direction + Space up / Ctrl or Z down!
      camera.getWorldDirection(forwardVec); forwardVec.normalize();
      rightVec.crossVectors(forwardVec, camera.up).normalize();
      moveVec.set(0, 0, 0).addScaledVector(forwardVec, moveF).addScaledVector(rightVec, moveR);
      if (moveVec.lengthSq() > 0) moveVec.normalize().multiplyScalar(speed * dt);
      const minX = narok?.isActive() ? -46 : -260;
      const maxX = narok?.isActive() ? 46 : 540;
      const minZ = narok?.isActive() ? 1140 : -340;
      const maxZ = narok?.isActive() ? 1260 : 340;
      const nx = THREE.MathUtils.clamp(camera.position.x + moveVec.x, minX, maxX);
      const nz = THREE.MathUtils.clamp(camera.position.z + moveVec.z, minZ, maxZ);
      camera.position.x = nx;
      camera.position.z = nz;
      camera.position.y += moveVec.y;
      if (keys['Space']) camera.position.y += 14 * dt;
      if (keys['ControlLeft'] || keys['KeyZ']) camera.position.y -= 14 * dt;
      const minFlyY = getWalkableGroundY(camera.position.x, camera.position.z) + 1.82;
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, minFlyY, 95);
      velocityY = 0;
      isGrounded = false;
    } else {
      camera.getWorldDirection(forwardVec); forwardVec.y = 0; forwardVec.normalize();
      rightVec.crossVectors(forwardVec, camera.up).normalize();
      moveVec.set(0, 0, 0).addScaledVector(forwardVec, moveF).addScaledVector(rightVec, moveR);
      if (moveVec.lengthSq() > 0) moveVec.normalize().multiplyScalar(speed * dt);

      const minX = narok?.isActive() ? -46 : -260;
      const maxX = narok?.isActive() ? 46 : 540;
      const minZ = narok?.isActive() ? 1140 : -340;
      const maxZ = narok?.isActive() ? 1260 : 340;
      const nx = THREE.MathUtils.clamp(camera.position.x + moveVec.x, minX, maxX);
      const nz = THREE.MathUtils.clamp(camera.position.z + moveVec.z, minZ, maxZ);
      if (!hitsWall(nx, camera.position.z, camera.position.y)) camera.position.x = nx;
      if (!hitsWall(camera.position.x, nz, camera.position.y)) camera.position.z = nz;

      if (inWater) {
        // Full 3D swimming & underwater diving! (Ctrl/Z or look down + W to dive, Space or look up to surface!)
        const lookDirW = new THREE.Vector3();
        camera.getWorldDirection(lookDirW);
        let vySwim = 0;
        if (keys['Space']) vySwim += 6.5;
        if (keys['ControlLeft'] || keys['KeyZ']) vySwim -= 6.5;
        if (Math.abs(moveF) > 0.1) vySwim += lookDirW.y * moveF * 5.2;
        bobTimer += dt * (isMoving ? 5.5 : 2.2);
        const minFloorY = getTerrainHeight(camera.position.x, camera.position.z) + 1.0;
        const maxSurfaceY = activeWaterLevel + 0.58 + Math.sin(bobTimer) * 0.06;
        camera.position.y = THREE.MathUtils.clamp(camera.position.y + vySwim * dt, minFloorY, maxSurfaceY);
        velocityY = 0;
        isGrounded = true;
        if (isMoving && Math.random() < 0.14) {
          vfx.spawnSparks(new THREE.Vector3(camera.position.x, camera.position.y + 0.3, camera.position.z), 2, 3, 0xbfe9ff);
        }
      } else {
        if (keys['Space'] && isGrounded) { velocityY = isRidingHorse ? 9.2 : 7.8; isGrounded = false; }
        velocityY -= 19 * dt;
        camera.position.y += velocityY * dt;

        const gY = getWalkableGroundY(camera.position.x, camera.position.z);
        if (camera.position.y <= gY + eyeHeight) {
          if (!isGrounded && velocityY < -4) landingDip = 0.28;
          camera.position.y = gY + eyeHeight; velocityY = 0; isGrounded = true;
          if (isMoving) {
            bobTimer += dt * (isRidingHorse ? 14 : (isSprinting ? 13 : 9.5));
            const bobY = Math.sin(bobTimer) * (isRidingHorse ? 0.11 : 0.08);
            const bobX = Math.cos(bobTimer * 0.5) * 0.04;
            camera.position.y += bobY * 0.35 - landingDip;
            weaponHolder.position.y = THREE.MathUtils.lerp(weaponHolder.position.y, bobY * 0.18, dt * 10);
            weaponHolder.position.x = THREE.MathUtils.lerp(weaponHolder.position.x, bobX * 0.25, dt * 10);
            const step = Math.floor(bobTimer / Math.PI);
            if (step !== lastStep) { lastStep = step; audio.playFootstep(); }
          } else {
            weaponHolder.position.y = THREE.MathUtils.lerp(weaponHolder.position.y, 0, dt * 8);
            weaponHolder.position.x = THREE.MathUtils.lerp(weaponHolder.position.x, 0, dt * 8);
          }
        }
        landingDip = THREE.MathUtils.lerp(landingDip, 0, dt * 8);
      }
    }

    const gY = getWalkableGroundY(camera.position.x, camera.position.z);

    // Sync Royal White Warhorse beneath player when mounted!
    if (isRidingHorse && playerHorse) {
      const lookDir = new THREE.Vector3();
      camera.getWorldDirection(lookDir);
      playerHorse.group.position.set(camera.position.x, gY, camera.position.z);
      playerHorse.group.rotation.y = Math.atan2(lookDir.x, lookDir.z);
      if (isMoving) {
        horseWalkPhase += dt * (isSprinting ? 16 : 10);
        playerHorse.legs[0].rotation.x = Math.sin(horseWalkPhase) * 0.55;
        playerHorse.legs[1].rotation.x = -Math.sin(horseWalkPhase) * 0.55;
        playerHorse.legs[2].rotation.x = -Math.sin(horseWalkPhase) * 0.55;
        playerHorse.legs[3].rotation.x = Math.sin(horseWalkPhase) * 0.55;
      } else {
        playerHorse.legs.forEach((l) => { l.rotation.x = THREE.MathUtils.lerp(l.rotation.x, 0, dt * 8); });
      }
    }

    const look = new THREE.Vector3(); camera.getWorldDirection(look);
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    compassDir.textContent = dirs[Math.round((((Math.atan2(look.x, -look.z) * 180) / Math.PI) + 360) % 360 / 45) % 8];

    // Underwater diving visual tint & deep turquoise fog!
    const isUnderwater = inWater && camera.position.y < activeWaterLevel;
    if (underwaterTintEl) underwaterTintEl.classList.toggle('active', isUnderwater);
    if (isUnderwater) {
      fog.color.setHex(0x064860);
      fog.density = 0.032;
      wasUnderwater = true;
    } else if (wasUnderwater) {
      wasUnderwater = false;
      const p = presets[presetKeys[presetIdx]] || presets.golden;
      fog.color.setHex(p.fogColor);
      fog.density = p.fogDensity;
    }

    if (narok?.isActive()) {
      locationLabel.textContent = narok.getStatusLabel();
      if (narok.isAtEscapePortal(camera.position)) returnFromNarok();
    } else if (caribbean?.isSailingPlayerShip && caribbean.isSailingPlayerShip()) {
      locationLabel.textContent = '⛵ แล่นเรือสำเภา (แคริบเบียน)';
    } else if (shipDeck) {
      locationLabel.textContent = '🚶 บนดาดฟ้าเรือสำเภา';
    } else if (isUnderwater) {
      locationLabel.textContent = '🤿 กำลังดำน้ำใต้น้ำ! (Space ขึ้นผิวน้ำ / Ctrl ดำลึกลง)';
    } else if (isFlying && camera.position.y > gY + 6) {
      locationLabel.textContent = '☁️ กำลังลอยตัวเหนือสมรภูมิหอคำ';
    } else if (secretAltarPos && camera.position.distanceTo(secretAltarPos) < 12) {
      locationLabel.textContent = '✨ จุดลับในป่า: แท่นอัญเชิญมหาเทพ (กด B อัญเชิญ 5 เทพ & บินได้!)';
    } else if (caribbean?.isInOcean && caribbean.isInOcean(camera.position.x, camera.position.z)) {
      locationLabel.textContent = '🌊 กำลังว่ายน้ำในมหาสมุทรแคริบเบียน';
    } else if (inWater) {
      locationLabel.textContent = '🌊 กำลังว่ายน้ำข้ามแม่น้ำคูเมือง';
    } else if (palace?.devalayaPos && camera.position.distanceTo(palace.devalayaPos) < 8.5) {
      locationLabel.textContent = '🏛️ หอเทวาลัยศักดิ์สิทธิ์ (กด B ขอพร/บาเรีย)';
    } else if (palace?.infirmaryPos && camera.position.distanceTo(palace.infirmaryPos) < 8.5) {
      locationLabel.textContent = '🏥 หอแพทย์หลวง (แพทย์คอยรักษาคนเจ็บ)';
    } else if (ayutthayaLife?.marketCenter && camera.position.distanceTo(ayutthayaLife.marketCenter) < 18) {
      locationLabel.textContent = '🏪 ตลาดริมน้ำและร้านอาหารโบราณ';
    } else if (ayutthayaLife?.templeCenter && camera.position.distanceTo(ayutthayaLife.templeCenter) < 20) {
      locationLabel.textContent = '🛕 วัดพระเจดีย์ทอง (พระสงฆ์เจริญภาวนา)';
    } else if (camera.position.x < -58 && camera.position.x > -98 && camera.position.z > -20 && camera.position.z < 36) {
      locationLabel.textContent = '🌾 ไร่นาและสวนผลไม้ชาวบ้าน';
    } else if (Math.abs(camera.position.x) < 15 && camera.position.z < -65 && camera.position.z > -95) {
      locationLabel.textContent = '👑 ภายในท้องพระโรง หอคำหลวง';
    } else if (camera.position.y >= 5.5 && Math.abs(camera.position.x) < 55) {
      locationLabel.textContent = '🏰 บนกำแพงเชิงเทินหอคำ';
    } else if (Math.abs(camera.position.x) < 52 && camera.position.z < -14) {
      locationLabel.textContent = '🏯 เขตพระราชฐาน หอคำเพลิงพระนาง';
    } else {
      locationLabel.textContent = '🌲 แนวป่าหน้าประตูวังหลวง';
    }
  }

  // PAUSE ALL BATTLE AI & SHOOTING UNTIL PLAYER STARTS GAME (isPlaying())!
  if (narok?.isActive()) {
    if (isPlaying()) narok.update(dt, camera.position);
  } else {
    if (entities && isPlaying()) entities.update(dt, camera.position);
    if (wildlife && isPlaying()) wildlife.update(dt, camera.position);
    if (ayutthaya) ayutthaya.update(dt);
    if (ayutthayaLife) ayutthayaLife.update(dt, camera.position, audio);
    if (sunDustPoints) {
      sunDustPoints.rotation.y += dt * 0.012;
    }
    if (caribbean && !caribbean.isSailingPlayerShip()) caribbean.update(dt, camera.position, 0, 0);
  }
  vfx.update(dt);

  if (palace?.cityBarrierMesh?.visible) {
    palace.cityBarrierMesh.rotation.y += dt * 0.12;
  }
  if (secretAltarRing) {
    secretAltarRing.rotation.z += dt * 1.2;
  }

  if (shakeIntensity > 0.01) {
    camera.position.x += (Math.random() - 0.5) * shakeIntensity * 0.4;
    camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.4;
    shakeIntensity = Math.max(0, shakeIntensity - dt * 2.8);
  }

  // 3rd-Person Camera Offset & Standing Avatar Sync
  let restoreCamAfterRender = false;
  if (isThirdPerson && !isSeatedOnThrone && tpAvatar) {
    const lookDir = new THREE.Vector3();
    camera.getWorldDirection(lookDir);
    const groundY = getWalkableGroundY(camera.position.x, camera.position.z);
    tpAvatar.group.visible = true;
    tpAvatar.group.position.set(camera.position.x, groundY, camera.position.z);
    tpAvatar.group.rotation.y = Math.atan2(lookDir.x, lookDir.z);
    const mv = (keys['KeyW'] || keys['KeyS'] || keys['KeyA'] || keys['KeyD'] || Math.abs(mobileMoveF) > 0.08 || Math.abs(mobileMoveR) > 0.08);
    const sp = mv && (keys['ShiftLeft'] || keys['ShiftRight'] || mobileSprint);
    const wantAnim = mv ? (sp ? 'Run' : 'Walk') : 'Idle';
    if (tpAvatar.currentAnim !== wantAnim && tpAvatar.actions[wantAnim]) {
      tpAvatar.actions[tpAvatar.currentAnim]?.fadeOut(0.15);
      tpAvatar.actions[wantAnim].reset().fadeIn(0.15).play();
      tpAvatar.currentAnim = wantAnim;
    }
    tpAvatar.mixer.update(dt);

    _savedCamPos.copy(camera.position);
    camera.position.addScaledVector(lookDir, -6.2);
    camera.position.y = Math.max(getWalkableGroundY(camera.position.x, camera.position.z) + 0.85, camera.position.y + 1.2);
    restoreCamAfterRender = true;
  } else if (tpAvatar) {
    tpAvatar.group.visible = false;
  }

  if (bloomEnabled && composer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }

  if (restoreCamAfterRender) {
    camera.position.copy(_savedCamPos);
  }
}

initWorld();
animate();
