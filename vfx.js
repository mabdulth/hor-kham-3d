import * as THREE from 'three';
import {
  createMeteorModel,
  createRealisticFireCluster,
  createMegaLightningBeamModel,
  createSuryaChakraModel,
} from './models_fx.js?v=21';

// ============================================================================
// REALISTIC VFX ENGINE:
// - 3D Volumetric Jagged Lightning (TubeGeometry Core + Electric Halo + Forks)
// - Blood Splatter Droplets & Ground Blood Pools (โมเดลเลือด)
// - Billowing Smoke Plumes, Fireballs, Explosion Sparks & Splintered Debris
// ============================================================================
function createRadialSpriteTexture(innerColor, midColor, outerColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.45, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class VFXManager {
  constructor(scene, getGroundY) {
    this.scene = scene;
    this.getGroundY = getGroundY;

    this.smokeTex = createRadialSpriteTexture('rgba(60, 56, 52, 0.85)', 'rgba(40, 38, 36, 0.45)', 'rgba(20, 20, 20, 0)');
    this.fireTex = createRadialSpriteTexture('rgba(255, 250, 200, 1.0)', 'rgba(255, 115, 20, 0.78)', 'rgba(180, 20, 0, 0)');
    this.sparkTex = createRadialSpriteTexture('rgba(255, 255, 220, 1.0)', 'rgba(255, 190, 60, 0.9)', 'rgba(255, 90, 0, 0)');
    this.bloodTex = createRadialSpriteTexture('rgba(165, 8, 8, 0.95)', 'rgba(115, 4, 4, 0.78)', 'rgba(70, 0, 0, 0)');

    this.bloodMat = new THREE.MeshStandardMaterial({ color: 0x8a0707, roughness: 0.25, metalness: 0.1 });
    this.bloodPoolMat = new THREE.MeshBasicMaterial({ map: this.bloodTex, transparent: true, opacity: 0.88, depthWrite: false });

    this.sprites = [];
    this.debris = [];
    this.rubbleChunks = []; // Active physics-driven collapsing building fragments
    this.settledRuins = []; // Persistent fallen ruins piled inside craters (FIFO capped!)
    this.dustRings = []; // Expanding ground-hugging dust shockwave rings
    this.bolts = [];
    this.tracers = [];
    this.bloodPools = [];
    this.fireWounds = []; // Attached diagonal burning slash wounds on enemies!
    this.firePatches = []; // Persistent 3D volumetric fire clusters
    this.megaBeams = []; // Active colossal plasma beams
    this.meteors = []; // Active falling craggy meteors
    this.suryaChakras = []; // Active flying Surya Chakras
    this.nukes = []; // Active nuclear mushroom-cloud detonations
    this.heavensFX = []; // Active Heavens Opening & golden god-ray ascension sequences
    this.extTextures = {};
    this.elapsed = 0;
  }

  setExternalTextures(extTextures = {}) {
    this.extTextures = extTextures || {};
    if (this.extTextures.spark) {
      this.sparkTex = this.extTextures.spark;
    }
  }

  // Directional 3D jagged lightning bolt from wizard staff tip straight to target!
  spawnDirectionalLightningBolt(startPos, endPos) {
    const meshes = [];
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x4de2ff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const buildLine = (pStart, pEnd, segs, jitter, rCore, rGlow) => {
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = new THREE.Vector3().lerpVectors(pStart, pEnd, t);
        if (i > 0 && i < segs) {
          p.x += (Math.random() - 0.5) * jitter;
          p.y += (Math.random() - 0.5) * jitter;
          p.z += (Math.random() - 0.5) * jitter;
        }
        pts.push(p);
      }
      const path = new THREE.CurvePath();
      for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
      const cm = new THREE.Mesh(new THREE.TubeGeometry(path, segs, rCore, 4, false), coreMat);
      const gm = new THREE.Mesh(new THREE.TubeGeometry(path, segs, rGlow, 5, false), glowMat);
      this.scene.add(cm, gm);
      meshes.push(cm, gm);
      return pts;
    };

    const mainPts = buildLine(startPos, endPos, 9, 0.85, 0.055, 0.17);
    // 2 small forked side-branches
    for (let b = 0; b < 2; b++) {
      const bs = mainPts[2 + Math.floor(Math.random() * 5)];
      const be = bs.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3.6, (Math.random() - 0.5) * 3.0, (Math.random() - 0.5) * 3.6));
      buildLine(bs, be, 4, 0.65, 0.03, 0.09);
    }

    this.bolts.push({ meshes, light: null, age: 0, maxAge: 0.24, flicker: true });
    this.spawnSparks(endPos, 10, 12, 0x80f2ff);
  }

  // Persistent 3D Volumetric Fire Patch
  spawnPersistentFirePatch(pos, scale = 1.6, duration = 7.0) {
    // Cap active patches for smooth 60 FPS
    if (this.firePatches.length >= 16) {
      const old = this.firePatches.shift();
      this.scene.remove(old.model.group);
    }
    const model = createRealisticFireCluster(scale, this.extTextures);
    model.group.position.set(pos.x, pos.y + 0.05, pos.z);
    this.scene.add(model.group);
    this.firePatches.push({ model, age: 0, maxAge: duration, baseScale: scale });
  }

  // Active Colossal Mega-Lightning Plasma Beam
  spawnMegaBeamVFX(origin, dir, length = 220, duration = 1.5) {
    const beam = createMegaLightningBeamModel(length, this.extTextures);
    beam.group.position.copy(origin);
    const up = new THREE.Vector3(0, 1, 0);
    beam.group.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    this.scene.add(beam.group);
    this.megaBeams.push({ beam, age: 0, maxAge: duration });
  }

  // Falling Textured Craggy Meteor with Flame Wake & Impact Callback
  spawnMeteor(startPos, targetPos, radius = 2.0, speed = 68, onImpact = null) {
    const meteor = createMeteorModel(radius, this.extTextures);
    meteor.group.position.copy(startPos);
    const dir = targetPos.clone().sub(startPos).normalize();
    // Orient flame wake (-Y cone tip points along travel direction, +Y flame trails behind!)
    const negDir = dir.clone().negate();
    meteor.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), negDir);
    this.scene.add(meteor.group);

    this.meteors.push({
      meteor,
      pos: startPos.clone(),
      targetPos: targetPos.clone(),
      dir,
      speed,
      radius,
      onImpact,
      trailTimer: 0,
    });
  }

  // Diagonal burning fire-slash wound attached directly to the hit spot on an enemy!
  spawnDiagonalFireSlashWound(targetGroup, localOffset = new THREE.Vector3(0, 1.25, 0.28)) {
    const woundGroup = new THREE.Group();
    woundGroup.position.copy(localOffset);

    // Molten glowing diagonal slash gash (เส้นขีดเฉียงไฟลุก)
    const slashCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.065, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xfff0a0 })
    );
    slashCore.rotation.z = 0.68; // Diagonal slash angle!
    woundGroup.add(slashCore);

    const slashGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.14, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xff4500, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    slashGlow.rotation.z = 0.68;
    woundGroup.add(slashGlow);

    let fireCluster = null;
    if (this.extTextures && this.extTextures.lava) {
      fireCluster = createRealisticFireCluster(0.35, this.extTextures);
      fireCluster.group.rotation.z = 0.68;
      fireCluster.group.position.set(0, -0.08, 0.04);
      woundGroup.add(fireCluster.group);
    }

    targetGroup.add(woundGroup);
    this.fireWounds.push({ group: woundGroup, parent: targetGroup, fireCluster, age: 0, maxAge: 5.0, emitTimer: 0 });
  }

  // Steel melee slash arc visual for realistic bot & player sword swings
  spawnSlashArc(pos, yaw, color = 0xfff0cc) {
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.35, 14, 1, -0.7, 1.5),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    arc.position.copy(pos);
    arc.rotation.set(Math.PI / 2.2, yaw, 0.45);
    this.scene.add(arc);
    this.bolts.push({ meshes: [arc], age: 0, maxAge: 0.16 });
  }

  // Lightning-Infused Gun Shot: Expanding Forked Lightning Fan shooting from barrel to target!
  spawnExpandingLightningShot(muzzlePos, targetPos) {
    const meshes = [];
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x4de2ff, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false });

    const dir = targetPos.clone().sub(muzzlePos);
    const dist = Math.min(85, Math.max(8, dir.length()));
    dir.normalize();
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, dir).normalize();

    // 5 expanding lightning tendrils fanning outward as they travel toward target!
    for (let f = 0; f < 5; f++) {
      const spreadX = (f - 2) * 1.6 + (Math.random() - 0.5) * 0.8;
      const spreadY = (Math.random() - 0.5) * 2.2;
      const endPt = muzzlePos.clone()
        .addScaledVector(dir, dist)
        .addScaledVector(right, spreadX * (dist * 0.055))
        .addScaledVector(up, spreadY * (dist * 0.04));

      const pts = [];
      const segs = 8;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = new THREE.Vector3().lerpVectors(muzzlePos, endPt, t);
        if (i > 0 && i < segs) {
          const j = t * 2.2;
          p.x += (Math.random() - 0.5) * j;
          p.y += (Math.random() - 0.5) * j;
          p.z += (Math.random() - 0.5) * j;
        }
        pts.push(p);
      }
      const path = new THREE.CurvePath();
      for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
      const r = f === 2 ? 0.08 : 0.045;
      const cm = new THREE.Mesh(new THREE.TubeGeometry(path, segs, r, 4, false), coreMat);
      const gm = new THREE.Mesh(new THREE.TubeGeometry(path, segs, r * 3.0, 5, false), glowMat);
      this.scene.add(cm, gm);
      meshes.push(cm, gm);
    }

    const light = new THREE.PointLight(0x7df3ff, 95, 42, 1.5);
    light.position.copy(targetPos).add(new THREE.Vector3(0, 1.5, 0));
    this.scene.add(light);
    meshes.push(light);
    this.bolts.push({ meshes, light, age: 0, maxAge: 0.28, flicker: true });
    this.spawnSparks(targetPos, 20, 16, 0x7df3ff);
  }

  // 3D Blood Splatter Spray (โมเดลเลือดสาด)
  spawnBloodSplatter(pos, count = 14) {
    // Crimson mist sprites
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.bloodTex, transparent: true, opacity: 0.85, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(pos);
      const s = 0.7 + Math.random() * 0.7;
      sp.scale.set(s, s, 1);
      this.scene.add(sp);
      this.sprites.push({
        mesh: sp,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 4),
        grow: 1.4,
        age: 0,
        maxAge: 0.45 + Math.random() * 0.25,
        gravity: 4,
      });
    }

    // 3D falling blood droplets
    const dropGeo = new THREE.SphereGeometry(0.065, 6, 6);
    for (let i = 0; i < count; i++) {
      const drop = new THREE.Mesh(dropGeo, this.bloodMat);
      drop.position.copy(pos);
      this.scene.add(drop);
      this.debris.push({
        mesh: drop,
        vel: new THREE.Vector3((Math.random() - 0.5) * 8, 2.2 + Math.random() * 5, (Math.random() - 0.5) * 8),
        rotVel: new THREE.Vector3(0, 0, 0),
        life: 0.9 + Math.random() * 0.5,
      });
    }
  }

  // Persistent Crimson Blood Pool on the ground under dead soldiers!
  spawnBloodPool(pos) {
    const gy = this.getGroundY(pos.x, pos.z);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), this.bloodPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(pos.x, gy + 0.04, pos.z);
    this.scene.add(pool);
    this.bloodPools.push({ mesh: pool, targetScale: 4.5 + Math.random() * 2.5, age: 0 });
    // Cap pools at 60 to keep FPS high
    if (this.bloodPools.length > 60) {
      const old = this.bloodPools.shift();
      this.scene.remove(old.mesh);
    }
  }

  spawnSmokePlume(pos, count = 10, scale = 3.5, speed = 4.5, tint = 0x55524e) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.smokeTex, color: tint, transparent: true, opacity: 0.72, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * scale * 0.9, Math.random() * scale * 0.5, (Math.random() - 0.5) * scale * 0.9));
      const s = scale * (0.65 + Math.random() * 0.7);
      sp.scale.set(s, s, 1);
      this.scene.add(sp);
      this.sprites.push({
        mesh: sp,
        vel: new THREE.Vector3((Math.random() - 0.5) * speed, 2.2 + Math.random() * speed, (Math.random() - 0.5) * speed),
        grow: scale * 0.95,
        age: 0,
        maxAge: 2.2 + Math.random() * 2.0,
        gravity: -0.6,
      });
    }
  }

  spawnSparks(pos, count = 28, speed = 18, color = 0xffc44d) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.sparkTex, color, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(pos);
      const s = 0.35 + Math.random() * 0.55;
      sp.scale.set(s, s, 1);
      this.scene.add(sp);
      this.sprites.push({
        mesh: sp,
        vel: new THREE.Vector3((Math.random() - 0.5) * speed * 1.4, 4 + Math.random() * speed, (Math.random() - 0.5) * speed * 1.4),
        grow: -0.2,
        age: 0,
        maxAge: 0.7 + Math.random() * 1.0,
        gravity: 22,
      });
    }
  }

  spawnExplosion(pos, radius = 10, big = false) {
    const fireCount = big ? 14 : 6;
    for (let i = 0; i < fireCount; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.fireTex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * radius * 0.5, Math.random() * 3, (Math.random() - 0.5) * radius * 0.5));
      const s = radius * (0.7 + Math.random() * 0.6);
      sp.scale.set(s, s, 1);
      this.scene.add(sp);
      this.sprites.push({
        mesh: sp,
        vel: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 6, (Math.random() - 0.5) * 6),
        grow: radius * 1.1,
        age: 0,
        maxAge: big ? 0.9 : 0.55,
        gravity: -1.2,
      });
    }

    this.spawnSmokePlume(pos, big ? 18 : 8, big ? radius * 0.65 : 3.2, big ? 6 : 3.5, 0x3b3733);
    this.spawnSparks(pos, big ? 48 : 22, big ? 26 : 16, 0xffb83d);

    const light = new THREE.PointLight(0xff7722, big ? 140 : 65, radius * 5, 1.4);
    light.position.copy(pos).add(new THREE.Vector3(0, 2.5, 0));
    this.scene.add(light);
    this.bolts.push({ meshes: [light], light, age: 0, maxAge: big ? 0.75 : 0.4 });

    const rubbleCount = big ? 38 : 14;
    const colors = big ? [0xffcf54, 0x8a1414, 0xede6d8, 0x453222, 0x292522] : [0x594430, 0x3b332b, 0xff7722];
    for (let i = 0; i < rubbleCount; i++) {
      const sz = big ? 0.5 + Math.random() * 1.6 : 0.22 + Math.random() * 0.45;
      const chunk = new THREE.Mesh(
        new THREE.BoxGeometry(sz, sz * 0.75, sz),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.75 })
      );
      chunk.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * radius * 0.7, 0.6 + Math.random() * (big ? 6 : 1.5), (Math.random() - 0.5) * radius * 0.7));
      chunk.castShadow = false;
      this.scene.add(chunk);
      this.debris.push({
        mesh: chunk,
        vel: new THREE.Vector3((Math.random() - 0.5) * 26, 9 + Math.random() * (big ? 22 : 12), (Math.random() - 0.5) * 26),
        rotVel: new THREE.Vector3(Math.random() * 7, Math.random() * 7, Math.random() * 7),
        life: 4.5 + Math.random() * 3.5,
      });
    }
  }

  spawnTreeDestruction(pos) {
    this.spawnSmokePlume(pos, 5, 2.5, 3, 0x5c5346);
    this.spawnSparks(pos, 10, 12, 0xffaa33);
    const colors = [0x4a3220, 0x2e5924, 0x3f732e, 0x382415];
    for (let i = 0; i < 14; i++) {
      const isLog = i < 5;
      const geo = isLog ? new THREE.CylinderGeometry(0.18, 0.22, 2.2, 6) : new THREE.BoxGeometry(0.65, 0.25, 0.65);
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.9 }));
      mesh.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random() * 7, (Math.random() - 0.5) * 2));
      this.scene.add(mesh);
      this.debris.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 18, 6 + Math.random() * 14, (Math.random() - 0.5) * 18),
        rotVel: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        life: 4.0 + Math.random() * 2.5,
      });
    }
  }

  // REALISTIC 3D VOLUMETRIC JAGGED LIGHTNING (TubeGeometry Core + Halo + 6 Forked Branches!)
  spawnBranchingLightning(target) {
    const meshes = [];
    const skyStart = target.clone().add(new THREE.Vector3((Math.random() - 0.5) * 10, 72, (Math.random() - 0.5) * 10));

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x4de2ff,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const violetMat = new THREE.MeshBasicMaterial({
      color: 0x9b6bff,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const build3DJaggedBolt = (start, end, segs, jitter, coreRadius) => {
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = new THREE.Vector3().lerpVectors(start, end, t);
        if (i > 0 && i < segs) {
          p.x += (Math.random() - 0.5) * jitter;
          p.y += (Math.random() - 0.5) * (jitter * 0.25);
          p.z += (Math.random() - 0.5) * jitter;
        }
        pts.push(p);
      }

      // Build sharp piecewise-linear CurvePath so lightning has crisp realistic zigs & zags!
      const path = new THREE.CurvePath();
      for (let i = 0; i < pts.length - 1; i++) {
        path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
      }

      const coreMesh = new THREE.Mesh(new THREE.TubeGeometry(path, segs * 2, coreRadius, 5, false), coreMat);
      const glowMesh = new THREE.Mesh(new THREE.TubeGeometry(path, segs * 2, coreRadius * 3.1, 6, false), glowMat);
      this.scene.add(coreMesh, glowMesh);
      meshes.push(coreMesh, glowMesh);

      if (coreRadius > 0.1) {
        const outerAura = new THREE.Mesh(new THREE.TubeGeometry(path, segs * 2, coreRadius * 5.8, 6, false), violetMat);
        this.scene.add(outerAura);
        meshes.push(outerAura);
      }
      return pts;
    };

    // Main blinding jagged sky-to-ground bolt
    const mainPts = build3DJaggedBolt(skyStart, target, 14, 7.5, 0.15);

    // 6 sharp forked sub-branches shooting off the main bolt
    for (let b = 0; b < 6; b++) {
      const idx = 2 + Math.floor(Math.random() * (mainPts.length - 4));
      const bStart = mainPts[idx];
      const bEnd = bStart.clone().add(new THREE.Vector3(
        (Math.random() - 0.5) * 24,
        -12 - Math.random() * 20,
        (Math.random() - 0.5) * 24
      ));
      build3DJaggedBolt(bStart, bEnd, 6, 4.2, 0.065);
    }

    // Impact plasma flash orb & shockwave ring on the ground
    const plasmaOrb = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 12), glowMat);
    plasmaOrb.position.copy(target).add(new THREE.Vector3(0, 0.8, 0));
    this.scene.add(plasmaOrb);
    meshes.push(plasmaOrb);

    const light = new THREE.PointLight(0x88eeff, 160, 70, 1.4);
    light.position.copy(target).add(new THREE.Vector3(0, 4, 0));
    this.scene.add(light);
    meshes.push(light);

    this.bolts.push({ meshes, light, age: 0, maxAge: 0.36, flicker: true });
    this.spawnSparks(target, 32, 22, 0x80f2ff);
    this.spawnSmokePlume(target, 6, 2.8, 3.0, 0x333a44);
  }

  // REAL PHYSICS BUILDING COLLAPSE: Roof tiles, gilded eaves, plaster blocks & charred beams tumble & pile up!
  spawnBuildingCollapseRubble(worldPos, radius = 8, isFortress = false) {
    const count = isFortress ? 30 : 22;
    const mats = {
      roof: new THREE.MeshStandardMaterial({ color: 0xb82e24, roughness: 0.55 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xe6b440, roughness: 0.28, metalness: 0.85 }),
      wall: new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.88 }),
      beam: new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.92 }),
    };

    for (let i = 0; i < count; i++) {
      const kind = i % 4 === 0 ? 'gold' : (i % 4 === 1 ? 'roof' : (i % 4 === 2 ? 'beam' : 'wall'));
      let geo;
      if (kind === 'beam') geo = new THREE.BoxGeometry(0.45, 0.38, 2.2 + Math.random() * 1.8);
      else if (kind === 'roof') geo = new THREE.BoxGeometry(1.4 + Math.random() * 1.1, 0.28, 1.1 + Math.random() * 0.9);
      else if (kind === 'gold') geo = new THREE.ConeGeometry(0.35 + Math.random() * 0.25, 1.2 + Math.random() * 0.9, 4);
      else geo = new THREE.BoxGeometry(0.9 + Math.random() * 1.2, 0.7 + Math.random() * 0.9, 0.9 + Math.random() * 1.0);

      const m = new THREE.Mesh(geo, mats[kind]);
      m.castShadow = false;
      m.receiveShadow = true;
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * Math.min(radius * 0.65, 5.5);
      m.position.set(
        worldPos.x + Math.cos(ang) * dist,
        worldPos.y + Math.random() * 4.5,
        worldPos.z + Math.sin(ang) * dist
      );
      m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.scene.add(m);

      const speed = 5.5 + Math.random() * 11.5;
      this.rubbleChunks.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(ang) * speed, 6.5 + Math.random() * 10.5, Math.sin(ang) * speed),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6),
        bounces: 0,
        halfH: kind === 'roof' ? 0.16 : 0.36,
      });
    }

    // Expanding ground-hugging dust shockwave ring!
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 2.2, 28),
      new THREE.MeshBasicMaterial({ color: 0xc8baa4, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(worldPos.x, this.getGroundY(worldPos.x, worldPos.z) + 0.18, worldPos.z);
    this.scene.add(ring);
    this.dustRings.push({ mesh: ring, age: 0, maxAge: 1.4, maxScale: Math.max(8, radius * 1.45) });

    // Dense billowing plaster & smoke dust clouds
    this.spawnSmokePlume(worldPos, isFortress ? 12 : 8, radius * 0.45, 5.0, 0x9b9184);
    this.spawnPersistentFirePatch(new THREE.Vector3(worldPos.x, this.getGroundY(worldPos.x, worldPos.z), worldPos.z), 1.4, 8.0);
  }

  clearSettledRuins() {
    this.rubbleChunks.forEach((r) => { this.scene.remove(r.mesh); r.mesh.geometry?.dispose(); });
    this.rubbleChunks = [];
    this.settledRuins.forEach((m) => { this.scene.remove(m); m.geometry?.dispose(); });
    this.settledRuins = [];
  }

  spawnTracer(start, end, color = 0xffe484, maxAge = 0.14) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([start, end]),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 })
    );
    this.scene.add(line);
    this.tracers.push({ line, age: 0, maxAge });
  }

  // City-Wide Sri Shakti Lightning Astra (ศรีศักติ — fractures across the ENTIRE city!)
  spawnCityWideShaktiLightning(origin, cityCenter) {
    const meshes = [];
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x3ef0ff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const goldMat = new THREE.MeshBasicMaterial({
      color: 0xffd24d,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const addBolt = (start, end, segs, jitter, r, useGold = false) => {
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = new THREE.Vector3().lerpVectors(start, end, t);
        if (i > 0 && i < segs) {
          p.x += (Math.random() - 0.5) * jitter;
          p.y += (Math.random() - 0.5) * (jitter * 0.45);
          p.z += (Math.random() - 0.5) * jitter;
        }
        pts.push(p);
      }
      const path = new THREE.CurvePath();
      for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
      const cMesh = new THREE.Mesh(new THREE.TubeGeometry(path, segs * 2, r, 5, false), coreMat);
      const gMesh = new THREE.Mesh(new THREE.TubeGeometry(path, segs * 2, r * 3.0, 5, false), useGold ? goldMat : glowMat);
      this.scene.add(cMesh, gMesh);
      meshes.push(cMesh, gMesh);
    };

    const hub = cityCenter.clone().add(new THREE.Vector3(0, 8, 0));
    addBolt(origin, hub, 12, 5.5, 0.24, true);

    // 14 jagged city-spanning lightning fracture bolts
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const dist = 18 + Math.random() * 30;
      const ex = cityCenter.x + Math.cos(angle) * dist;
      const ez = cityCenter.z + Math.sin(angle) * dist;
      const endPt = new THREE.Vector3(ex, this.getGroundY(ex, ez) + 0.6, ez);
      addBolt(hub, endPt, 10, 6.5, 0.14, i % 3 === 0);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 10), i % 2 === 0 ? glowMat : goldMat);
      orb.position.copy(endPt);
      this.scene.add(orb);
      meshes.push(orb);

      if (i % 2 === 0) {
        this.spawnSparks(endPt, 16, 18, 0x80f2ff);
        this.spawnSmokePlume(endPt, 4, 2.2, 2.8, 0x383e48);
      }
    }

    const light = new THREE.PointLight(0x88f4ff, 220, 140, 1.3);
    light.position.copy(hub).add(new THREE.Vector3(0, 10, 0));
    this.scene.add(light);
    meshes.push(light);
    this.bolts.push({ meshes, light, age: 0, maxAge: 0.72, flicker: true });
  }

  // Colossal Nuclear Explosion (Blinding Shockwave + Rising Fiery Mushroom Cloud!)
  spawnNuclearExplosion(pos) {
    const group = new THREE.Group();
    group.position.copy(pos);
    this.scene.add(group);

    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockSphere = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), sphereMat);
    shockSphere.scale.setScalar(2);
    group.add(shockSphere);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffa838,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const shockRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 10, 32), ringMat);
    shockRing.rotation.x = Math.PI / 2;
    shockRing.position.y = 1.6;
    shockRing.scale.setScalar(4);
    group.add(shockRing);

    const stemMat = new THREE.MeshBasicMaterial({
      color: 0xff6e1a,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 11.5, 1, 16, 1, true), stemMat);
    stem.position.y = 0.5;
    group.add(stem);

    const capMat = new THREE.MeshBasicMaterial({
      color: 0xff8c24,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), capMat);
    cap.scale.set(1.55, 0.68, 1.55);
    cap.position.y = 4;
    group.add(cap);

    this.spawnSmokePlume(pos, 24, 14, 8, 0x302924);
    this.spawnSparks(pos, 60, 42, 0xffd054);

    this.nukes.push({
      group,
      shockSphere,
      sphereMat,
      shockRing,
      ringMat,
      stem,
      stemMat,
      cap,
      capMat,
      age: 0,
      maxAge: 6.5,
    });
  }

  // Sea of Fire (ทะเลเพลิงมหาบรรลัยกัลป์ — 10 volumetric fire clusters + central blast!)
  spawnSeaOfFire(center, radius = 26) {
    this.spawnExplosion(center, 18, true);
    this.spawnSmokePlume(center, 14, 10, 6, 0x2b221e);
    this.spawnSparks(center, 40, 26, 0xff8822);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const dist = i === 0 ? 0 : (0.28 + Math.random() * 0.68) * radius;
      const px = center.x + Math.cos(a) * dist;
      const pz = center.z + Math.sin(a) * dist;
      const pt = new THREE.Vector3(px, this.getGroundY(px, pz), pz);
      this.spawnPersistentFirePatch(pt, 2.4, 9.0);
    }
  }

  // Indra's Holy Lightning Bow Spread (ธนูศักดิ์สิทธิ์สายฟ้าพระอินทร์ — sky bolt + 10 chain arcs!)
  spawnIndraLightningSpread(impactPos) {
    const meshes = [];
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cyanMat = new THREE.MeshBasicMaterial({
      color: 0x3ef0ff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const goldMat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const addBolt = (start, end, segs, jitter, r, useGold = false) => {
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = new THREE.Vector3().lerpVectors(start, end, t);
        if (i > 0 && i < segs) {
          p.x += (Math.random() - 0.5) * jitter;
          p.y += (Math.random() - 0.5) * (jitter * 0.35);
          p.z += (Math.random() - 0.5) * jitter;
        }
        pts.push(p);
      }
      const path = new THREE.CurvePath();
      for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
      const cMesh = new THREE.Mesh(new THREE.TubeGeometry(path, segs * 2, r, 5, false), coreMat);
      const gMesh = new THREE.Mesh(new THREE.TubeGeometry(path, segs * 2, r * 3.0, 5, false), useGold ? goldMat : cyanMat);
      this.scene.add(cMesh, gMesh);
      meshes.push(cMesh, gMesh);
    };

    const skyStart = impactPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 68, (Math.random() - 0.5) * 6));
    addBolt(skyStart, impactPos, 12, 5.2, 0.2, true);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const dist = 10 + Math.random() * 10;
      const ex = impactPos.x + Math.cos(a) * dist;
      const ez = impactPos.z + Math.sin(a) * dist;
      const endPt = new THREE.Vector3(ex, this.getGroundY(ex, ez) + 0.5, ez);
      addBolt(impactPos.clone().add(new THREE.Vector3(0, 1.4, 0)), endPt, 7, 3.6, 0.1, i % 2 === 0);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 8), i % 2 === 0 ? goldMat : cyanMat);
      orb.position.copy(endPt);
      this.scene.add(orb);
      meshes.push(orb);
    }

    const light = new THREE.PointLight(0x88f4ff, 180, 90, 1.4);
    light.position.copy(impactPos).add(new THREE.Vector3(0, 5, 0));
    this.scene.add(light);
    meshes.push(light);
    this.bolts.push({ meshes, light, age: 0, maxAge: 0.55, flicker: true });

    this.spawnSparks(impactPos, 30, 22, 0x7df3ff);
    this.spawnSparks(impactPos, 20, 18, 0xffe066);
    this.spawnSmokePlume(impactPos, 6, 3.2, 3.0, 0x383e48);
  }

  // Grand Heavens Opening & Deity Ascension VFX (สวรรค์แหวกเปิด แสงทองสาดลงมา!)
  spawnHeavensOpeningVFX(centerPos) {
    const group = new THREE.Group();
    group.position.set(centerPos.x, 0, centerPos.z);
    this.scene.add(group);

    // 16 huge storm cloud chunks parting violently outward at y = 82m
    const clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const cl = new THREE.Mesh(new THREE.DodecahedronGeometry(14 + (i % 3) * 4, 1), cloudMat.clone());
      cl.scale.set(1.6, 0.52, 1.35);
      cl.position.set(Math.cos(a) * 10, 82 + (i % 2) * 4, Math.sin(a) * 10);
      group.add(cl);
      clouds.push({ mesh: cl, angle: a });
    }

    // 5 colossal golden God-Ray light cones beaming down from parted clouds!
    const rays = [];
    const rayConfigs = [
      { ox: 0, oz: 0, topR: 5.5, botR: 28, op: 0.34 },
      { ox: -16, oz: -10, topR: 3.2, botR: 16, op: 0.22 },
      { ox: 16, oz: -10, topR: 3.2, botR: 16, op: 0.22 },
      { ox: -14, oz: 12, topR: 3.2, botR: 16, op: 0.22 },
      { ox: 14, oz: 12, topR: 3.2, botR: 16, op: 0.22 },
    ];
    rayConfigs.forEach((rc) => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffe88a,
        transparent: true,
        opacity: rc.op,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(rc.topR, rc.botR, 150, 14, 1, true), mat);
      ray.position.set(rc.ox, 55, rc.oz);
      group.add(ray);
      rays.push({ mesh: ray, mat, baseOp: rc.op });
    });

    // Rotating celestial golden mandala ring overhead at y = 95m
    const mandalaMat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mandala = new THREE.Mesh(new THREE.TorusGeometry(26, 1.4, 8, 36), mandalaMat);
    mandala.rotation.x = Math.PI / 2;
    mandala.position.y = 95;
    group.add(mandala);

    this.spawnSparks(new THREE.Vector3(centerPos.x, 22, centerPos.z), 55, 34, 0xffe87a);
    this.heavensFX.push({ group, clouds, rays, mandala, mandalaMat, age: 0, maxAge: 8.5, sparkTimer: 0 });
  }

  // Flying Spinning Surya Chakra (continuous chain explosions along path -> final nuke!)
  spawnFlyingSuryaChakra(origin, dir, speed, maxDist, getGroundYFn, onPathExplode, onFinalNuke) {
    const chakra = createSuryaChakraModel(2.1, this.extTextures);
    chakra.group.position.copy(origin);
    chakra.group.rotation.x = Math.PI / 2;
    this.scene.add(chakra.group);

    this.suryaChakras.push({
      chakra,
      pos: origin.clone(),
      dir: dir.clone().normalize(),
      speed,
      distTraveled: 0,
      lastBlastDist: 0,
      maxDist,
      getGroundYFn,
      onPathExplode,
      onFinalNuke,
    });
  }

  update(dt) {
    this.elapsed += dt;

    // Update flying Surya Chakras
    for (let i = this.suryaChakras.length - 1; i >= 0; i--) {
      const sc = this.suryaChakras[i];
      const step = sc.speed * dt;
      sc.pos.addScaledVector(sc.dir, step);
      sc.distTraveled += step;
      sc.chakra.group.position.copy(sc.pos);
      sc.chakra.update(dt, 26);

      if (sc.distTraveled - sc.lastBlastDist >= 10) {
        sc.lastBlastDist = sc.distTraveled;
        const gy = sc.getGroundYFn ? sc.getGroundYFn(sc.pos.x, sc.pos.z) : this.getGroundY(sc.pos.x, sc.pos.z);
        const blastPt = new THREE.Vector3(sc.pos.x, Math.max(gy, sc.pos.y - 1.5), sc.pos.z);
        if (sc.onPathExplode) sc.onPathExplode(blastPt);
      }

      const groundY = sc.getGroundYFn ? sc.getGroundYFn(sc.pos.x, sc.pos.z) : this.getGroundY(sc.pos.x, sc.pos.z);
      if (sc.distTraveled >= sc.maxDist || sc.pos.y <= groundY + 1.2) {
        const finalPt = new THREE.Vector3(sc.pos.x, Math.max(groundY, sc.pos.y), sc.pos.z);
        const nukeCb = sc.onFinalNuke;
        sc.chakra.group.traverse((c) => { if (c.geometry) c.geometry.dispose(); });
        this.scene.remove(sc.chakra.group);
        this.suryaChakras.splice(i, 1);
        this.spawnNuclearExplosion(finalPt);
        if (nukeCb) nukeCb(finalPt);
      }
    }

    // Update Nuclear Mushroom-Cloud Detonations
    for (let i = this.nukes.length - 1; i >= 0; i--) {
      const nk = this.nukes[i];
      nk.age += dt;
      const t = Math.min(1, nk.age / nk.maxAge);

      const sphereScale = 2 + Math.pow(t, 0.45) * 76;
      nk.shockSphere.scale.setScalar(sphereScale);
      nk.sphereMat.opacity = Math.max(0, 0.96 * (1 - t * 1.35));

      const ringScale = 4 + Math.pow(t, 0.55) * 81;
      nk.shockRing.scale.setScalar(ringScale);
      nk.ringMat.opacity = Math.max(0, 0.9 * (1 - t * 1.15));

      const cloudH = 4 + Math.pow(t, 0.65) * 58;
      nk.stem.scale.set(1 + t * 0.6, cloudH, 1 + t * 0.6);
      nk.stem.position.y = cloudH * 0.5;
      nk.cap.position.y = cloudH;
      nk.cap.scale.set(1.55 + t * 1.2, 0.68 + t * 0.45, 1.55 + t * 1.2);

      const fade = t > 0.6 ? Math.max(0, 1 - (t - 0.6) / 0.4) : 1;
      nk.stemMat.opacity = 0.88 * fade;
      nk.capMat.opacity = 0.92 * fade;

      if (t >= 1) {
        nk.group.traverse((c) => { if (c.geometry) c.geometry.dispose(); });
        this.scene.remove(nk.group);
        this.nukes.splice(i, 1);
      }
    }

    // Update Heavens Opening & Deity Ascension VFX
    for (let i = this.heavensFX.length - 1; i >= 0; i--) {
      const h = this.heavensFX[i];
      h.age += dt;
      const t = Math.min(1, h.age / h.maxAge);
      const partR = 10 + Math.pow(t, 0.55) * 105;
      const fade = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1;

      h.clouds.forEach((c) => {
        c.mesh.position.x = Math.cos(c.angle) * partR;
        c.mesh.position.z = Math.sin(c.angle) * partR;
        c.mesh.material.opacity = 0.78 * fade;
      });
      h.rays.forEach((r, idx) => {
        r.mat.opacity = r.baseOp * (0.85 + Math.sin(this.elapsed * 5 + idx) * 0.15) * fade;
      });
      h.mandala.rotation.z += dt * 0.9;
      h.mandala.scale.setScalar(0.85 + t * 0.65);
      h.mandalaMat.opacity = 0.9 * fade;

      h.sparkTimer += dt;
      if (h.sparkTimer >= 0.25 && t < 0.85) {
        h.sparkTimer = 0;
        const sx = h.group.position.x + (Math.random() - 0.5) * 32;
        const sz = h.group.position.z + (Math.random() - 0.5) * 32;
        this.spawnSparks(new THREE.Vector3(sx, 12 + Math.random() * 50, sz), 6, 8, 0xffe87a);
      }

      if (t >= 1) {
        h.group.traverse((c) => { if (c.geometry) c.geometry.dispose(); });
        this.scene.remove(h.group);
        this.heavensFX.splice(i, 1);
      }
    }

    // Update active colossal Mega-Beams
    for (let i = this.megaBeams.length - 1; i >= 0; i--) {
      const mb = this.megaBeams[i];
      mb.age += dt;
      mb.beam.update(dt);
      const t = mb.age / mb.maxAge;
      if (t > 0.7) {
        const s = Math.max(0.05, 1 - (t - 0.7) / 0.3);
        mb.beam.group.scale.set(s, 1, s);
      }
      if (mb.age >= mb.maxAge) {
        mb.beam.group.traverse((c) => {
          if (c.geometry) c.geometry.dispose();
        });
        this.scene.remove(mb.beam.group);
        this.megaBeams.splice(i, 1);
      }
    }

    // Update falling textured Meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      const step = m.speed * dt;
      m.pos.addScaledVector(m.dir, step);
      m.meteor.group.position.copy(m.pos);
      m.meteor.rockMesh.rotation.x += dt * 1.9;
      m.meteor.rockMesh.rotation.z += dt * 1.4;
      for (let f = 0; f < m.meteor.flameMats.length; f++) {
        if (m.meteor.flameMats[f].map) m.meteor.flameMats[f].map.offset.y -= dt * 3.8;
      }

      m.trailTimer += dt;
      if (m.trailTimer >= 0.06) {
        m.trailTimer = 0;
        const trailScale = Math.max(1.4, m.radius * 0.9);
        this.spawnSmokePlume(m.pos, 1, trailScale, 2.5, 0x3a322c);
        if (m.radius >= 8) {
          this.spawnSparks(m.pos, 5, 14, 0xff9922);
        }
      }

      if (m.pos.y <= m.targetPos.y + 0.5 || m.pos.distanceTo(m.targetPos) <= step * 1.2) {
        const impactPt = m.targetPos.clone();
        const cb = m.onImpact;
        m.meteor.group.traverse((c) => { if (c.geometry) c.geometry.dispose(); });
        this.scene.remove(m.meteor.group);
        this.meteors.splice(i, 1);
        if (cb) cb(impactPt);
      }
    }

    // Update persistent 3D volumetric fire patches
    for (let i = this.firePatches.length - 1; i >= 0; i--) {
      const fp = this.firePatches[i];
      fp.age += dt;
      fp.model.update(dt, this.elapsed);
      if (fp.age > fp.maxAge - 1.2) {
        const fade = Math.max(0.05, (fp.maxAge - fp.age) / 1.2);
        fp.model.group.scale.setScalar(fade);
      }
      if (fp.age >= fp.maxAge) {
        fp.model.group.traverse((c) => { if (c.geometry) c.geometry.dispose(); });
        this.scene.remove(fp.model.group);
        this.firePatches.splice(i, 1);
      }
    }

    // Emit flickering fire along diagonal sword wounds!
    for (let i = this.fireWounds.length - 1; i >= 0; i--) {
      const fw = this.fireWounds[i];
      fw.age += dt;
      fw.emitTimer += dt;
      if (fw.fireCluster) fw.fireCluster.update(dt, this.elapsed);
      if (fw.emitTimer >= 0.08) {
        fw.emitTimer = 0;
        const wp = new THREE.Vector3();
        fw.group.getWorldPosition(wp);
        const mat = new THREE.SpriteMaterial({ map: this.fireTex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
        const sp = new THREE.Sprite(mat);
        sp.position.copy(wp).add(new THREE.Vector3((Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.2));
        sp.scale.set(0.45, 0.45, 1);
        this.scene.add(sp);
        this.sprites.push({
          mesh: sp,
          vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.4 + Math.random() * 1.2, (Math.random() - 0.5) * 0.6),
          grow: -0.3,
          age: 0,
          maxAge: 0.42,
          gravity: -0.5,
        });
      }
      if (fw.age >= fw.maxAge) {
        fw.parent.remove(fw.group);
        this.fireWounds.splice(i, 1);
      }
    }

    // Expand blood pools smoothly
    for (let i = 0; i < this.bloodPools.length; i++) {
      const bp = this.bloodPools[i];
      if (bp.age < 1.2) {
        bp.age += dt;
        const s = 1 + Math.min(1, bp.age / 1.2) * bp.targetScale;
        bp.mesh.scale.set(s, s, 1);
      }
    }

    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const s = this.sprites[i];
      s.age += dt;
      const t = s.age / s.maxAge;
      s.vel.y -= s.gravity * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      const ns = Math.max(0.05, s.mesh.scale.x + s.grow * dt);
      s.mesh.scale.set(ns, ns, 1);
      s.mesh.material.opacity = Math.max(0, (1 - t) * 0.85);
      if (t >= 1) {
        this.scene.remove(s.mesh);
        s.mesh.material.dispose();
        this.sprites.splice(i, 1);
      }
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.age += dt;
      const t = b.age / b.maxAge;
      if (b.flicker) {
        const vis = Math.random() > 0.22;
        b.meshes.forEach((m) => { if (!m.isLight) m.visible = vis; });
      }
      if (b.light) b.light.intensity = Math.max(0, b.light.intensity * (1 - dt * 5));
      if (t >= 1) {
        b.meshes.forEach((m) => {
          this.scene.remove(m);
          if (m.geometry) m.geometry.dispose();
        });
        this.bolts.splice(i, 1);
      }
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.age += dt;
      tr.line.material.opacity = Math.max(0, 1 - tr.age / tr.maxAge);
      if (tr.age >= tr.maxAge) {
        this.scene.remove(tr.line);
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      d.vel.y -= 24 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += d.rotVel.x * dt;
      d.mesh.rotation.y += d.rotVel.y * dt;
      const fy = this.getGroundY(d.mesh.position.x, d.mesh.position.z) + 0.15;
      if (d.mesh.position.y < fy) {
        d.mesh.position.y = fy;
        d.vel.y *= -0.28;
        d.vel.x *= 0.65;
        d.vel.z *= 0.65;
      }
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        this.debris.splice(i, 1);
      }
    }

    // Physics tumbling building rubble -> settles into persistent ruins!
    for (let i = this.rubbleChunks.length - 1; i >= 0; i--) {
      const r = this.rubbleChunks[i];
      r.vel.y -= 26 * dt;
      r.mesh.position.addScaledVector(r.vel, dt);
      r.mesh.rotation.x += r.rotVel.x * dt;
      r.mesh.rotation.y += r.rotVel.y * dt;
      r.mesh.rotation.z += r.rotVel.z * dt;
      const fy = this.getGroundY(r.mesh.position.x, r.mesh.position.z) + r.halfH;
      if (r.mesh.position.y < fy) {
        r.mesh.position.y = fy;
        r.vel.y *= -0.28;
        r.vel.x *= 0.62;
        r.vel.z *= 0.62;
        r.rotVel.multiplyScalar(0.55);
        r.bounces++;
        if (r.bounces >= 3 || r.vel.lengthSq() < 0.8) {
          this.settledRuins.push(r.mesh);
          this.rubbleChunks.splice(i, 1);
          // Cap persistent ruins at 220 pieces (FIFO) to keep FPS smooth!
          while (this.settledRuins.length > 220) {
            const old = this.settledRuins.shift();
            this.scene.remove(old);
            old.geometry?.dispose();
          }
        }
      }
    }

    // Expanding ground-hugging dust shockwave rings
    for (let i = this.dustRings.length - 1; i >= 0; i--) {
      const dr = this.dustRings[i];
      dr.age += dt;
      const t = dr.age / dr.maxAge;
      const s = 1 + t * dr.maxScale;
      dr.mesh.scale.set(s, s, 1);
      dr.mesh.material.opacity = Math.max(0, (1 - t) * 0.62);
      if (t >= 1) {
        this.scene.remove(dr.mesh);
        dr.mesh.geometry?.dispose();
        dr.mesh.material?.dispose();
        this.dustRings.splice(i, 1);
      }
    }
  }
}
