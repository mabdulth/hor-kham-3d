import * as THREE from 'three';

// ============================================================================
// LIVING AYUTTHAYA COMMUNITY (วิถีชีวิตชาวบ้านรอบเกาะเมือง):
// - Riverside Market & Food Stalls (ตลาดริมน้ำ & ร้านอาหารโบราณ)
// - Golden Rice Paddies & Fruit Orchards (ไร่นา & สวนผลไม้ — InstancedMesh)
// - Animated Wooden Thai Rowing Sampans (เรือพายล่องแม่น้ำรอบคูเมือง)
// - Ayutthaya Temple Complex, Golden Chedi & Saffron Monks (วัดวาอาราม & พระสงฆ์)
// - Riverside Village Clinic & Herbal Doctors (โรงพยาบาลชาวบ้าน & หมอ)
// Designed with ultra-low draw calls so FPS stays smooth!
// ============================================================================
export function buildAyutthayaLivingWorld(scene, mats, externalAssets, getTerrainHeight, ayutthaya) {
  const extModels = externalAssets?.models || {};
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.86 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x8f6b36, roughness: 0.92 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a87c, roughness: 0.7 });
  const goldMat = mats.gold || new THREE.MeshStandardMaterial({ color: 0xe5b842, metalness: 0.85, roughness: 0.25 });
  const redRoofMat = mats.roof || new THREE.MeshStandardMaterial({ color: 0x8b1e16, roughness: 0.65 });
  const whiteMat = mats.whiteWall || new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.82 });
  const greenHerbMat = new THREE.MeshStandardMaterial({ color: 0x2d8a5e, roughness: 0.6 });

  const animatedBoats = [];
  const animatedMonks = [];
  const animatedFarmers = [];
  const animatedDoctors = [];

  function makeSimpleHuman(robeColor, hatColor = null) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 1.05, 7), new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.78 }));
    body.position.y = 0.72;
    g.add(body);
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.36, 6), new THREE.MeshStandardMaterial({ color: 0x3b2a1e }));
    legs.position.y = 0.18;
    g.add(legs);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), skinMat);
    head.position.y = 1.42;
    g.add(head);
    if (hatColor !== null) {
      const ngob = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.18, 8), new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.85 }));
      ngob.position.y = 1.62;
      g.add(ngob);
    }
    return g;
  }

  // --------------------------------------------------------------------------
  // 1. RIVERSIDE MARKET & FOOD STALLS (ตลาดริมน้ำ & ร้านอาหารโบราณ x=-52..-26, z=20..40)
  // --------------------------------------------------------------------------
  const marketCenter = new THREE.Vector3(-39, 0.8, 30);
  const awningColors = [0xc93b2b, 0x2563a8, 0xd4921e, 0x2e7d47, 0x8f2d74, 0xc2591a];
  const stallCoords = [
    [-49, 24], [-40, 24], [-31, 24],
    [-49, 34], [-40, 34], [-31, 34],
  ];
  stallCoords.forEach(([sx, sz], i) => {
    const sy = getTerrainHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    // 4 bamboo posts + awning + counter
    [[-1.6, -1.1], [1.6, -1.1], [-1.6, 1.1], [1.6, 1.1]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.5, 5), woodMat);
      post.position.set(px, 1.25, pz);
      sg.add(post);
    });
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.12, 2.8),
      new THREE.MeshStandardMaterial({ color: awningColors[i % awningColors.length], roughness: 0.85 })
    );
    awning.position.set(0, 2.55, 0);
    awning.rotation.x = 0.14;
    sg.add(awning);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 1.0), woodMat);
    counter.position.set(0, 0.425, 0.35);
    sg.add(counter);
    // Fruit baskets / food bowls / brass vase
    const basketCols = [0xf59e0b, 0x22c55e, 0xef4444, 0xeab308];
    [-0.95, 0, 0.95].forEach((bx, bi) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.24, 7), new THREE.MeshStandardMaterial({ color: 0x7c532c }));
      bowl.position.set(bx, 0.97, 0.35);
      sg.add(bowl);
      const goods = new THREE.Mesh(new THREE.SphereGeometry(0.19, 6, 6), new THREE.MeshStandardMaterial({ color: basketCols[(i + bi) % basketCols.length] }));
      goods.position.set(bx, 1.12, 0.35);
      sg.add(goods);
    });
    // Vendor behind counter
    const vendor = makeSimpleHuman(awningColors[(i + 2) % awningColors.length], 0xd9b977);
    vendor.position.set(0, 0, -0.55);
    sg.add(vendor);
    // Diner/shopper in front
    if (i % 2 === 0) {
      const diner = makeSimpleHuman(0x4b6e8c, null);
      diner.position.set(0.3, 0, 1.45);
      diner.rotation.y = Math.PI;
      sg.add(diner);
    }
    scene.add(sg);
  });

  // --------------------------------------------------------------------------
  // 2. GOLDEN RICE PADDIES & FRUIT ORCHARDS (ไร่นา & สวนผลไม้ x=-94..-60, z=-12..34)
  // --------------------------------------------------------------------------
  const paddyWaterMat = new THREE.MeshStandardMaterial({ color: 0x3b6e5c, roughness: 0.28, metalness: 0.25 });
  const mudBankMat = new THREE.MeshStandardMaterial({ color: 0x5c462c, roughness: 0.95 });
  const paddyCoords = [[-72, 6], [-86, 6], [-72, 22], [-86, 22]];
  paddyCoords.forEach(([px, pz]) => {
    const py = getTerrainHeight(px, pz);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 13.5), paddyWaterMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(px, py + 0.08, pz);
    scene.add(pool);
    const bank = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.28, 0.5), mudBankMat);
    bank.position.set(px, py + 0.14, pz + 6.8);
    scene.add(bank);
  });
  // Instanced golden-green rice stalks across all 4 paddies (1 single draw call!)
  const riceGeo = new THREE.ConeGeometry(0.16, 0.85, 4);
  riceGeo.translate(0, 0.42, 0);
  const riceMat = new THREE.MeshStandardMaterial({ color: 0xb7bd3d, roughness: 0.88 });
  const riceCount = 4 * 48;
  const riceMesh = new THREE.InstancedMesh(riceGeo, riceMat, riceCount);
  const dummy = new THREE.Object3D();
  let rIdx = 0;
  paddyCoords.forEach(([px, pz]) => {
    const py = getTerrainHeight(px, pz);
    for (let i = 0; i < 48; i++) {
      const rx = px + ((i % 8) - 3.5) * 1.25;
      const rz = pz + (Math.floor(i / 8) - 2.5) * 1.9;
      dummy.position.set(rx, py + 0.05, rz);
      dummy.scale.set(1, 0.8 + (i % 3) * 0.2, 1);
      dummy.rotation.y = i * 0.9;
      dummy.updateMatrix();
      riceMesh.setMatrixAt(rIdx++, dummy.matrix);
    }
    const farmer = makeSimpleHuman(0x2f5f7a, 0xd4b26a);
    farmer.position.set(px + (rIdx % 2 === 0 ? -2 : 2), py + 0.1, pz);
    scene.add(farmer);
    animatedFarmers.push({ mesh: farmer, phase: rIdx * 0.7, baseY: py + 0.1 });
  });
  scene.add(riceMesh);

  // Small Fruit Orchard (สวนผลไม้) behind paddies
  const orchardTreeMat = new THREE.MeshStandardMaterial({ color: 0x2f6b28, roughness: 0.85 });
  const mangoMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  for (let i = 0; i < 8; i++) {
    const tx = -90 + (i % 4) * 9.5;
    const tz = -16 + Math.floor(i / 4) * 10;
    const ty = getTerrainHeight(tx, tz);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.2, 6), woodMat);
    tr.position.set(tx, ty + 1.6, tz);
    scene.add(tr);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(2.1, 7, 6), orchardTreeMat);
    cr.position.set(tx, ty + 3.9, tz);
    scene.add(cr);
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 5), mangoMat);
    fruit.position.set(tx + 0.9, ty + 3.2, tz + 1.0);
    scene.add(fruit);
  }

  // --------------------------------------------------------------------------
  // 3. AYUTTHAYA TEMPLE COMPLEX & MONKS (วัดวาอาราม พระเจดีย์ทอง & พระสงฆ์ x=74, z=-18)
  // --------------------------------------------------------------------------
  const templeCenter = new THREE.Vector3(74, 0.8, -18);
  {
    const ty = getTerrainHeight(74, -18);
    const tg = new THREE.Group();
    tg.position.set(74, ty, -18);

    // Gleaming Golden Ayutthaya Chedi (พระเจดีย์ทรงลังกาสีทอง)
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.2, 9.0), whiteMat);
    cBase.position.set(-8, 1.1, -6);
    tg.add(cBase);
    const cBell = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.6, 5.2, 14), goldMat);
    cBell.position.set(-8, 4.8, -6);
    tg.add(cBell);
    const cSpire = new THREE.Mesh(new THREE.ConeGeometry(1.3, 8.2, 12), goldMat);
    cSpire.position.set(-8, 11.4, -6);
    tg.add(cSpire);

    // Ubosot Hall (พระอุโบสถ) with brass Buddha inside!
    const uFloor = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.8, 15.0), whiteMat);
    uFloor.position.set(5, 0.4, 0);
    tg.add(uFloor);
    [[-4.2, -5.5], [4.2, -5.5], [-4.2, 0], [4.2, 0], [-4.2, 5.5], [4.2, 5.5]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.4, 8), whiteMat);
      col.position.set(5 + px, 3.5, pz);
      tg.add(col);
    });
    const r1 = new THREE.Mesh(new THREE.ConeGeometry(9.2, 4.2, 4), redRoofMat);
    r1.rotation.y = Math.PI / 4;
    r1.scale.set(1.0, 1.0, 1.35);
    r1.position.set(5, 8.2, 0);
    tg.add(r1);
    const r2 = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3.2, 4), goldMat);
    r2.rotation.y = Math.PI / 4;
    r2.scale.set(1.0, 1.0, 1.3);
    r2.position.set(5, 10.6, 0);
    tg.add(r2);

    // Temple Statue (reuses real brass deity if loaded!)
    const shrinePed = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 2.2), goldMat);
    shrinePed.position.set(5, 1.5, -4.5);
    tg.add(shrinePed);
    if (extModels.brassDeity) {
      const bStat = extModels.brassDeity.clone(true);
      bStat.scale.setScalar(0.75);
      bStat.position.set(5, 2.2, -4.5);
      tg.add(bStat);
    } else {
      const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), goldMat);
      bHead.position.set(5, 3.2, -4.5);
      tg.add(bHead);
    }
    scene.add(tg);

    // 4 Saffron-Robed Monks (พระสงฆ์) — 2 meditating, 2 strolling peacefully!
    [[-3, 3], [1, 3], [-10, 6], [10, 8]].forEach(([ox, oz], idx) => {
      const monk = makeSimpleHuman(0xe67e22, null);
      const mx = 74 + ox, mz = -18 + oz;
      const my = getTerrainHeight(mx, mz);
      monk.position.set(mx, my, mz);
      scene.add(monk);
      animatedMonks.push({
        mesh: monk,
        cx: mx,
        cz: mz,
        baseY: my,
        phase: idx * 1.6,
        strolls: idx >= 2,
      });
    });
  }

  // --------------------------------------------------------------------------
  // 4. RIVERSIDE VILLAGE CLINIC & DOCTORS (โรงพยาบาลชาวบ้าน & หมอ x=38, z=28)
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
    // 2 wooden treatment beds + herb pots
    [-2.4, 2.4].forEach((bx) => {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 2.4), new THREE.MeshStandardMaterial({ color: 0xf4eee0 }));
      bed.position.set(bx, 0.72, -0.5);
      cg.add(bed);
    });
    const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.45, 8), greenHerbMat);
    mortar.position.set(0, 0.72, -2.2);
    cg.add(mortar);
    scene.add(cg);

    // 2 Village Herbal Doctors (หมอพื้นบ้าน)
    [-1.4, 1.4].forEach((ox, idx) => {
      const doc = makeSimpleHuman(0x2d8a5e, null);
      doc.position.set(cx + ox, cy + 0.5, cz + 1.2);
      scene.add(doc);
      animatedDoctors.push({ mesh: doc, phase: idx * 2.1, baseY: cy + 0.5 });
    });
  }

  // --------------------------------------------------------------------------
  // 5. ANIMATED WOODEN THAI ROWING SAMPANS (เรือพายล่องแม่น้ำรอบคูเมือง)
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
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 4.6), woodMat);
    hull.position.y = 0.22;
    bg.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.3, 4), woodMat);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(0, 0.35, 2.8);
    bg.add(bow);
    const paddler = makeSimpleHuman(idx % 2 === 0 ? 0x2563a8 : 0x8f2d24, 0xd4b26a);
    paddler.scale.setScalar(0.88);
    paddler.position.set(0, 0.2, -0.4);
    bg.add(paddler);
    const oar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.4), woodMat);
    oar.position.set(0.75, 0.65, -0.2);
    bg.add(oar);
    bg.position.y = waterY + 0.05;
    scene.add(bg);
    animatedBoats.push({ group: bg, oar, route: rt, t: rt.phase });
  });

  let voiceTimer = 0;
  return {
    marketCenter,
    templeCenter,
    update(dt, playerPos, audio) {
      voiceTimer = Math.max(0, voiceTimer - dt);

      // Gentle ambient life voice lines when player visits Market or Temple
      if (audio && playerPos && voiceTimer <= 0) {
        if (playerPos.distanceTo(marketCenter) < 16) {
          audio.playVoice?.('market_life', 45000);
          voiceTimer = 18;
        } else if (playerPos.distanceTo(templeCenter) < 18) {
          audio.playVoice?.('monk_chant', 45000);
          voiceTimer = 18;
        }
      }

      animatedBoats.forEach((b) => {
        b.t += dt * (b.route.speed / Math.max(10, Math.abs(b.route.end - b.route.start)));
        const ping = 0.5 + 0.5 * Math.sin(b.t * Math.PI * 2);
        const dir = Math.cos(b.t * Math.PI * 2) >= 0 ? 1 : -1;
        const posAlong = THREE.MathUtils.lerp(b.route.start, b.route.end, ping);
        if (b.route.axis === 'x') {
          b.group.position.x = posAlong;
          b.group.position.z = b.route.fixed + (b.route.fixed === 0 ? 0 : 0);
          b.group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          b.group.position.x = b.route.fixed;
          b.group.position.z = posAlong;
          b.group.rotation.y = dir > 0 ? 0 : Math.PI;
        }
        b.group.position.y = waterY + 0.05 + Math.sin(b.t * 14) * 0.05;
        b.oar.rotation.x = Math.sin(b.t * 22) * 0.48;
      });

      animatedFarmers.forEach((f) => {
        f.phase += dt * 1.9;
        f.mesh.rotation.x = 0.25 + Math.sin(f.phase) * 0.14;
      });

      animatedMonks.forEach((m) => {
        m.phase += dt * 0.85;
        if (m.strolls) {
          m.mesh.position.x = m.cx + Math.cos(m.phase) * 3.8;
          m.mesh.position.z = m.cz + Math.sin(m.phase) * 2.2;
          m.mesh.rotation.y = -m.phase;
        } else {
          m.mesh.position.y = m.baseY - 0.35;
        }
      });

      animatedDoctors.forEach((d) => {
        d.phase += dt * 1.4;
        d.mesh.rotation.y = Math.sin(d.phase) * 0.55;
      });
    },
  };
}
