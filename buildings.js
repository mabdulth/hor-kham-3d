import * as THREE from 'three';

// ============================================================================
// GRAND HOR KHAM PALACE, ENTERABLE PAVILIONS, BATTLEMENT WALLS,
// GRAND PALACE GATE & ANCIENT ROYAL CANNONS (ปืนใหญ่โบราณ)
// ============================================================================
function createThaiMuralTexture(mode = 'palace') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Rich temple lacquer background
  const isDevalaya = mode === 'devalaya';
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  if (isDevalaya) {
    bg.addColorStop(0, '#0f173d');
    bg.addColorStop(0.5, '#1a2759');
    bg.addColorStop(1, '#0c1230');
  } else {
    bg.addColorStop(0, '#4f0c0c');
    bg.addColorStop(0.5, '#731414');
    bg.addColorStop(1, '#3d0909');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle gold-leaf aged fresco patina
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 208, 96, 0.045)' : 'rgba(20, 6, 4, 0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 10 + Math.random() * 18, 6 + Math.random() * 14);
  }

  // Top & Bottom ornate lotus dado border strips
  const drawBorder = (yBase) => {
    ctx.fillStyle = '#c9932c';
    ctx.fillRect(0, yBase, 512, 4);
    ctx.fillRect(0, yBase + 46, 512, 4);
    ctx.fillStyle = isDevalaya ? '#141e4d' : '#3a0808';
    ctx.fillRect(0, yBase + 4, 512, 42);
    for (let x = 0; x < 512; x += 32) {
      ctx.strokeStyle = '#ffd566';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 16, yBase + 6);
      ctx.quadraticCurveTo(x + 28, yBase + 22, x + 16, yBase + 44);
      ctx.quadraticCurveTo(x + 4, yBase + 22, x + 16, yBase + 6);
      ctx.stroke();
      ctx.fillStyle = '#ffe58f';
      ctx.beginPath();
      ctx.arc(x + 16, yBase + 25, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawBorder(8);
  drawBorder(454);

  // Repeating Lai Thai Kranok / Prajamyam diamond trellis across main wall
  ctx.strokeStyle = '#e6b84c';
  ctx.lineWidth = 2.2;
  const step = 64;
  for (let y = 76; y < 440; y += step) {
    for (let x = 0; x < 512; x += step) {
      const cx = x + step / 2;
      const cy = y + step / 2;
      // Diamond lattice frame
      ctx.beginPath();
      ctx.moveTo(cx, y + 4);
      ctx.lineTo(x + step - 4, cy);
      ctx.lineTo(cx, y + step - 4);
      ctx.lineTo(x + 4, cy);
      ctx.closePath();
      ctx.stroke();

      // Inner Prajamyam 4-petal lotus star
      ctx.fillStyle = isDevalaya ? '#ffd86b' : '#f2c14e';
      for (let p = 0; p < 4; p++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((p * Math.PI) / 2);
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(9, -14, 0, -24);
        ctx.quadraticCurveTo(-9, -14, 0, -4);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = isDevalaya ? '#7df3ff' : '#b81d1d';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Vertical gilded royal pilasters framing the mural
  [0, 252, 504].forEach((px) => {
    ctx.fillStyle = '#d49d35';
    ctx.fillRect(px, 0, 8, 512);
    ctx.fillStyle = '#ffea9c';
    ctx.fillRect(px + 2, 0, 2, 512);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBumpTexture(kind = 'stone', repX = 4, repY = 4) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  if (kind === 'roof') {
    for (let y = 0; y < 256; y += 24) {
      for (let x = (y / 24) % 2 === 0 ? 0 : -12; x < 256; x += 24) {
        const g = ctx.createLinearGradient(x, y, x, y + 24);
        g.addColorStop(0, '#d8d8d8'); g.addColorStop(0.75, '#787878'); g.addColorStop(1, '#262626');
        ctx.fillStyle = g;
        ctx.fillRect(x + 1, y + 1, 22, 22);
      }
    }
  } else if (kind === 'gold') {
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        ctx.strokeStyle = '#ececec'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 16, y + 3); ctx.lineTo(x + 29, y + 16); ctx.lineTo(x + 16, y + 29); ctx.lineTo(x + 3, y + 16); ctx.closePath(); ctx.stroke();
        ctx.fillStyle = '#b4b4b4'; ctx.beginPath(); ctx.arc(x + 16, y + 16, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (kind === 'wood') {
    for (let y = 0; y < 256; y += 4) {
      const v = 90 + Math.floor(Math.sin(y * 0.23) * 28 + Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, y, 256, 4);
    }
  } else {
    for (let i = 0; i < 1800; i++) {
      const v = 60 + Math.floor(Math.random() * 135);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 5, 3 + Math.random() * 5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  return t;
}

export function createRoyalMaterials(textures, externalTextures = {}) {
  const palaceMuralTex = createThaiMuralTexture('palace');
  const devalayaMuralTex = createThaiMuralTexture('devalaya');
  const bumpGold = createBumpTexture('gold', 3, 3);
  const bumpRoof = createBumpTexture('roof', 5, 4);
  const bumpStone = createBumpTexture('stone', 8, 8);
  const bumpWood = createBumpTexture('wood', 3, 3);
  return {
    gold: new THREE.MeshStandardMaterial({ map: textures.goldLeaf, bumpMap: bumpGold, bumpScale: 0.08, color: 0xffcf54, roughness: 0.22, metalness: 0.9, envMapIntensity: 1.45 }),
    crimson: new THREE.MeshStandardMaterial({ color: 0x7d1212, bumpMap: bumpWood, bumpScale: 0.04, roughness: 0.42, metalness: 0.16 }),
    palaceMural: new THREE.MeshStandardMaterial({ map: palaceMuralTex, bumpMap: bumpGold, bumpScale: 0.05, roughness: 0.46, metalness: 0.26, envMapIntensity: 1.15 }),
    devalayaMural: new THREE.MeshStandardMaterial({ map: devalayaMuralTex, bumpMap: bumpGold, bumpScale: 0.05, roughness: 0.44, metalness: 0.3, envMapIntensity: 1.2 }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x3b180e, bumpMap: bumpWood, bumpScale: 0.07, roughness: 0.62, metalness: 0.1 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x5c4d38, bumpMap: bumpStone, bumpScale: 0.05, roughness: 0.3, metalness: 0.88, envMapIntensity: 1.3 }),
    whiteWall: new THREE.MeshStandardMaterial({ map: externalTextures.plaster || textures.plaster, bumpMap: bumpStone, bumpScale: 0.09, color: 0xf6f1e6, roughness: 0.72, metalness: 0.05 }),
    roofTile: new THREE.MeshStandardMaterial({ map: externalTextures.roof || textures.thaiRoof, bumpMap: bumpRoof, bumpScale: 0.14, color: 0xd9483b, roughness: 0.34, metalness: 0.22, envMapIntensity: 1.1 }),
    carpet: new THREE.MeshStandardMaterial({ color: 0x9c0e14, bumpMap: bumpStone, bumpScale: 0.03, roughness: 0.82, metalness: 0.06 }),
    courtyard: new THREE.MeshStandardMaterial({ map: externalTextures.cobble || textures.courtyard, bumpMap: bumpStone, bumpScale: 0.11, roughness: 0.8, metalness: 0.08 }),
  };
}

function buildPyatthatRoof(width, depth, tiers, baseY, mats, isGoldSpire = true) {
  const roofGroup = new THREE.Group();
  let curY = baseY;
  let curW = width;
  let curD = depth;

  for (let i = 0; i < tiers; i++) {
    const tierH = Math.max(1.2, 2.3 - i * 0.16);
    const eaveOverhang = 1.6 - i * 0.1;

    const eave = new THREE.Mesh(new THREE.BoxGeometry(curW + eaveOverhang, 0.32, curD + eaveOverhang), mats.gold);
    eave.position.y = curY;
    eave.castShadow = true;
    roofGroup.add(eave);

    const hw = (curW + eaveOverhang) / 2;
    const hd = (curD + eaveOverhang) / 2;
    [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].forEach(([cx, cz]) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 4), mats.gold);
      horn.position.set(cx, curY + 0.55, cz);
      horn.rotation.z = cx > 0 ? -0.35 : 0.35;
      horn.rotation.x = cz > 0 ? 0.35 : -0.35;
      roofGroup.add(horn);
    });

    const nextW = curW * 0.72;
    const nextD = curD * 0.72;
    const topR = Math.max(nextW, nextD) * 0.71;
    const botR = Math.max(curW + eaveOverhang * 0.6, curD + eaveOverhang * 0.6) * 0.71;
    const slopeGeo = new THREE.CylinderGeometry(topR, botR, tierH, 4, 1);
    slopeGeo.rotateY(Math.PI / 4);
    slopeGeo.scale(curW >= curD ? 1 : curW / curD, 1, curD >= curW ? 1 : curD / curW);

    const slopeMesh = new THREE.Mesh(slopeGeo, i % 2 === 0 ? mats.roofTile : mats.gold);
    slopeMesh.position.y = curY + tierH / 2 + 0.14;
    slopeMesh.castShadow = true;
    slopeMesh.receiveShadow = true;
    roofGroup.add(slopeMesh);

    if (i < tiers - 1) {
      const neckH = 0.85;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(nextW * 0.88, neckH, nextD * 0.88), mats.crimson);
      neck.position.y = curY + tierH + neckH / 2;
      roofGroup.add(neck);
      curY += tierH + neckH;
    } else {
      curY += tierH;
    }
    curW = nextW;
    curD = nextD;
  }

  if (isGoldSpire) {
    const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.35, 3.0, 8), mats.gold);
    spireBase.position.y = curY + 1.5;
    roofGroup.add(spireBase);
    const spireTip = new THREE.Mesh(new THREE.ConeGeometry(0.62, 6.8, 8), mats.gold);
    spireTip.position.y = curY + 6.2;
    roofGroup.add(spireTip);
    for (let u = 0; u < 4; u++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85 - u * 0.16, 0.08, 6, 14), mats.gold);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = curY + 4.0 + u * 1.1;
      roofGroup.add(ring);
    }
  }
  return roofGroup;
}

