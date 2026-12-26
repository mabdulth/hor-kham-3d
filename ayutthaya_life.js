import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// ============================================================================
// LIVING AYUTTHAYA COMMUNITY (วิถีชีวิตชาวบ้านรอบเกาะเมือง — REAL 3D MODELS!):
// - ZERO sculpted cylinder/sphere humans: every Monk, Farmer, Doctor, Vendor,
//   Shopper & Paddler uses real rigged human_male.glb / human_female.glb!
// - Real CC0 rowboat.glb wooden rowing boats on the Ayutthaya moat
// - Real CC0 market_stand.glb stalls + Poly Haven bananas, lychee, vase, barrel
// - Real Poly Haven grass_medium_01 (golden rice crop) & fern_02 foliage
// - Ayutthaya Temple Complex, Golden Chedi & Brass Statue
// ============================================================================
export function buildAyutthayaLivingWorld(scene, mats, externalAssets, getTerrainHeight, ayutthaya) {
  const extModels = externalAssets?.models || {};
  const humanMaleScene = externalAssets?.humanMaleGLTF?.scene || externalAssets?.soldierGLTF?.scene || null;
  const humanFemaleScene = externalAssets?.humanFemaleGLTF?.scene || null;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.86 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x8f6b36, roughness: 0.92 });
  const goldMat = mats.gold || new THREE.MeshStandardMaterial({ color: 0xe5b842, metalness: 0.85, roughness: 0.25 });
  const redRoofMat = mats.roof || new THREE.MeshStandardMaterial({ color: 0x8b1e16, roughness: 0.65 });
  const whiteMat = mats.whiteWall || new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.82 });
  const greenHerbMat = new THREE.MeshStandardMaterial({ color: 0x2d8a5e, roughness: 0.6 });

  const animatedBoats = [];
  const animatedMonks = [];
  const animatedFarmers = [];
  const animatedDoctors = [];
  const animatedMixers = [];

  // Grouped Zone Culling Containers (drastically cuts distant draw calls!)
  const marketGroup = new THREE.Group();
  const paddyGroup = new THREE.Group();
  const templeGroup = new THREE.Group();
  const clinicGroup = new THREE.Group();
  const boatsGroup = new THREE.Group();
  scene.add(marketGroup, paddyGroup, templeGroup, clinicGroup, boatsGroup);
  let zoneEnabled = true;

  // Real Human Character Builder (hides Western fedora, preserves natural skin/eyes!)
  function makeRealHuman({ robeColor = 0x4b6e8c, female = false, ngob = false, scale = 1.0 } = {}) {
    const g = new THREE.Group();
    const tint = new THREE.Color(robeColor);

    if (female && humanFemaleScene) {
      const m = SkeletonUtils.clone(humanFemaleScene);
      m.scale.setScalar(0.115);
      const box = new THREE.Box3().setFromObject(m);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      const s = sz.y > 0.01 ? (1.68 * scale / sz.y) * 0.115 : 0.008;
      m.scale.setScalar(s);
      const nb = new THREE.Box3().setFromObject(m);
      if (Math.abs(nb.min.y) < 0.8) m.position.y -= nb.min.y;
      m.traverse((c) => {
        if (c.isMesh && c.material) {
          c.castShadow = false;
          c.material = c.material.clone();
          if (/^(T-shirt|short|belt)$/i.test(c.material.name || '')) {
            c.material.color.lerp(tint, 0.72);
          }
        }
      });
      // Add Thai silk skirt & sabai on real female rig
      let fHips = null, fSpine2 = null;
      m.traverse((n) => {
        if (!n.isBone) return;
        if (n.name.includes('Hips') && !fHips) fHips = n;
        else if (n.name.includes('Spine2') && !fSpine2) fSpine2 = n;
      });
      const silkMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.5, side: THREE.DoubleSide });
      const brocadeMat = new THREE.MeshStandardMaterial({ color: 0xe5b842, roughness: 0.28, metalness: 0.8 });
      if (fHips) {
        const skirt = new THREE.Mesh(new THREE.CylinderGeometry(168, 224, 850, 12), silkMat);
        skirt.position.set(0, -420, 0);
        fHips.add(skirt);
        const hem = new THREE.Mesh(new THREE.CylinderGeometry(218, 228, 80, 12), brocadeMat);
        hem.position.set(0, -812, 0);
        fHips.add(hem);
      }
      if (fSpine2) {
        const sabai = new THREE.Mesh(new THREE.BoxGeometry(350, 122, 250), silkMat);
        sabai.position.set(0, 56, 0);
        sabai.rotation.z = 0.46;
        fSpine2.add(sabai);
      }
      if (externalAssets?.humanFemaleGLTF?.animations?.length) {
        const idle = externalAssets.humanFemaleGLTF.animations.find((a) => /idle/i.test(a.name));
        if (idle) {
          const tracks = idle.tracks.filter((tr) => !/Hips\.position$/i.test(tr.name));
          const mx = new THREE.AnimationMixer(m);
          mx.clipAction(new THREE.AnimationClip(idle.name, idle.duration, tracks)).play();
          mx.update(0.01);
          animatedMixers.push(mx);
        }
      }
      g.add(m);
      return g;
    }

    if (humanMaleScene) {
      const m = SkeletonUtils.clone(humanMaleScene);
      m.scale.setScalar(1.02 * scale);
      m.traverse((c) => {
        if (c.isMesh && c.material) {
          c.castShadow = false;
          const mName = c.material.name || '';
          if (/Headwear/i.test(mName)) { c.visible = false; return; }
          c.material = c.material.clone();
          if (/Outfit|Footwear|Body/i.test(mName)) c.material.color.lerp(tint, 0.72);
        }
      });
      if (ngob) {
        let headBone = null;
        m.traverse((n) => { if (n.isBone && n.name === 'Head' && !headBone) headBone = n; });
        if (headBone) {
          const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0xd4b26a, roughness: 0.88 }));
          hat.position.set(0, 0.22, 0);
          headBone.add(hat);
        }
      }
      g.add(m);
      return g;
    }
    return g;
  }

  // --------------------------------------------------------------------------
  // 1. RIVERSIDE MARKET & FOOD STALLS (ตลาดริมน้ำ — real market_stand.glb + Poly Haven fruits!)
  // --------------------------------------------------------------------------
  const marketCenter = new THREE.Vector3(-39, 0.8, 30);
  const vendorColors = [0xc93b2b, 0x2563a8, 0xd4921e, 0x2e7d47, 0x8f2d74, 0xc2591a];
  const stallCoords = [
    [-49, 24], [-40, 24], [-31, 24],
    [-49, 34], [-40, 34], [-31, 34],
  ];
  stallCoords.forEach(([sx, sz], i) => {
    const sy = getTerrainHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);

    if (extModels.marketStand) {
      const stand = extModels.marketStand.clone(true);
      stand.scale.setScalar(1.35);
      sg.add(stand);
    } else {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 1.0), woodMat);
      counter.position.set(0, 0.425, 0.35);
      sg.add(counter);
    }

    // Real Poly Haven photoscanned fruits, vases & barrels!
    if (extModels.bananas) {
      const b = extModels.bananas.clone(true);
      b.position.set(-0.65, 1.08, 0.4);
      sg.add(b);
    }
    if (extModels.lychee) {
      const l = extModels.lychee.clone(true);
      l.position.set(0.55, 1.08, 0.4);
      sg.add(l);
    }
    if (extModels.vase && i % 2 === 0) {
      const v = extModels.vase.clone(true);
      v.scale.setScalar(0.8);
      v.position.set(1.85, 0, 0.3);
      sg.add(v);
    }
    if (extModels.barrel && i % 2 === 1) {
      const br = extModels.barrel.clone(true);
      br.position.set(-1.95, 0, 0.2);
      sg.add(br);
    }

    // Real human Vendor & Shopper/Diner
    const vendor = makeRealHuman({ robeColor: vendorColors[i % vendorColors.length], female: i % 2 === 0, ngob: i % 2 === 1 });
    vendor.position.set(0, 0, -1.05);
    sg.add(vendor);
    if (i % 2 === 0) {
      const diner = makeRealHuman({ robeColor: 0x3b5f80, female: i === 2 });
      diner.position.set(0.25, 0, 1.9);
      diner.rotation.y = Math.PI;
      sg.add(diner);
    }
    marketGroup.add(sg);
  });

  // --------------------------------------------------------------------------
  // 2. GOLDEN RICE PADDIES & FRUIT ORCHARDS (real Poly Haven grass_medium_01 & fern_02!)
  // --------------------------------------------------------------------------
  const paddyWaterMat = new THREE.MeshStandardMaterial({ color: 0x2f6b5c, roughness: 0.24, metalness: 0.32 });
  const mudBankMat = new THREE.MeshStandardMaterial({ color: 0x5c462c, roughness: 0.95 });
  const paddyCoords = [[-72, 6], [-86, 6], [-72, 22], [-86, 22]];
  paddyCoords.forEach(([px, pz], pIdx) => {
    const py = getTerrainHeight(px, pz);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 13.5), paddyWaterMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(px, py + 0.08, pz);
    paddyGroup.add(pool);
    const bank = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.28, 0.5), mudBankMat);
    bank.position.set(px, py + 0.14, pz + 6.8);
    paddyGroup.add(bank);

    // Real photoscanned golden rice crop clumps (reduced 16 → 6 scaled 1.65 to cut draw calls!)
    if (extModels.riceCrop) {
      for (let i = 0; i < 6; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const rx = px + (col - 1) * 3.4;
        const rz = pz + (row - 0.5) * 5.2;
        const clump = extModels.riceCrop.clone(true);
        clump.position.set(rx, py + 0.05, rz);
        clump.rotation.y = (i * 1.3) + pIdx;
        clump.scale.setScalar(1.65 + (i % 2) * 0.18);
        paddyGroup.add(clump);
      }
    }
    if (extModels.fern) {
      const fn = extModels.fern.clone(true);
      fn.position.set(px + 5.6, py + 0.05, pz + 5.8);
      fn.scale.setScalar(1.1);
      paddyGroup.add(fn);
    }

    // Real human Farmer with straw Ngob hat!
    const farmer = makeRealHuman({ robeColor: 0x2a5878, ngob: true });
    farmer.position.set(px + (pIdx % 2 === 0 ? -2.2 : 2.2), py + 0.08, pz);
    paddyGroup.add(farmer);
    animatedFarmers.push({ mesh: farmer, phase: pIdx * 1.2, baseY: py + 0.08 });
  });

  // Orchard with real fern undergrowth & banana bunches!
  for (let i = 0; i < 6; i++) {
    const tx = -90 + (i % 3) * 11;
    const tz = -15 + Math.floor(i / 3) * 9.5;
    const ty = getTerrainHeight(tx, tz);
    if (extModels.fern) {
      const fn = extModels.fern.clone(true);
      fn.position.set(tx, ty, tz);
      fn.scale.setScalar(1.55);
      paddyGroup.add(fn);
    }
    if (extModels.bananas) {
      const bn = extModels.bananas.clone(true);
      bn.position.set(tx + 0.8, ty + 0.2, tz + 0.6);
      paddyGroup.add(bn);
    }
  }

  // --------------------------------------------------------------------------
  // 3. AYUTTHAYA TEMPLE COMPLEX & REAL HUMAN MONKS (วัดพระเจดีย์ทอง & พระสงฆ์ x=74, z=-18)
  // --------------------------------------------------------------------------
  const templeCenter = new THREE.Vector3(74, 0.8, -18);
  {
    const ty = getTerrainHeight(74, -18);
    const tg = new THREE.Group();
    tg.position.set(74, ty, -18);

    const cBase = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.2, 9.0), whiteMat);
    cBase.position.set(-8, 1.1, -6);
    tg.add(cBase);
    const cBell = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.6, 5.2, 16), goldMat);
    cBell.position.set(-8, 4.8, -6);
    tg.add(cBell);
    const cSpire = new THREE.Mesh(new THREE.ConeGeometry(1.3, 8.2, 14), goldMat);
    cSpire.position.set(-8, 11.4, -6);
    tg.add(cSpire);

    const uFloor = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.8, 15.0), whiteMat);
    uFloor.position.set(5, 0.4, 0);
    tg.add(uFloor);
    [[-4.2, -5.5], [4.2, -5.5], [-4.2, 0], [4.2, 0], [-4.2, 5.5], [4.2, 5.5]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.4, 10), whiteMat);
      col.position.set(5 + px, 3.5, pz);
      tg.add(col);
    });
    const r1 = new THREE.Mesh(new THREE.ConeGeometry(9.2, 4.2, 4), redRoofMat);
    r1.rotation.y = Math.PI / 4; r1.scale.set(1.0, 1.0, 1.35); r1.position.set(5, 8.2, 0);
    tg.add(r1);
    const r2 = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3.2, 4), goldMat);
    r2.rotation.y = Math.PI / 4; r2.scale.set(1.0, 1.0, 1.3); r2.position.set(5, 10.6, 0);
    tg.add(r2);

    const shrinePed = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 2.2), goldMat);
    shrinePed.position.set(5, 1.5, -4.5);
    tg.add(shrinePed);
    if (extModels.brassDeity) {
      const bStat = extModels.brassDeity.clone(true);
      bStat.scale.setScalar(0.75);
      bStat.position.set(5, 2.2, -4.5);
      tg.add(bStat);
    }
    templeGroup.add(tg);

    // 4 Real Human Saffron-Robed Monks (พระสงฆ์)
    [[-3, 3], [1, 3], [-10, 6], [10, 8]].forEach(([ox, oz], idx) => {
      const monk = makeRealHuman({ robeColor: 0xe67e22 });
      const mx = 74 + ox, mz = -18 + oz;
      const my = getTerrainHeight(mx, mz);
      monk.position.set(mx, my, mz);
      templeGroup.add(monk);
      animatedMonks.push({ mesh: monk, cx: mx, cz: mz, baseY: my, phase: idx * 1.6, strolls: idx >= 2 });
    });
  }

  // --------------------------------------------------------------------------
  // 4. RIVERSIDE VILLAGE CLINIC & REAL HUMAN DOCTORS (x=38, z=28)
  // --------------------------------------------------------------------------
  {
    const cx = 38, cz = 28;
    const cy = getTerrainHeight(cx, cz);
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 8), woodMat);
    deck.position.y = 0.25;
    cg.add(deck);
    [[-4.4, -3.4], [4.4, -3.4], [-4.4, 3.4], [4.4, 3.4]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 6), woodMat);
      p.position.set(px, 2.0, pz);
      cg.add(p);
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.8, 4), thatchMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.0;
    cg.add(roof);
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 0.15), new THREE.MeshBasicMaterial({ color: 0x38d984 }));
    cross1.position.set(0, 3.3, 3.8);
    cg.add(cross1);
    const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 0.15), new THREE.MeshBasicMaterial({ color: 0x38d984 }));
    cross2.position.set(0, 3.3, 3.8);
    cg.add(cross2);
    [-2.4, 2.4].forEach((bx) => {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 2.4), new THREE.MeshStandardMaterial({ color: 0xf4eee0 }));
      bed.position.set(bx, 0.72, -0.5);
      cg.add(bed);
    });
    if (extModels.vase) {
      const v = extModels.vase.clone(true);
      v.position.set(0, 0.5, -2.2);
      cg.add(v);
    }
    clinicGroup.add(cg);

    // 2 Real Human Village Herbal Doctors (หมอพื้นบ้าน)
    [-1.6, 1.6].forEach((ox, idx) => {
      const doc = makeRealHuman({ robeColor: 0x268a5c, female: idx === 1 });
      doc.position.set(cx + ox, cy + 0.5, cz + 1.4);
      clinicGroup.add(doc);
      animatedDoctors.push({ mesh: doc, phase: idx * 2.1, baseY: cy + 0.5 });
    });
  }

  // --------------------------------------------------------------------------
  // 5. REAL CC0 WOODEN ROWBOATS (rowboat.glb + real human paddlers!)
  // --------------------------------------------------------------------------
  const waterY = ayutthaya?.waterLevel ?? -0.35;
  const boatRoutes = [
    { axis: 'x', fixed: 0, start: -46, end: -8, speed: 4.5, phase: 0 },
    { axis: 'x', fixed: 0, start: 8, end: 46, speed: 4.2, phase: 1.5 },
    { axis: 'x', fixed: -124, start: -44, end: 44, speed: 5.0, phase: 0.7 },
    { axis: 'z', fixed: -64, start: -115, end: -15, speed: 4.8, phase: 2.2 },
    { axis: 'z', fixed: 64, start: -115, end: -15, speed: 4.6, phase: 3.1 },
    { axis: 'x', fixed: 2, start: -38, end: 38, speed: 3.8, phase: 4.0 },
  ];
  boatRoutes.forEach((rt, idx) => {
    const bg = new THREE.Group();
    if (extModels.rowboat) {
      const rb = extModels.rowboat.clone(true);
      rb.scale.setScalar(1.35);
      rb.position.y = 0.0;
      bg.add(rb);
    }
    const paddler = makeRealHuman({ robeColor: idx % 2 === 0 ? 0x2563a8 : 0x8f2d24, ngob: true, scale: 0.92 });
    paddler.position.set(0, -0.15, -0.25);
    bg.add(paddler);
    bg.position.y = waterY + 0.08;
    boatsGroup.add(bg);
    animatedBoats.push({ group: bg, route: rt, t: rt.phase });
  });

  const paddyCenter = new THREE.Vector3(-79, 0.8, 14);
  const clinicCenter = new THREE.Vector3(38, 0.8, 28);
  const boatsCenter = new THREE.Vector3(0, waterY, -35);

  let voiceTimer = 0;
  return {
    marketCenter,
    templeCenter,
    setVisible(vis) {
      zoneEnabled = !!vis;
      marketGroup.visible = zoneEnabled;
      paddyGroup.visible = zoneEnabled;
      templeGroup.visible = zoneEnabled;
      clinicGroup.visible = zoneEnabled;
      boatsGroup.visible = zoneEnabled;
    },
    update(dt, playerPos, audio) {
      if (!zoneEnabled) return;
      voiceTimer = Math.max(0, voiceTimer - dt);

      if (playerPos) {
        const px = playerPos.x, pz = playerPos.z;
        marketGroup.visible = Math.hypot(px - marketCenter.x, pz - marketCenter.z) < 115;
        paddyGroup.visible = Math.hypot(px - paddyCenter.x, pz - paddyCenter.z) < 115;
        templeGroup.visible = Math.hypot(px - templeCenter.x, pz - templeCenter.z) < 120;
        clinicGroup.visible = Math.hypot(px - clinicCenter.x, pz - clinicCenter.z) < 110;
        boatsGroup.visible = Math.hypot(px - boatsCenter.x, pz - boatsCenter.z) < 125;
      }

      if (marketGroup.visible) {
        animatedMixers.forEach((mx) => mx.update(dt));
      }

      if (audio && playerPos && voiceTimer <= 0) {
        if (playerPos.distanceTo(marketCenter) < 16) {
          audio.playVoice?.('market_life', 45000);
          voiceTimer = 18;
        } else if (playerPos.distanceTo(templeCenter) < 18) {
          audio.playVoice?.('monk_chant', 45000);
          voiceTimer = 18;
        }
      }

      if (boatsGroup.visible) animatedBoats.forEach((b) => {
        b.t += dt * (b.route.speed / Math.max(10, Math.abs(b.route.end - b.route.start)));
        const ping = 0.5 + 0.5 * Math.sin(b.t * Math.PI * 2);
        const dir = Math.cos(b.t * Math.PI * 2) >= 0 ? 1 : -1;
        const posAlong = THREE.MathUtils.lerp(b.route.start, b.route.end, ping);
        if (b.route.axis === 'x') {
          b.group.position.x = posAlong;
          b.group.position.z = b.route.fixed;
          b.group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          b.group.position.x = b.route.fixed;
          b.group.position.z = posAlong;
          b.group.rotation.y = dir > 0 ? 0 : Math.PI;
        }
        b.group.position.y = waterY + 0.08 + Math.sin(b.t * 14) * 0.06;
      });

      if (paddyGroup.visible) animatedFarmers.forEach((f) => {
        f.phase += dt * 1.9;
        f.mesh.rotation.x = 0.14 + Math.sin(f.phase) * 0.08;
      });

      if (templeGroup.visible) animatedMonks.forEach((m) => {
        m.phase += dt * 0.85;
        if (m.strolls) {
          m.mesh.position.x = m.cx + Math.cos(m.phase) * 3.8;
          m.mesh.position.z = m.cz + Math.sin(m.phase) * 2.2;
          m.mesh.rotation.y = -m.phase;
        } else {
          m.mesh.position.y = m.baseY - 0.35;
        }
      });

      if (clinicGroup.visible) animatedDoctors.forEach((d) => {
        d.phase += dt * 1.4;
        d.mesh.rotation.y = Math.sin(d.phase) * 0.55;
      });
    },
  };
}
