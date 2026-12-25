import * as THREE from 'three';

// ============================================================================
// ARTICULATED 3D WAR MOUNTS:
// - ช้างศึก (War Elephant with gilded howdah/platform, tusks, trunk & ears)
// - ม้าศึก (Cavalry Horse with mane, tail & armor blanket)
// - ปืนใหญ่สนาม (Field Cannon for external invading army)
// ============================================================================
const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcf54, roughness: 0.25, metalness: 0.85 });
const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x8a1212, roughness: 0.55 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x452814, roughness: 0.8 });

export function buildWarElephantMesh() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c5b58, roughness: 0.9 });
  const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf5efe0, roughness: 0.3 });

  // Huge body
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.1, 3.8), skinMat);
  body.position.y = 2.6;
  g.add(body);

  // Armored crimson war blanket (ผ้าคลุมหลังช้างศึก)
  const armorCloth = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.05, 2.45), crimsonMat);
  armorCloth.position.set(0, 3.18, -0.1);
  g.add(armorCloth);

  // Gilded royal howdah / war seat (กูบช้างศึกสีทอง)
  const howdahBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 1.65), goldMat);
  howdahBase.position.set(0, 3.82, -0.15);
  g.add(howdahBase);
  [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.6], [0.8, 0.6]].forEach(([px, pz]) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 6), goldMat);
    rail.position.set(px, 4.35, pz);
    g.add(rail);
  });

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, 1.45), skinMat);
  head.position.set(0, 3.1, 2.35);
  g.add(head);

  // Gold forehead armor plate (เกราะหน้าผากช้าง)
  const brow = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.2), goldMat);
  brow.position.set(0, 3.45, 3.05);
  g.add(brow);

  // Flapping ears
  const ears = [];
  [-1.08, 1.08].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 1.05), skinMat);
    ear.position.set(ex, 3.25, 2.1);
    ear.rotation.y = ex > 0 ? 0.35 : -0.35;
    g.add(ear);
    ears.push(ear);
  });

  // Trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.0, 8), skinMat);
  trunk.position.set(0, 2.05, 3.15);
  trunk.rotation.x = -0.35;
  g.add(trunk);

  // Long curved tusks
  [-0.52, 0.52].forEach((tx) => {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.65, 7), tuskMat);
    tusk.position.set(tx, 2.35, 3.35);
    tusk.rotation.x = Math.PI / 2 - 0.35;
    g.add(tusk);
  });

  // 4 sturdy legs
  const legs = [];
  [[-0.78, 1.25], [0.78, 1.25], [-0.78, -1.25], [0.78, -1.25]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 1.75, 8), skinMat);
    leg.position.set(lx, 0.88, lz);
    g.add(leg);
    legs.push(leg);
  });

  return { group: g, legs, trunk, ears, riderOffsetY: 3.95 };
}

export function buildHorseMesh(coatHex = 0x5c361a) {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.78 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.84, 2.1), coatMat);
  body.position.y = 1.28;
  g.add(body);

  // Saddle blanket
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 1.0), crimsonMat);
  saddle.position.y = 1.56;
  g.add(saddle);

  // Neck & Head
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, 0.52), coatMat);
  neck.position.set(0, 1.85, 0.95);
  neck.rotation.x = 0.42;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.78), coatMat);
  head.position.set(0, 2.18, 1.32);
  head.rotation.x = 0.25;
  g.add(head);

  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.16), maneMat);
  mane.position.set(0, 1.92, 0.78);
  mane.rotation.x = 0.42;
  g.add(mane);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.18), maneMat);
  tail.position.set(0, 1.12, -1.16);
  tail.rotation.x = -0.35;
  g.add(tail);

  const legs = [];
  [[-0.3, 0.72], [0.3, 0.72], [-0.3, -0.72], [0.3, -0.72]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.96, 0.18), coatMat);
    leg.position.set(lx, 0.48, lz);
    g.add(leg);
    legs.push(leg);
  });

  return { group: g, legs, riderOffsetY: 1.52 };
}

export function buildFieldCannonMesh() {
  const g = new THREE.Group();
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x3f382d, roughness: 0.35, metalness: 0.85 });
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 2.0), woodMat);
  carriage.position.y = 0.55;
  g.add(carriage);
  [[-0.65, 0.55], [0.65, 0.55], [-0.65, -0.55], [0.65, -0.55]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 10), woodMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.42, wz);
    g.add(w);
  });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 2.8, 10), bronzeMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 1.08, -0.2);
  g.add(barrel);
  return g;
}