function buildEnterableHallWalls(group, w, h, d, floorY, mats, wallColliders, worldX, worldZ, wallMatOverride = null) {
  const wallMat = wallMatOverride || mats.palaceMural || mats.crimson;
  const t = 0.8;
  const doorW = 5.4;
  const doorH = 5.2;
  const sideFrontW = (w - doorW) / 2;

  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), wallMat);
  back.position.set(0, floorY + h / 2, -d / 2);
  back.castShadow = true;
  group.add(back);
  wallColliders.push({ minX: worldX - w / 2, maxX: worldX + w / 2, minZ: worldZ - d / 2 - t, maxZ: worldZ - d / 2 + t });

  [-1, 1].forEach((side) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), wallMat);
    sw.position.set(side * (w / 2), floorY + h / 2, 0);
    sw.castShadow = true;
    group.add(sw);
    wallColliders.push({ minX: worldX + side * (w / 2) - t, maxX: worldX + side * (w / 2) + t, minZ: worldZ - d / 2, maxZ: worldZ + d / 2 });
    for (let wz = -d / 2 + 4; wz <= d / 2 - 4; wz += 5) {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(t + 0.18, 3.2, 1.8), mats.gold);
      wf.position.set(side * (w / 2), floorY + 3.6, wz);
      group.add(wf);
    }
  });

  [-1, 1].forEach((side) => {
    const fw = new THREE.Mesh(new THREE.BoxGeometry(sideFrontW, h, t), wallMat);
    const fx = side * (doorW / 2 + sideFrontW / 2);
    fw.position.set(fx, floorY + h / 2, d / 2);
    fw.castShadow = true;
    group.add(fw);
    wallColliders.push({ minX: worldX + fx - sideFrontW / 2, maxX: worldX + fx + sideFrontW / 2, minZ: worldZ + d / 2 - t, maxZ: worldZ + d / 2 + t });
  });

  const lintelH = h - doorH;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW, lintelH, t), wallMat);
  lintel.position.set(0, floorY + doorH + lintelH / 2, d / 2);
  group.add(lintel);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(doorW + 1.4, 0.7, t + 0.45), mats.gold);
  topTrim.position.set(0, floorY + doorH + 0.2, d / 2);
  group.add(topTrim);
  [-1, 1].forEach((side) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.65, doorH, t + 0.4), mats.gold);
    jamb.position.set(side * (doorW / 2 + 0.25), floorY + doorH / 2, d / 2);
    group.add(jamb);
  });
}

// Build Ancient Royal Bronze Cannon (ปืนใหญ่โบราณ)
function buildCannonMesh(mats) {
  const g = new THREE.Group();
  // Wooden carriage
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 2.2), mats.darkWood);
  carriage.position.y = 0.55;
  carriage.castShadow = true;
  g.add(carriage);
  // 4 wooden wheels
  [[-0.65, 0.65], [0.65, 0.65], [-0.65, -0.65], [0.65, -0.65]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 12), mats.darkWood);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.42, wz);
    g.add(wheel);
  });
  // Bronze barrel pointing +Z (towards forest/player)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 3.1, 12), mats.bronze);
  barrel.rotation.x = Math.PI / 2 - 0.08;
  barrel.position.set(0, 1.08, 0.35);
  barrel.castShadow = true;
  g.add(barrel);
  // Gold ornamental rings on cannon barrel
  [-0.5, 0.4, 1.4].forEach((rz) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 6, 12), mats.gold);
    ring.position.set(0, 1.08 + rz * 0.06, rz + 0.35);
    g.add(ring);
  });
  return g;
}

