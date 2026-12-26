import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {
  createDetailedThaiSword,
  createDetailedFlintlockGun,
  createDetailedSpear,
  createDetailedBow,
  createDetailedStaff,
  createDetailedShield,
} from './weapons.js?v=2';
import {
  buildWarElephantMesh,
  buildHorseMesh,
  buildFieldCannonMesh,
} from './mounts.js';

// ============================================================================
// TACTICAL ENTITIES WITH ALL 8 UPGRADES:
// 1. Throne Mode Permanent Defection + Real Physical Execution of the King
// 2. Mortal Court Ladies (สตรีฝ่ายใน) in Left Pavilion, Right Pavilion & Hor Kham
// 3. Ally Wizards (incl. defected Purohits) fire real 3D Directional Lightning!
// 4. Cannon Crewmen, Realistic Melee Slashes, Closed City Gate Siege
// 5. Blood Splatter & Pools + High-FPS Distance Animation Culling
// ============================================================================
function createNameSprite(text, bgColor = 'rgba(20,8,8,0.72)', textColor = '#ffe699') {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(12, 10, 296, 44, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 215, 110, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.font = 'bold 22px Segoe UI, Sarabun, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 160, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(2.5, 0.5, 1);
  return sprite;
}

const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8b948, roughness: 0.24, metalness: 0.88 });
const rubyMat = new THREE.MeshStandardMaterial({ color: 0x9e1820, roughness: 0.32, metalness: 0.55 });

let _contactShadowTex = null;
function createContactShadowMesh(scale = 1.0) {
  if (!_contactShadowTex) {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.48)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    _contactShadowTex = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(0.58 * scale, 10),
    new THREE.MeshBasicMaterial({ map: _contactShadowTex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  return m;
}

export function attachThaiWarriorArmor(model, opts = {}) {
  const { roleColor = 0x7d1414, isRoyal = false, isDeity = false, isVillager = false } = opts;
  if (isVillager) return;
  let spine2 = null, hips = null, lArm = null, rArm = null;
  model.traverse((n) => {
    if (!n.isBone) return;
    if (n.name === 'Spine2' && !spine2) spine2 = n;
    else if (n.name === 'Hips' && !hips) hips = n;
    else if (n.name === 'LeftArm' && !lArm) lArm = n;
    else if (n.name === 'RightArm' && !rArm) rArm = n;
  });
  const lacquerMat = new THREE.MeshStandardMaterial({ color: roleColor, roughness: 0.38, metalness: 0.42 });
  const clothMat = new THREE.MeshStandardMaterial({ color: roleColor, roughness: 0.65, metalness: 0.12, side: THREE.DoubleSide });
  const trimMat = isDeity ? new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.18, metalness: 0.92, emissive: 0x442a00 }) : goldMat;

  if (spine2) {
    // Ornate Thai Breastplate (เกราะอกทองคำ)
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.31, 0.085), lacquerMat);
    chest.position.set(0, 0.05, 0.115);
    spine2.add(chest);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.29, 0.07), lacquerMat);
    back.position.set(0, 0.05, -0.115);
    spine2.add(back);
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.036, 0.095), trimMat);
    topTrim.position.set(0, 0.19, 0.115);
    spine2.add(topTrim);
    const botTrim = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.034, 0.095), trimMat);
    botTrim.position.set(0, -0.09, 0.115);
    spine2.add(botTrim);
    // Diagonal jeweled Sangwan sash (สังวาลย์)
    const sash1 = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.42, 0.028), trimMat);
    sash1.position.set(0, 0.06, 0.165);
    sash1.rotation.z = 0.62;
    spine2.add(sash1);
    if (isRoyal || isDeity) {
      const sash2 = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.42, 0.028), trimMat);
      sash2.position.set(0, 0.06, 0.168);
      sash2.rotation.z = -0.62;
      spine2.add(sash2);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), rubyMat);
      gem.position.set(0, 0.07, 0.185);
      spine2.add(gem);
    }
  }

  // Upturned Thai royal shoulder pauldrons (อินทรธนู)
  const addPauldron = (bone, side) => {
    if (!bone) return;
    const pGroup = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.18), trimMat);
    plate.rotation.z = side * 0.42;
    plate.position.set(side * 0.03, 0.05, 0);
    pGroup.add(plate);
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), trimMat);
    wing.rotation.z = side * 0.65;
    wing.position.set(side * 0.09, 0.11, 0);
    pGroup.add(wing);
    bone.add(pGroup);
  };
  addPauldron(lArm, 1);
  addPauldron(rArm, -1);

  if (hips) {
    // Ornate golden Thai waist belt + oval buckle (ปั้นเหน่ง)
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.068, 12), trimMat);
    belt.position.set(0, 0.02, 0);
    hips.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.045), isRoyal || isDeity ? rubyMat : trimMat);
    buckle.position.set(0, 0.02, 0.188);
    hips.add(buckle);
    // Draped royal Thai waistcloth / Chay Krang (ชายแครง & โจงกระเบน)
    const frontTab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.032), clothMat);
    frontTab.position.set(0, -0.17, 0.175);
    hips.add(frontTab);
    const frontHem = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.045, 0.038), trimMat);
    frontHem.position.set(0, -0.32, 0.175);
    hips.add(frontHem);
    [-1, 1].forEach((s) => {
      const sideFlap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.28, 0.24), clothMat);
      sideFlap.position.set(s * 0.185, -0.14, 0);
      sideFlap.rotation.z = s * 0.18;
      hips.add(sideFlap);
    });
  }
}

export function createHeadgear(hatType) {
  const g = new THREE.Group();
  if (hatType === 'crown') {
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 8), goldMat);
    cb.position.y = 0.22;
    g.add(cb);
    const cs = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 8), goldMat);
    cs.position.y = 0.65;
    g.add(cs);
  } else if (hatType === 'lompok' || hatType === 'purohit') {
    const lp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 8), new THREE.MeshStandardMaterial({ color: 0xf8f3e8 }));
    lp.position.y = 0.5;
    g.add(lp);
  } else if (hatType === 'wizard') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 8), new THREE.MeshStandardMaterial({ color: 0x2a1045 }));
    hood.position.y = 0.45;
    g.add(hood);
  } else if (hatType === 'headband') {
    const hb = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 5, 10), new THREE.MeshStandardMaterial({ color: 0xc41c1c }));
    hb.rotation.x = Math.PI / 2;
    hb.position.y = 0.14;
    g.add(hb);
  }
  return g;
}

export class EntityManager {
  constructor(scene, getGroundY, audio, vfx, callbacks) {
    this.scene = scene;
    this.getGroundY = getGroundY;
    this.audio = audio;
    this.vfx = vfx;
    this.cb = callbacks;

    this.baseGLTF = null;
    this.michelleGLTF = null;
    this.rifleModel = null;
    this.palaceData = null;

    this.enemies = [];
    this.allies = [];
    this.villagers = [];
    this.invaderCannons = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.cannons = [];
    this.singer = null;
    this.king = null;
    this.throneAggro = false;
    this.throneMode = false;
    this.executionSeq = null;
    this.kingExecuted = false;
    this.kingSpared = false;
    this.purgeOrderActive = false;
    this.invasionScheduled = false;
    this.invasionActive = false;
    this.invasionCountdown = 0;
    this.mahabharataSpawned = false;
    this.throneSeized = false;
    this.queenCandidate = null;
    this.queen = null;
    this.bowTimer = 0;
    this.ayutthayaData = null;
    this.fireHazards = [];
    this.breachChargeAnnounced = false;
    this.cityBarrierActive = false;
    this.deitiesSummoned = false;
    this.deitiesAscendedOnce = false;
    this.deityWrathActive = false;
    this._animFrame = 0;
    this.wrathTimer = 0;
    this.wrathStrikeTimer = 0;
    this.wrathLaunchTimer = 0;
    this.hellDragPlayed = false;
    this.playerSinCount = 0;
    this.heavensAscensionTriggered = false;
    this.nameplateMode = 'important';
    this.nameplateScale = 1.0;
  }

  applyNameplateSettings(mode = 'important', scaleMult = 1.0) {
    this.nameplateMode = mode;
    this.nameplateScale = scaleMult;
    const updateOne = (ent) => {
      if (!ent || !ent.lblSprite) return;
      if (!ent.alive) {
        ent.lblSprite.visible = false;
        return;
      }
      if (mode === 'none') ent.lblSprite.visible = false;
      else if (mode === 'all') ent.lblSprite.visible = true;
      else ent.lblSprite.visible = !!ent.isImportantNameplate;
      if (ent.lblBaseScale) {
        ent.lblSprite.scale.set(
          ent.lblBaseScale.x * scaleMult,
          ent.lblBaseScale.y * scaleMult,
          1
        );
      }
    };
    this.enemies.forEach(updateOne);
    this.allies.forEach(updateOne);
    this.villagers.forEach(updateOne);
  }

  _isInsideCity(pos) {
    return !!pos && Math.abs(pos.x) <= 54 && pos.z <= -11.5 && pos.z >= -116;
  }

  setCityBarrier(active) {
    this.cityBarrierActive = !!active;
  }

  reviveAllAllies() {
    // 1. Revive ALL allies (soldiers, wizards, gunners, wall defenders, deities)
    this.allies.forEach((a, idx) => {
      if (a.isDeity) { a.alive = true; a.hp = 999999; return; }
      a.alive = true;
      a.hp = a.hasShield ? 165 : 115;
      a.deathTime = 0;
      a.group.rotation.x = 0;
      a.group.rotation.z = 0;
      if (a.model) { a.model.rotation.x = 0; a.model.rotation.z = 0; }
      if (a.lblSprite) a.lblSprite.visible = true;
      a.slashState = 0;
      if (!a.isDefendingWall && !a.isRoyalBodyguard && a.group.position.z > -16) {
        const ax = ((idx % 6) - 2.5) * 2.5;
        const az = -34 - Math.floor(idx / 6) * 2.5;
        a.group.position.set(ax, this.getGroundY(ax, az), az);
      }
    });

    // 2. Revive ALL riverside villagers (ชาวบ้านริมน้ำ)
    this.villagers.forEach((v) => {
      v.alive = true;
      v.hp = 50;
      v.deathTime = 0;
      v.group.rotation.x = 0;
      v.group.rotation.z = 0;
      if (v.model) { v.model.rotation.x = 0; v.model.rotation.z = 0; }
      if (v.lblSprite) v.lblSprite.visible = true;
      v.slashState = 0;
      if (v.homePos) v.group.position.copy(v.homePos);
      this._setAnim(v, 'Idle');
    });

    // 3. Revive ALL non-combatants on Earth (สตรีฝ่ายใน, เจ้านาง, พระนางเจ้า & นางขับเสภา — NEVER hostile enemies!)
    let singerRevived = false;
    this.enemies.forEach((e) => {
      if (!e.isNonCombatant) return;
      if (e.type === 'singer' && !e.alive) singerRevived = true;
      e.alive = true;
      e.hp = e.isQueen ? 9999 : 60;
      e.deathTime = 0;
      e.group.rotation.x = 0;
      e.group.rotation.z = 0;
      if (e.model) { e.model.rotation.x = 0; e.model.rotation.z = 0; }
      if (e.lblSprite) e.lblSprite.visible = true;
      if (e.homePos) e.group.position.copy(e.homePos);
    });
    if (singerRevived && this.cb.onSingerRevived) this.cb.onSingerRevived();

    if (this.throneSeized) this._assignWallGarrison();
    this._notifyAllyCount();
  }

  // Trigger DIVINE WRATH APOCALYPSE -> 6.5s later, Jesus, Buddha, Wanda, Doctor Strange & Harry Potter Army arrive to save you!
  triggerDivineWrath(originPos, reason = 'sin') {
    if (this.deityWrathActive) return false;
    this.deityWrathActive = true;
    this.wrathRescueTimer = 6.5;
    this.wrathRescueSpawned = false;
    this.wrathStrikeTimer = 0.25;
    this.wrathLaunchTimer = 0.6;
    this.wrathVictoryAnnounced = false;

    // Ensure all 5 Supreme Deities exist, then convert them into targetable Wrath Bosses in this.enemies!
    let existingDeities = this.allies.filter((a) => a.isDeity);
    if (existingDeities.length === 0) {
      this.deitiesSummoned = false;
      this.summonFiveDeities(originPos || new THREE.Vector3(0, 2, -20));
      existingDeities = this.allies.filter((a) => a.isDeity);
    }
    this.allies = this.allies.filter((a) => !a.isDeity);
    existingDeities.forEach((d, idx) => {
      d.alive = true;
      d.ascending = false;
      d.isDeity = true;
      d.isWrathBoss = true;
      d.isBoss = true;
      d.wrathMode = true;
      d.isImportantNameplate = true;
      d.hp = 3800;
      d.maxHp = 3800;
      d.deityIdx = idx;
      d.group.visible = true;
      if (!d.group.parent) this.scene.add(d.group);
      d.group.position.y = Math.max(14, this.getGroundY(d.group.position.x, d.group.position.z) + 14);
      if (d.lblSprite) d.lblSprite.visible = true;
      d.model?.traverse((c) => {
        if (c.isMesh && c.material && c.material.color) {
          c.material.color.lerp(new THREE.Color(0xff2222), 0.5);
        }
      });
      if (!this.enemies.includes(d)) this.enemies.push(d);
    });
    this._notifyAllyCount();

    this.audio.playVoice?.('divine_wrath', 15000);
    this.audio.playNuclearBoom?.();
    if (this.cb.onDivineWrathStart) this.cb.onDivineWrathStart(reason);
    if (this.cb.showToast) {
      this.cb.showToast(reason === 'second_prayer'
        ? '⚡😡 ปวงเทพพิโรธแล้ว! กำลังทำลายล้างทุกสิ่ง! เตรียมรับการช่วยเหลือจากทวยเทพและจอมเวทย์พหุจักรวาล!'
        : '⚡😡 เจ้าทำลายชาวบ้านและเมือง! ปวงเทพพิโรธรุมทำร้ายเจ้า — อดทนไว้ กำลังมีผู้เสด็จลงมาช่วย!');
    }
    return true;
  }

