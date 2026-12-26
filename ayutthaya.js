import * as THREE from 'three';

// ============================================================================
// AYUTTHAYA-STYLE RIVER MOAT (แม่น้ำล้อมเมือง), WOODEN BRIDGES (สะพานไม้)
// & DESTRUCTIBLE RIVERSIDE THAI STILT HOUSES (บ้านริมน้ำทรงไทย)
// ============================================================================
function buildThaiStiltHouse(mats) {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.85 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.9 });
  const thatchRoofMat = new THREE.MeshStandardMaterial({ color: 0x8c3c1e, roughness: 0.82 });

  // 4 Wooden Stilts raising the house above the riverbank
  [[-2.2, -1.8], [2.2, -1.8], [-2.2, 1.8], [2.2, 1.8]].forEach(([sx, sz]) => {
    const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.0, 6), darkWoodMat);
    stilt.position.set(sx, 1.0, sz);
    g.add(stilt);
  });

  // Raised wooden deck / veranda
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 4.8), woodMat);
  deck.position.y = 2.05;
  g.add(deck);

  // Teak house walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.8, 3.8), woodMat);
  walls.position.set(0, 3.55, -0.2);
  g.add(walls);

  // Door & window frames
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.8, 0.14), darkWoodMat);
  door.position.set(0, 3.05, 1.72);
  g.add(door);
  [-1.4, 1.4].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.12), mats.gold);
    win.position.set(wx, 3.65, 1.72);
    g.add(win);
  });

  // Stepped Thai gabled roof (4-sided pitched prism)
  const roofGeo = new THREE.CylinderGeometry(0.25, 3.8, 2.6, 4, 1);
  roofGeo.rotateY(Math.PI / 4);
  roofGeo.scale(1.18, 1, 0.96);
  const roof = new THREE.Mesh(roofGeo, thatchRoofMat);
  roof.position.set(0, 6.1, -0.15);
  g.add(roof);

  // Front wooden ladder steps
  const stair = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 2.4), darkWoodMat);
  stair.position.set(0, 1.05, 2.95);
  stair.rotation.x = 0.72;
  g.add(stair);

  return g;
}

function buildWoodenBridge(width, length, mats) {
  const g = new THREE.Group();
  const plankMat = new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.85 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x452814, roughness: 0.9 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.35, length), plankMat);
  deck.position.y = 0.1;
  g.add(deck);

  [-width / 2 + 0.25, width / 2 - 0.25].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.95, length), railMat);
    rail.position.set(rx, 0.68, 0);
    g.add(rail);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, length), mats.gold);
    topCap.position.set(rx, 1.18, 0);
    g.add(topCap);
  });

  return g;
}

// Shared Realistic Animated Water Normal-Map Material (reflects sky & sunlight with scrolling ripples!)
export function createRealisticWaterMaterial(colorHex = 0x16789c, emissiveHex = 0x052c40, repeatX = 12, repeatY = 12) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      heights[y * size + x] =
        Math.sin(u * 3 + v * 2) * 0.4 +
        Math.cos(u * 5 - v * 4) * 0.28 +
        Math.sin(u * 9 + v * 7) * 0.18 +
        Math.cos(u * 14 - v * 11) * 0.14;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = heights[y * size + ((x - 1 + size) % size)];
      const hR = heights[y * size + ((x + 1) % size)];
      const hD = heights[((y - 1 + size) % size) * size + x];
      const hU = heights[((y + 1) % size) * size + x];
      const dx = (hL - hR) * 1.4;
      const dy = (hD - hU) * 1.4;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz) || 1;
      const idx = (y * size + x) * 4;
      d[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const normalMap = new THREE.CanvasTexture(c);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);

  const material = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: new THREE.Color(emissiveHex),
    emissiveIntensity: 0.22,
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.08,
    metalness: 0.68,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });

  let phase = 0;
  return {
    material,
    normalMap,
    update(dt) {
      phase += dt;
      normalMap.offset.x += dt * 0.045;
      normalMap.offset.y += dt * 0.032;
      material.emissiveIntensity = 0.2 + Math.sin(phase * 1.4) * 0.06;
    },
  };
}