export function buildGrandHorKhamComplex(scene, textures, baseY = 0.8, externalAssets = null) {
  const mats = createRoyalMaterials(textures, externalAssets?.textures || {});
  const extModels = externalAssets?.models || {};
  const destructibles = [];
  const colliders = [];
  const palaceLights = [];
  const cannons = [];
  const wallDefenderSpots = []; // { x, y, z, role: 'archer' | 'spearman', wallRef }

  const complexZ = -62;
  const root = new THREE.Group();
  root.position.set(0, baseY, complexZ);
  scene.add(root);

  // Deformable Courtyard & Red Royal Carpet (PlaneGeometry synced with terrain craters!)
  const courtyardGeo = new THREE.PlaneGeometry(110, 106, 55, 53);
  courtyardGeo.rotateX(-Math.PI / 2);
  const cyPos = courtyardGeo.attributes.position;
  const cyColors = new Float32Array(cyPos.count * 3);
  for (let i = 0; i < cyPos.count; i++) {
    const wx = cyPos.getX(i);
    const wz = cyPos.getZ(i) + complexZ;
    cyPos.setY(i, baseY + 0.04);
    if (Math.abs(wx) < 2.7 && wz >= -62 && wz <= -13) {
      // Royal red carpet down the central aisle
      cyColors[i * 3] = 0.72;
      cyColors[i * 3 + 1] = 0.09;
      cyColors[i * 3 + 2] = 0.12;
    } else {
      // Stone courtyard
      cyColors[i * 3] = 0.94;
      cyColors[i * 3 + 1] = 0.91;
      cyColors[i * 3 + 2] = 0.86;
    }
  }
  const cyColAttr = new THREE.Float32BufferAttribute(cyColors, 3);
  courtyardGeo.setAttribute('color', cyColAttr);
  courtyardGeo.computeVertexNormals();

  const courtyardMat = new THREE.MeshStandardMaterial({
    map: externalAssets?.textures?.cobble || textures.courtyard,
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.05,
  });
  const courtyardMesh = new THREE.Mesh(courtyardGeo, courtyardMat);
  courtyardMesh.position.set(0, 0, complexZ);
  courtyardMesh.receiveShadow = true;
  scene.add(courtyardMesh);

  function updateCourtyardCraters(getTerrainHeightFn, craterList) {
    if (!craterList || craterList.length === 0) return;
    let changed = false;
    for (let i = 0; i < cyPos.count; i++) {
      const wx = cyPos.getX(i);
      const wz = cyPos.getZ(i) + complexZ;
      for (let c = 0; c < craterList.length; c++) {
        const cr = craterList[c];
        const cx = cr.center ? cr.center.x : cr.x;
        const cz = cr.center ? cr.center.z : cr.z;
        const d = Math.hypot(wx - cx, wz - cz);
        if (d < cr.radius * 1.25) {
          cyPos.setY(i, getTerrainHeightFn(wx, wz) + 0.04);
          const scorch = 1 - Math.min(1, d / cr.radius);
          cyColAttr.setXYZ(
            i,
            THREE.MathUtils.lerp(cyColAttr.getX(i), 0.13, scorch * 0.88),
            THREE.MathUtils.lerp(cyColAttr.getY(i), 0.10, scorch * 0.88),
            THREE.MathUtils.lerp(cyColAttr.getZ(i), 0.09, scorch * 0.88)
          );
          changed = true;
        }
      }
    }
    if (changed) {
      cyPos.needsUpdate = true;
      cyColAttr.needsUpdate = true;
      courtyardGeo.computeVertexNormals();
    }
  }

  function registerBuilding(name, group, worldPos, radius, maxHp, ownColliders, isCityWall = false) {
    const rec = { name, group, worldPos: worldPos.clone(), radius, hp: maxHp, maxHp, destroyed: false, colliders: ownColliders, isCityWall };
    destructibles.push(rec);
    ownColliders.forEach((c) => colliders.push(c));
    return rec;
  }

  // 1. หอคำหลวง (GRAND HOR KHAM THRONE HALL)
  let hkRec = null;
  {
    const hk = new THREE.Group();
    const localZ = -18;
    const wx = 0, wz = complexZ + localZ;
    hk.position.set(0, 0, localZ);
    root.add(hk);
    const ownCol = [];
    const floorY = 1.6;

    const platform = new THREE.Mesh(new THREE.BoxGeometry(30, floorY, 30), mats.whiteWall);
    platform.position.y = floorY / 2;
    hk.add(platform);
    const goldBaseTrim = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.35, 30.4), mats.gold);
    goldBaseTrim.position.y = floorY - 0.1;
    hk.add(goldBaseTrim);

    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.34, 1.0), mats.whiteWall);
      step.position.set(0, 0.17 + s * 0.32, 15.5 + (4 - s) * 0.85);
      hk.add(step);
    }
    [-4.0, 4.0].forEach((nx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.3, 4.8), mats.gold);
      rail.position.set(nx, 1.1, 17.2);
      rail.rotation.x = 0.32;
      hk.add(rail);
    });

    buildEnterableHallWalls(hk, 22, 9.5, 22, floorY, mats, ownCol, wx, wz, mats.palaceMural);
    // Real Poly Haven Palace Furniture inside Hor Kham!
    const placeModel = (proto, x, y, z, rotY = 0, scale = 1) => {
      if (!proto) return null;
      const m = proto.clone(true);
      m.position.set(x, y, z);
      m.rotation.y = rotY;
      if (scale !== 1) m.scale.multiplyScalar(scale);
      hk.add(m);
      return m;
    };
    placeModel(extModels.consoleTable, -7.8, floorY, -8.5, 0);
    placeModel(extModels.consoleTable, 7.8, floorY, -8.5, 0);
    placeModel(extModels.vase, -7.8, floorY + 1.08, -8.5, 0, 1.0);
    placeModel(extModels.vase, 7.8, floorY + 1.08, -8.5, 0, 1.0);
    placeModel(extModels.cabinet, -9.2, floorY, 0, Math.PI / 2, 1.05);
    placeModel(extModels.cabinet, 9.2, floorY, 0, -Math.PI / 2, 1.05);
    placeModel(extModels.lantern, -3.2, floorY + 0.02, 7.2, 0, 1.2);
    placeModel(extModels.lantern, 3.2, floorY + 0.02, 7.2, 0, 1.2);
    placeModel(extModels.vase, -4.5, floorY, -9.2, 0, 1.35);
    placeModel(extModels.vase, 4.5, floorY, -9.2, 0, 1.35);

    const inCarpet = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 20), mats.carpet);
    inCarpet.position.set(0, floorY + 0.04, 0);
    hk.add(inCarpet);

    for (let side of [-1, 1]) {
      for (let pz = -7; pz <= 7; pz += 4.6) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 9.4, 12), mats.crimson);
        col.position.set(side * 6.5, floorY + 4.7, pz);
        hk.add(col);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.48, 0.9, 12), mats.gold);
        cap.position.set(side * 6.5, floorY + 8.9, pz);
        hk.add(cap);
      }
      for (let pz = -13; pz <= 13; pz += 5.2) {
        const exCol = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 9.4, 10), mats.gold);
        exCol.position.set(side * 13.4, floorY + 4.7, pz);
        hk.add(exCol);
      }
    }

    // Golden Throne (Uses real photoscanned carved Asian royal chair if loaded!)
    const throne = new THREE.Group();
    throne.position.set(0, floorY, -6.8);
    const dais1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.65, 4.6), mats.gold);
    dais1.position.y = 0.32;
    throne.add(dais1);
    const dais2 = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.6, 3.4), mats.crimson);
    dais2.position.y = 0.92;
    throne.add(dais2);
    if (extModels.throneChair) {
      const chair = extModels.throneChair.clone(true);
      chair.position.set(0, 1.22, 0);
      throne.add(chair);
    } else {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 2.0), mats.gold);
      seat.position.y = 1.55;
      throne.add(seat);
    }
    const backArch = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.2, 0.45), mats.gold);
    backArch.position.set(0, 3.8, -1.25);
    throne.add(backArch);
    const backSpire = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.2, 4), mats.gold);
    backSpire.rotation.y = Math.PI / 4;
    backSpire.position.set(0, 7.2, -1.25);
    throne.add(backSpire);
    hk.add(throne);

    // Ornate Royal Chair for Queen (พระนางเจ้าจันทรเทวี อัครมเหสี) right beside the player's throne!
    const queenThrone = new THREE.Group();
    queenThrone.position.set(3.3, floorY, -6.2);
    const qDais1 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.45, 2.5), mats.gold);
    qDais1.position.y = 0.225;
    queenThrone.add(qDais1);
    const qDais2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 2.0), mats.crimson);
    qDais2.position.y = 0.525;
    queenThrone.add(qDais2);
    if (extModels.throneChair) {
      const qChair = extModels.throneChair.clone(true);
      qChair.scale.multiplyScalar(0.92);
      qChair.position.set(0, 0.62, 0);
      queenThrone.add(qChair);
    } else {
      const qSeat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.1), mats.gold);
      qSeat.position.set(0, 0.92, 0);
      queenThrone.add(qSeat);
      const qCushion = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.95), mats.crimson);
      qCushion.position.set(0, 1.18, 0.02);
      queenThrone.add(qCushion);
      [-0.58, 0.58].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 1.0), mats.gold);
        arm.position.set(ax, 1.32, 0);
        queenThrone.add(arm);
      });
      const qBack = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.85, 0.18), mats.gold);
      qBack.position.set(0, 1.98, -0.48);
      queenThrone.add(qBack);
      const qCrest = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 6), mats.gold);
      qCrest.position.set(0, 3.3, -0.48);
      queenThrone.add(qCrest);
    }
    // 5-tier Golden Royal Umbrella (ฉัตรทองอัครมเหสี)
    const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 5.4, 8), mats.gold);
    uPole.position.set(1.55, 2.7, -0.5);
    queenThrone.add(uPole);
    for (let t = 0; t < 5; t++) {
      const tierR = 0.95 - t * 0.14;
      const tier = new THREE.Mesh(new THREE.ConeGeometry(tierR, 0.32, 10), t % 2 === 0 ? mats.gold : mats.crimson);
      tier.position.set(1.55, 3.6 + t * 0.4, -0.5);
      queenThrone.add(tier);
    }
    hk.add(queenThrone);

    // Hor Kham Interior Royal Decor: 4 golden 7-tier umbrellas, 6 offering pedestals, 4 standing lamps, 4 royal banners
    [[-4.6, -7.2], [4.6, -7.2], [-5.8, -3.5], [5.8, -3.5]].forEach(([ux, uz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 6.2, 8), mats.gold);
      pole.position.set(ux, floorY + 3.1, uz);
      hk.add(pole);
      for (let t = 0; t < 7; t++) {
        const tierR = 1.05 - t * 0.11;
        const tier = new THREE.Mesh(new THREE.ConeGeometry(tierR, 0.28, 10), t % 2 === 0 ? mats.gold : mats.crimson);
        tier.position.set(ux, floorY + 3.5 + t * 0.36, uz);
        hk.add(tier);
      }
    });
    [-3.2, 3.2].forEach((px) => {
      [-2, 2, 6].forEach((pz) => {
        const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.85, 8), mats.gold);
        pedBase.position.set(px, floorY + 0.425, pz);
        hk.add(pedBase);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.22, 0.28, 10), mats.gold);
        bowl.position.set(px, floorY + 0.96, pz);
        hk.add(bowl);
        const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 8), mats.crimson);
        lotus.position.set(px, floorY + 1.32, pz);
        hk.add(lotus);
      });
    });
    [[-8.2, -5], [8.2, -5], [-8.2, 5], [8.2, 5]].forEach(([lx, lz]) => {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 2.8, 6), mats.gold);
      lamp.position.set(lx, floorY + 1.4, lz);
      hk.add(lamp);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe299 }));
      bulb.position.set(lx, floorY + 2.95, lz);
      hk.add(bulb);
    });
    [[-10.4, -4], [-10.4, 4], [10.4, -4], [10.4, 4]].forEach(([bx, bz]) => {
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 1.35), mats.crimson);
      banner.position.set(bx, floorY + 5.2, bz);
      hk.add(banner);
      const bTrim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.25, 1.45), mats.gold);
      bTrim.position.set(bx, floorY + 3.4, bz);
      hk.add(bTrim);
    });

    const throneLight = new THREE.PointLight(0xffca66, 26, 34, 1.4);
    throneLight.position.set(0, floorY + 7.2, -2);
    hk.add(throneLight);
    palaceLights.push({ light: throneLight, alwaysOn: true });

    hk.add(buildPyatthatRoof(28, 28, 7, floorY + 9.5, mats, true));
    hkRec = registerBuilding('หอคำหลวง (ท้องพระโรง)', hk, new THREE.Vector3(wx, baseY + 10, wz), 18, 220, ownCol);
  }

  // 2. ตำหนักซ้าย-ขวา (Enterable)
  let leftPavRec = null;
  let rightPavRec = null;
  [{ name: 'ตำหนักฝ่ายใน (ซ้าย)', lx: -30, lz: 8 }, { name: 'ตำหนักเจ้าหลวง (ขวา)', lx: 30, lz: 8 }].forEach((sp, spIdx) => {
    const pav = new THREE.Group();
    const wx = sp.lx, wz = complexZ + sp.lz;
    pav.position.set(sp.lx, 0, sp.lz);
    root.add(pav);
    const ownCol = [];
    const floorY = 0.8;
    const base = new THREE.Mesh(new THREE.BoxGeometry(18, floorY, 18), mats.whiteWall);
    base.position.y = floorY / 2;
    pav.add(base);
    buildEnterableHallWalls(pav, 15, 6.8, 15, floorY, mats, ownCol, wx, wz, mats.palaceMural);
    const rug = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.06, 12), mats.carpet);
    rug.position.set(0, floorY + 0.04, 0);
    pav.add(rug);

    // Real Poly Haven Carved Asian Furniture inside Left & Right Pavilions!
    const putPavModel = (proto, x, y, z, rotY = 0, scale = 1) => {
      if (!proto) return false;
      const m = proto.clone(true);
      m.position.set(x, y, z);
      m.rotation.y = rotY;
      if (scale !== 1) m.scale.multiplyScalar(scale);
      pav.add(m);
      return true;
    };
    const hasRealFurniture = putPavModel(extModels.sofa, 0, floorY, -4.4, 0, 1.15);
    putPavModel(extModels.teaTable, 0, floorY, -1.2, 0, 1.1);
    putPavModel(extModels.cabinet, -5.6, floorY, -2.5, Math.PI / 2, 1.0);
    putPavModel(extModels.cabinet, 5.6, floorY, -2.5, -Math.PI / 2, 1.0);
    putPavModel(extModels.consoleTable, 0, floorY, -6.2, 0, 1.0);
    putPavModel(extModels.vase, -4.6, floorY, 3.8, 0, 1.1);
    putPavModel(extModels.vase, 4.6, floorY, 3.8, 0, 1.1);
    putPavModel(extModels.lantern, 0, floorY + 0.68, -1.2, 0, 0.9);
    putPavModel(extModels.lantern, -3.5, floorY, 3.8, 0, 1.1);
    putPavModel(extModels.lantern, 3.5, floorY, 3.8, 0, 1.1);

    // Minimal fallback only if external GLTF models failed to load
    if (!hasRealFurniture) {
      const fbBed = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.6, 1.9), mats.darkWood);
      fbBed.position.set(0, floorY + 0.3, -4.2);
      pav.add(fbBed);
    }

    const pLight = null; // Removed extra PointLights for 60 FPS!
    pav.add(buildPyatthatRoof(17.5, 17.5, 5, floorY + 6.8, mats, true));
    const pavRec = registerBuilding(sp.name, pav, new THREE.Vector3(wx, baseY + 6, wz), 11, 130, ownCol);
    if (spIdx === 0) leftPavRec = pavRec;
    else rightPavRec = pavRec;
  });

  // 3. เจดีย์ทองคำคู่
  [-34, 34].forEach((cx, idx) => {
    const chedi = new THREE.Group();
    const lz = -26;
    chedi.position.set(cx, 0, lz);
    root.add(chedi);
    const ownCol = [];
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(11, 2.2, 11), mats.whiteWall);
    b1.position.y = 1.1;
    chedi.add(b1);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 2.5, 8), mats.gold);
    b2.position.y = 3.45;
    chedi.add(b2);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(3.8, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), mats.gold);
    bell.position.y = 4.6;
    bell.scale.set(1, 1.35, 1);
    chedi.add(bell);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.4, 11, 12), mats.gold);
    spire.position.y = 14.5;
    chedi.add(spire);
    ownCol.push({ minX: cx - 5.5, maxX: cx + 5.5, minZ: complexZ + lz - 5.5, maxZ: complexZ + lz + 5.5 });
    registerBuilding(idx === 0 ? 'พระเจดีย์ทองคำ (ตะวันตก)' : 'พระเจดีย์ทองคำ (ตะวันออก)', chedi, new THREE.Vector3(cx, baseY + 7, complexZ + lz), 7.5, 110, ownCol);
  });

  // 4. ประตูเมืองหอคำ (CLOSED DESTRUCTIBLE CITY GATE — Player & Allies must break it!)
  let cityGateRec = null;
  {
    const gate = new THREE.Group();
    const lz = 48;
    gate.position.set(0, 0, lz);
    root.add(gate);
    const ownCol = [];

    [-6.6, 6.6].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(3.8, 9.2, 4.6), mats.whiteWall);
      p.position.set(px, 4.6, 0);
      p.castShadow = true;
      gate.add(p);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 5.0), mats.gold);
      trim.position.set(px, 9.1, 0);
      gate.add(trim);
      ownCol.push({ minX: px - 2.0, maxX: px + 2.0, minZ: complexZ + lz - 2.4, maxZ: complexZ + lz + 2.4 });
    });

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(17.2, 2.4, 4.8), mats.crimson);
    lintel.position.set(0, 10.2, 0);
    gate.add(lintel);
    gate.add(buildPyatthatRoof(16.5, 7.2, 5, 11.4, mats, true));
    const gateArchRec = registerBuilding('ซุ้มประตูวังหลวง', gate, new THREE.Vector3(0, baseY + 10, complexZ + lz), 8, 8000, ownCol, true);
    gateArchRec.isFortressWall = true;

    // CLOSED HEAVY DOUBLE CITY GATE DOORS (Blocks entry until destroyed!)
    const doorsGroup = new THREE.Group();
    doorsGroup.position.set(0, 0, lz);
    root.add(doorsGroup);
    [-2.4, 2.4].forEach((dx) => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(4.75, 8.8, 0.9), mats.crimson);
      door.position.set(dx, 4.4, 0);
      door.castShadow = true;
      doorsGroup.add(door);
      const goldFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 7.8, 1.05), mats.gold);
      goldFrame.position.set(dx, 4.4, 0);
      doorsGroup.add(goldFrame);
    });
    const gateDoorCollider = [{ minX: -5.0, maxX: 5.0, minZ: complexZ + lz - 1.2, maxZ: complexZ + lz + 1.2 }];
    cityGateRec = registerBuilding('ประตูเมืองหอคำ (ปิดอยู่)', doorsGroup, new THREE.Vector3(0, baseY + 4.4, complexZ + lz), 5.5, 1800, gateDoorCollider, true);
  }

  // 5. กำแพงเชิงเทินสูง (WIDE BATTLEMENT WALLS WITH ARCHERS, SPEARMEN & CANNONS!)
  const wallH = 6.2;
  function buildBattlementWall(name, length, lx, lz, rotY, hasFrontDefenders = false) {
    const seg = new THREE.Group();
    seg.position.set(lx, 0, lz);
    seg.rotation.y = rotY;
    root.add(seg);

    // Wide walkable battlement wall (3.2m thick!)
    const body = new THREE.Mesh(new THREE.BoxGeometry(length, wallH, 3.2), mats.whiteWall);
    body.position.y = wallH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    seg.add(body);

    const goldLine = new THREE.Mesh(new THREE.BoxGeometry(length + 0.1, 0.35, 3.45), mats.gold);
    goldLine.position.y = wallH - 0.35;
    seg.add(goldLine);

    // Front Bai Sema parapet crenellations
    const count = Math.floor(length / 2.8);
    for (let i = 0; i < count; i++) {
      const sx = -length / 2 + (i + 0.5) * (length / count);
      const sema = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 4), mats.whiteWall);
      sema.rotation.y = Math.PI / 4;
      sema.position.set(sx, wallH + 0.75, 1.25);
      seg.add(sema);
    }

    const ownCol = [];
    const isZ = Math.abs(Math.sin(rotY)) > 0.5;
    const hw = isZ ? 1.8 : length / 2;
    const hd = isZ ? length / 2 : 1.8;
    ownCol.push({ minX: lx - hw, maxX: lx + hw, minZ: complexZ + lz - hd, maxZ: complexZ + lz + hd });
    const wallRec = registerBuilding(name, seg, new THREE.Vector3(lx, baseY + 3.5, complexZ + lz), length * 0.45, 8000, ownCol, true);
    wallRec.isFortressWall = true;

    // Populate Archers & Spearmen on top of front battlements!
    if (hasFrontDefenders) {
      const numDef = 9;
      for (let i = 0; i < numDef; i++) {
        const ox = -length / 2 + 3 + (i / (numDef - 1)) * (length - 6);
        wallDefenderSpots.push({
          x: lx + ox,
          y: baseY + wallH,
          z: complexZ + lz,
          role: i % 2 === 0 ? 'archer' : 'spearman',
          wallRef: wallRec,
        });
      }
    }
    return wallRec;
  }

  // Seamless ZERO-GAP front battlement walls overlapping gate pillars (±6.6 ± 1.9 = ±8.5)!
  const frontLeftWall = buildBattlementWall('กำแพงเชิงเทิน (หน้าซ้าย)', 45.0, -30.0, 48, 0, true);
  const frontRightWallA = buildBattlementWall('กำแพงเชิงเทิน (หน้าขวา-ใน)', 17.1, 16.05, 48, 0, true);
  const frontRightWallB = buildBattlementWall('กำแพงเชิงเทิน (หน้าขวา-นอก)', 25.1, 39.95, 48, 0, true);

  // Player-Only Secret Passage Archway at x = 26.0, lz = 48 (2.8m wide, 3.6m high, NO collider!)
  {
    const archGroup = new THREE.Group();
    archGroup.position.set(26.0, 0, 48);
    const bridgeH = wallH - 3.6;
    const upperBridge = new THREE.Mesh(new THREE.BoxGeometry(3.0, bridgeH, 3.2), mats.whiteWall);
    upperBridge.position.set(0, 3.6 + bridgeH / 2, 0);
    archGroup.add(upperBridge);
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.35, 3.45), mats.gold);
    topTrim.position.set(0, wallH - 0.35, 0);
    archGroup.add(topTrim);
    const lintelTrim = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.28, 3.4), mats.gold);
    lintelTrim.position.set(0, 3.6, 0);
    archGroup.add(lintelTrim);
    [-1.4, 1.4].forEach((px) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 3.35), mats.gold);
      jamb.position.set(px, 1.8, 0);
      archGroup.add(jamb);
    });
    const sema = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 4), mats.whiteWall);
    sema.rotation.y = Math.PI / 4;
    sema.position.set(0, wallH + 0.75, 1.25);
    archGroup.add(sema);
    root.add(archGroup);
  }

  // Walkable Inside Wall Staircases at x = -19 and x = +19 (descend from local z=46.4 -> z=37.4)
  [-19, 19].forEach((sx) => {
    const stairGroup = new THREE.Group();
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const stepY = wallH * (1 - t);
      const stepZ = 46.4 - t * 9.0;
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(3.4, stepY, 0.65), mats.whiteWall);
      stepMesh.position.set(sx, stepY / 2, stepZ);
      stairGroup.add(stepMesh);
      if (i % 4 === 0) {
        const gEdge = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 0.68), mats.gold);
        gEdge.position.set(sx, stepY, stepZ);
        stairGroup.add(gEdge);
      }
    }
    root.add(stairGroup);
  });

  buildBattlementWall('กำแพงวัง (ตะวันตก)', 98, -51, -1, Math.PI / 2, false);
  buildBattlementWall('กำแพงวัง (ตะวันออก)', 98, 51, -1, Math.PI / 2, false);
  buildBattlementWall('กำแพงวัง (หลัง)', 104, 0, -50, 0, false);

  // Corner Watchtowers (ป้อมปราการมุมกำแพง)
  [[-51, 48], [51, 48]].forEach(([tx, tz], idx) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);
    root.add(tower);
    const body = new THREE.Mesh(new THREE.BoxGeometry(8, 9.5, 8), mats.whiteWall);
    body.position.y = 4.75;
    body.castShadow = true;
    tower.add(body);
    tower.add(buildPyatthatRoof(9.5, 9.5, 3, 9.5, mats, true));
    const rec = registerBuilding(idx === 0 ? 'ป้อมปราการซ้าย' : 'ป้อมปราการขวา', tower, new THREE.Vector3(tx, baseY + 6, complexZ + tz), 6, 110, []);
    wallDefenderSpots.push({ x: tx, y: baseY + 9.5, z: complexZ + tz + 2.2, role: 'archer', wallRef: rec });
  });

  // 6. ปืนใหญ่โบราณ 4 กระบอกบนเชิงเทินหน้า + 2 กระบอกหน้าประตู (with crewman spots!)
  const cannonConfigs = [
    { x: -18, y: wallH, z: 48.2, wallRef: frontLeftWall },
    { x: -34, y: wallH, z: 48.2, wallRef: frontLeftWall },
    { x: 16, y: wallH, z: 48.2, wallRef: frontRightWallA },
    { x: 36, y: wallH, z: 48.2, wallRef: frontRightWallB },
  ];
  cannonConfigs.forEach((cc, i) => {
    const cm = extModels.cannon ? extModels.cannon.clone(true) : buildCannonMesh(mats);
    cm.position.set(cc.x, cc.y, cc.z);
    if (extModels.cannon) cm.rotation.y = Math.PI / 2;
    root.add(cm);
    const worldPos = new THREE.Vector3(cc.x, baseY + cc.y + 1.1, complexZ + cc.z + 1.8);
    const crewPos = new THREE.Vector3(cc.x + 1.4, baseY + cc.y, complexZ + cc.z - 0.6);
    const rec = registerBuilding(`ปืนใหญ่หลวง #${i + 1}`, cm, worldPos, 2.4, 55, [], true);
    cannons.push({
      mesh: cm,
      muzzleWorldPos: worldPos,
      crewPos,
      crewman: null,
      buildingRec: rec,
      wallRef: cc.wallRef,
      reloadTime: 4.5,
      reloadTimer: 1.5 + Math.random() * 2.5,
      isReloading: true,
    });
  });

  // Courtyard Lamps (Visual golden orbs without expensive extra PointLights — 60 FPS!)
  [[-12, 36], [12, 36], [-16, 16], [16, 16], [-14, 0], [14, 0]].forEach(([lx, lz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 4.4, 6), mats.gold);
    post.position.set(lx, 2.2, lz);
    root.add(post);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe299 }));
    orb.position.set(lx, 4.7, lz);
    root.add(orb);
  });

  // Tactical Siege Cover Barricades outside the city gate (Destructible!)
  const coverSpots = [
    { x: -12, z: 6 }, { x: 12, z: 6 }, { x: -18, z: 14 }, { x: 18, z: 14 },
    { x: -8, z: 18 }, { x: 8, z: 18 },
  ];
  coverSpots.forEach((cs) => {
    const barGroup = new THREE.Group();
    barGroup.position.set(cs.x, 0, cs.z - complexZ);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.5, 0.9), mats.darkWood);
    bar.position.y = 0.75;
    barGroup.add(bar);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.22, 1.0), mats.gold);
    trim.position.y = 1.5;
    barGroup.add(trim);
    root.add(barGroup);
    registerBuilding('บังเกอร์ไม้', barGroup, new THREE.Vector3(cs.x, baseY + 0.8, cs.z), 2.2, 45, [], true);
  });

  // 7. หอเทวาลัยศักดิ์สิทธิ์ (DEVALAYA SHRINE — ขอพรชุบชีวิตทหาร & กางบาเรียป้องกันเมือง!)
  let devalayaRec = null;
  const devalayaPos = new THREE.Vector3(-28, baseY + 0.8, -32);
  {
    const dev = new THREE.Group();
    const lx = -28, lz = 30; // world z = -62 + 30 = -32
    const wx = lx, wz = complexZ + lz;
    dev.position.set(lx, 0, lz);
    root.add(dev);
    const ownCol = [];
    const floorY = 0.8;

    const base = new THREE.Mesh(new THREE.BoxGeometry(14, floorY, 14), mats.whiteWall);
    base.position.y = floorY / 2;
    dev.add(base);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.25, 14.4), mats.gold);
    trim.position.y = floorY - 0.1;
    dev.add(trim);

    buildEnterableHallWalls(dev, 12, 6.5, 12, floorY, mats, ownCol, wx, wz, mats.devalayaMural);

    // Real Poly Haven offering tables, brass vases & lanterns inside Devalaya Shrine!
    const putDev = (proto, x, y, z, rotY = 0, scale = 1) => {
      if (!proto) return;
      const m = proto.clone(true);
      m.position.set(x, y, z);
      m.rotation.y = rotY;
      if (scale !== 1) m.scale.multiplyScalar(scale);
      dev.add(m);
    };
    putDev(extModels.consoleTable, -3.6, floorY, -1.2, Math.PI / 2, 0.95);
    putDev(extModels.consoleTable, 3.6, floorY, -1.2, -Math.PI / 2, 0.95);
    putDev(extModels.vase, -3.6, floorY + 1.05, -1.2, 0, 0.95);
    putDev(extModels.vase, 3.6, floorY + 1.05, -1.2, 0, 0.95);
    putDev(extModels.lantern, -2.2, floorY, 1.8, 0, 1.15);
    putDev(extModels.lantern, 2.2, floorY, 1.8, 0, 1.15);

    // Prayer red carpet from entrance to altar
    const pCarpet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 9.2), mats.carpet);
    pCarpet.position.set(0, floorY + 0.04, 1.0);
    dev.add(pCarpet);

    // 3-tier golden-crimson lotus altar
    const altar = new THREE.Group();
    altar.position.set(0, floorY, -3.0);
    const a1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 2.8), mats.gold);
    a1.position.y = 0.275;
    altar.add(a1);
    const a2 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 2.2), mats.crimson);
    a2.position.y = 0.825;
    altar.add(a2);
    const a3 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 0.45, 12), mats.gold);
    a3.position.y = 1.32;
    altar.add(a3);

    // Real Poly Haven Brass-Gold Deity Statue (fallback to sculpted 4-armed golden deity!)
    const deity = new THREE.Group();
    deity.position.set(0, 1.55, 0);
    if (extModels.brassDeity) {
      const st = extModels.brassDeity.clone(true);
      st.position.y = 0;
      deity.add(st);
    } else {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 1.45, 10), mats.gold);
      torso.position.y = 0.9;
      deity.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), mats.gold);
      head.position.y = 1.98;
      deity.add(head);
      const chada = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.05, 8), mats.gold);
      chada.position.y = 2.75;
      deity.add(chada);
      [-1, 1].forEach((side) => {
        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 1.15, 6), mats.gold);
        upperArm.position.set(side * 0.72, 1.35, 0.05);
        upperArm.rotation.z = side * -0.55;
        deity.add(upperArm);
        const divineArm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 1.2, 6), mats.gold);
        divineArm.position.set(side * 0.88, 1.75, -0.05);
        divineArm.rotation.z = side * -1.15;
        deity.add(divineArm);
      });
    }
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.08, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe47a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
    );
    halo.position.set(0, 2.35, -0.55);
    deity.add(halo);
    altar.add(deity);
    dev.add(altar);

    // Incense burner, twin golden candle stands & offering trays
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.65, 10), mats.gold);
    burner.position.set(0, floorY + 0.325, -0.8);
    dev.add(burner);
    [-0.12, 0, 0.12].forEach((ox) => {
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff6a22 }));
      ember.position.set(ox, floorY + 0.98, -0.8);
      dev.add(ember);
    });
    [-2.8, 2.8].forEach((cx) => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 1.65, 8), mats.gold);
      stand.position.set(cx, floorY + 0.825, -1.6);
      dev.add(stand);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), new THREE.MeshBasicMaterial({ color: 0xffdf7a }));
      flame.position.set(cx, floorY + 1.82, -1.6);
      dev.add(flame);
      const baisri = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.95, 8), mats.gold);
      baisri.position.set(cx * 0.72, floorY + 0.48, 1.6);
      dev.add(baisri);
    });

    dev.add(buildPyatthatRoof(14.5, 14.5, 5, floorY + 6.5, mats, true));
    devalayaRec = registerBuilding('หอเทวาลัย (เทวรูปศักดิ์สิทธิ์)', dev, new THREE.Vector3(wx, baseY + 5, wz), 9, 260, ownCol);
  }

  // 7.5 หอแพทย์หลวง (ROYAL INFIRMARY PAVILION at East Courtyard x=28, z=-32)
  let infirmaryRec = null;
  const infirmaryPos = new THREE.Vector3(28, baseY + 0.8, -32);
  {
    const inf = new THREE.Group();
    const lx = 28, lz = 30;
    const wx = lx, wz = complexZ + lz;
    const floorY = 0.8;
    inf.position.set(lx, baseY, lz);
    const ownCol = [];

    const plat = new THREE.Mesh(new THREE.BoxGeometry(13.5, floorY, 13.5), mats.whiteWall);
    plat.position.y = floorY / 2;
    inf.add(plat);
    const stairs = new THREE.Mesh(new THREE.BoxGeometry(3.8, floorY * 0.55, 1.8), mats.gold);
    stairs.position.set(0, floorY * 0.25, 7.2);
    inf.add(stairs);
    buildEnterableHallWalls(inf, 12, 6.2, 12, floorY, mats, ownCol, wx, wz, mats.whiteWall);

    // Medicine shelves, glowing emerald herb lantern & 4 patient beds
    const herbMat = new THREE.MeshStandardMaterial({ color: 0x2d8a5e, roughness: 0.55 });
    const bedMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.85 });
    const woodFrame = new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.8 });
    [-3.6, 3.6].forEach((bx) => {
      [-2.2, 1.6].forEach((bz) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 2.3), woodFrame);
        frame.position.set(bx, floorY + 0.225, bz);
        inf.add(frame);
        const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 2.15), bedMat);
        mattress.position.set(bx, floorY + 0.56, bz);
        inf.add(mattress);
      });
    });
    // Medicine cabinet with emerald herb jars at the back wall
    const medCabinet = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.8, 0.7), woodFrame);
    medCabinet.position.set(0, floorY + 1.4, -4.6);
    inf.add(medCabinet);
    [-1.6, -0.8, 0, 0.8, 1.6].forEach((jx) => {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.48, 8), herbMat);
      jar.position.set(jx, floorY + 3.04, -4.6);
      inf.add(jar);
    });
    const infLantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: 0x6bffb8 }));
    infLantern.position.set(0, floorY + 4.4, 0);
    inf.add(infLantern);
    // Emerald cross crest above entrance
    const signBar1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.36, 0.16), new THREE.MeshBasicMaterial({ color: 0x38d984 }));
    signBar1.position.set(0, floorY + 5.0, 6.2);
    inf.add(signBar1);
    const signBar2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.4, 0.16), new THREE.MeshBasicMaterial({ color: 0x38d984 }));
    signBar2.position.set(0, floorY + 5.0, 6.2);
    inf.add(signBar2);

    inf.add(buildPyatthatRoof(14.5, 14.5, 4, floorY + 6.2, mats, true));
    infirmaryRec = registerBuilding('หอแพทย์หลวง', inf, new THREE.Vector3(wx, baseY + 5, wz), 9, 240, ownCol);
  }

  // 8. Sacred City Barrier Dome (บาเรียศักดิ์สิทธิ์ครอบเมืองทั้งเมือง — starts hidden!)
  const cityBarrierMesh = new THREE.Group();
  cityBarrierMesh.position.set(0, baseY - 2, -62);
  const barrierShell = new THREE.Mesh(
    new THREE.SphereGeometry(62, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({
      color: 0x5ce8ff,
      emissive: new THREE.Color(0x22a8ff),
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  cityBarrierMesh.add(barrierShell);
  const barrierGrid = new THREE.Mesh(
    new THREE.SphereGeometry(62.2, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
  );
  cityBarrierMesh.add(barrierGrid);
  cityBarrierMesh.visible = false;
  scene.add(cityBarrierMesh);

  function restoreFullCity() {
    destructibles.forEach((b) => {
      b.destroyed = false;
      b.group.visible = true;
      b.hp = b.maxHp;
      if (b.colliders) {
        b.colliders.forEach((c) => {
          if (!colliders.includes(c)) colliders.push(c);
        });
      }
    });
    if (cityGateRec) {
      cityGateRec.maxHp = 2400;
      cityGateRec.hp = 2400;
      cityGateRec.destroyed = false;
      cityGateRec.group.visible = true;
    }
  }

  function getStructureFloorY(x, z) {
    if (!hkRec?.destroyed) {
      if (Math.abs(x) < 15.2 && z < -64.5 && z > -95.2) return baseY + 1.6;
      if (Math.abs(x) < 4.2 && z <= -60 && z >= -64.5) {
        return baseY + THREE.MathUtils.clamp((-60 - z) / 4.5, 0, 1) * 1.6;
      }
    }
    if (!leftPavRec?.destroyed && Math.abs(x + 30) < 9.2 && z < -45 && z > -63) return baseY + 0.8;
    if (!rightPavRec?.destroyed && Math.abs(x - 30) < 9.2 && z < -45 && z > -63) return baseY + 0.8;
    if (!devalayaRec?.destroyed && Math.abs(x + 28) < 7.2 && z < -25 && z > -39) return baseY + 0.8;
    if (!infirmaryRec?.destroyed && Math.abs(x - 28) < 7.2 && z < -25 && z > -39) return baseY + 0.8;
    // Walkable battlement wall tops (front, west, east, back)
    if (Math.abs(x) <= 52 && z >= -15.8 && z <= -12.2) return baseY + wallH;
    if (x >= -52.8 && x <= -49.2 && z >= -113 && z <= -12) return baseY + wallH;
    if (x >= 49.2 && x <= 52.8 && z >= -113 && z <= -12) return baseY + wallH;
    if (Math.abs(x) <= 52 && z >= -113.8 && z <= -110.2) return baseY + wallH;
    // Walkable inside staircases at x = -19 and x = +19 (world z = -15.6 down to -24.6)
    if ((Math.abs(x + 19) < 1.8 || Math.abs(x - 19) < 1.8) && z <= -15.6 && z >= -24.6) {
      return baseY + THREE.MathUtils.clamp((z + 24.6) / 9.0, 0, 1) * wallH;
    }
    return null;
  }

  return {
    destructibles,
    colliders,
    palaceLights,
    cannons,
    wallDefenderSpots,
    cityGateRec,
    frontLeftWall,
    frontRightWallA,
    frontRightWallB,
    wallH,
    hkRec,
    leftPavRec,
    rightPavRec,
    devalayaRec,
    devalayaPos,
    infirmaryRec,
    infirmaryPos,
    cityBarrierMesh,
    coverSpots,
    restoreFullCity,
    getStructureFloorY,
    updateCourtyardCraters,
    mats,
  };
}