  // Spawn SACRED & MULTIVERSE RESCUE ALLIANCE to save the player from Hell and defeat the 5 Wrath Deities!
  spawnSacredMultiverseAlliance(playerPos) {
    if (this.wrathRescueSpawned) return;
    this.wrathRescueSpawned = true;
    this.audio.playVoice?.('sacred_rescue', 15000);
    this.audio.playSuryaCharge?.(1.2);
    if (this.cb.showToast) {
      this.cb.showToast('✝️☸️🔴🌀⚡ พระเยซู พระพุทธเจ้า วานด้า หมอแปลก และกองทัพแฮร์รี่ พอตเตอร์ ลงมาช่วยท่านแล้ว! ปกป้องท่านไม่ให้ตกนรก!');
    }

    const mkHalo = (color, r = 0.72, y = 2.25) => {
      const h = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.08, 8, 24),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending })
      );
      h.position.set(0, y, -0.35);
      return h;
    };

    const specs = [
      // 1. Jesus Christ (พระเยซูคริสต์)
      { key: 'jesus', female: false, label: '✝️ พระเยซูคริสต์ (ผู้ช่วยรอด)', tint: 0xf8f5eb, halo: 0xfff5c0, bolt: 0xfff5b8, hover: true, scale: 1.38, ox: -5.5, oz: -5, weapon: 'staff', bg: 'rgba(110,82,24,0.92)' },
      // 2. Lord Buddha (พระพุทธเจ้า)
      { key: 'buddha', female: false, label: '☸️ พระพุทธเจ้า (ธรรมจักรคุ้มครอง)', tint: 0xf5b828, halo: 0xffd84d, bolt: 0xffd84d, hover: true, scale: 1.42, ox: 5.5, oz: -5, weapon: 'none', bg: 'rgba(130,85,12,0.92)' },
      // 3. Wanda / Scarlet Witch (วานด้า)
      { key: 'wanda', female: true, label: '🔴 วานด้า (Scarlet Witch)', tint: 0xba1132, halo: 0xff1a4b, bolt: 0xff1a4b, hover: true, scale: 1.15, ox: -10, oz: 2, bg: 'rgba(120,10,32,0.92)' },
      // 4. Doctor Strange (หมอแปลก)
      { key: 'strange', female: false, label: '🌀 หมอแปลก (Doctor Strange)', tint: 0x1d3f7a, halo: 0xffa500, bolt: 0xffaa22, hover: true, scale: 1.18, ox: 10, oz: 2, weapon: 'none', bg: 'rgba(16,42,92,0.92)' },
      // 5–10. Harry Potter Wizard Army
      { key: 'harry', female: false, label: '⚡ แฮร์รี่ พอตเตอร์', tint: 0x262630, halo: null, bolt: 0xef4444, hover: false, scale: 1.06, ox: -4, oz: 6, weapon: 'staff', bg: 'rgba(92,16,16,0.88)' },
      { key: 'hermione', female: true, label: '📚 เฮอร์ไมโอนี่', tint: 0x3b1f28, halo: null, bolt: 0x38bdf8, hover: false, scale: 1.02, ox: -8, oz: 7, bg: 'rgba(30,52,92,0.88)' },
      { key: 'ron', female: false, label: '🪄 รอน วีสลีย์', tint: 0x42241e, halo: null, bolt: 0xfacc15, hover: false, scale: 1.05, ox: 4, oz: 6, weapon: 'staff', bg: 'rgba(110,48,18,0.88)' },
      { key: 'dumbledore', female: false, label: '🧙‍♂️ ดัมเบิลดอร์', tint: 0x4a3d6b, halo: 0x9be7ff, bolt: 0xe0f2fe, hover: false, scale: 1.14, ox: 0, oz: 8, weapon: 'staff', bg: 'rgba(42,32,88,0.92)' },
      { key: 'auror1', female: false, label: '🪄 มือปราบมารฮอกวอตส์', tint: 0x1f2a38, halo: null, bolt: 0x4ade80, hover: false, scale: 1.05, ox: 8, oz: 7, weapon: 'staff', bg: 'rgba(20,42,58,0.88)' },
      { key: 'auror2', female: false, label: '🪄 มือปราบมารฮอกวอตส์', tint: 0x2b2136, halo: null, bolt: 0xc084fc, hover: false, scale: 1.05, ox: 0, oz: -8, weapon: 'staff', bg: 'rgba(48,22,72,0.88)' },
    ];

    specs.forEach((sp, idx) => {
      let rec;
      if (sp.female) {
        const lady = this._createCourtLady(playerPos.x + sp.ox, playerPos.z + sp.oz, sp.tint, sp.label);
        this.enemies.pop(); // Move out of enemies list!
        rec = lady;
        rec.group.scale.setScalar(sp.scale);
      } else {
        const m = this._createRiggedCharacter({
          tintColor: sp.tint, tintStrength: 0.72, weapon: sp.weapon || 'none', scale: sp.scale,
          hat: sp.key === 'dumbledore' ? 'wizard' : undefined,
          label: sp.label, labelBg: sp.bg, labelColor: '#fff6d6',
        });
        rec = { group: m.group, model: m.model, mixer: m.mixer, actions: m.actions, lblSprite: m.lblSprite, lblBaseScale: m.lblBaseScale, currentAnim: 'Idle', slashState: 0 };
        rec.group.position.set(playerPos.x + sp.ox, this.getGroundY(playerPos.x + sp.ox, playerPos.z + sp.oz), playerPos.z + sp.oz);
        this.scene.add(rec.group);
      }

      if (sp.halo) {
        const halo = mkHalo(sp.halo, sp.key === 'buddha' ? 0.92 : 0.72, sp.key === 'buddha' ? 2.35 : 2.15);
        rec.group.add(halo);
        rec.specialHalo = halo;
      }
      if (sp.key === 'strange') {
        // Flowing crimson Cloak of Levitation + twin spinning Eldritch mandalas!
        const cloak = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.55, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xb81422, roughness: 0.65, side: THREE.DoubleSide })
        );
        cloak.position.set(0, 1.25, -0.32);
        rec.group.add(cloak);
        const mandala = mkHalo(0xffa500, 0.62, 1.45);
        mandala.position.set(0.65, 1.35, 0.55);
        rec.group.add(mandala);
      }
      if (sp.key === 'wanda') {
        // Twin glowing Scarlet Chaos Magic spheres around hands!
        const orbMat = new THREE.MeshBasicMaterial({ color: 0xff1a4b });
        [-0.65, 0.65].forEach((ox) => {
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), orbMat);
          orb.position.set(ox, 1.35, 0.45);
          rec.group.add(orb);
        });
      }

      // Golden arrival portal ring spark!
      this.vfx.spawnSparks(rec.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 18, 9, sp.bolt);

      this.allies.push({
        ...rec,
        role: 'savior',
        isMultiverseSavior: true,
        isImportantNameplate: true,
        saviorKey: sp.key,
        saviorBolt: sp.bolt,
        saviorHover: sp.hover,
        saviorIdx: idx,
        label: sp.label,
        hp: 999999,
        maxHp: 999999,
        alive: true,
        deathTime: 0,
        offset: [sp.ox * 0.85, sp.oz * 0.85],
        speed: 9.5,
        cooldown: 0.6 + idx * 0.18,
      });
    });

    this.applyNameplateSettings(this.nameplateMode, this.nameplateScale);
    this._notifyAllyCount();
  }

  recordPlayerSin(originPos, label = 'villager') {
    if (this.deityWrathActive) return;
    this.playerSinCount += label === 'city_building' ? 2 : 1;
    if (this.deitiesSummoned || this.deitiesAscendedOnce) {
      if (this.playerSinCount >= 2) {
        this.triggerDivineWrath(originPos, 'sin');
      } else if (this.cb.showToast) {
        this.cb.showToast('⚠️ ทวยเทพทรงจับตามองบาปกรรมของเจ้า! หากยังทำลายชาวบ้านหรือเมืองอีก ทัณฑ์สวรรค์จะบังเกิด!');
      }
    } else if (this.playerSinCount === 3 && this.cb.showToast) {
      this.cb.showToast('⚠️ บาปกรรมสะสมมากขึ้น! หากขอพรทวยเทพแล้วยังทำลายชาวบ้าน ทวยเทพจะพิโรธล้างโลก!');
    }
  }

  // Summon the 5 Immortal Supreme Deities from the Secret Forest Altar!
  summonFiveDeities(originPos) {
    if (this.deitiesAscendedOnce && !this.deityWrathActive) {
      this.triggerDivineWrath(originPos, 'second_prayer');
      return true;
    }
    if (this.deitiesSummoned) return false;
    this.deitiesSummoned = true;

    const specs = [
      { key: 'surya', label: '☀️ สุริยเทพ (Surya — พลังสุริยะนิวเคลียร์)', tintColor: 0xffa812, haloColor: 0xffe066, weapon: 'staff', ox: -7, oz: -4 },
      { key: 'indra', label: '⚡ อินทรเทพ (Indra — พายุสายฟ้าวชิระ)', tintColor: 0x38bdf8, haloColor: 0x7df3ff, weapon: 'bow', ox: -3.5, oz: -6 },
      { key: 'shiva', label: '🔱 มหาเทพ (Shiva — ทะเลเพลิงและอุกาบาต)', tintColor: 0x7c3aed, haloColor: 0xc084fc, weapon: 'spear', ox: 0, oz: -7 },
      { key: 'vishnu', label: '🌀 นารายัน (Vishnu — ลำแสงสุทรรศน์ล้างโลก)', tintColor: 0x2563eb, haloColor: 0x60a5fa, weapon: 'staff', ox: 3.5, oz: -6 },
      { key: 'brahma', label: '🪷 พรหม (Brahma — พรหมมาสทำลายจักรวาล)', tintColor: 0xf59e0b, haloColor: 0xfde047, weapon: 'staff', ox: 7, oz: -4 },
    ];

    specs.forEach((sp, idx) => {
      const m = this._createRiggedCharacter({
        tintColor: sp.tintColor, tintStrength: 0.72, hat: 'crown', weapon: sp.weapon, scale: 1.65,
        label: sp.label, labelBg: 'rgba(32,12,64,0.92)', labelColor: '#fff2a8',
      });
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.08, 8, 24),
        new THREE.MeshBasicMaterial({ color: sp.haloColor, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
      );
      halo.position.set(0, 2.35, -0.38);
      m.group.add(halo);
      const dx = originPos.x + sp.ox;
      const dz = originPos.z + sp.oz;
      m.group.position.set(dx, this.getGroundY(dx, dz) + 1.0, dz);
      this.scene.add(m.group);

      this.allies.push({
        role: 'deity',
        isDeity: true,
        deityKey: sp.key,
        deityIdx: idx,
        label: sp.label,
        ...m,
        hp: 999999,
        alive: true,
        deathTime: 0,
        offset: [sp.ox * 0.9, -4 + sp.oz * 0.4],
        speed: 9.8,
        cooldown: 1.2 + idx * 0.55,
      });
    });

    this._notifyAllyCount();
    this.applyNameplateSettings(this.nameplateMode, this.nameplateScale);
    this.audio.playVoice?.('summon_deities', 8000);
    return true;
  }

  _isCityBreached() {
    const p = this.palaceData;
    if (!p) return false;
    return !!(
      p.cityGateRec?.destroyed ||
      p.frontLeftWall?.destroyed ||
      p.frontRightWallA?.destroyed ||
      p.frontRightWallB?.destroyed
    );
  }

  applyShockBurnInRadius(center, radius, duration = 4.8) {
    this.enemies.forEach((e) => {
      if (!e.alive || e.isNonCombatant) return;
      if (e.group.position.distanceTo(center) <= radius) {
        e.shockTimer = Math.max(e.shockTimer || 0, duration);
        e.shockTick = 0;
      }
    });
  }

  _crownQueen(queen, floorY) {
    if (!queen) return;
    queen.alive = true;
    queen.hp = 9999;
    queen.isQueen = true;
    queen.isNonCombatant = true;
    queen.deathTime = 0;
    queen.group.rotation.x = 0;
    queen.group.rotation.z = 0;
    queen.model.rotation.x = 0;
    queen.model.rotation.z = 0;

    // Upgrade outfit to regal emerald-gold brocade
    const emerald = new THREE.Color(0x1b7a58);
    queen.model.traverse((c) => {
      if (c.isMesh && c.material && c.material.color) {
        c.material.color.lerp(emerald, 0.72);
      }
    });

    // Add golden royal sash across torso if not already added
    if (!queen.hasRoyalRegalia) {
      queen.hasRoyalRegalia = true;
      const sash = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.16, 0.36),
        new THREE.MeshStandardMaterial({ color: 0xffd252, roughness: 0.25, metalness: 0.88 })
      );
      sash.position.set(0, 1.25, 0.05);
      sash.rotation.z = 0.62;
      queen.group.add(sash);

      // Attach tall golden Queen Chada crown to head bone
      let headBone = null;
      queen.model.traverse((n) => {
        if (n.isBone && n.name.includes('Head') && !headBone) headBone = n;
      });
      if (headBone) {
        const crown = createHeadgear('crown');
        crown.scale.setScalar(96);
        crown.position.set(0, 8, 0);
        headBone.add(crown);
      }
    }

    // Replace floating label sprite with Royal Consort title
    if (queen.lblSprite) {
      queen.group.remove(queen.lblSprite);
    }
    const newLbl = createNameSprite('👑 พระนางเจ้าจันทรเทวี (อัครมเหสี)', 'rgba(130,18,18,0.92)', '#ffe066');
    newLbl.scale.set(3.2, 0.64, 1);
    newLbl.position.y = 2.65;
    queen.group.add(newLbl);
    queen.lblSprite = newLbl;

    // Seat gracefully on her ornate Royal Chair right beside the player's throne!
    queen.group.position.set(3.3, floorY + 0.92, -86.2);
    queen.group.rotation.y = 0;
    queen.model.traverse((node) => {
      if (!node.isBone) return;
      if (node.name.includes('LeftUpLeg') || node.name.includes('RightUpLeg')) node.rotation.x = -1.35;
      if (node.name.includes('LeftLeg') || node.name.includes('RightLeg')) node.rotation.x = 1.35;
    });
  }

  _assignWallGarrison() {
    const wallY = 0.8 + (this.palaceData?.wallH || 6.2);
    const rangedAllies = this.allies.filter(
      (a) => a.alive && !a.isDeity && (a.role === 'gunner' || a.role === 'wizard') && !a.isThroneGuard && !a.isRoyalBodyguard && a.type !== 'cannon_crew'
    );
    const leftCount = Math.ceil(rangedAllies.length / 2);
    rangedAllies.forEach((a, i) => {
      let wx;
      if (i < leftCount) {
        const t = leftCount > 1 ? i / (leftCount - 1) : 0.5;
        wx = -44 + t * 34; // -44 to -10
      } else {
        const ri = i - leftCount;
        const rightCount = Math.max(1, rangedAllies.length - leftCount);
        const t = rightCount > 1 ? ri / (rightCount - 1) : 0.5;
        wx = 10 + t * 34; // +10 to +44
      }
      a.isDefendingWall = true;
      a.wallStationPos = new THREE.Vector3(wx, wallY, -14.0);
      a.group.position.copy(a.wallStationPos);
      a.model.rotation.x = 0;
      a.model.rotation.z = 0;
      a.slashState = 0;
      this._setAnim(a, 'Idle');
    });
  }

  _createCourtLady(x, z, colorHex = 0xff7eb3, label = '🌸 สตรีฝ่ายใน') {
    let group, model, mixer = null, actions = {};
    if (this.humanFemaleGLTF) {
      group = new THREE.Group();
      model = SkeletonUtils.clone(this.humanFemaleGLTF.scene);
      model.scale.setScalar(0.115);
      // Normalize HVGirl height cleanly to ~1.72m without shifting bind-pose root sky-high
      const box = new THREE.Box3().setFromObject(model);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      if (sz.y > 0.01) {
        const s = (1.72 / sz.y) * 0.115;
        model.scale.setScalar(s);
        const nb = new THREE.Box3().setFromObject(model);
        if (Math.abs(nb.min.y) < 0.8) model.position.y -= nb.min.y;
      }
      const silkColor = new THREE.Color(colorHex);
      model.traverse((c) => {
        if (c.isMesh && c.material) {
          c.castShadow = false;
          c.material = c.material.clone();
          const mName = c.material.name || '';
          if (/^(T-shirt|short|belt)$/i.test(mName)) {
            c.material.color.lerp(silkColor, 0.72);
          }
        }
      });
      // Attach authentic Royal Thai silk dress (ผ้าถุงจีบหน้านาง + สไบเฉียงลายทอง + รัดเกล้าทอง)
      let fHips = null, fSpine2 = null, fHead = null;
      model.traverse((n) => {
        if (!n.isBone) return;
        if (n.name.includes('Hips') && !fHips) fHips = n;
        else if (n.name.includes('Spine2') && !fSpine2) fSpine2 = n;
        else if (n.name.includes('Head') && !fHead) fHead = n;
      });
      const silkMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.48, metalness: 0.18, side: THREE.DoubleSide });
      const brocadeMat = new THREE.MeshStandardMaterial({ color: 0xe8b948, roughness: 0.25, metalness: 0.85, side: THREE.DoubleSide });
      if (fHips) {
        const belt = new THREE.Mesh(new THREE.CylinderGeometry(175, 182, 58, 14), brocadeMat);
        belt.position.set(0, 15, 0);
        fHips.add(belt);
        const skirt = new THREE.Mesh(new THREE.CylinderGeometry(168, 224, 860, 16), silkMat);
        skirt.position.set(0, -420, 0);
        fHips.add(skirt);
        const pleat = new THREE.Mesh(new THREE.BoxGeometry(108, 868, 32), brocadeMat);
        pleat.position.set(0, -420, 188);
        fHips.add(pleat);
        const hem = new THREE.Mesh(new THREE.CylinderGeometry(218, 228, 86, 16), brocadeMat);
        hem.position.set(0, -812, 0);
        fHips.add(hem);
      }
      if (fSpine2) {
        const sabai = new THREE.Mesh(new THREE.BoxGeometry(360, 128, 260), silkMat);
        sabai.position.set(0, 58, 0);
        sabai.rotation.z = 0.48;
        fSpine2.add(sabai);
        const sabaiTrim = new THREE.Mesh(new THREE.BoxGeometry(368, 34, 268), brocadeMat);
        sabaiTrim.position.set(0, 106, 0);
        sabaiTrim.rotation.z = 0.48;
        fSpine2.add(sabaiTrim);
        const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(46, 0), rubyMat);
        brooch.position.set(0, 118, 138);
        fSpine2.add(brooch);
      }
      if (fHead) {
        const tiara = new THREE.Mesh(new THREE.TorusGeometry(112, 16, 6, 16), brocadeMat);
        tiara.rotation.x = Math.PI / 2;
        tiara.position.set(0, 126, 0);
        fHead.add(tiara);
        const isQueenRole = /จันทรเทวี|พระนาง|นางขับเสภา/.test(label);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(isQueenRole ? 68 : 48, isQueenRole ? 280 : 175, 8), brocadeMat);
        spire.position.set(0, isQueenRole ? 250 : 205, 0);
        fHead.add(spire);
      }

      group.add(model);
      mixer = new THREE.AnimationMixer(model);
      // Keep Idle/Walking clips upright and strip Hips.translation drift so feet stay planted
      const idleClip = this.humanFemaleGLTF.animations.find((a) => /idle/i.test(a.name));
      const walkClip = this.humanFemaleGLTF.animations.find((a) => /walk/i.test(a.name) && !/back/i.test(a.name));
      const cleanFemaleClip = (clip) => {
        const tracks = clip.tracks.filter((tr) => !/Hips\.position$/i.test(tr.name));
        return new THREE.AnimationClip(clip.name, clip.duration, tracks);
      };
      if (idleClip) { actions['Idle'] = mixer.clipAction(cleanFemaleClip(idleClip)); actions['Idle'].play(); }
      if (walkClip) actions['Walk'] = mixer.clipAction(cleanFemaleClip(walkClip));
      mixer.update(0.01);
    } else if (this.michelleGLTF) {
      group = new THREE.Group();
      model = SkeletonUtils.clone(this.michelleGLTF.scene);
      model.scale.setScalar(1.0);
      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = false;
          c.material = c.material.clone();
          c.material.color.lerp(new THREE.Color(colorHex), 0.55);
        }
      });
      group.add(model);
    } else {
      const built = this._createRiggedCharacter({ tintColor: colorHex, weapon: 'none', scale: 0.96 });
      group = built.group;
      model = built.model;
      mixer = built.mixer;
      actions = built.actions;
    }

    const lbl = createNameSprite(label, 'rgba(110,22,68,0.82)', '#ffe6f2');
    lbl.position.y = 2.15;
    group.add(lbl);

    const y = this.getGroundY(x, z);
    group.add(createContactShadowMesh(0.95));
    group.position.set(x, y, z);
    this.scene.add(group);

    const isImportantLady = /จันทรเทวี|พระนาง|นางขับเสภา/.test(label);
    const lblBaseScale = lbl.scale.clone();
    lbl.visible = this.nameplateMode === 'all' || (this.nameplateMode === 'important' && isImportantLady);
    lbl.scale.set(lblBaseScale.x * this.nameplateScale, lblBaseScale.y * this.nameplateScale, 1);

    const lady = {
      type: 'court_lady',
      isNonCombatant: true,
      isImportantNameplate: isImportantLady,
      group,
      model,
      mixer,
      actions,
      lblSprite: lbl,
      lblBaseScale,
      currentAnim: 'Idle',
      hp: 45,
      alive: true,
      deathTime: 0,
      speed: 2.2,
      homePos: new THREE.Vector3(x, y, z),
      wanderPhase: Math.random() * Math.PI * 2,
      slashState: 0,
      rightArmBone: null,
    };
    this.enemies.push(lady);
    return lady;
  }

  // ROYAL THRONE MODE:
  // A. Permanently defects ALL surviving enemy troops (except King & non-combatants) into player allies!
  // B. Gathers surviving court ladies in a semicircle around the throne (spawning extras if < 6 alive).
  // C. Physically drags the living King down the aisle and executes him with a real sword slash!
  setThroneMode(active) {
    this.throneMode = active;
    const floorY = this.getGroundY(0, -80);

    if (active) {
      const firstSeizure = !this.throneSeized;
      this.throneSeized = true;

      // Clear active projectiles
      this.projectiles.forEach((p) => this.scene.remove(p.mesh));
      this.projectiles = [];
      this.enemyProjectiles.forEach((p) => this.scene.remove(p.mesh));
      this.enemyProjectiles = [];

      // Restore full city, terrain craters, trees, and unlock bow & warhorse on first seizure!
      if (firstSeizure && this.cb.onThroneSeized) {
        this.cb.onThroneSeized();
      }

      // Revive ALL dead allies and move them inside the restored city (z < -16)
      this.allies.forEach((a, idx) => {
        a.alive = true;
        a.hp = a.hasShield ? 165 : 115;
        a.deathTime = 0;
        a.group.rotation.x = 0;
        a.group.rotation.z = 0;
        a.model.rotation.x = 0;
        a.slashState = 0;
        if (a.group.position.z > -16) {
          const ax = ((idx % 6) - 2.5) * 2.5;
          const az = -32 - Math.floor(idx / 6) * 2.5;
          a.group.position.set(ax, this.getGroundY(ax, az), az);
        }
      });

      // Revive ALL city wall defenders & cannon crewmen and convert them into ALLIES defending our city walls!
      const cyanGold = new THREE.Color(0x38bdf8);
      if (firstSeizure) {
        const wallUnitsToConvert = this.enemies.filter(
          (e) => e.type === 'cannon_crew' || e.type === 'archer' || e.type === 'spearman'
        );
        if (wallUnitsToConvert.length > 0) {
          this.enemies = this.enemies.filter((e) => !wallUnitsToConvert.includes(e));
          wallUnitsToConvert.forEach((wu) => {
            wu.alive = true;
            wu.hp = wu.type === 'cannon_crew' ? 85 : 70;
            wu.deathTime = 0;
            wu.group.rotation.x = 0;
            wu.group.rotation.z = 0;
            wu.model.rotation.x = 0;
            wu.isWallUnit = true;
            wu.isDefendingWall = true;
            wu.role = wu.type === 'archer' ? 'gunner' : 'warrior';
            wu.attackCooldown = 1.0 + Math.random();
            wu.cooldown = 0.5;
            if (wu.homeWallPos) wu.group.position.copy(wu.homeWallPos);
            if (wu.model) {
              wu.model.traverse((child) => {
                if (child.isMesh && child.material && child.material.color) {
                  child.material.color.lerp(cyanGold, 0.25);
                }
              });
            }
            this.allies.push(wu);
          });
        }
      }

      // A. 100% Defection of ALL surviving courtyard combatant enemies (no loyalists left!)
      const combatEnemies = this.enemies.filter((e) => e.alive && e.type !== 'king' && !e.isNonCombatant && !e.isInvader);
      const keepLoyalCount = 0;
      const loyalists = [];
      const defectors = [];

      const sorted = [...combatEnemies].sort((a, b) => {
        const score = (x) => (x.type === 'dualsword' ? 3 : x.type === 'shield_guard' ? 2 : x.type === 'purohit' ? 1 : 0);
        return score(b) - score(a);
      });
      sorted.forEach((e, idx) => {
        if (idx < keepLoyalCount) {
          e.isLoyalist = true;
          e.isThroneSquad = false;
          loyalists.push(e);
        } else {
          defectors.push(e);
        }
      });

      if (defectors.length > 0) {
        this.enemies = this.enemies.filter((e) => !defectors.includes(e));
        defectors.forEach((d) => {
          d.role = d.type === 'purohit' ? 'wizard' : (d.type === 'archer' ? 'gunner' : 'warrior');
          d.isPurohit = d.type === 'purohit';
          d.reviveCooldown = 6.0;
          d.speed = 6.8;
          d.cooldown = 0.5;
          d.isWallUnit = false;
          d.isThroneSquad = false;
          d.slashState = 0;
          d.offset = [((this.allies.length % 6) - 2.5) * 2.4, 5 + Math.floor(this.allies.length / 6) * 2.5];
          if (d.model) {
            d.model.traverse((child) => {
              if (child.isMesh && child.material && child.material.color) {
                child.material.color.lerp(cyanGold, 0.28);
              }
            });
          }
          this.allies.push(d);
        });
      }
      this._notifyAllyCount();

      // Activate PURGE ORDER (hunts King, Loyalists & Invaders — NEVER Court Ladies!)
      this.purgeOrderActive = true;
      if (firstSeizure) {
        this.audio.playVoice?.('throne_seize', 12000);
        setTimeout(() => {
          this.audio.playVoice?.('queen_coronation', 15000);
        }, 5200);
      }

      // Royal Coronation Ceremony: Crown เจ้านางจันทรเทวี as พระนางเจ้าจันทรเทวี (อัครมเหสี)!
      if (this.queenCandidate) {
        this._crownQueen(this.queenCandidate, floorY);
        this.queen = this.queenCandidate;
        if (firstSeizure && this.cb.showToast) {
          this.cb.showToast('💍 พิธีอภิเษกสมรสสำเร็จ! สถาปนา "พระนางเจ้าจันทรเทวี" เป็นอัครมเหสี ประทับ ณ ตั่งทองในหอคำ!');
        }
      }

      // Schedule External Invading Army after seizing the throne (10s warning!)
      if (!this.invasionScheduled && !this.invasionActive) {
        this.invasionScheduled = true;
        this.invasionCountdown = 10.0;
        setTimeout(() => {
          if (this.cb.showToast && !this.invasionActive) {
            this.cb.showToast('🚨 เมืองฟื้นฟูแล้ว! กองทัพนอกเมืองกำลังยกทัพ (ช้างศึก/ม้า/ปืน/ปืนใหญ่) มาตีเมืองใน 10 วินาที!');
          }
        }, 1600);
      }

      // B. Gather other living court ladies around the throne (excluding Queen seated on her dais!)
      const silkColors = [0xff7eb3, 0xffd166, 0x70e0a8, 0xc77dff, 0xff9f68, 0xf48fb1, 0xffe082, 0x80deea];
      let livingLadies = this.enemies.filter((e) => e.type === 'court_lady' && e.alive && e !== this.queen);
      let extraIdx = 0;
      while (livingLadies.length < 5) {
        const extra = this._createCourtLady(-6 + extraIdx * 2, -85, silkColors[(livingLadies.length + extraIdx) % silkColors.length]);
        livingLadies.push(extra);
        extraIdx++;
      }

      const ladyCount = Math.min(livingLadies.length, 9);
      for (let i = 0; i < ladyCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const idxOnSide = Math.floor(i / 2);
        const angle = (0.58 + idxOnSide * 0.26);
        const lx = side * (3.1 + Math.sin(angle) * 2.1);
        const lz = -86.2 + Math.cos(angle) * 4.4;
        const lady = livingLadies[i];
        if (Math.abs(lx - 3.3) < 1.8 && Math.abs(lz + 86.2) < 1.8) continue; // Don't overlap Queen's royal chair
        lady.group.position.set(lx, floorY - 0.58, Math.min(-80.2, lz));
        lady.group.lookAt(0, floorY - 0.58, -86.5);
        lady.model.rotation.x = 0.48;
      }

      // C. Choose 2 executioner soldiers if King is still alive
      let exec1 = null;
      let exec2 = null;
      if (this.king && this.king.alive && !this.kingExecuted) {
        const warriors = this.allies.filter((a) => a.alive && !a.isDefendingWall && a.role === 'warrior');
        const pool = warriors.length >= 2 ? warriors : this.allies.filter((a) => a.alive && !a.isDefendingWall);
        if (pool.length >= 2) {
          exec1 = pool[0];
          exec2 = pool[1];
        } else if (pool.length === 1) {
          exec1 = pool[0];
        }
      }

      // Position non-wall living allies kneeling in 2 neat ranks flanking the red carpet
      // Assign ranged allies (gunners/wizards) onto the front battlement walls!
      if (firstSeizure) {
        this._assignWallGarrison();
      }
      const kneelingAllies = this.allies.filter((a) => a.alive && !a.isDefendingWall && a !== exec1 && a !== exec2);
      kneelingAllies.forEach((u, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const rank = Math.floor(i / 2);
        const colOffset = (rank % 2) * 2.0;
        const rowZ = -80.5 + Math.floor(rank / 2) * 2.2;
        u.savedPos = u.group.position.clone();
        u.group.position.set(side * (4.2 + colOffset), floorY - 0.55, Math.min(-70.5, rowZ));
        u.group.lookAt(0, floorY - 0.55, -86.5);
        u.model.rotation.x = 0.52;
        u.slashState = 0;
        this._setAnim(u, 'Idle');
      });

      // Start Real Physical King Execution Sequence!
      if (this.king && this.king.alive && !this.kingExecuted && exec1) {
        this.king.isThroneSquad = false;
        const thronePos = new THREE.Vector3(0, floorY, -86.5);
        if (this.king.group.position.distanceTo(thronePos) < 3.0) {
          this.king.group.position.set(-3.2, floorY, -82.0);
        } else if (this.king.group.position.z > -68) {
          this.king.group.position.set(0, floorY, -70.5);
        } else {
          this.king.group.position.y = floorY;
        }
        this.king.model.rotation.x = 0;
        this.king.model.rotation.z = 0;

        exec1.group.position.set(-3.5, floorY, -74.5);
        exec1.model.rotation.x = 0;
        exec1.slashState = 0;
        this._setAnim(exec1, 'Run');

        if (exec2) {
          exec2.group.position.set(3.5, floorY, -74.5);
          exec2.model.rotation.x = 0;
          exec2.slashState = 0;
          this._setAnim(exec2, 'Run');
        }

        this.executionSeq = {
          phase: 'RUN_TO_KING',
          exec1,
          exec2,
          timer: 0,
          execSpot: new THREE.Vector3(0, floorY, -79.2),
          floorY,
          strikeDone: false,
        };
      } else {
        this.executionSeq = null;
      }
    } else {
      // Exit Throne Mode: restore ALL living allies (including permanent defectors!) and court ladies upright
      this.executionSeq = null;
      this.allies.forEach((a) => {
        if (!a.alive) return;
        a.model.rotation.x = 0;
        a.model.rotation.z = 0;
        a.slashState = 0;
        const gx = a.group.position.x;
        const gz = a.group.position.z;
        a.group.position.y = this.getGroundY(gx, gz);
      });
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        if (e.type === 'court_lady') {
          e.model.rotation.x = 0;
          e.group.position.y = this.getGroundY(e.group.position.x, e.group.position.z);
        } else if (e.type === 'king') {
          e.model.rotation.x = 0;
          e.model.rotation.z = 0;
          e.group.position.y = this.getGroundY(e.group.position.x, e.group.position.z);
        }
      });
    }
  }

  async loadAndSpawn(palaceData, externalAssets = null, ayutthayaData = null) {
    this.palaceData = palaceData;
    this.ayutthayaData = ayutthayaData;
    this.externalAssets = externalAssets;
    this.baseGLTF = externalAssets?.soldierGLTF || await new GLTFLoader().loadAsync('./assets/Soldier.glb');
    this.humanMaleGLTF = externalAssets?.humanMaleGLTF || null;
    this.humanFemaleGLTF = externalAssets?.humanFemaleGLTF || null;
    this.asianWarriorGLTF = externalAssets?.asianWarriorGLTF || null;
    this.michelleGLTF = externalAssets?.michelleGLTF || null;
    this.rifleModel = externalAssets?.models?.rifle || null;

    // Retarget Soldier.glb's Mixamo animations (Idle/Walk/Run) cleanly onto human_male.glb!
    // CRITICAL: Soldier.glb's Character node is rotated -90° around X, so raw mixamorig:Hips.quaternion
    // lies flat (+Z up). Pre-multiply Hips.quaternion by Character's quaternion to keep humans upright!
    this.retargetedMaleClips = [];
    if (this.humanMaleGLTF && this.baseGLTF?.animations) {
      const boneNames = new Set();
      this.humanMaleGLTF.scene.traverse((n) => { if (n.name) boneNames.add(n.name); });
      const qRoot = this.baseGLTF.scene.children[0]?.quaternion?.clone()
        || new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
      const qTmp = new THREE.Quaternion();
      this.baseGLTF.animations.forEach((clip) => {
        if (clip.name === 'TPose') return;
        const tracks = [];
        clip.tracks.forEach((tr) => {
          if (!tr.name.endsWith('.quaternion')) return;
          const stripped = tr.name.replace(/^mixamorig:?/, '');
          const nodeName = stripped.split('.')[0];
          if (boneNames.has(nodeName)) {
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
          }
        });
        if (tracks.length > 0) {
          this.retargetedMaleClips.push(new THREE.AnimationClip(clip.name, clip.duration, tracks));
        }
      });
    }
    this.spawnAll(palaceData);
  }

  // Spawn External Invading Army (กองทัพนอกเมือง: พลช้าง, ทหารม้า, พลโล่, พลปืน, ปืนใหญ่สนาม!)
  spawnInvadingArmy() {
    if (this.invasionActive) return;
    this.invasionActive = true;
    this.audio.playExplosion(false);
    this.audio.playVoice?.('invasion', 12000);
    if (this.cb.showToast) {
      this.cb.showToast('🐘⚔️ กองทัพนอกเมืองบุกข้ามแม่น้ำแล้ว! ออกไปรบปกป้องเมืองและชาวบ้าน!');
    }

    const invaderTint = 0x2f4824; // Distinct dark forest-bronze army color

    // 1. พลช้างศึก 2 เชือก (War Elephants with mounted spearman rider)
    [[-16, 46], [16, 46]].forEach(([ex, ez], idx) => {
      const ele = buildWarElephantMesh();
      const rider = this._createRiggedCharacter({
        tintColor: invaderTint, tintStrength: 0.72, hat: 'headband', weapon: 'spear', scale: 1.0,
        label: `🐘 พลช้างศึก #${idx + 1}`, labelBg: 'rgba(55,32,12,0.88)', labelColor: '#ffd480',
      });
      rider.group.position.set(0, ele.riderOffsetY, -0.15);
      ele.group.add(rider.group);
      ele.group.position.set(ex, this.getGroundY(ex, ez), ez);
      ele.group.rotation.y = Math.PI; // Face North toward bridge/city
      this.scene.add(ele.group);

      this.enemies.push({
        type: 'war_elephant', isInvader: true, isBoss: false,
        group: ele.group, model: ele.group, legs: ele.legs, trunk: ele.trunk, ears: ele.ears,
        mixer: rider.mixer, actions: rider.actions, currentAnim: 'Idle',
        hp: 420, maxHp: 420, alive: true, deathTime: 0, speed: 4.5, attackRange: 4.8,
        attackCooldown: 0.8, walkPhase: 0, slashState: 0,
      });
    });

    // 2. ทหารม้า 4 นาย (Cavalry with fast galloping horses)
    [[-10, 40], [-4, 42], [4, 42], [10, 40]].forEach(([hx, hz], idx) => {
      const coats = [0x5c361a, 0x261d19, 0x734b2c, 0x3b2618];
      const horse = buildHorseMesh(coats[idx % coats.length]);
      const rider = this._createRiggedCharacter({
        tintColor: invaderTint, tintStrength: 0.72, hat: 'headband', weapon: 'sword', scale: 0.96,
        label: '🐎 ทหารม้านอกเมือง', labelBg: 'rgba(48,38,14,0.86)', labelColor: '#ffe0a3',
      });
      rider.group.position.set(0, horse.riderOffsetY, -0.1);
      horse.group.add(rider.group);
      horse.group.position.set(hx, this.getGroundY(hx, hz), hz);
      horse.group.rotation.y = Math.PI;
      this.scene.add(horse.group);

      this.enemies.push({
        type: 'cavalry', isInvader: true,
        group: horse.group, model: horse.group, legs: horse.legs,
        mixer: rider.mixer, actions: rider.actions, currentAnim: 'Idle',
        hp: 175, alive: true, deathTime: 0, speed: 9.2, attackRange: 3.1,
        attackCooldown: 0.6, walkPhase: Math.random() * 6, slashState: 0,
      });
    });

    // 3. พลโล่ 4 นาย (Invader Shield Infantry)
    [[-14, 34], [-6, 34], [6, 34], [14, 34]].forEach(([sx, sz]) => {
      const m = this._createRiggedCharacter({
        tintColor: 0x3b4d2b, tintStrength: 0.75, hat: 'headband', weapon: 'sword',
        hasShield: true, shieldColor: 0x455c32,
        label: '🛡️ พลโล่นอกเมือง', labelBg: 'rgba(34,48,22,0.85)', labelColor: '#d4f5b0',
      });
      m.group.position.set(sx, this.getGroundY(sx, sz), sz);
      this.scene.add(m.group);
      this.enemies.push({ type: 'invader_shield', isInvader: true, ...m, hp: 130, alive: true, speed: 5.2, attackRange: 2.5, attackCooldown: 0 });
    });

    // 4. พลปืน 4 นาย (Invader Musketeers)
    [[-22, 36], [-18, 38], [18, 38], [22, 36]].forEach(([gx, gz]) => {
      const m = this._createRiggedCharacter({
        tintColor: 0x2e4526, tintStrength: 0.75, hat: 'headband', weapon: 'gun',
        label: '🔫 พลปืนนอกเมือง', labelBg: 'rgba(34,48,22,0.85)', labelColor: '#d4f5b0',
      });
      m.group.position.set(gx, this.getGroundY(gx, gz), gz);
      this.scene.add(m.group);
      this.enemies.push({ type: 'invader_gunner', isInvader: true, ...m, hp: 85, alive: true, speed: 4.8, attackRange: 38, attackCooldown: 1.0 + Math.random() });
    });

    // 5. พลปืนใหญ่สนาม 2 กระบอก (Field Cannons + Killable Crewmen!)
    [[-22, 46], [22, 46]].forEach(([cx, cz], idx) => {
      const cMesh = this.externalAssets?.models?.cannon
        ? this.externalAssets.models.cannon.clone(true)
        : buildFieldCannonMesh();
      cMesh.position.set(cx, this.getGroundY(cx, cz), cz);
      if (this.externalAssets?.models?.cannon) cMesh.rotation.y = -Math.PI / 2;
      this.scene.add(cMesh);

      const crew = this._createRiggedCharacter({
        tintColor: 0x423820, tintStrength: 0.72, hat: 'headband', weapon: 'none',
        label: `💣 พลปืนใหญ่สนาม #${idx + 1}`, labelBg: 'rgba(68,42,16,0.88)', labelColor: '#ffd480',
      });
      crew.group.position.set(cx + 1.5, this.getGroundY(cx + 1.5, cz), cz + 1.2);
      this.scene.add(crew.group);

      const crewRec = { type: 'invader_cannon_crew', isInvader: true, ...crew, hp: 65, alive: true, speed: 0, attackCooldown: 0 };
      this.enemies.push(crewRec);

      this.invaderCannons.push({
        mesh: cMesh,
        muzzleWorldPos: new THREE.Vector3(cx, this.getGroundY(cx, cz) + 1.35, cz - 1.5),
        crewman: crewRec,
        reloadTimer: 2.0 + Math.random() * 2.0,
        reloadTime: 5.0,
      });
    });
  }

  // On-Demand Custom Enemy Wave Spawner (Tiers 1–6 + Hell Wave) to test army & city defenses!
  spawnEnemyWaveByTier(tier) {
    const t = String(tier);
    const toast = (msg) => { if (this.cb.showToast) this.cb.showToast(msg); };
    const placeInvader = (rec, x, z, hp, extra = {}) => {
      rec.group.position.set(x, this.getGroundY(x, z), z);
      rec.group.rotation.y = Math.PI;
      this.scene.add(rec.group);
      this.enemies.push({
        isInvader: true, ...rec, hp, maxHp: hp, alive: true, deathTime: 0,
        speed: extra.speed || 5.4, attackRange: extra.attackRange || 2.5,
        attackCooldown: 0.6 + Math.random() * 0.6, slashState: 0, ...extra,
      });
    };

    if (t === '1') {
      this.audio.playVoice?.('armor_charge', 6000);
      [[-12, 30], [-6, 32], [6, 32], [12, 30]].forEach(([x, z]) => {
        const m = this._createRiggedCharacter({ tintColor: 0x5c2018, tintStrength: 0.72, hat: 'headband', weapon: 'sword', label: '⚔️ ทหารราบข้าศึก' });
        placeInvader(m, x, z, 95, { type: 'invader_sword' });
      });
      [[-9, 27], [-3, 28], [3, 28], [9, 27]].forEach(([x, z]) => {
        const m = this._createRiggedCharacter({ tintColor: 0x3b4d2b, tintStrength: 0.75, hat: 'headband', weapon: 'sword', hasShield: true, shieldColor: 0x455c32, label: '🛡️ พลโล่ข้าศึก' });
        placeInvader(m, x, z, 135, { type: 'invader_shield', speed: 4.8 });
      });
      toast('⚔️ เรียกศัตรูระดับ 1: กองทหารราบและพลโล่ 8 นาย!');
    } else if (t === '2') {
      this.audio.playVoice?.('invasion', 6000);
      [[-14, 38], [-6, 40], [6, 40], [14, 38]].forEach(([hx, hz], idx) => {
        const horse = buildHorseMesh([0x5c361a, 0x261d19, 0x734b2c, 0x3b2618][idx % 4]);
        const rider = this._createRiggedCharacter({ tintColor: 0x2f4824, tintStrength: 0.72, hat: 'headband', weapon: 'sword', scale: 0.96, label: '🐎 ทหารม้าข้าศึก' });
        rider.group.position.set(0, horse.riderOffsetY, -0.1);
        horse.group.add(rider.group);
        horse.group.position.set(hx, this.getGroundY(hx, hz), hz);
        horse.group.rotation.y = Math.PI;
        this.scene.add(horse.group);
        this.enemies.push({
          type: 'cavalry', isInvader: true, group: horse.group, model: horse.group, legs: horse.legs,
          mixer: rider.mixer, actions: rider.actions, currentAnim: 'Idle',
          hp: 185, maxHp: 185, alive: true, deathTime: 0, speed: 9.2, attackRange: 3.1,
          attackCooldown: 0.6, walkPhase: idx, slashState: 0,
        });
      });
      [[-10, 44], [-4, 46], [4, 46], [10, 44]].forEach(([x, z]) => {
        const m = this._createRiggedCharacter({ tintColor: 0x2d3b2d, tintStrength: 0.72, hat: 'headband', weapon: 'gun', label: '🔫 พลปืนไฟข้าศึก' });
        placeInvader(m, x, z, 110, { type: 'invader_gunner', attackRange: 30, speed: 5.0 });
      });
      toast('🐎🔫 เรียกศัตรูระดับ 2: กองทัพม้าและพลปืนไฟ 8 นาย!');
    } else if (t === '3') {
      this.audio.playVoice?.('invasion', 6000);
      [[-18, 46], [-6, 48], [6, 48], [18, 46]].forEach(([ex, ez], idx) => {
        const ele = buildWarElephantMesh();
        const rider = this._createRiggedCharacter({ tintColor: 0x2f4824, tintStrength: 0.72, hat: 'headband', weapon: 'spear', label: `🐘 พลช้างศึก #${idx + 1}` });
        rider.group.position.set(0, ele.riderOffsetY, -0.15);
        ele.group.add(rider.group);
        ele.group.position.set(ex, this.getGroundY(ex, ez), ez);
        ele.group.rotation.y = Math.PI;
        this.scene.add(ele.group);
        this.enemies.push({
          type: 'war_elephant', isInvader: true, group: ele.group, model: ele.group,
          legs: ele.legs, trunk: ele.trunk, ears: ele.ears,
          mixer: rider.mixer, actions: rider.actions, currentAnim: 'Idle',
          hp: 420, maxHp: 420, alive: true, deathTime: 0, speed: 4.5, attackRange: 4.8,
          attackCooldown: 0.8, walkPhase: idx, slashState: 0,
        });
      });
      [[-14, 52], [14, 52]].forEach(([cx, cz], idx) => {
        const cMesh = buildFieldCannonMesh();
        cMesh.position.set(cx, this.getGroundY(cx, cz), cz);
        cMesh.rotation.y = Math.PI;
        this.scene.add(cMesh);
        const crew = this._createRiggedCharacter({ tintColor: 0x423820, tintStrength: 0.72, hat: 'headband', weapon: 'none', label: `💣 พลปืนใหญ่สนาม` });
        crew.group.position.set(cx + 1.5, this.getGroundY(cx + 1.5, cz), cz + 1.2);
        this.scene.add(crew.group);
        const crewRec = { type: 'invader_cannon_crew', isInvader: true, ...crew, hp: 70, alive: true, speed: 0, attackCooldown: 0 };
        this.enemies.push(crewRec);
        this.invaderCannons.push({ mesh: cMesh, muzzleWorldPos: new THREE.Vector3(cx, this.getGroundY(cx, cz) + 1.35, cz - 1.5), crewman: crewRec, reloadTimer: 2.0 + idx, reloadTime: 5.0 });
      });
      toast('🐘💣 เรียกศัตรูระดับ 3: กองทัพช้างศึก 4 เชือก & ปืนใหญ่สนาม 2 กระบอก!');
    } else if (t === '4') {
      this.audio.playVoice?.('king_challenge', 6000);
      [[-12, 34], [-4, 34], [4, 34], [12, 34]].forEach(([x, z]) => {
        const m = this._createRiggedCharacter({ useAsianWarrior: true, tintColor: 0x8a0f0f, weapon: 'sword', scale: 1.18, label: '⚔️ ขุนพลเอเชียทมิฬ' });
        placeInvader(m, x, z, 380, { type: 'dualsword', speed: 6.4, attackRange: 2.8 });
      });
      [[-8, 40], [8, 40]].forEach(([x, z]) => {
        const m = this._createRiggedCharacter({ tintColor: 0x42185c, tintStrength: 0.75, hat: 'purohit', weapon: 'staff', scale: 1.12, label: '🔮 ปุโรหิตมนต์ดำ' });
        placeInvader(m, x, z, 220, { type: 'purohit', speed: 4.5, attackRange: 22 });
      });
      toast('⚔️🔮 เรียกศัตรูระดับ 4: ขุนพลเอเชียทมิฬ & ปุโรหิตมนต์ดำ 6 นาย!');
    } else if (t === '5') {
      this.spawnMahabharataBosses();
      toast('🏹⚡ เรียกศัตรูระดับ 5: มนุษย์เทพมหาภารตะทั้ง 4 ตน!');
    } else if (t === '6') {
      this.deityWrathActive = false;
    this._animFrame = 0;
      this.wrathRescueSpawned = false;
      this.wrathVictoryAnnounced = false;
      this.triggerDivineWrath(new THREE.Vector3(0, 2, -15), 'sin');
    } else if (t === 'hell') {
      this.audio.playVoice?.('narok_enter', 6000);
      const narokModels = this.externalAssets?.models?.narok || {};
      [[-14, 36], [-8, 34], [-2, 36], [2, 36], [8, 34], [14, 36]].forEach(([x, z], idx) => {
        const proto = idx % 2 === 0 ? narokModels.skeletonWarrior : narokModels.devilImp;
        let rec;
        if (proto) {
          const g = new THREE.Group();
          const m = proto.clone(true);
          g.add(m);
          g.add(createContactShadowMesh(1.0));
          rec = { group: g, model: m, mixer: null, actions: {}, currentAnim: 'Idle', lblSprite: null, isImportantNameplate: true };
        } else {
          rec = this._createRiggedCharacter({ tintColor: 0x991111, tintStrength: 0.85, hat: 'headband', weapon: 'sword', label: '💀 ปีศาจยมโลก' });
        }
        placeInvader(rec, x, z, 320, { type: 'invader_demon', speed: 6.8, attackRange: 2.6 });
      });
      toast('💀🔥 เรียกโบนัส: ฝูงปีศาจและโครงกระดูกยมโลก 6 ตนบุกประชิดประตูเมือง!');
    }
    this.applyNameplateSettings(this.nameplateMode, this.nameplateScale);
  }

  // Spawn Mahabharata Demigod Bosses (มนุษย์เทพมหาภารตะ) once ALL external invaders are defeated!
  spawnMahabharataBosses() {
    this.audio.playExplosion(true);
    this.audio.playVoice?.('mahabharata', 12000);
    const bosses = [
      { x: -20, z: 78, hp: 6200, tintColor: 0x2a45a8, label: '🏹 อรชุน (Arjuna — ศรพรหมมาส/ศรีศักติ)' },
      { x: -6, z: 82, hp: 6800, tintColor: 0xe6a117, label: '☀️ กรรณะ (Karna — บุตรสุริยเทพ)' },
      { x: 8, z: 82, hp: 6000, tintColor: 0x8f1d45, label: '⚡ อัศวัตถามา (Ashwatthama — จอมเวทย์)' },
      { x: 22, z: 78, hp: 6500, tintColor: 0xe8e4d8, label: '🛡️ ภีษมะ (Bhishma — จอมทัพมหาภารตะ)' },
    ];
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9 });
    bosses.forEach((b) => {
      const m = this._createRiggedCharacter({
        tintColor: b.tintColor, tintStrength: 0.72, hat: 'crown', weapon: 'bow', scale: 1.45,
        label: b.label, labelBg: 'rgba(88,18,12,0.92)', labelColor: '#ffe87a',
      });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 24), haloMat);
      halo.position.set(0, 2.15, -0.35);
      m.group.add(halo);
      m.group.position.set(b.x, this.getGroundY(b.x, b.z), b.z);
      m.group.rotation.y = Math.PI;
      this.scene.add(m.group);
      this.enemies.push({
        type: 'mahabharata_boss',
        isMahabharata: true,
        isBoss: true,
        ...m,
        hp: b.hp,
        maxHp: b.hp,
        alive: true,
        deathTime: 0,
        speed: 5.8,
        attackRange: 52,
        standoffZ: 14 + Math.random() * 12,
        attackCooldown: 2.0 + Math.random() * 1.4,
        healCooldown: 8.0,
        isHealing: false,
        healTimer: 0,
        slashState: 0,
      });
    });
    if (this.cb.onMahabharataSpawn) this.cb.onMahabharataSpawn();
  }

  _createRiggedCharacter(config) {
    const group = new THREE.Group();
    const scale = config.scale || 1.08;
    // Use full-body sculpted MIT Asian warrior GLB for elite sword commanders (ทหารดาบคู่หลวง / ขุนพลองครักษ์)!
    const useAsianWarrior = !!(config.useAsianWarrior && this.asianWarriorGLTF);
    if (useAsianWarrior) {
      const model = SkeletonUtils.clone(this.asianWarriorGLTF.scene);
      const box = new THREE.Box3().setFromObject(model);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      const norm = sz.y > 0.01 ? (1.92 * scale) / sz.y : 0.009;
      model.scale.setScalar(norm);
      const nb = new THREE.Box3().setFromObject(model);
      model.position.y -= nb.min.y;
      const tintColor = new THREE.Color(config.tintColor || 0x8a0f0f);
      model.traverse((c) => {
        if (c.isMesh && c.material) {
          c.castShadow = false;
          c.receiveShadow = true;
          c.material = c.material.clone();
          c.material.color.lerp(tintColor, 0.35);
        }
      });
      group.add(model);
      group.add(createContactShadowMesh(scale));
      const mixer = new THREE.AnimationMixer(model);
      const actions = {};
      const pick = (re) => this.asianWarriorGLTF.animations.find((a) => re.test(a.name));
      const idleClip = pick(/Breathe|Rest|Ready/i) || this.asianWarriorGLTF.animations[0];
      const walkClip = pick(/^Walk$/i) || idleClip;
      const runClip = pick(/^Run$/i) || walkClip;
      if (idleClip) { actions['Idle'] = mixer.clipAction(idleClip); actions['Idle'].play(); }
      if (walkClip) actions['Walk'] = mixer.clipAction(walkClip);
      if (runClip) actions['Run'] = mixer.clipAction(runClip);

      const lblText = config.label || '';
      const isImportantNameplate = /เจ้าหลวง|พระนาง|จันทรเทวี|อรชุน|กรรณะ|อัศวัตถามา|ภีษมะ|สุริยเทพ|อินทรเทพ|มหาเทพ|นารายัน|พรหม|นางขับเสภา|พลช้างศึก|แพทย์หลวง/.test(lblText);
      let lblSprite = null, lblBaseScale = null;
      if (config.label) {
        lblSprite = createNameSprite(config.label, config.labelBg, config.labelColor);
        lblSprite.position.y = 2.45 * scale;
        lblBaseScale = lblSprite.scale.clone();
        lblSprite.visible = this.nameplateMode === 'all' || (this.nameplateMode === 'important' && isImportantNameplate);
        lblSprite.scale.set(lblBaseScale.x * this.nameplateScale, lblBaseScale.y * this.nameplateScale, 1);
        group.add(lblSprite);
      }
      return {
        group, model, mixer, actions, currentAnim: 'Idle', rightArmBone: null, lblSprite, lblBaseScale,
        isImportantNameplate, hasShield: !!config.hasShield, baseRotY: 0, slashState: 0, slashHitDone: false, slashTarget: null,
      };
    }

    const useHumanMale = !!(this.humanMaleGLTF && this.retargetedMaleClips?.length > 0);
    const model = SkeletonUtils.clone(useHumanMale ? this.humanMaleGLTF.scene : this.baseGLTF.scene);
    model.rotation.y = Math.PI;
    model.scale.setScalar(scale);

    const tintColor = new THREE.Color(config.tintColor || 0xffffff);
    const tintStr = useHumanMale ? Math.min(0.62, config.tintStrength ?? 0.52) : (config.tintStrength ?? 0.65);
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = false;
        child.receiveShadow = true;
        const mName = child.material?.name || '';
        // Hide Western fedora hat on human_male.glb so Thai headgear sits cleanly on bare head!
        if (useHumanMale && /Headwear/i.test(mName)) {
          child.visible = false;
          return;
        }
        child.material = child.material.clone();
        // Preserve natural human skin, eyes, teeth & beard — tint clothing only!
        if (!useHumanMale || /Outfit|Footwear|Body/i.test(mName)) {
          child.material.color.lerp(tintColor, tintStr);
        }
      }
    });
    if (useHumanMale) {
      attachThaiWarriorArmor(model, {
        roleColor: config.tintColor || 0x7d1414,
        isRoyal: config.hat === 'crown' || !!config.dualSword || config.scale >= 1.15,
        isDeity: config.scale >= 1.5,
        isVillager: (config.label || '').includes('ชาวบ้าน'),
      });
    }
    group.add(model);
    group.add(createContactShadowMesh(scale));

    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    const clipList = useHumanMale ? this.retargetedMaleClips : this.baseGLTF.animations;
    clipList.forEach((clip) => { actions[clip.name] = mixer.clipAction(clip); });
    if (actions['Idle']) actions['Idle'].play();

    let headBone = null, rightHandBone = null, leftHandBone = null, rightArmBone = null;
    model.traverse((node) => {
      if (node.isBone) {
        if (node.name.includes('Head') && !headBone) headBone = node;
        if (node.name.includes('RightHand') && !rightHandBone) rightHandBone = node;
        if (node.name.includes('LeftHand') && !leftHandBone) leftHandBone = node;
        if (node.name.includes('RightArm') && !rightArmBone) rightArmBone = node;
      }
    });

    const boneScale = useHumanMale ? 1.0 : 92;
    if (config.hat && headBone) {
      const hg = createHeadgear(config.hat);
      hg.scale.setScalar(useHumanMale ? 0.96 : 90);
      // Flush fit on bare human_male.glb forehead (headband torus already sits at local y=0.14)
      const hatY = useHumanMale ? (config.hat === 'headband' ? 0.01 : 0.05) : 8;
      hg.position.set(0, hatY, useHumanMale ? 0.01 : 0);
      headBone.add(hg);
    }

    const attachWeapon = (bone, wType) => {
      if (!bone || !wType || wType === 'none') return;
      let wMesh = null;
      if (wType === 'sword') {
        wMesh = createDetailedThaiSword(1.05);
        wMesh.rotation.set(Math.PI / 2, 0, 0);
      } else if (wType === 'gun') {
        wMesh = this.rifleModel ? this.rifleModel.clone(true) : createDetailedFlintlockGun(1.05);
        wMesh.rotation.set(Math.PI / 2, this.rifleModel ? Math.PI / 2 : Math.PI, 0);
        if (this.rifleModel) wMesh.scale.multiplyScalar(1.25);
      } else if (wType === 'spear') {
        wMesh = createDetailedSpear(1.0);
        wMesh.rotation.set(Math.PI / 2.2, 0, 0);
      } else if (wType === 'bow') {
        wMesh = createDetailedBow(1.0);
      } else if (wType === 'staff') {
        wMesh = createDetailedStaff(1.0);
        wMesh.rotation.set(Math.PI / 2.4, 0, 0);
      }
      if (wMesh) {
        wMesh.scale.multiplyScalar(boneScale);
        bone.add(wMesh);
      }
    };

    attachWeapon(rightHandBone, config.weapon);
    if (config.dualSword) attachWeapon(leftHandBone, 'sword');
    if (config.hasShield && leftHandBone) {
      const shield = createDetailedShield(0.95, config.shieldColor || 0x7d1212);
      shield.scale.multiplyScalar(boneScale);
      shield.position.set(0, useHumanMale ? 0.04 : 4, useHumanMale ? 0.08 : 8);
      shield.rotation.set(Math.PI / 2, 0, 0);
      leftHandBone.add(shield);
    }

    const lblText = config.label || '';
    const isImportantNameplate = /เจ้าหลวง|พระนาง|จันทรเทวี|อรชุน|กรรณะ|อัศวัตถามา|ภีษมะ|สุริยเทพ|อินทรเทพ|มหาเทพ|นารายัน|พรหม|นางขับเสภา|พลช้างศึก/.test(lblText);
    let lblSprite = null;
    let lblBaseScale = null;
    if (config.label) {
      lblSprite = createNameSprite(config.label, config.labelBg, config.labelColor);
      lblSprite.position.y = 2.45 * scale;
      lblBaseScale = lblSprite.scale.clone();
      lblSprite.visible = this.nameplateMode === 'all' || (this.nameplateMode === 'important' && isImportantNameplate);
      lblSprite.scale.set(lblBaseScale.x * this.nameplateScale, lblBaseScale.y * this.nameplateScale, 1);
      group.add(lblSprite);
    }

    return {
      group, model, mixer, actions, currentAnim: 'Idle', rightArmBone, lblSprite, lblBaseScale,
      isImportantNameplate,
      hasShield: !!config.hasShield,
      baseRotY: Math.PI,
      slashState: 0,
      slashHitDone: false,
      slashTarget: null,
    };
  }

  _setAnim(ent, animName) {
    if (!ent.actions || ent.currentAnim === animName || !ent.actions[animName]) return;
    const prev = ent.actions[ent.currentAnim];
    const next = ent.actions[animName];
    next.reset().fadeIn(0.18).play();
    if (prev) prev.fadeOut(0.18);
    ent.currentAnim = animName;
  }

  _startMeleeSlash(attacker, targetObj, isAllyAttacking) {
    if (attacker.slashState > 0) return;
    attacker.slashState = 0.01;
    attacker.slashHitDone = false;
    attacker.slashTarget = targetObj;
    attacker.isAllyAttacking = isAllyAttacking;
    this.audio.playSwordSwing();
  }

  _updateMeleeSlash(ent, dt) {
    if (ent.slashState <= 0) return;
    ent.slashState += dt * 3.2;
    const p = ent.slashState;

    if (p < 0.45) {
      ent.model.rotation.y = (ent.baseRotY ?? Math.PI) - p * 1.1;
      if (ent.rightArmBone) ent.rightArmBone.rotation.x = -p * 2.2;
    } else if (p < 1.0) {
      const t = (p - 0.45) / 0.55;
      ent.model.rotation.y = (ent.baseRotY ?? Math.PI) - 0.5 + t * 1.45;
      if (ent.rightArmBone) ent.rightArmBone.rotation.x = -1.0 + t * 2.1;

      if (!ent.slashHitDone && p >= 0.58) {
        ent.slashHitDone = true;
        const slashPos = ent.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
        this.vfx.spawnSlashArc(slashPos, ent.group.rotation.y, ent.isAllyAttacking ? 0x9be7ff : 0xffd278);

        const tgt = ent.slashTarget;
        if (tgt === 'GATE') {
          if (this.cb.onGateDamage) this.cb.onGateDamage(4, slashPos);
          this.audio.playSwordClash();
        } else if (tgt === 'PLAYER') {
          this.audio.playSwordClash();
          if (this.cb.onPlayerHit) this.cb.onPlayerHit(ent);
        } else if (tgt && tgt.alive) {
          const dist = ent.group.position.distanceTo(tgt.group.position);
          if (dist < 3.6) {
            this.audio.playSwordClash();
            if (ent.isAllyAttacking) this.damageEnemy(tgt, tgt.type === 'king' && this.executionSeq ? 99999 : 28, false, 'normal', 'ally');
            else this.damageAlly(tgt, ent.type === 'dualsword' ? 36 : 24);
          }
        }
      }
    } else {
      ent.slashState = 0;
      ent.model.rotation.y = Math.PI;
    }
  }

  spawnAll(palaceData) {
    this.cannons = palaceData.cannons;

    // 1. THRONE ROOM BOSS SQUAD
    const km = this._createRiggedCharacter({
      tintColor: 0xd98a1c, tintStrength: 0.72, hat: 'crown', weapon: 'sword', scale: 1.18,
      label: '👑 เจ้าหลวงหอคำ (กษัตริย์)', labelBg: 'rgba(110,16,12,0.9)', labelColor: '#ffe070',
    });
    km.group.position.set(0, this.getGroundY(0, -85.4) + 1.22, -85.4);
    this.scene.add(km.group);
    this.king = { type: 'king', isBoss: false, ...km, hp: 340, maxHp: 340, alive: true, speed: 5.0, attackRange: 2.7, attackCooldown: 0, isThroneSquad: true };
    this.enemies.push(this.king);

    // ทหารดาบคู่ (Uses full-body sculpted MIT Asian warrior GLB!)
    [[-3.8, -83.5], [3.8, -83.5]].forEach(([x, z]) => {
      const dm = this._createRiggedCharacter({
        useAsianWarrior: true,
        tintColor: 0x8a0f0f, tintStrength: 0.75, hat: 'headband', weapon: 'sword', dualSword: true, scale: 1.06,
        label: '⚔️⚔️ ทหารดาบคู่หลวง', labelBg: 'rgba(115,12,12,0.88)', labelColor: '#ffcf66',
      });
      dm.group.position.set(x, this.getGroundY(x, z), z);
      this.scene.add(dm.group);
      this.enemies.push({ type: 'dualsword', isBoss: false, ...dm, hp: 160, maxHp: 160, alive: true, speed: 6.2, attackRange: 2.6, attackCooldown: 0, isThroneSquad: true });
    });

    // ปุโรหิตหลวง
    [[-6.2, -79.5], [6.2, -79.5]].forEach(([x, z]) => {
      const pm = this._createRiggedCharacter({
        tintColor: 0xf5ecd8, tintStrength: 0.75, hat: 'purohit', weapon: 'staff', scale: 1.08,
        label: '🔮 ปุโรหิตหลวง (มนต์สายฟ้า/ระเบิด)', labelBg: 'rgba(72,20,88,0.88)', labelColor: '#f5d0ff',
      });
      pm.group.position.set(x, this.getGroundY(x, z), z);
      this.scene.add(pm.group);
      this.enemies.push({ type: 'purohit', isBoss: false, ...pm, hp: 150, maxHp: 150, alive: true, speed: 4.2, attackRange: 18, attackCooldown: 1.5, isThroneSquad: true });
    });

    // 2. CANNON CREWMEN
    this.cannons.forEach((c, idx) => {
      const cm = this._createRiggedCharacter({
        tintColor: 0x702616, tintStrength: 0.7, hat: 'headband', weapon: 'none',
        label: `💣 พลปืนใหญ่ #${idx + 1}`, labelBg: 'rgba(90,28,12,0.85)', labelColor: '#ffd28a',
      });
      cm.group.position.copy(c.crewPos);
      this.scene.add(cm.group);
      const crewRec = {
        type: 'cannon_crew', ...cm, hp: 55, alive: true, speed: 0,
        isWallUnit: true, wallRef: c.wallRef, cannonRef: c, homeWallPos: c.crewPos.clone(),
      };
      c.crewman = crewRec;
      this.enemies.push(crewRec);
    });

    // 3. WALL ARCHERS & SPEARMEN
    palaceData.wallDefenderSpots.filter((_, i) => i % 2 === 0).slice(0, 8).forEach((spot) => {
      const isArcher = spot.role === 'archer';
      const m = this._createRiggedCharacter({
        tintColor: isArcher ? 0x801a1a : 0xb32c14, tintStrength: 0.7, weapon: isArcher ? 'bow' : 'spear',
        label: isArcher ? '🏹 พลธนูบนกำแพง' : '🔱 พลหอกบนกำแพง', labelBg: 'rgba(95,18,12,0.8)', labelColor: '#ffd4a3',
      });
      m.group.position.set(spot.x, spot.y, spot.z);
      this.scene.add(m.group);
      this.enemies.push({
        type: spot.role, ...m, hp: 50, alive: true, speed: 0,
        attackCooldown: 1.0 + Math.random() * 2.2, isWallUnit: true, wallRef: spot.wallRef,
        homeWallPos: new THREE.Vector3(spot.x, spot.y, spot.z),
      });
    });

    // 4. COURTYARD GUARDS, SHIELD GUARDS (ทหารมีโล่!) & NOBLES
    const groundSpots = [
      { x: -6, z: -20, role: 'shield_guard' }, { x: 6, z: -20, role: 'shield_guard' },
      { x: -16, z: -28, role: 'guard' }, { x: 16, z: -28, role: 'guard' },
      { x: 0, z: -34, role: 'shield_guard' }, { x: -10, z: -48, role: 'guard' },
      { x: 10, z: -48, role: 'shield_guard' }, { x: -6, z: -56, role: 'noble' },
      { x: 6, z: -56, role: 'noble' }, { x: 0, z: -58, role: 'noble' },
    ];
    groundSpots.forEach((gs) => {
      const isNoble = gs.role === 'noble';
      const isShield = gs.role === 'shield_guard';
      const m = this._createRiggedCharacter({
        tintColor: isNoble ? 0x9c2464 : (isShield ? 0x7d1414 : 0xa81616), tintStrength: 0.72,
        hat: isNoble ? 'lompok' : 'headband', weapon: 'sword',
        hasShield: isShield, shieldColor: 0x8f1818,
        label: isNoble ? 'ขุนนางหอคำ' : (isShield ? '🛡️ ทหารโล่หลวง' : 'ทหารยามหอคำ'),
        labelBg: isNoble ? 'rgba(68,14,42,0.8)' : 'rgba(80,10,10,0.78)',
        labelColor: isNoble ? '#ffdca0' : '#ffbbbb',
      });
      m.group.position.set(gs.x, this.getGroundY(gs.x, gs.z), gs.z);
      this.scene.add(m.group);
      this.enemies.push({ type: gs.role, ...m, hp: isShield ? 115 : (isNoble ? 85 : 65), alive: true, speed: isShield ? 4.8 : 5.3, attackRange: 2.4, attackCooldown: 0 });
    });

    // 5. MORTAL COURT LADIES (เจ้านาง & สตรีฝ่ายใน) IN LEFT PAVILION, RIGHT PAVILION & HOR KHAM
    const ladySpecs = [
      // ตำหนักฝ่ายใน (ซ้าย)
      [-32.5, -52, 0xff7eb3, '🌸 เจ้านางสุริยาวดี'], [-27.5, -52, 0xffd166, '🌸 เจ้านางมณีรัตน์'],
      [-32.5, -56.5, 0xc77dff, '🌸 สตรีฝ่ายใน'], [-27.5, -56.5, 0x70e0a8, '🌸 สตรีฝ่ายใน'],
      // ตำหนักเจ้าหลวง (ขวา)
      [27.5, -52, 0xff9f68, '🌸 เจ้านางดาราราย'], [32.5, -52, 0xf48fb1, '🌸 สตรีฝ่ายใน'],
      [27.5, -56.5, 0xffe082, '🌸 สตรีฝ่ายใน'], [32.5, -56.5, 0x80deea, '🌸 สตรีฝ่ายใน'],
      // หอคำหลวง (ท้องพระโรง) — First lady is future Queen!
      [-7.5, -84, 0xffd166, '👑 เจ้านางจันทรเทวี'], [7.5, -84, 0xff7eb3, '🌸 เจ้านางแก้วกัลยา'],
      [7.5, -76, 0xc77dff, '🌸 สตรีฝ่ายใน'],
    ];
    ladySpecs.forEach(([lx, lz, col, title], idx) => {
      const lady = this._createCourtLady(lx, lz, col, title);
      if (idx === 8) {
        lady.isFutureQueen = true;
        this.queenCandidate = lady;
      }
    });

    // 6. NPC นางขับเสภาร้องเพลงไทย (Killable non-combatant — uses realistic HVGirl human model!)
    const sx = -16, sz = -32;
    let sm;
    if (this.humanFemaleGLTF) {
      const builtLady = this._createCourtLady(sx, sz, 0xf28db8, '🎵 นางขับเสภา (ร้องเพลงไทย)');
      this.enemies.pop(); // re-push as singer below
      sm = { group: builtLady.group, model: builtLady.model, mixer: builtLady.mixer, actions: builtLady.actions };
    } else if (this.michelleGLTF) {
      const group = new THREE.Group();
      const model = SkeletonUtils.clone(this.michelleGLTF.scene);
      model.scale.setScalar(1.08);
      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = false;
          c.material = c.material.clone();
          c.material.color.lerp(new THREE.Color(0xf28db8), 0.38);
        }
      });
      group.add(model);
      const sprite = createNameSprite('🎵 นางขับเสภา (ร้องเพลงไทย)', 'rgba(95,20,58,0.88)', '#fff0b3');
      sprite.position.y = 2.45;
      group.add(sprite);
      sm = { group, model, mixer: null, actions: {} };
    } else {
      sm = this._createRiggedCharacter({ tintColor: 0xe8649a, weapon: 'none', label: '🎵 นางขับเสภา (ร้องเพลงไทย)' });
    }
    sm.group.position.set(sx, this.getGroundY(sx, sz), sz);
    this.scene.add(sm.group);
    this.singer = { type: 'singer', isNonCombatant: true, hp: 60, deathTime: 0, ...sm, pos: sm.group.position, alive: true, phase: 0 };
    this.enemies.push(this.singer);

    // 6.5 MORTAL RIVERSIDE VILLAGERS (ชาวบ้านริมน้ำ — ตายได้, สู้กับกองทัพนอกเมือง!)
    const villagerHomes = this.ayutthayaData?.villagerHomes || [
      { x: -24, z: 22 }, { x: -35, z: 26 }, { x: -46, z: 22 }, { x: -30, z: 36 },
      { x: 24, z: 22 }, { x: 35, z: 26 }, { x: 46, z: 22 }, { x: 30, z: 36 },
    ];
    const villagerColors = [0x8c6d46, 0x4b6e8c, 0x9c7a3b, 0x6b5b4b, 0x5c7d5e, 0x8a5248];
    villagerHomes.forEach((vh, idx) => {
      const vm = this._createRiggedCharacter({
        tintColor: villagerColors[idx % villagerColors.length],
        tintStrength: 0.72,
        hat: 'headband',
        weapon: idx % 2 === 0 ? 'spear' : 'none',
        scale: 0.98,
        label: '🧑‍🌾 ชาวบ้านริมน้ำ',
        labelBg: 'rgba(52,38,24,0.78)',
        labelColor: '#f5e1b8',
      });
      vm.group.position.set(vh.x, this.getGroundY(vh.x, vh.z), vh.z);
      this.scene.add(vm.group);
      this.villagers.push({
        type: 'villager', ...vm, hp: 50, alive: true, deathTime: 0,
        speed: 4.8, attackRange: 2.3, attackCooldown: 0,
        homePos: new THREE.Vector3(vh.x, this.getGroundY(vh.x, vh.z), vh.z),
        wanderPhase: Math.random() * 6,
      });
    });

    // 7. ALLY ARMY (10 Mortal Allies — includes 2 Shield Warriors!)
    const allySpecs = [
      { role: 'wizard', label: '🔮 พ่อมดจอมขมังเวทย์', tintColor: 0x6224a8, hat: 'wizard', weapon: 'staff', offset: [-4, 4] },
      { role: 'wizard', label: '🔮 หมอผีอาคม', tintColor: 0x45208a, hat: 'wizard', weapon: 'staff', offset: [4, 4] },
      { role: 'gunner', label: '🔫 นักรบปืนคาบศิลา', tintColor: 0x1e6b48, hat: 'headband', weapon: 'gun', offset: [-6, 6] },
      { role: 'gunner', label: '🔫 พลแม่นปืน', tintColor: 0x1e6b48, hat: 'headband', weapon: 'gun', offset: [6, 6] },
      { role: 'gunner', label: '🔫 พลปืนไฟ', tintColor: 0x19593c, hat: 'headband', weapon: 'gun', offset: [0, 8] },
      { role: 'warrior', label: '🛡️ ขุนพลโล่โบราณ', tintColor: 0x15407a, hat: 'headband', weapon: 'sword', hasShield: true, shieldColor: 0x1d4e9e, isRoyalBodyguard: true, offset: [-2.8, 3.2] },
      { role: 'warrior', label: '🛡️ ทหารโล่โบราณ', tintColor: 0x15407a, hat: 'headband', weapon: 'sword', hasShield: true, shieldColor: 0x1d4e9e, offset: [2.5, 4.5] },
      { role: 'warrior', label: '⚔️ นักรบโบราณ', tintColor: 0x1d4e9e, hat: 'headband', weapon: 'sword', offset: [-3, 6] },
      { role: 'warrior', label: '⚔️ นักรบโบราณ', tintColor: 0x1d4e9e, hat: 'headband', weapon: 'sword', offset: [3, 6] },
      { role: 'warrior', label: '⚔️ ขุนพลองครักษ์', tintColor: 0x163d7d, hat: 'headband', weapon: 'sword', isRoyalBodyguard: true, useAsianWarrior: true, offset: [2.8, 3.2] },
      { role: 'doctor', label: '🩺 แพทย์หลวง', tintColor: 0x1e8050, hat: 'lompok', weapon: 'staff', homeFixed: [26, -30], offset: [26, -74] },
      { role: 'doctor', label: '🩺 แพทย์หลวง', tintColor: 0x1e8050, hat: 'lompok', weapon: 'none', homeFixed: [30, -30], offset: [30, -74] },
      { role: 'doctor', label: '🩺 หมอหลวงประจำวัง', tintColor: 0x268a5c, hat: 'lompok', weapon: 'none', homeFixed: [28, -34], offset: [28, -78] },
    ];
    allySpecs.forEach((ac) => {
      const m = this._createRiggedCharacter({
        useAsianWarrior: !!ac.useAsianWarrior,
        tintColor: ac.tintColor, tintStrength: 0.72, hat: ac.hat, weapon: ac.weapon,
        hasShield: !!ac.hasShield, shieldColor: ac.shieldColor,
        label: ac.label, labelBg: ac.role === 'doctor' ? 'rgba(14,72,46,0.88)' : 'rgba(14,42,78,0.82)',
        labelColor: ac.role === 'doctor' ? '#9bf5c8' : '#9be7ff',
      });
      const ax = ac.homeFixed ? ac.homeFixed[0] : ac.offset[0];
      const az = ac.homeFixed ? ac.homeFixed[1] : (44 + ac.offset[1]);
      m.group.position.set(ax, this.getGroundY(ax, az), az);
      this.scene.add(m.group);
      this.allies.push({
        role: ac.role, label: ac.label, ...m,
        isRoyalBodyguard: !!ac.isRoyalBodyguard,
        homePos: ac.homeFixed ? new THREE.Vector3(ax, this.getGroundY(ax, az), az) : null,
        hp: ac.hasShield ? 165 : (ac.role === 'doctor' ? 140 : 115),
        maxHp: ac.hasShield ? 165 : (ac.role === 'doctor' ? 140 : 115),
        alive: true, deathTime: 0, healCooldown: 0, reviveCooldown: 5.0,
        offset: ac.offset, speed: ac.role === 'warrior' ? 7.2 : 6.2, cooldown: Math.random(),
      });
    });
    this._notifyAllyCount();
  }

  _notifyAllyCount() {
    if (this.cb.onAllyChange) this.cb.onAllyChange(this.allies.filter((a) => a.alive).length);
  }

  _hitsCollider(x, z, r = 0.65) {
    // Player-only secret right-wall passage is strictly blocked for ALL bots!
    if (x + r > 24.4 && x - r < 27.6 && z + r > -15.8 && z - r < -12.2) return true;
    const cols = this.palaceData?.colliders;
    if (!cols) return false;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
    }
    return false;
  }

  _moveEntitySafe(ent, dx, dz, speed, dt, radius = 0.65) {
    const len = Math.hypot(dx, dz) || 1;
    const ox = ent.group.position.x;
    const oz = ent.group.position.z;
    const inWater = !!(this.ayutthayaData && this.ayutthayaData.isInRiver(ox, oz));
    let moveSpeed = inWater ? speed * 0.34 : speed;
    if (ent.shockTimer > 0) moveSpeed *= 0.45;
    const sx = (dx / len) * moveSpeed * dt;
    const sz = (dz / len) * moveSpeed * dt;

    let nx = ox;
    let nz = oz;
    if (!this._hitsCollider(ox + sx, oz, radius)) nx = ox + sx;
    if (!this._hitsCollider(nx, oz + sz, radius)) {
      nz = oz + sz;
    } else if (Math.abs(oz + 14) < 6 && Math.abs(nx) > 5.5) {
      // Gently steer along the wall toward the front gate (x = 0) instead of clipping!
      const slideX = nx + Math.sign(-nx) * moveSpeed * dt * 0.65;
      if (!this._hitsCollider(slideX, oz, radius)) nx = slideX;
    }

    // Sacred City Barrier blocks enemies/bosses outside from entering the city!
    if (this.cityBarrierActive && !this.allies.includes(ent)) {
      const wasInside = this._isInsideCity({ x: ox, z: oz });
      if (!wasInside && this._isInsideCity({ x: nx, z: nz })) {
        nx = ox;
        nz = oz;
      }
    }

    ent.group.position.x = nx;
    ent.group.position.z = nz;
    if (inWater) {
      ent.group.position.y = this.ayutthayaData.waterLevel - 0.85;
      if (ent.model && ent.slashState <= 0) ent.model.rotation.x = 0.28;
    } else {
      ent.group.position.y = this.getGroundY(nx, nz);
      if (ent.model && ent.slashState <= 0 && !this.throneMode) ent.model.rotation.x = 0;
    }
    return nx !== ox || nz !== oz;
  }

  _updateBossHeal(e, dt) {
    if (!e.isBoss || !e.alive) return false;
    e.healCooldown = Math.max(0, (e.healCooldown || 0) - dt);
    if (e.isHealing) {
      e.healTimer -= dt;
      const healRate = (e.maxHp * 0.28) / 3.8;
      e.hp = Math.min(e.maxHp, e.hp + healRate * dt);
      if (e.healAura) {
        e.healAura.rotation.y += dt * 4.5;
        const pulse = 1.0 + Math.sin(e.healTimer * 10) * 0.12;
        e.healAura.scale.set(pulse, 1, pulse);
      }
      if (Math.random() < 0.25) {
        this.vfx.spawnSparks(e.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 2, 4, 0x5eff9a);
      }
      if (e.healTimer <= 0) {
        e.isHealing = false;
        e.healCooldown = 18.0;
        if (e.healAura) {
          e.group.remove(e.healAura);
          e.healAura = null;
        }
      }
      return true;
    }
    if (e.hp < e.maxHp * 0.62 && e.healCooldown <= 0) {
      e.isHealing = true;
      e.healTimer = 3.8;
      const aura = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.08, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x4dff9b, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.35;
      aura.add(ring);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.15, 3.6, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x6bffb8, transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      beam.position.y = 1.8;
      aura.add(beam);
      e.group.add(aura);
      e.healAura = aura;
      this._setAnim(e, 'Idle');
      if (this.cb.showToast) this.cb.showToast('💚 บอสกำลังร่ายเวทฟื้นฟูเลือด! (โจมตีไม่ได้ชั่วคราว)');
      return true;
    }
    return false;
  }

  damageEnemy(enemy, amount, withFireSlashWound = false, damageType = 'normal', source = 'player') {
    if (!enemy.alive) return;
    let finalDmg = amount;
    if (enemy.isBoss && source === 'ally') {
      // Allies barely scratch bosses — takes the entire army focusing non-stop!
      finalDmg = Math.max(1, Math.round(amount * 0.012));
    } else if (enemy.isBoss && source === 'deity') {
      // Allied Supreme Deities deal dramatic divine damage (capped so gods-vs-Mahabharata battle lasts multiple volleys!)
      finalDmg = Math.min(amount, 1500);
    } else if (enemy.isBoss) {
      if (damageType === 'normal') {
        finalDmg = Math.max(1, Math.round(amount * 0.05));
        this.vfx.spawnSparks(enemy.group.position.clone().add(new THREE.Vector3(0, 1.5, 0.35)), 6, 9, 0xffe066);
        const nowMs = performance.now();
        if (this.cb.showToast && (!this._lastBossArmorToast || nowMs - this._lastBossArmorToast > 2600)) {
          this._lastBossArmorToast = nowMs;
          this.cb.showToast('🛡️ บอสอึดมาก! อาวุธธรรมดาแทบไม่เข้า ต้องใช้พลังสายฟ้าหรือระเบิดที่อัดสายฟ้า (กด R)!');
        }
      } else if (damageType === 'magic') {
        finalDmg = Math.round(amount * 0.45);
      } else if (damageType === 'divine') {
        if (amount >= 999999) finalDmg = Math.min(amount, 3200);
        else if (amount >= 99999) finalDmg = Math.min(amount, 1600);
      }
    }
    // Shield block: reduces normal hits by 45% with golden clang sparks!
    if (enemy.hasShield && amount < 9999 && damageType === 'normal') {
      finalDmg = finalDmg * 0.55;
      this.vfx.spawnSparks(enemy.group.position.clone().add(new THREE.Vector3(0, 1.3, 0.35)), 6, 8, 0xffd252);
    }
    enemy.hp -= finalDmg;
    if (enemy.isThroneSquad && !this.throneMode) this.throneAggro = true;

    this.vfx.spawnBloodSplatter(enemy.group.position.clone().add(new THREE.Vector3(0, 1.35, 0)), 8);
    if (withFireSlashWound) {
      this.vfx.spawnDiagonalFireSlashWound(enemy.group, new THREE.Vector3((Math.random() - 0.5) * 0.2, 1.25 + (Math.random() - 0.5) * 0.25, 0.28));
    }

    if (enemy.hp <= 0) {
      enemy.alive = false;
      enemy.isHealing = false;
      if (enemy.lblSprite) enemy.lblSprite.visible = false;
      if (enemy.healAura) {
        enemy.group.remove(enemy.healAura);
        enemy.healAura = null;
      }
      enemy.deathTime = 0;
      this._setAnim(enemy, 'Idle');
      this.vfx.spawnBloodPool(enemy.group.position);
      if (enemy.type === 'singer') {
        this.audio.setSingerVolume(0);
        if (this.cb.onSingerKilled) this.cb.onSingerKilled();
        if (this.cb.showToast) this.cb.showToast('🎵 นางขับเสภาสิ้นชีพแล้ว เสียงเพลงเงียบลง...');
      } else if (enemy.type === 'cannon_crew' && this.cb.showToast) {
        this.cb.showToast('💣 พลปืนใหญ่ถูกสังหาร! ปืนใหญ่กระบอกนั้นหยุดยิงแล้ว');
      } else if (enemy.type === 'king') {
        this.kingExecuted = true;
      }
      if (this.cb.onKill) this.cb.onKill(enemy);
    }
  }

  damageAlly(ally, amount) {
    if (!ally.alive || ally.isDeity || ally.isMultiverseSavior) return;
    let finalDmg = amount;
    if (ally.hasShield && amount < 9999) {
      finalDmg = amount * 0.55;
      this.vfx.spawnSparks(ally.group.position.clone().add(new THREE.Vector3(0, 1.3, 0.35)), 6, 8, 0xffd252);
    }
    ally.hp -= finalDmg;
    this.vfx.spawnBloodSplatter(ally.group.position.clone().add(new THREE.Vector3(0, 1.35, 0)), 8);
    if (ally.hp <= 0) {
      ally.alive = false;
      ally.deathTime = 0;
      if (ally.lblSprite) ally.lblSprite.visible = false;
      this._setAnim(ally, 'Idle');
      this.vfx.spawnBloodPool(ally.group.position);
      this._notifyAllyCount();
    }
  }

  damageVillager(v, amount, source = 'other') {
    if (!v.alive) return;
    v.hp -= amount;
    this.vfx.spawnBloodSplatter(v.group.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 8);
    if (v.hp <= 0) {
      v.alive = false;
      v.deathTime = 0;
      if (v.lblSprite) v.lblSprite.visible = false;
      this._setAnim(v, 'Idle');
      this.vfx.spawnBloodPool(v.group.position);
      if (source === 'player') {
        this.recordPlayerSin(v.group.position.clone(), 'villager');
      }
      if (this.cb.onKill) this.cb.onKill(v);
    }
  }

  damageEnemiesInRadius(center, radius, damage, damageType = 'normal', source = 'player') {
    this.enemies.forEach((e) => {
      if (e.alive && e.group.position.distanceTo(center) <= radius) this.damageEnemy(e, damage, false, damageType, source);
    });
    this.villagers.forEach((v) => {
      if (v.alive && v.group.position.distanceTo(center) <= radius) this.damageVillager(v, damage, source);
    });
  }

  _fireWizardLightning(wizard, targetObj, aimPos, isGate = false) {
    const staffTip = wizard.group.position.clone().add(new THREE.Vector3(0, 1.85, 0));
    this.vfx.spawnDirectionalLightningBolt(staffTip, aimPos);
    this.audio.playLightning(0.22);
    if (isGate) {
      if (this.cb.onGateDamage) this.cb.onGateDamage(7, aimPos);
    } else if (targetObj && targetObj.alive) {
      this.damageEnemy(targetObj, 48, false, 'magic', 'ally');
    }
  }

  _spawnEnemyShot(origin, targetPos, kind) {
    const dx = targetPos.x - origin.x, dz = targetPos.z - origin.z;
    const horizDist = Math.hypot(dx, dz);
    const speed = kind === 'brahmastra' ? 65 : (kind === 'cannonball' ? 42 : (kind === 'arrow' ? 48 : 34));
    const flightTime = horizDist / speed;
    const gravity = kind === 'brahmastra' ? 2.5 : (kind === 'cannonball' ? 18 : 11);
    const vy = (targetPos.y - origin.y + 0.5 * gravity * flightTime * flightTime) / Math.max(0.2, flightTime);

    let mesh;
    if (kind === 'brahmastra') {
      mesh = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 5.2, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff8d0 })
      );
      core.rotation.x = Math.PI / 2;
      mesh.add(core);
      const aura = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 6.2, 8),
        new THREE.MeshBasicMaterial({ color: 0xffb838, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      aura.rotation.x = Math.PI / 2;
      mesh.add(aura);
    } else if (kind === 'cannonball') {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshStandardMaterial({ color: 0x1c1c1e, metalness: 0.9, roughness: 0.3 }));
    } else if (kind === 'arrow') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 5), new THREE.MeshBasicMaterial({ color: 0xffae42 }));
      mesh.rotation.x = Math.PI / 2;
    } else {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.1, 5), new THREE.MeshStandardMaterial({ color: 0x6b3e1e }));
      mesh.rotation.x = Math.PI / 2;
    }
    mesh.position.copy(origin);
    this.scene.add(mesh);

    this.enemyProjectiles.push({
      mesh, kind, gravity, life: 4.5,
      fromInside: this._isInsideCity(origin),
      vel: new THREE.Vector3((dx / Math.max(0.1, horizDist)) * speed, vy, (dz / Math.max(0.1, horizDist)) * speed),
    });
  }

  _spawnAllyShot(origin, targetPos, type, hitsGateOnly = false) {
    const dir = targetPos.clone().sub(origin).normalize();
    const isMagic = type === 'magic';
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(isMagic ? 0.25 : 0.1, 6, 6),
      new THREE.MeshBasicMaterial({ color: isMagic ? 0xd270ff : 0xffe484 })
    );
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.projectiles.push({ mesh, vel: dir.multiplyScalar(isMagic ? 36 : 75), type, damage: isMagic ? 45 : 35, life: 2.2, hitsGateOnly });
    if (isMagic) this.audio.playLightning(0.3);
    else {
      this.audio.playGunshot(false);
      this.vfx.spawnSmokePlume(origin, 2, 0.7, 1.5, 0xdddddd);
    }
  }

  _updateDeadCollapse(ent, dt) {
    if (!ent.alive && ent.deathTime < 0.6) {
      ent.deathTime += dt;
      const t = Math.min(1, ent.deathTime / 0.55);
      ent.group.rotation.x = -t * (Math.PI / 2);
      const inWater = !!(this.ayutthayaData && this.ayutthayaData.isInRiver(ent.group.position.x, ent.group.position.z));
      const targetY = inWater
        ? this.ayutthayaData.waterLevel - 0.55
        : this.getGroundY(ent.group.position.x, ent.group.position.z) + 0.14;
      ent.group.position.y = Math.max(targetY, ent.group.position.y - dt * 5.2);
    }
  }

  resolveKingJudgment(choice) {
    const seq = this.executionSeq;
    const floorY = this.getGroundY(0, -80);
    if (choice === 'spare' && this.king && this.king.alive) {
      this.kingSpared = true;
      this.king.isThroneSquad = false;
      this.king.model.rotation.x = 0.28;
      this.king.model.rotation.z = 0;
      this.king.role = 'warrior';
      this.king.hp = 650;
      this.king.maxHp = 650;
      this.king.offset = [0, 5.5];
      this.king.speed = 7.0;
      this.king.cooldown = 0.5;
      this.enemies = this.enemies.filter((e) => e !== this.king);
      this.allies.push(this.king);
      this._notifyAllyCount();
      this.audio.playVoice?.('king_spared', 15000);
      this.vfx.spawnSparks(this.king.group.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 22, 8, 0xffd252);
      if (this.cb.showToast) this.cb.showToast('👑 เจ้าหลวงยอมสวามิภักดิ์! บัดนี้เป็นขุนพลผู้ภักดีเคียงข้างท่านแล้ว!');
      if (seq) {
        seq.phase = 'KNEEL_AFTER';
        seq.timer = 0;
        if (seq.exec1?.rightArmBone) seq.exec1.rightArmBone.rotation.x = 0;
      }
    } else {
      this.audio.playVoice?.('king_defiant', 15000);
      if (this.cb.showToast) this.cb.showToast('⚔️ เจ้าหลวงยอมตายอย่างสมศักดิ์ศรี! สำเร็จโทษบัดเดี๋ยวนี้!');
      if (seq) {
        seq.phase = 'CONDEMN';
        seq.timer = 0.8;
      } else if (this.king && this.king.alive) {
        this.damageEnemy(this.king, 99999);
      }
    }
    if (this.king && this.king.alive) {
      this.king.group.position.y = Math.max(floorY - 0.58, this.king.group.position.y);
    }
  }

  _updateExecutionSequence(dt) {
    const seq = this.executionSeq;
    if (!seq) return;
    const { exec1, exec2, execSpot, floorY } = seq;
    seq.timer += dt;

    if (exec1) exec1.mixer.update(dt);
    if (exec2) exec2.mixer.update(dt);
    if (this.king && this.king.alive) this.king.mixer.update(dt);

    if (seq.phase === 'RUN_TO_KING') {
      if (!this.king || !this.king.alive) {
        seq.phase = 'KNEEL_AFTER';
        seq.timer = 0;
        return;
      }
      const kp = this.king.group.position;
      const goal1 = new THREE.Vector3(kp.x - 0.95, floorY, kp.z);
      const goal2 = new THREE.Vector3(kp.x + 0.95, floorY, kp.z);

      const moveToward = (u, goal, speed) => {
        if (!u) return 0;
        const dx = goal.x - u.group.position.x;
        const dz = goal.z - u.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.2) {
          u.group.rotation.y = Math.atan2(dx, dz);
          const s = Math.min(d, speed * dt);
          u.group.position.x += (dx / d) * s;
          u.group.position.z += (dz / d) * s;
          u.group.position.y = floorY;
          this._setAnim(u, 'Run');
        }
        return d;
      };

      const d1 = moveToward(exec1, goal1, 6.8);
      const d2 = moveToward(exec2, goal2, 6.8);
      if (d1 < 1.6 && (!exec2 || d2 < 1.6)) {
        seq.phase = 'DRAG_KING';
        seq.timer = 0;
        if (this.cb.showToast) this.cb.showToast('⛓️ ทหารสวามิภักดิ์เข้าล็อกตัวเจ้าหลวง ลากมาประหารหน้าบัลลังก์!');
      }
    } else if (seq.phase === 'DRAG_KING') {
      if (!this.king || !this.king.alive) {
        seq.phase = 'KNEEL_AFTER';
        seq.timer = 0;
        return;
      }
      const kp = this.king.group.position;
      const dx = execSpot.x - kp.x;
      const dz = execSpot.z - kp.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.4) {
        const s = Math.min(d, 3.6 * dt);
        kp.x += (dx / d) * s;
        kp.z += (dz / d) * s;
        kp.y = floorY;
        this.king.group.lookAt(0, floorY, -86.5);
        this.king.model.rotation.x = 0.5;
        this.king.model.rotation.z = Math.sin(seq.timer * 14) * 0.12;
        this._setAnim(this.king, 'Walk');

        if (exec1) {
          exec1.group.position.set(kp.x - 0.95, floorY, kp.z);
          exec1.group.lookAt(0, floorY, -86.5);
          this._setAnim(exec1, 'Walk');
        }
        if (exec2) {
          exec2.group.position.set(kp.x + 0.95, floorY, kp.z);
          exec2.group.lookAt(0, floorY, -86.5);
          this._setAnim(exec2, 'Walk');
        }
      } else {
        // Reached judgment spot — pause and let the player decide: SPARE (vassal) or EXECUTE!
        seq.phase = 'AWAIT_CHOICE';
        seq.timer = 0;
        this.king.group.position.set(execSpot.x, floorY - 0.58, execSpot.z);
        this.king.group.lookAt(0, floorY - 0.58, -86.5);
        this.king.model.rotation.x = 0.72;
        this.king.model.rotation.z = 0;
        this._setAnim(this.king, 'Idle');

        if (exec2) {
          exec2.group.position.set(execSpot.x + 1.4, floorY, execSpot.z);
          exec2.group.lookAt(0, floorY, -86.5);
          this._setAnim(exec2, 'Idle');
        }
        if (exec1) {
          exec1.group.position.set(execSpot.x - 1.25, floorY, execSpot.z);
          exec1.group.lookAt(this.king.group.position.x, floorY, this.king.group.position.z);
          this._setAnim(exec1, 'Idle');
          if (exec1.rightArmBone) exec1.rightArmBone.rotation.x = -2.3;
        }
        this.audio.playVoice?.('king_surrender', 15000);
        if (this.cb.onKingJudgmentPrompt) {
          this.cb.onKingJudgmentPrompt();
        } else {
          seq.phase = 'CONDEMN';
        }
      }
    } else if (seq.phase === 'AWAIT_CHOICE') {
      if (exec1 && exec1.rightArmBone) exec1.rightArmBone.rotation.x = -2.3;
      // Waiting for player decision via resolveKingJudgment('spare' | 'execute')!
    } else if (seq.phase === 'CONDEMN') {
      if (exec1 && exec1.rightArmBone) exec1.rightArmBone.rotation.x = -2.3;
      if (seq.timer >= 1.3) {
        seq.phase = 'STRIKE';
        seq.timer = 0;
        seq.strikeDone = false;
        this._startMeleeSlash(exec1, this.king, true);
      }
    } else if (seq.phase === 'STRIKE') {
      this._updateMeleeSlash(exec1, dt);
      if ((exec1.slashHitDone || seq.timer > 0.25) && !seq.strikeDone) {
        seq.strikeDone = true;
        if (this.king && this.king.alive) {
          const neckPos = this.king.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
          this.vfx.spawnBloodSplatter(neckPos, 26);
          this.vfx.spawnBloodPool(this.king.group.position);
          this.audio.playSwordClash();
          this.damageEnemy(this.king, 99999);
        }
      }
      if (seq.timer >= 1.0) {
        seq.phase = 'KNEEL_AFTER';
        seq.timer = 0;
      }
    } else if (seq.phase === 'KNEEL_AFTER') {
      const done1 = (() => {
        if (!exec1) return true;
        const dx = -3.8 - exec1.group.position.x;
        const dz = -78.5 - exec1.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.25) {
          exec1.group.rotation.y = Math.atan2(dx, dz);
          exec1.group.position.x += (dx / d) * Math.min(d, 4.5 * dt);
          exec1.group.position.z += (dz / d) * Math.min(d, 4.5 * dt);
          exec1.group.position.y = floorY;
          this._setAnim(exec1, 'Walk');
          return false;
        }
        exec1.group.position.set(-3.8, floorY - 0.55, -78.5);
        exec1.group.lookAt(0, floorY - 0.55, -86.5);
        exec1.model.rotation.x = 0.52;
        this._setAnim(exec1, 'Idle');
        return true;
      })();

      const done2 = (() => {
        if (!exec2) return true;
        const dx = 3.8 - exec2.group.position.x;
        const dz = -78.5 - exec2.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.25) {
          exec2.group.rotation.y = Math.atan2(dx, dz);
          exec2.group.position.x += (dx / d) * Math.min(d, 4.5 * dt);
          exec2.group.position.z += (dz / d) * Math.min(d, 4.5 * dt);
          exec2.group.position.y = floorY;
          this._setAnim(exec2, 'Walk');
          return false;
        }
        exec2.group.position.set(3.8, floorY - 0.55, -78.5);
        exec2.group.lookAt(0, floorY - 0.55, -86.5);
        exec2.model.rotation.x = 0.52;
        this._setAnim(exec2, 'Idle');
        return true;
      })();

      if (done1 && done2) {
        this.executionSeq = null;
      }
    }
  }

  _updateMixerLod(ent, dist, dt) {
    if (!ent?.mixer || dist >= 85) return;
    if (dist < 42) {
      ent.mixer.update(dt);
    } else {
      if (ent._lodParity === undefined) {
        this._lodParityNext = ((this._lodParityNext || 0) + 1) & 1;
        ent._lodParity = this._lodParityNext;
      }
      if ((this._animFrame & 1) === ent._lodParity) ent.mixer.update(dt * 2);
    }
  }

  update(dt, playerPos) {
    this._animFrame = (this._animFrame + 1) & 1023;
    // Always animate dead-body collapse even in Throne Mode (so King visibly collapses!)
    this.enemies.forEach((e) => this._updateDeadCollapse(e, dt));
    this.allies.forEach((a) => this._updateDeadCollapse(a, dt));
    this.villagers.forEach((v) => this._updateDeadCollapse(v, dt));

    // Countdown to External Invading Army arrival after throne is seized!
    if (this.invasionScheduled && !this.invasionActive) {
      this.invasionCountdown -= dt;
      if (this.invasionCountdown <= 0) {
        this.spawnInvadingArmy();
      }
    }

    // Update Active Sea-of-Fire Boss Hazards (burns everyone & destroys ALL city buildings!)
    for (let i = this.fireHazards.length - 1; i >= 0; i--) {
      const h = this.fireHazards[i];
      h.timer -= dt;
      h.tick += dt;
      if (h.tick >= 0.9) {
        h.tick = 0;
        const blockedByBarrier = this.cityBarrierActive && !h.fromInside && this._isInsideCity(h.pos);
        if (!blockedByBarrier) {
          this.allies.forEach((al) => {
            if (al.alive && al.group.position.distanceTo(h.pos) <= h.radius) this.damageAlly(al, 55);
          });
          this.villagers.forEach((v) => {
            if (v.alive && v.group.position.distanceTo(h.pos) <= h.radius) this.damageVillager(v, 65);
          });
          this.enemies.forEach((en) => {
            if (en.alive && en.isNonCombatant && !en.isQueen && en.group.position.distanceTo(h.pos) <= h.radius) {
              this.damageEnemy(en, 55, true, 'divine', 'boss');
            }
          });
          if (playerPos.distanceTo(h.pos) <= h.radius && this.cb.onPlayerHit) this.cb.onPlayerHit(h);
          if (this.cb.onBossCityDamage) this.cb.onBossCityDamage(h.pos, h.radius, 220, 'divine', h.originPos || h.pos);
        }
      }
      if (h.timer <= 0) this.fireHazards.splice(i, 1);
    }

    // ROYAL THRONE MODE: Run real physical execution sequence + ceremonial bowing!
    // Once purgeOrderActive is set and execution finishes (or on loyalist threats), allies purge ALL remaining enemies!
    if (this.throneMode) {
      this._updateExecutionSequence(dt);
      this.bowTimer += dt * 2.2;
      const bowAngle = 0.48 + Math.sin(this.bowTimer) * 0.14;
      const exec1 = this.executionSeq?.exec1;
      const exec2 = this.executionSeq?.exec2;

      const hasPurgeTargets = this.purgeOrderActive && this.enemies.some((e) => e.alive && !e.isNonCombatant && e.type !== 'king');
      if (hasPurgeTargets && !this.executionSeq) {
        // After King is executed, release kneeling allies to hunt down loyalists (NEVER court ladies or leave the city!)
        this.throneMode = false;
        this._assignWallGarrison();
        this.allies.forEach((a) => {
          if (a.alive && !a.isDefendingWall) {
            a.model.rotation.x = 0;
            a.group.position.y = this.getGroundY(a.group.position.x, a.group.position.z);
          }
        });
        this.enemies.forEach((e) => {
          if (e.alive && e.type === 'court_lady' && !e.isQueen) {
            e.model.rotation.x = 0;
            e.group.position.y = this.getGroundY(e.group.position.x, e.group.position.z);
          }
        });
        if (this.cb.showToast) this.cb.showToast('⚔️ ทหารสวามิภักดิ์ออกไล่สังหารทหารจงรักภักดีและข้าศึก! (คุ้มครองฝ่ายในและพระนางเจ้าจันทรเทวี)');
      } else {
        this.allies.forEach((u) => {
          if (u.alive && !u.isDefendingWall && u !== exec1 && u !== exec2) u.model.rotation.x = bowAngle;
        });
        this.enemies.forEach((e) => {
          if (e.alive && e.type === 'court_lady' && !e.isQueen) {
            e.model.rotation.x = 0.45 + Math.sin(this.bowTimer + e.wanderPhase) * 0.1;
          }
        });
        this.audio.setSingerVolume(0);
        return;
      }
    }

    const gateClosed = this.palaceData?.cityGateRec && !this.palaceData.cityGateRec.destroyed;
    const gatePos = this.palaceData?.cityGateRec?.worldPos;

    if (!this.throneAggro && Math.abs(playerPos.x) < 13 && playerPos.z < -66 && playerPos.z > -94) {
      this.throneAggro = true;
      this.audio.playVoice?.('king_challenge', 15000);
      if (this.cb.showToast) this.cb.showToast('👑 เจ้าหลวงหอคำ ทหารดาบคู่ และปุโรหิตหลวง ลุกขึ้นต่อสู้!');
    }

    // 1. Thai Singer NPC (music now plays via hidden YouTube BGM 7ZMKhnHJfCM!)
    if (this.singer && this.singer.alive) {
      if (this.singer.mixer && playerPos.distanceTo(this.singer.pos) < 75) this.singer.mixer.update(dt);
      this.singer.phase += dt * 1.4;
      this.singer.group.rotation.y = Math.sin(this.singer.phase * 0.5) * 0.18;
      this.audio.setSingerVolume(0);
    }

    const livingAllies = this.allies.filter((a) => a.alive);

    // 2. CANNONS WITH CREWMEN + RELOAD + NO FIRING INTO CITY
    // Before throneSeized: fire outward at player/allies. After throneSeized: allied crew fire outward at invaders!
    this.cannons.forEach((c) => {
      if (c.buildingRec.destroyed || (c.wallRef && c.wallRef.destroyed)) return;
      if (!c.crewman || !c.crewman.alive) return;

      const validTargets = [];
      if (this.throneSeized) {
        this.enemies.forEach((e) => {
          if (e.alive && (e.isInvader || e.isMahabharata) && e.group.position.z > -12 && c.muzzleWorldPos.distanceTo(e.group.position) < 130) {
            validTargets.push(e.group.position);
          }
        });
      } else {
        if (!this.enemies.includes(c.crewman)) return;
        if (playerPos.z > -12 && c.muzzleWorldPos.distanceTo(playerPos) < 110) validTargets.push(playerPos);
        livingAllies.forEach((al) => {
          if (al.group.position.z > -12 && c.muzzleWorldPos.distanceTo(al.group.position) < 110) {
            validTargets.push(al.group.position);
          }
        });
      }
      if (validTargets.length === 0) return;

      c.reloadTimer -= dt;
      if (c.reloadTimer > 0) {
        c.crewman.model.rotation.x = Math.sin(c.reloadTimer * 6) * 0.16;
        return;
      }

      c.crewman.model.rotation.x = 0;
      c.reloadTimer = c.reloadTime + Math.random() * 1.8;
      const target = validTargets[Math.floor(Math.random() * validTargets.length)].clone();
      target.x += (Math.random() - 0.5) * 4.5;
      target.z += (Math.random() - 0.5) * 4.5;
      this.audio.playCannonBoom();
      this.vfx.spawnSmokePlume(c.muzzleWorldPos, 6, 2.2, 3.8, 0xd8d5d0);
      this.vfx.spawnSparks(c.muzzleWorldPos, 12, 12, 0xffaa33);
      if (this.throneSeized) {
        this._spawnAllyShot(c.muzzleWorldPos, target, 'magic', false);
      } else {
        this._spawnEnemyShot(c.muzzleWorldPos, target, 'cannonball');
      }
    });

    // 2.5 INVADER FIELD CANNONS (Fire at riverside houses, city walls, villagers & allies!)
    this.invaderCannons.forEach((ic) => {
      if (!ic.crewman || !ic.crewman.alive) return;
      ic.reloadTimer -= dt;
      if (ic.reloadTimer > 0) {
        ic.crewman.model.rotation.x = Math.sin(ic.reloadTimer * 6) * 0.16;
        return;
      }
      ic.crewman.model.rotation.x = 0;
      ic.reloadTimer = ic.reloadTime + Math.random() * 2.0;
      const targets = [
        ...livingAllies.map((a) => a.group.position),
        ...this.villagers.filter((v) => v.alive).map((v) => v.group.position),
      ];
      if (playerPos.z > -30) targets.push(playerPos);
      if (targets.length === 0) return;
      const tgt = targets[Math.floor(Math.random() * targets.length)].clone();
      tgt.x += (Math.random() - 0.5) * 5;
      tgt.z += (Math.random() - 0.5) * 5;
      this.audio.playCannonBoom();
      this.vfx.spawnSmokePlume(ic.muzzleWorldPos, 6, 2.2, 3.8, 0xd8d5d0);
      this.vfx.spawnSparks(ic.muzzleWorldPos, 12, 12, 0xffaa33);
      this._spawnEnemyShot(ic.muzzleWorldPos, tgt, 'cannonball');
    });

    // 2.8 RIVERSIDE VILLAGERS UPDATE (Peaceful before invasion; fight back against invaders!)
    const livingInvaders = this.enemies.filter((e) => e.alive && e.isInvader);
    // Trigger Mahabharata Demigod Boss Wave once ALL external invaders are defeated!
    if (this.invasionActive && !this.mahabharataSpawned && livingInvaders.length === 0) {
      this.mahabharataSpawned = true;
      this.spawnMahabharataBosses();
    }

    // DIVINE WRATH APOCALYPSE -> SACRED & MULTIVERSE RESCUE BATTLE (Player NEVER dragged to Hell!)
    if (this.deityWrathActive) {
      this.wrathStrikeTimer -= dt;
      this.wrathLaunchTimer -= dt;

      const livingWrath = this.enemies.filter((e) => e.alive && e.isWrathBoss);

      // Keep surviving Wrath Deities circling violently above the burning ruins!
      livingWrath.forEach((d, idx) => {
        const ang = performance.now() * 0.0012 + idx * (Math.PI * 2 / Math.max(1, livingWrath.length));
        d.group.position.set(
          playerPos.x + Math.cos(ang) * 28,
          Math.max(14, this.getGroundY(playerPos.x, playerPos.z) + 14 + Math.sin(ang * 2) * 4),
          playerPos.z + Math.sin(ang) * 28
        );
        d.group.lookAt(playerPos.x, playerPos.y, playerPos.z);
        if (d.mixer) d.mixer.update(dt);
      });

      // Continue annihilating EVERY building, tree & mortal faction until the world is completely pulverized!
      if (this.wrathStrikeTimer <= 0 && livingWrath.length > 0) {
        this.wrathStrikeTimer = 0.95;
        const rx = playerPos.x + (Math.random() - 0.5) * 125;
        const rz = playerPos.z + (Math.random() - 0.5) * 125;
        const strikePt = new THREE.Vector3(rx, this.getGroundY(rx, rz), rz);
        this.vfx.spawnBranchingLightning(strikePt);
        this.vfx.spawnExplosion(strikePt, 22, true);
        this.audio.playExplosion?.(false);
        if (this.cb.onDeityWorldDamage) {
          this.cb.onDeityWorldDamage(strikePt, 62, 999999, 24, 5.8, strikePt);
        }
        this.enemies.forEach((e) => { if (e.alive && !e.isWrathBoss) this.damageEnemy(e, 999999, true, 'divine', 'deity'); });
        this.allies.forEach((a) => { if (a.alive && !a.isMultiverseSavior && !a.isDeity) this.damageAlly(a, 999999); });
        this.villagers.forEach((v) => { if (v.alive) this.damageVillager(v, 999999, 'deity'); });
      }

      // Countdown to Sacred & Multiverse Rescue arrival (6.5s after Wrath begins!)
      if (!this.wrathRescueSpawned) {
        this.wrathRescueTimer -= dt;
        if (this.wrathLaunchTimer <= 0) {
          this.wrathLaunchTimer = 1.6;
          const angle = Math.random() * Math.PI * 2;
          const impulse = new THREE.Vector3(Math.cos(angle) * 26, 20 + Math.random() * 8, Math.sin(angle) * 26);
          this.vfx.spawnBranchingLightning(playerPos.clone());
          this.audio.playLightning?.(0.95);
          if (this.cb.onPlayerDivineLaunch) this.cb.onPlayerDivineLaunch(impulse);
        }
        if (this.wrathRescueTimer <= 0) {
          this.spawnSacredMultiverseAlliance(playerPos);
        }
        return;
      }

      // Once Jesus & Buddha protect you: less frequent knockback so you can fight alongside them!
      if (this.wrathLaunchTimer <= 0 && livingWrath.length > 0) {
        this.wrathLaunchTimer = 4.2;
        const angle = Math.random() * Math.PI * 2;
        const impulse = new THREE.Vector3(Math.cos(angle) * 16, 12, Math.sin(angle) * 16);
        if (this.cb.onPlayerDivineLaunch) this.cb.onPlayerDivineLaunch(impulse);
      }

      // Update Sacred & Multiverse Saviors unleashing golden Dharma, Sacred Light, Scarlet Chaos, Eldritch & Hogwarts spells!
      this.allies.forEach((sv) => {
        if (!sv.alive || !sv.isMultiverseSavior) return;
        if (sv.mixer) sv.mixer.update(dt);
        if (sv.specialHalo) sv.specialHalo.rotation.z += dt * 2.2;
        const ox = sv.offset[0], oz = sv.offset[1];
        const hoverY = sv.saviorHover ? 3.2 + Math.sin(performance.now() * 0.003 + sv.saviorIdx) * 0.7 : 0;
        const tx = playerPos.x + ox, tz = playerPos.z + oz;
        const dx = tx - sv.group.position.x, dz = tz - sv.group.position.z;
        if (Math.hypot(dx, dz) > 1.8) {
          sv.group.position.x += dx * Math.min(1, dt * 2.5);
          sv.group.position.z += dz * Math.min(1, dt * 2.5);
        }
        sv.group.position.y = this.getGroundY(sv.group.position.x, sv.group.position.z) + hoverY;

        if (livingWrath.length > 0) {
          const tgt = livingWrath[sv.saviorIdx % livingWrath.length];
          sv.group.lookAt(tgt.group.position.x, sv.group.position.y, tgt.group.position.z);
          sv.cooldown -= dt;
          if (sv.cooldown <= 0) {
            sv.cooldown = sv.saviorKey === 'jesus' || sv.saviorKey === 'buddha' ? 1.55 : 1.9 + Math.random() * 0.6;
            const orig = sv.group.position.clone().add(new THREE.Vector3(0, 1.55, 0));
            const aim = tgt.group.position.clone().add(new THREE.Vector3(0, 2.0, 0));
            this.vfx.spawnTracer(orig, aim, sv.saviorBolt, sv.saviorHover ? 0.42 : 0.24);
            this.vfx.spawnExplosion(aim, sv.saviorHover ? 7 : 4, false);
            this.vfx.spawnSparks(aim, 10, 8, sv.saviorBolt);
            // Substantial heroic damage so the epic sky battle destroys the world before finally winning!
            this.damageEnemy(tgt, sv.saviorKey === 'jesus' || sv.saviorKey === 'buddha' ? 210 : (sv.saviorKey === 'wanda' || sv.saviorKey === 'strange' ? 185 : 120), false, 'divine', 'deity');
          }
        }
      });

      // VICTORY: All 5 Wrath Deities defeated across the pulverized ruins — player SAVED from Narok!
      if (livingWrath.length === 0 && !this.wrathVictoryAnnounced) {
        this.wrathVictoryAnnounced = true;
        this.deityWrathActive = false;
    this._animFrame = 0;
        this.deitiesAscendedOnce = true;
        this.deitiesSummoned = false;
        this.playerSinCount = 0;
        this.audio.playVoice?.('wrath_defeated', 20000);
        if (this.cb.onWrathDefeated) this.cb.onWrathDefeated();
        if (this.cb.showToast) {
          this.cb.showToast('✨🌍 มหาศึกทวยเทพสิ้นสุดลงแล้ว! พระเยซู พระพุทธเจ้า วานด้า หมอแปลก และกองทัพแฮร์รี่ช่วยท่านรอดจากนรกได้แล้ว! (กด P ฟื้นฟูโลก)');
        }
      }
      return;
    }

    // Grand Heavens Opening & Deity Ascension Finale once ALL Mahabharata bosses are defeated!
    if (this.mahabharataSpawned && !this.heavensAscensionTriggered) {
      const livingMaha = this.enemies.filter((e) => e.alive && e.isMahabharata);
      if (livingMaha.length === 0) {
        this.heavensAscensionTriggered = true;
        this.vfx.spawnHeavensOpeningVFX(new THREE.Vector3(playerPos.x, 0, playerPos.z));
        this.allies.forEach((al) => {
          if (al.alive && al.isDeity) {
            al.ascending = true;
            al.ascendTimer = 0;
          }
        });
        if (this.cb.onMahabharataDefeated) this.cb.onMahabharataDefeated();
        this.audio.playVoice?.('heavens_victory', 20000);
      }
    }
    this.villagers.forEach((v) => {
      if (!v.alive) return;
      this._updateMixerLod(v, v.group.position.distanceTo(playerPos), dt);
      this._updateMeleeSlash(v, dt);

      if (livingInvaders.length > 0) {
        let nearInv = null, minD = 42;
        for (let i = 0; i < livingInvaders.length; i++) {
          const d = v.group.position.distanceTo(livingInvaders[i].group.position);
          if (d < minD) { minD = d; nearInv = livingInvaders[i]; }
        }
        if (nearInv) {
          const dx = nearInv.group.position.x - v.group.position.x;
          const dz = nearInv.group.position.z - v.group.position.z;
          v.group.rotation.y = Math.atan2(dx, dz);
          if (minD > v.attackRange) {
            this._setAnim(v, 'Run');
            this._moveEntitySafe(v, dx, dz, v.speed, dt, 0.55);
          } else {
            this._setAnim(v, 'Idle');
            v.attackCooldown -= dt;
            if (v.attackCooldown <= 0) {
              v.attackCooldown = 1.25;
              this._startMeleeSlash(v, nearInv, true);
            }
          }
          return;
        }
      }
      // Living World Villager Routine: stroll calmly near home, pause to look around!
      if (!v.roamTarget || v.roamWait > 0) {
        v.roamWait = (v.roamWait || 0) - dt;
        v.wanderPhase += dt * 1.1;
        v.group.rotation.y = Math.sin(v.wanderPhase * 0.6) * 0.65;
        this._setAnim(v, 'Idle');
        if (v.roamWait <= 0 && v.homePos) {
          v.roamTarget = new THREE.Vector3(
            v.homePos.x + (Math.random() - 0.5) * 14,
            v.homePos.y,
            v.homePos.z + (Math.random() - 0.5) * 12
          );
        }
      } else {
        const dx = v.roamTarget.x - v.group.position.x;
        const dz = v.roamTarget.z - v.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.2) {
          v.roamTarget = null;
          v.roamWait = 2.2 + Math.random() * 3.0;
          this._setAnim(v, 'Idle');
        } else {
          v.group.rotation.y = Math.atan2(dx, dz);
          this._setAnim(v, 'Walk');
          this._moveEntitySafe(v, dx, dz, 2.3, dt, 0.55);
        }
      }
    });

    // 3. ENEMIES UPDATE
    this.enemies.forEach((e) => {
      if (e.alive && e.isWallUnit && e.wallRef && e.wallRef.destroyed) this.damageEnemy(e, 999);
      if (!e.alive || e.type === 'singer') return;

      const distToPlayer = e.group.position.distanceTo(playerPos);
      this._updateMixerLod(e, distToPlayer, dt);

      // Court Ladies & Queen: calm graceful walking inside pavilions/gardens (NO dancing!), never attack!
      if (e.isNonCombatant) {
        if (e.isQueen) {
          e.group.position.set(3.3, this.getGroundY(0, -80) + 0.92, -86.2);
          e.group.rotation.y = 0;
          e.model.rotation.x = 0;
          return;
        }
        // STRICT ROYAL COURT ETIQUETTE inside Hor Kham throne hall:
        // Court ladies stay seated/kneeling gracefully in formal posture (หมอบเฝ้า), NEVER wandering aimlessly!
        if (e.homePos && e.homePos.z < -66 && Math.abs(e.homePos.x) < 16) {
          e.group.position.set(e.homePos.x, this.getGroundY(e.homePos.x, e.homePos.z) - 0.52, e.homePos.z);
          e.group.lookAt(0, e.group.position.y, -86.5);
          e.model.rotation.x = 0.34;
          this._setAnim(e, 'Idle');
          return;
        }
        if (distToPlayer < 6.0) {
          e.model.rotation.x = 0.24;
          return;
        }
        e.model.rotation.x = 0;
        if (!e.roamTarget || e.roamWait > 0) {
          e.roamWait = (e.roamWait || 0) - dt;
          e.wanderPhase += dt * 0.9;
          e.group.rotation.y = Math.sin(e.wanderPhase * 0.5) * 0.35;
          if (e.roamWait <= 0 && e.homePos) {
            e.roamTarget = new THREE.Vector3(
              e.homePos.x + (Math.random() - 0.5) * 6.0,
              e.homePos.y,
              e.homePos.z + (Math.random() - 0.5) * 6.0
            );
          }
        } else {
          const dx = e.roamTarget.x - e.group.position.x;
          const dz = e.roamTarget.z - e.group.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.7) {
            e.roamTarget = null;
            e.roamWait = 2.5 + Math.random() * 3.5;
          } else {
            e.group.rotation.y = Math.atan2(dx, dz);
            this._moveEntitySafe(e, dx, dz, 1.35, dt, 0.5);
          }
        }
        return;
      }

      this._updateMeleeSlash(e, dt);
      if (e.type === 'cannon_crew' || e.type === 'invader_cannon_crew') return;

      // Shock-Burn status from Indra's Holy Lightning Bow!
      if (e.shockTimer > 0) {
        e.shockTimer -= dt;
        e.shockTick = (e.shockTick || 0) + dt;
        if (e.model) e.model.rotation.z = Math.sin(performance.now() * 0.06) * 0.14;
        if (Math.random() < 0.3) {
          const spPos = e.group.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.1, 0.8 + Math.random() * 1.5, (Math.random() - 0.5) * 1.1));
          this.vfx.spawnSparks(spPos, 2, 5, Math.random() < 0.5 ? 0x7df3ff : 0xffaa22);
        }
        if (e.shockTick >= 0.45) {
          e.shockTick = 0;
          this.damageEnemy(e, 28, false, 'magic', 'player');
          if (!e.alive) return;
        }
        if (e.shockTimer <= 0 && e.model) e.model.rotation.z = 0;
      }

      if (this._updateBossHeal(e, dt)) return;

      // MAHABHARATA DEMIGOD BOSSES AI: Multi-Power City Destruction & Hunt Everyone!
      if (e.isMahabharata) {
        const dx = playerPos.x - e.group.position.x;
        const dz = playerPos.z - e.group.position.z;
        e.group.rotation.y = Math.atan2(dx, dz);
        const breached = this._isCityBreached();
        if (breached && !this.cityBarrierActive) {
          // Storm straight through the breached front gate/wall deep into the city!
          if (e.group.position.z > -15) {
            const gx = 0 - e.group.position.x;
            const gz = -16 - e.group.position.z;
            this._setAnim(e, 'Run');
            this._moveEntitySafe(e, gx, gz, e.speed * 1.15, dt, 0.8);
          } else if (e.group.position.z > -78) {
            this._setAnim(e, 'Run');
            this._moveEntitySafe(e, dx, -78 - e.group.position.z, e.speed, dt, 0.8);
          } else {
            this._setAnim(e, 'Idle');
          }
        } else if (e.group.position.z > e.standoffZ) {
          this._setAnim(e, 'Run');
          this._moveEntitySafe(e, 0, -1, e.speed, dt, 0.8);
        } else {
          this._setAnim(e, 'Idle');
        }
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = 3.4 + Math.random() * 1.4;
          const origin = e.group.position.clone().add(new THREE.Vector3(0, 2.8, 0));

          // Pick ANY living target: player, ally, villager, or court lady/singer!
          const candidateTargets = [playerPos];
          livingAllies.forEach((al) => candidateTargets.push(al.group.position));
          this.villagers.forEach((v) => { if (v.alive) candidateTargets.push(v.group.position); });
          this.enemies.forEach((en) => { if (en.alive && en.isNonCombatant && !en.isQueen) candidateTargets.push(en.group.position); });
          const chosenTarget = (Math.random() < 0.65 && candidateTargets.length > 0)
            ? candidateTargets[Math.floor(Math.random() * candidateTargets.length)].clone()
            : new THREE.Vector3((Math.random() - 0.5) * 32, this.getGroundY(0, -52), -52 + (Math.random() - 0.5) * 32);

          const roll = Math.random();
          if (roll < 0.28) {
            // 1. ศรพรหมมาส (Brahmastra)
            this.audio.playArrowWhoosh();
            this.audio.playLightning(0.45);
            this._spawnEnemyShot(origin, chosenTarget, 'brahmastra');
            if (this.cb.showToast) this.cb.showToast('🏹⚡ ศรพรหมมาสถูกยิงถล่มเมืองจากเทพมหาภารตะ!');
          } else if (roll < 0.56) {
            // 2. ศรีศักติ (Sri Shakti — city-wide branching lightning!)
            this.audio.playLightning(1.0);
            this.vfx.spawnCityWideShaktiLightning(origin, chosenTarget);
            if (this.cityBarrierActive && !this._isInsideCity(e.group.position) && this._isInsideCity(chosenTarget)) {
              this.vfx.spawnSparks(chosenTarget, 18, 16, 0x7df3ff);
              if (this.cb.showToast) this.cb.showToast('🛡️ บาเรียศักดิ์สิทธิ์สะท้อนพลังเทพมหาภารตะไว้ได้ทั้งหมด!');
            } else {
              if (this.cb.onBossCityDamage) this.cb.onBossCityDamage(chosenTarget, 45, 900, 'divine', origin);
              livingAllies.forEach((al) => {
                if (al.group.position.distanceTo(chosenTarget) < 45) this.damageAlly(al, 120);
              });
              this.villagers.forEach((v) => {
                if (v.alive && v.group.position.distanceTo(chosenTarget) < 45) this.damageVillager(v, 120);
              });
              this.enemies.forEach((en) => {
                if (en.alive && en.isNonCombatant && !en.isQueen && en.group.position.distanceTo(chosenTarget) < 45) {
                  this.damageEnemy(en, 120, false, 'divine', 'boss');
                }
              });
              if (playerPos.distanceTo(chosenTarget) < 45 && this.cb.onPlayerHit) this.cb.onPlayerHit(e);
              if (this.cb.showToast) this.cb.showToast('⚡🌩️ ศรีศักติ! สายฟ้ามหาภารตะฟาดกระจายทำลายทั่วทั้งเมือง!');
            }
          } else if (roll < 0.80) {
            // 3. ทะเลเพลิงมหาบรรลัยกัลป์ (Sea of Fire — Agneyastra!)
            if (this.cityBarrierActive && !this._isInsideCity(e.group.position) && this._isInsideCity(chosenTarget)) {
              this.vfx.spawnSparks(chosenTarget, 18, 16, 0x7df3ff);
              if (this.cb.showToast) this.cb.showToast('🛡️ บาเรียศักดิ์สิทธิ์สะท้อนทะเลเพลิงไว้ได้ทั้งหมด!');
            } else {
              this.audio.playExplosion(true);
              this.vfx.spawnSeaOfFire(chosenTarget, 26);
              const fromIn = this._isInsideCity(origin);
              this.fireHazards.push({ pos: chosenTarget.clone(), radius: 26, timer: 9.0, tick: 0, fromInside: fromIn, originPos: origin.clone() });
              if (this.cb.onBossCityDamage) this.cb.onBossCityDamage(chosenTarget, 26, 550, 'divine', origin);
              if (this.cb.showToast) this.cb.showToast('🔥🌊 บอสเสกทะเลเพลิงมหาบรรลัยกัลป์เผาผลาญทั่วเมือง!');
            }
          } else {
            // 4. ห่าศรเพลิงอัคนี (3-Shot Fire-Meteor Barrage!)
            this.audio.playArrowWhoosh();
            this.audio.playExplosion(false);
            for (let b = 0; b < 3; b++) {
              const spread = chosenTarget.clone().add(new THREE.Vector3((Math.random() - 0.5) * 18, 0, (Math.random() - 0.5) * 18));
              this._spawnEnemyShot(origin, spread, 'brahmastra');
            }
            if (this.cb.showToast) this.cb.showToast('☄️🏹 ห่าศรเพลิงอัคนี 3 ดอกถล่มลงมา!');
          }
        }
        return;
      }

      // EXTERNAL INVADING ARMY AI: War Elephants, Cavalry, Shield Infantry, Musketeers!
      if (e.isInvader) {
        // Pick nearest living Villager, Ally, or Player
        let tPos = playerPos;
        let tObj = 'PLAYER';
        let tKind = 'player';
        let minD = distToPlayer;
        livingAllies.forEach((al) => {
          const d = e.group.position.distanceTo(al.group.position);
          if (d < minD) { minD = d; tPos = al.group.position; tObj = al; tKind = 'ally'; }
        });
        this.villagers.forEach((vil) => {
          if (!vil.alive) return;
          const d = e.group.position.distanceTo(vil.group.position);
          if (d < minD) { minD = d; tPos = vil.group.position; tObj = vil; tKind = 'villager'; }
        });

        // Move toward target (or march toward main bridge if very far)
        const moveTarget = minD < 130 ? tPos : new THREE.Vector3(0, this.getGroundY(0, 6), 6);
        const dx = moveTarget.x - e.group.position.x;
        const dz = moveTarget.z - e.group.position.z;
        const distMove = Math.hypot(dx, dz) || 1;
        e.group.rotation.y = Math.atan2(dx, dz);

        if (e.type === 'invader_gunner') {
          if (minD > 26) {
            this._setAnim(e, 'Run');
            this._moveEntitySafe(e, dx, dz, e.speed, dt, 0.6);
          } else this._setAnim(e, 'Idle');
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0 && minD < 48) {
            e.attackCooldown = 1.6 + Math.random() * 0.8;
            this.audio.playGunshot(false);
            const orig = e.group.position.clone().add(new THREE.Vector3(0, 1.4, 0));
            this.vfx.spawnSmokePlume(orig, 2, 0.7, 1.5, 0xdddddd);
            this.vfx.spawnTracer(orig, tPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffe484, 0.14);
            if (tKind === 'player' && this.cb.onPlayerHit) this.cb.onPlayerHit(e);
            else if (tKind === 'ally') this.damageAlly(tObj, 26);
            else if (tKind === 'villager') this.damageVillager(tObj, 32);
          }
          return;
        }

        // Helper: check whether the restored front city gate/walls block this invader from entering z < -11.5
        const isFrontBarrierIntact = (wx) => {
          if (!this.palaceData) return false;
          if (Math.abs(wx) < 6) return this.palaceData.cityGateRec && !this.palaceData.cityGateRec.destroyed;
          if (wx <= -6) return this.palaceData.frontLeftWall && !this.palaceData.frontLeftWall.destroyed;
          if (wx >= 6 && wx < 26) return this.palaceData.frontRightWallA && !this.palaceData.frontRightWallA.destroyed;
          return this.palaceData.frontRightWallB && !this.palaceData.frontRightWallB.destroyed;
        };

        // Melee / Mounted / War Elephant
        if (minD > e.attackRange) {
          const moved = this._moveEntitySafe(e, dx, dz, e.speed, dt, e.type === 'war_elephant' ? 1.4 : 0.7);
          if (!moved && e.group.position.z >= -16.5 && e.group.position.z <= -9.5) {
            e.attackCooldown -= dt;
            if (e.attackCooldown <= 0) {
              e.attackCooldown = e.type === 'war_elephant' ? 1.55 : 1.05;
              const bDmg = e.type === 'war_elephant' ? 45 : 12;
              this.audio.playSwordClash();
              if (this.cb.onInvaderBuildingDamage) this.cb.onInvaderBuildingDamage(e.group.position, 5.5, bDmg);
            }
          }
          if (e.legs) {
            e.walkPhase += dt * (e.type === 'cavalry' ? 14 : 6.5);
            e.legs[0].rotation.x = Math.sin(e.walkPhase) * 0.52;
            e.legs[1].rotation.x = -Math.sin(e.walkPhase) * 0.52;
            e.legs[2].rotation.x = -Math.sin(e.walkPhase) * 0.52;
            e.legs[3].rotation.x = Math.sin(e.walkPhase) * 0.52;
            if (e.trunk) e.trunk.rotation.x = -0.35 + Math.sin(e.walkPhase) * 0.25;
          } else {
            this._setAnim(e, 'Run');
          }
        } else {
          if (!e.legs) this._setAnim(e, 'Idle');
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = e.type === 'war_elephant' ? 1.55 : 0.95;
            if (e.type === 'war_elephant') {
              // Elephant stomp AoE + destroys nearby riverside houses & walls!
              this.audio.playExplosion(false);
              this.vfx.spawnSmokePlume(e.group.position, 5, 2.5, 3, 0x706558);
              livingAllies.forEach((al) => { if (al.group.position.distanceTo(e.group.position) < 6) this.damageAlly(al, 48); });
              this.villagers.forEach((vil) => { if (vil.alive && vil.group.position.distanceTo(e.group.position) < 6) this.damageVillager(vil, 55); });
              if (distToPlayer < 6 && this.cb.onPlayerHit) this.cb.onPlayerHit(e);
              if (this.cb.onInvaderBuildingDamage) this.cb.onInvaderBuildingDamage(e.group.position, 6, 40);
            } else {
              this.audio.playSwordClash();
              if (tKind === 'player' && this.cb.onPlayerHit) this.cb.onPlayerHit(e);
              else if (tKind === 'ally') this.damageAlly(tObj, e.type === 'cavalry' ? 34 : 24);
              else if (tKind === 'villager') this.damageVillager(tObj, 30);
            }
          }
        }
        return;
      }

      if (e.isWallUnit) {
        if (distToPlayer < 90) {
          e.group.lookAt(playerPos.x, e.group.position.y, playerPos.z);
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = e.type === 'archer' ? 2.0 + Math.random() * 1.4 : 2.6 + Math.random() * 1.6;
            const target = (livingAllies.length > 0 && Math.random() < 0.5)
              ? livingAllies[Math.floor(Math.random() * livingAllies.length)].group.position.clone()
              : playerPos.clone();
            target.x += (Math.random() - 0.5) * 3;
            target.z += (Math.random() - 0.5) * 3;
            this.audio.playArrowWhoosh();
            this._spawnEnemyShot(e.group.position.clone().add(new THREE.Vector3(0, 1.6, 0)), target, e.type === 'archer' ? 'arrow' : 'spear');
          }
        }
        return;
      }

      if (e.isThroneSquad && !this.throneAggro) {
        this._setAnim(e, 'Idle');
        return;
      }

      if (gateClosed && !e.isThroneSquad && playerPos.z > -12) {
        this._setAnim(e, 'Idle');
        return;
      }

      let targetPos = playerPos;
      let targetObj = 'PLAYER';
      let minDist = distToPlayer;
      for (let i = 0; i < livingAllies.length; i++) {
        const d = e.group.position.distanceTo(livingAllies[i].group.position);
        if (d < minDist) { minDist = d; targetPos = livingAllies[i].group.position; targetObj = livingAllies[i]; }
      }

      if (e.type === 'purohit') {
        const dx = targetPos.x - e.group.position.x, dz = targetPos.z - e.group.position.z;
        e.group.rotation.y = Math.atan2(dx, dz);
        this._setAnim(e, 'Idle');
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0 && minDist < 32) {
          e.attackCooldown = 3.2 + Math.random() * 1.5;
          const strikePos = targetPos.clone();
          if (Math.random() < 0.55) {
            this.audio.playLightning();
            this.vfx.spawnBranchingLightning(strikePos);
          } else {
            this.audio.playExplosion(false);
            this.vfx.spawnExplosion(strikePos, 7, false);
          }
          if (strikePos.distanceTo(playerPos) < 6 && this.cb.onPlayerHit) this.cb.onPlayerHit(e);
          livingAllies.forEach((al) => {
            if (al.group.position.distanceTo(strikePos) < 6.5) this.damageAlly(al, 42);
          });
          if (this.cb.onPurohitWallDamage) this.cb.onPurohitWallDamage(strikePos, 8, 50);
        }
        return;
      }

      if (minDist < 48) {
        const dx = targetPos.x - e.group.position.x, dz = targetPos.z - e.group.position.z;
        e.group.rotation.y = Math.atan2(dx, dz);
        if (minDist > e.attackRange) {
          this._setAnim(e, 'Run');
          this._moveEntitySafe(e, dx, dz, e.speed, dt, 0.6);
        } else {
          this._setAnim(e, 'Idle');
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = e.type === 'dualsword' ? 0.75 : 1.1;
            this._startMeleeSlash(e, targetObj, false);
          }
        }
      } else {
        // Living patrol around guard anchor when not in combat!
        if (!e.patrolHome) e.patrolHome = e.group.position.clone();
        if (!e.roamTarget || e.roamWait > 0) {
          e.roamWait = (e.roamWait || 0) - dt;
          this._setAnim(e, 'Idle');
          if (e.roamWait <= 0) {
            e.roamTarget = new THREE.Vector3(
              e.patrolHome.x + (Math.random() - 0.5) * 10,
              e.patrolHome.y,
              e.patrolHome.z + (Math.random() - 0.5) * 10
            );
          }
        } else {
          const dx = e.roamTarget.x - e.group.position.x;
          const dz = e.roamTarget.z - e.group.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.0) {
            e.roamTarget = null;
            e.roamWait = 2.0 + Math.random() * 2.5;
            this._setAnim(e, 'Idle');
          } else {
            e.group.rotation.y = Math.atan2(dx, dz);
            this._setAnim(e, 'Walk');
            this._moveEntitySafe(e, dx, dz, 2.1, dt, 0.6);
          }
        }
      }
    });

    // 4. MORTAL ALLIES, ROYAL PHYSICIANS, PUROHIT RESURRECTION & IMMORTAL SUPREME DEITIES UPDATE
    this.allies.forEach((a) => {
      if (!a.alive) return;
      this._updateMixerLod(a, a.group.position.distanceTo(playerPos), dt);
      this._updateMeleeSlash(a, dt);
      a.cooldown = Math.max(0, a.cooldown - dt);

      // Royal Physicians (แพทย์หลวง) heal wounded allies, villagers & court ladies!
      if (a.role === 'doctor') {
        a.healCooldown = Math.max(0, (a.healCooldown || 0) - dt);
        let patient = null, bestD = 38;
        this.allies.forEach((o) => {
          if (o.alive && !o.isDeity && o.hp < (o.maxHp || 115)) {
            const d = a.group.position.distanceTo(o.group.position);
            if (d < bestD) { bestD = d; patient = o; }
          }
        });
        this.villagers.forEach((v) => {
          if (v.alive && v.hp < 50) {
            const d = a.group.position.distanceTo(v.group.position);
            if (d < bestD) { bestD = d; patient = v; }
          }
        });
        if (patient) {
          const dx = patient.group.position.x - a.group.position.x;
          const dz = patient.group.position.z - a.group.position.z;
          a.group.rotation.y = Math.atan2(dx, dz);
          if (bestD > 2.8) {
            this._setAnim(a, 'Run');
            this._moveEntitySafe(a, dx, dz, 6.2, dt, 0.55);
          } else {
            this._setAnim(a, 'Idle');
            if (a.healCooldown <= 0) {
              a.healCooldown = 3.2;
              patient.hp = Math.min(patient.maxHp || 115, patient.hp + 48);
              this.vfx.spawnSparks(patient.group.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 10, 5, 0x4dff9b);
              this.audio.playVoice?.('doctor_heal', 22000);
            }
          }
        } else if (a.homePos && a.group.position.distanceTo(a.homePos) > 2.5) {
          const dx = a.homePos.x - a.group.position.x;
          const dz = a.homePos.z - a.group.position.z;
          a.group.rotation.y = Math.atan2(dx, dz);
          this._setAnim(a, 'Walk');
          this._moveEntitySafe(a, dx, dz, 3.8, dt, 0.55);
        } else {
          this._setAnim(a, 'Idle');
        }
        return;
      }

      // Defected Purohit (ปุโรหิตหลวง) can resurrect fallen allied soldiers!
      if (a.isPurohit) {
        a.reviveCooldown = Math.max(0, (a.reviveCooldown || 0) - dt);
        if (a.reviveCooldown <= 0) {
          const deadAlly = this.allies.find((o) => !o.alive && !o.isDeity && a.group.position.distanceTo(o.group.position) < 32);
          if (deadAlly) {
            a.reviveCooldown = 14.0;
            deadAlly.alive = true;
            deadAlly.hp = deadAlly.maxHp || 115;
            deadAlly.deathTime = 0;
            deadAlly.group.rotation.x = 0;
            deadAlly.group.rotation.z = 0;
            if (deadAlly.model) { deadAlly.model.rotation.x = 0; deadAlly.model.rotation.z = 0; }
            if (deadAlly.lblSprite && (this.nameplateMode === 'all' || deadAlly.isImportantNameplate)) deadAlly.lblSprite.visible = true;
            this.vfx.spawnSparks(deadAlly.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 18, 9, 0xe879f9);
            this.vfx.spawnBranchingLightning(deadAlly.group.position.clone());
            this.audio.playVoice?.('purohit_revive', 16000);
            this._notifyAllyCount();
            if (this.cb.showToast) this.cb.showToast(`🔮✨ ปุโรหิตหลวงร่ายมนต์ชุบชีวิต ${deadAlly.label || 'ทหารกล้า'} คืนชีพแล้ว!`);
            return;
          }
        }
      }

      // 5 Allied Supreme Deities (Hovering, Immortal, World-Destroying Powers & Ascension Finale!)
      if (a.isDeity) {
        if (a.ascending) {
          a.ascendTimer = (a.ascendTimer || 0) + dt;
          a.group.position.y += 14 * dt;
          a.group.rotation.y += dt * 1.1;
          this._setAnim(a, 'Idle');
          if (Math.random() < 0.35) {
            this.vfx.spawnSparks(a.group.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 3, 6, 0xffe87a);
          }
          if (a.group.position.y > 125) {
            this.scene.remove(a.group);
            a.alive = false;
            this.deitiesAscendedOnce = true;
            this.deitiesSummoned = false;
            this._notifyAllyCount();
          }
          return;
        }
        const hoverOff = 1.0 + Math.sin(performance.now() * 0.003 + (a.deityIdx || 0) * 1.4) * 0.35;
        let target = null;
        let bestDist = 160;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.alive || e.isNonCombatant) continue;
          const d = a.group.position.distanceTo(e.group.position);
          const prio = e.isMahabharata ? d * 0.35 : d;
          if (prio < bestDist) { bestDist = prio; target = e; }
        }

        if (target) {
          const tPos = target.group.position;
          const realD = a.group.position.distanceTo(tPos);
          const dx = tPos.x - a.group.position.x, dz = tPos.z - a.group.position.z;
          a.group.rotation.y = Math.atan2(dx, dz);
          if (realD > 28) {
            this._setAnim(a, 'Run');
            const step = a.speed * dt;
            const l = Math.hypot(dx, dz) || 1;
            a.group.position.x += (dx / l) * step;
            a.group.position.z += (dz / l) * step;
          } else {
            this._setAnim(a, 'Idle');
          }
          a.group.position.y = this.getGroundY(a.group.position.x, a.group.position.z) + hoverOff;

          if (a.cooldown <= 0 && realD < 130) {
            a.cooldown = 3.6 + Math.random() * 1.4;
            const hitPt = tPos.clone();
            const origin = a.group.position.clone().add(new THREE.Vector3(0, 2.5, 0));
            const dmgRadius = 28;
            let bDmg = 900, crR = 14, crD = 3.0;

            if (a.deityKey === 'surya') {
              this.vfx.spawnNuclearExplosion(hitPt);
              this.audio.playNuclearBoom?.();
              bDmg = 1800; crR = 18; crD = 4.2;
            } else if (a.deityKey === 'indra') {
              this.vfx.spawnIndraLightningSpread(hitPt);
              this.vfx.spawnCityWideShaktiLightning(origin, hitPt);
              this.audio.playLightning(1.0);
              this.applyShockBurnInRadius(hitPt, 26, 4.8);
              bDmg = 1100; crR = 12; crD = 2.6;
            } else if (a.deityKey === 'shiva') {
              this.vfx.spawnSeaOfFire(hitPt, 28);
              const startM = hitPt.clone().add(new THREE.Vector3(-24, 90, 20));
              this.vfx.spawnMeteor(startM, hitPt, 4.5, 72, (pt) => this.vfx.spawnExplosion(pt, 20, true));
              this.audio.playExplosion(true);
              bDmg = 1600; crR = 16; crD = 3.6;
            } else if (a.deityKey === 'vishnu') {
              const dir = hitPt.clone().sub(origin).normalize();
              this.vfx.spawnMegaBeamVFX(origin, dir, Math.min(130, realD + 18), 0.9);
              this.vfx.spawnExplosion(hitPt, 20, true);
              this.audio.playMegaBeamRoar?.(1.0);
              bDmg = 1400; crR = 14; crD = 3.2;
            } else {
              // Brahma
              this.vfx.spawnExplosion(hitPt, 32, true);
              this.audio.playExplosion(true);
              bDmg = 1900; crR = 18; crD = 4.0;
            }

            this.enemies.forEach((en) => {
              if (en.alive && !en.isNonCombatant && en.group.position.distanceTo(hitPt) <= dmgRadius) {
                this.damageEnemy(en, a.deityKey === 'shiva' || a.deityKey === 'brahma' ? 1500 : 1350, true, 'divine', 'deity');
              }
            });
            if (this.cb.onDeityWorldDamage) this.cb.onDeityWorldDamage(hitPt, dmgRadius * 0.8, bDmg, crR, crD, origin);
          }
        } else {
          const gx = playerPos.x + a.offset[0], gz = playerPos.z + a.offset[1];
          const dx = gx - a.group.position.x, dz = gz - a.group.position.z;
          const d = Math.hypot(dx, dz);
          if (d > 4.0) {
            this._setAnim(a, 'Run');
            a.group.rotation.y = Math.atan2(dx, dz);
            const l = d || 1;
            a.group.position.x += (dx / l) * Math.min(d, a.speed * dt);
            a.group.position.z += (dz / l) * Math.min(d, a.speed * dt);
          } else {
            this._setAnim(a, 'Idle');
          }
          a.group.position.y = this.getGroundY(a.group.position.x, a.group.position.z) + hoverOff;
        }
        return;
      }

      // Battlement Wall Defenders (including ranged allies stationed after Throne Mode!)
      if (a.isDefendingWall) {
        if (a.wallStationPos) a.group.position.copy(a.wallStationPos);
        if (a.type === 'cannon_crew') return;
        const nearInv = this.enemies.find((e) => e.alive && (e.isInvader || e.isMahabharata) && e.group.position.distanceTo(a.group.position) < 135);
        if (nearInv) {
          a.group.lookAt(nearInv.group.position.x, a.group.position.y, nearInv.group.position.z);
          if (a.cooldown <= 0) {
            const aim = nearInv.group.position.clone().add(new THREE.Vector3(0, 1.3, 0));
            if (a.role === 'wizard') {
              a.cooldown = 1.9 + Math.random() * 0.8;
              this._fireWizardLightning(a, nearInv, aim, false);
            } else {
              a.cooldown = 1.5 + Math.random() * 0.8;
              this._spawnAllyShot(a.group.position.clone().add(new THREE.Vector3(0, 1.5, 0)), aim, 'bullet', false);
            }
          }
        }
        return;
      }

      // PRE-BREACH SIEGE AI (BEFORE seizing the throne):
      // - Gunners (หน่วยปืน) take cover and shoot ONLY wall defenders (cannon_crew, archer, spearman)
      // - ALL other units (Warriors & Wizards) focus directly on destroying the closed City Gate!
      if (gateClosed && !this.throneSeized && gatePos && a.group.position.z > -12) {
        const coverList = this.palaceData?.coverSpots || [];
        if (a.role === 'gunner') {
          const spot = coverList[this.allies.indexOf(a) % Math.max(1, coverList.length)];
          if (spot) {
            const cx = spot.x, cz = spot.z + 1.4;
            const dCov = Math.hypot(cx - a.group.position.x, cz - a.group.position.z);
            if (dCov > 1.4) {
              this._setAnim(a, 'Run');
              a.group.rotation.y = Math.atan2(cx - a.group.position.x, cz - a.group.position.z);
              this._moveEntitySafe(a, cx - a.group.position.x, cz - a.group.position.z, a.speed, dt, 0.55);
              return;
            }
          }

          this._setAnim(a, 'Idle');
          let prioTarget = this.enemies.find((e) => e.alive && !e.isNonCombatant && e.type === 'cannon_crew');
          if (!prioTarget) prioTarget = this.enemies.find((e) => e.alive && !e.isNonCombatant && e.isWallUnit);

          if (prioTarget) {
            a.group.rotation.y = Math.atan2(prioTarget.group.position.x - a.group.position.x, prioTarget.group.position.z - a.group.position.z);
            if (a.cooldown <= 0) {
              a.cooldown = 1.1;
              const aim = prioTarget.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
              const origin = a.group.position.clone().add(new THREE.Vector3(0, 1.45, 0));
              this._spawnAllyShot(origin, aim, 'bullet', false);
            }
          }
          return;
        } else if (a.role === 'wizard') {
          // Wizards blast the closed City Gate with directional lightning!
          this._setAnim(a, 'Idle');
          a.group.rotation.y = Math.atan2(gatePos.x - a.group.position.x, gatePos.z - a.group.position.z);
          if (a.cooldown <= 0) {
            a.cooldown = 1.35;
            this._fireWizardLightning(a, null, gatePos.clone(), true);
          }
          return;
        } else {
          // Warriors rush directly to slash the closed City Gate!
          const dGate = Math.hypot(gatePos.x - a.group.position.x, (gatePos.z + 2.2) - a.group.position.z);
          const dx = gatePos.x - a.group.position.x, dz = (gatePos.z + 2.2) - a.group.position.z;
          a.group.rotation.y = Math.atan2(dx, dz);
          if (dGate > 2.8) {
            this._setAnim(a, 'Run');
            this._moveEntitySafe(a, dx, dz, a.speed, dt, 0.55);
          } else {
            this._setAnim(a, 'Idle');
            if (a.cooldown <= 0) {
              a.cooldown = 1.1;
              this._startMeleeSlash(a, 'GATE', true);
            }
          }
          return;
        }
      }

      // Normal Enemy Combat:
      // Post-Throne Breach Detection: if gate/walls fall, melee warriors swarm OUTSIDE to fight bosses!
      const breached = this._isCityBreached();
      if (this.throneSeized && breached && !this.breachChargeAnnounced) {
        this.breachChargeAnnounced = true;
        if (this.cb.showToast) this.cb.showToast('🚨 กำแพง/ประตูเมืองถูกทำลาย! ทหารประชิดกรีธาทัพออกไปรุมสู้บอส!');
      }

      // STRICT PROTECTION: Allies NEVER attack court ladies, Queen, or Singer (e.isNonCombatant)!
      let nearest = null, minDist = this.purgeOrderActive ? 140 : 55;
      if (a.isRoyalBodyguard) minDist = 18;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.alive || e.isNonCombatant) continue;
        if (!this.purgeOrderActive && e.isThroneSquad && !this.throneAggro) continue;
        if (!this.purgeOrderActive && gateClosed && !e.isWallUnit && e.group.position.z < -12) continue;
        if (this.throneSeized && a.role === 'warrior' && !a.isRoyalBodyguard && !breached && e.group.position.z > -13.5) continue;
        if (a.role === 'warrior' && e.isWallUnit) continue;
        const d = a.isRoyalBodyguard ? playerPos.distanceTo(e.group.position) : a.group.position.distanceTo(e.group.position);
        if (d < minDist) { minDist = d; nearest = e; }
      }
      if (nearest && a.isRoyalBodyguard) minDist = a.group.position.distanceTo(nearest.group.position);

      if (nearest) {
        const dx = nearest.group.position.x - a.group.position.x, dz = nearest.group.position.z - a.group.position.z;
        a.group.rotation.y = Math.atan2(dx, dz);
        if (a.role === 'warrior') {
          if (minDist > 2.4) {
            this._setAnim(a, 'Run');
            this._moveEntitySafe(a, dx, dz, a.speed, dt, 0.55);
          } else {
            this._setAnim(a, 'Idle');
            if (a.cooldown <= 0) {
              a.cooldown = 0.85;
              this._startMeleeSlash(a, nearest, true);
            }
          }
        } else {
          if (minDist > 24 && !nearest.isWallUnit) {
            this._setAnim(a, 'Walk');
            this._moveEntitySafe(a, dx, dz, a.speed, dt, 0.55);
          } else this._setAnim(a, 'Idle');
          if (a.cooldown <= 0 && minDist < 55) {
            a.cooldown = a.role === 'wizard' ? 1.5 : 1.2;
            const aim = nearest.group.position.clone().add(new THREE.Vector3(0, 1.2, 0));
            if (a.role === 'wizard') {
              this._fireWizardLightning(a, nearest, aim, false);
            } else {
              this._spawnAllyShot(a.group.position.clone().add(new THREE.Vector3(0, 1.45, 0)), aim, 'bullet');
            }
          }
        }
      } else {
        // Post-Throne Idle Position: Royal Bodyguards stay close to player; Melee Warriors ring Hor Kham palace!
        let gx = playerPos.x + a.offset[0];
        let gz = playerPos.z + a.offset[1];
        if (this.throneSeized && a.role === 'warrior' && !a.isRoyalBodyguard && !breached) {
          const idx = this.allies.indexOf(a);
          const angle = idx * 1.1 + performance.now() * 0.00018;
          gx = Math.cos(angle) * 20;
          gz = -72 + Math.sin(angle) * 20;
        }
        const dx = gx - a.group.position.x, dz = gz - a.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 3.5) {
          this._setAnim(a, dist > 10 ? 'Run' : 'Walk');
          a.group.rotation.y = Math.atan2(dx, dz);
          this._moveEntitySafe(a, dx, dz, a.speed * 1.15, dt, 0.55);
        } else this._setAnim(a, 'Idle');
      }

      // Hard City Boundary after Throne Seized: keep non-bodyguard melee warriors inside UNLESS city is breached!
      if (this.throneSeized && !a.isDefendingWall && !a.isRoyalBodyguard && !(a.role === 'warrior' && breached)) {
        a.group.position.x = THREE.MathUtils.clamp(a.group.position.x, -48.5, 48.5);
        a.group.position.z = Math.min(-16.5, a.group.position.z);
        a.group.position.y = this.getGroundY(a.group.position.x, a.group.position.z);
      }
    });

    // 5. Ally Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      let hit = false;

      if (p.hitsGateOnly && gateClosed && !this.throneSeized && gatePos && p.mesh.position.distanceTo(gatePos) < 4.5) {
        if (this.cb.onGateDamage) this.cb.onGateDamage(5, p.mesh.position);
        hit = true;
      } else {
        for (let j = 0; j < this.enemies.length; j++) {
          const e = this.enemies[j];
          if (!e.alive || e.isNonCombatant) continue;
          if (p.mesh.position.distanceTo(e.group.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < 1.45) {
            this.damageEnemy(e, p.damage, false, p.type === 'magic' ? 'magic' : 'normal', 'ally');
            hit = true;
            break;
          }
        }
      }
      if (hit || p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 6. Enemy Projectiles
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      ep.vel.y -= ep.gravity * dt;
      ep.mesh.position.addScaledVector(ep.vel, dt);
      if (ep.kind !== 'cannonball') ep.mesh.lookAt(ep.mesh.position.clone().add(ep.vel));
      else if (Math.random() < 0.35) this.vfx.spawnSmokePlume(ep.mesh.position, 1, 0.8, 0.8, 0x555555);

      // Sacred City Barrier intercepts ALL incoming enemy projectiles fired from outside!
      if (this.cityBarrierActive && !ep.fromInside && this._isInsideCity(ep.mesh.position)) {
        this.vfx.spawnSparks(ep.mesh.position, 14, 14, 0x7df3ff);
        this.scene.remove(ep.mesh);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      const groundY = this.getGroundY(ep.mesh.position.x, ep.mesh.position.z);
      const hitPlayer = ep.mesh.position.distanceTo(playerPos) < 1.6;
      let hitAlly = null;
      for (let j = 0; j < livingAllies.length; j++) {
        if (ep.mesh.position.distanceTo(livingAllies[j].group.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < 1.5) {
          hitAlly = livingAllies[j];
          break;
        }
      }
      const hitGround = ep.mesh.position.y <= groundY + 0.25;

      if (hitPlayer && this.cb.onPlayerHit) this.cb.onPlayerHit(ep);
      if (hitAlly) this.damageAlly(hitAlly, ep.kind === 'cannonball' ? 110 : 32);

      // Enemy cannonballs also hurt riverside villagers & riverside houses!
      let hitVillager = null;
      this.villagers.forEach((v) => {
        if (v.alive && !hitVillager && ep.mesh.position.distanceTo(v.group.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < 1.5) {
          hitVillager = v;
        }
      });
      if (hitVillager) this.damageVillager(hitVillager, ep.kind === 'cannonball' ? 110 : 32);

      if (hitGround || hitPlayer || hitAlly || hitVillager || ep.life <= 0) {
        if (ep.kind === 'brahmastra') {
          this.audio.playExplosion(true);
          this.vfx.spawnExplosion(ep.mesh.position, 30, true);
          livingAllies.forEach((al) => {
            if (al.group.position.distanceTo(ep.mesh.position) < 24.0) this.damageAlly(al, 350);
          });
          this.villagers.forEach((v) => {
            if (v.alive && v.group.position.distanceTo(ep.mesh.position) < 24.0) this.damageVillager(v, 350);
          });
          this.enemies.forEach((en) => {
            if (en.alive && en.isNonCombatant && !en.isQueen && en.group.position.distanceTo(ep.mesh.position) < 24.0) {
              this.damageEnemy(en, 350, true, 'divine', 'boss');
            }
          });
          if (this.cb.onBossCityDamage) this.cb.onBossCityDamage(ep.mesh.position, 26, 1600, 'divine');
          if (this.cb.onGroundImpact) this.cb.onGroundImpact(ep.mesh.position, 18.0, 4.2);
        } else if (ep.kind === 'cannonball') {
          this.audio.playExplosion(false);
          this.vfx.spawnExplosion(ep.mesh.position, 6.0, false);
          livingAllies.forEach((al) => {
            if (al.group.position.distanceTo(ep.mesh.position) < 6.0) this.damageAlly(al, 80);
          });
          this.villagers.forEach((v) => {
            if (v.alive && v.group.position.distanceTo(ep.mesh.position) < 6.0) this.damageVillager(v, 80);
          });
          if (this.cb.onInvaderBuildingDamage) this.cb.onInvaderBuildingDamage(ep.mesh.position, 6.5, 42);
          if (this.cb.onGroundImpact) this.cb.onGroundImpact(ep.mesh.position, 4.2, 1.0);
        }
        this.scene.remove(ep.mesh);
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }
}