export function buildAyutthayaRiverAndVillage(scene, mats, baseY = 0.8) {
  const waterLevel = baseY - 0.38;
  const riverWater = createRealisticWaterMaterial(0x16789c, 0x052c40, 14, 4);
  const riverMat = riverWater.material;

  // 4 Connected Subdivided Moat Channels (water dips smoothly into craters!)
  const moatSegments = [
    { w: 146, d: 13, x: 0, z: 5.5, sx: 36, sz: 4 },
    { w: 146, d: 13, x: 0, z: -122.5, sx: 36, sz: 4 },
    { w: 13, d: 118, x: -66.5, z: -58.5, sx: 4, sz: 32 },
    { w: 13, d: 118, x: 66.5, z: -58.5, sx: 4, sz: 32 },
  ];

  const waterMeshes = [];
  moatSegments.forEach((seg) => {
    const geo = new THREE.PlaneGeometry(seg.w, seg.d, seg.sx, seg.sz);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, riverMat);
    m.position.set(seg.x, waterLevel, seg.z);
    scene.add(m);
    waterMeshes.push(m);
  });

  function deformMoatForCraters(craterSpecs = []) {
    if (!craterSpecs.length) return;
    waterMeshes.forEach((m) => {
      const pos = m.geometry.attributes.position;
      let dirty = false;
      for (let i = 0; i < pos.count; i++) {
        const wx = m.position.x + pos.getX(i);
        const wz = m.position.z + pos.getZ(i);
        for (let j = 0; j < craterSpecs.length; j++) {
          const s = craterSpecs[j];
          const d = Math.hypot(wx - s.center.x, wz - s.center.z);
          if (d < s.radius * 1.2) {
            const t = d / (s.radius * 1.2);
            const dip = Math.cos(t * Math.PI * 0.5) * Math.min(2.8, s.depth * 0.65);
            const nextY = Math.min(pos.getY(i), -dip);
            if (nextY !== pos.getY(i)) {
              pos.setY(i, nextY);
              dirty = true;
            }
          }
        }
      }
      if (dirty) {
        pos.needsUpdate = true;
        m.geometry.computeVertexNormals();
      }
    });
  }

  function resetMoat() {
    waterMeshes.forEach((m) => {
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, 0);
      pos.needsUpdate = true;
      m.geometry.computeVertexNormals();
    });
  }

  // Wooden Bridges crossing the river moat
  // 1. Main Front Bridge (leading straight to City Gate)
  const frontBridge = buildWoodenBridge(11.5, 16, mats);
  frontBridge.position.set(0, baseY - 0.1, 5.5);
  scene.add(frontBridge);

  // 2. West & East Side Bridges
  const westBridge = buildWoodenBridge(8.5, 16, mats);
  westBridge.rotation.y = Math.PI / 2;
  westBridge.position.set(-66.5, baseY - 0.1, -60);
  scene.add(westBridge);

  const eastBridge = buildWoodenBridge(8.5, 16, mats);
  eastBridge.rotation.y = Math.PI / 2;
  eastBridge.position.set(66.5, baseY - 0.1, -60);
  scene.add(eastBridge);

  // Riverside Thai Stilt Houses (บ้านริมน้ำ — Destructible!)
  const houseSpecs = [
    { x: -24, z: 18, rotY: 0.15 },
    { x: -35, z: 22, rotY: 0.3 },
    { x: -46, z: 18, rotY: -0.1 },
    { x: -30, z: 32, rotY: 0.05 },
    { x: 24, z: 18, rotY: -0.15 },
    { x: 35, z: 22, rotY: -0.25 },
    { x: 46, z: 18, rotY: 0.12 },
    { x: 30, z: 32, rotY: -0.05 },
  ];

  const houses = [];
  const villagerHomes = [];
  houseSpecs.forEach((hs, idx) => {
    const hMesh = buildThaiStiltHouse(mats);
    hMesh.position.set(hs.x, baseY - 0.2, hs.z);
    hMesh.rotation.y = hs.rotY;
    scene.add(hMesh);
    houses.push({
      name: `บ้านริมน้ำ #${idx + 1}`,
      group: hMesh,
      worldPos: new THREE.Vector3(hs.x, baseY + 2.5, hs.z),
      radius: 4.2,
      hp: 85,
      maxHp: 85,
      destroyed: false,
      colliders: [{ minX: hs.x - 2.6, maxX: hs.x + 2.6, minZ: hs.z - 2.3, maxZ: hs.z + 2.3 }],
      isCityWall: false,
      isRiversideHouse: true,
    });
    villagerHomes.push({ x: hs.x, z: hs.z + 4.2 });
  });

  function isOnBridge(x, z) {
    // Main front bridge (leading straight to City Gate)
    if (Math.abs(x) <= 5.75 && z >= -2.5 && z <= 13.5) return true;
    // West side bridge
    if (x >= -74.5 && x <= -58.5 && z >= -64.25 && z <= -55.75) return true;
    // East side bridge
    if (x >= 58.5 && x <= 74.5 && z >= -64.25 && z <= -55.75) return true;
    return false;
  }

  function isInRiver(x, z) {
    if (isOnBridge(x, z)) return false;
    // South / Front river channel
    if (Math.abs(x) <= 73 && z >= -1.0 && z <= 12.0) return true;
    // North / Back river channel
    if (Math.abs(x) <= 73 && z >= -129.0 && z <= -116.0) return true;
    // West / Left river channel
    if (x >= -73.0 && x <= -60.0 && z >= -117.5 && z <= 0.5) return true;
    // East / Right river channel
    if (x >= 60.0 && x <= 73.0 && z >= -117.5 && z <= 0.5) return true;
    return false;
  }

  return {
    houses,
    villagerHomes,
    waterLevel,
    baseY,
    waterMaterial: riverMat,
    isOnBridge,
    isInRiver,
    deformMoatForCraters,
    resetMoat,
    update(dt) {
      riverWater.update(dt);
    },
  };
}
