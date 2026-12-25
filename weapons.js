import * as THREE from 'three';

// ============================================================================
// DETAILED 3D WEAPON MODELS: Curved Thai Royal Sword (พระแสงดาบ),
// Ancient Flintlock Musket (ปืนคาบศิลา), Spear, Bow & Mystic Staff
// ============================================================================
const sharedMats = {
  steel: new THREE.MeshStandardMaterial({ color: 0xe2ebf5, metalness: 0.94, roughness: 0.16 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x32373d, metalness: 0.88, roughness: 0.28 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xffd24c, metalness: 0.9, roughness: 0.22 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x4f2a14, roughness: 0.72, metalness: 0.05 }),
  gripRed: new THREE.MeshStandardMaterial({ color: 0x6e0e0e, roughness: 0.65 }),
};

// 1. Curved Thai Royal Saber (ดาบไทยทรงโค้ง + กระบังทอง + ด้ามพันแดง)
export function createDetailedThaiSword(scale = 1.0) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  // Curved blade silhouette extruded in 3D
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(0.055, 0);
  bladeShape.quadraticCurveTo(0.068, 0.52, 0.125, 0.96); // curved cutting edge
  bladeShape.lineTo(0.075, 1.12); // sharp tip
  bladeShape.quadraticCurveTo(0.025, 0.56, 0, 0); // spine
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  bladeGeo.center();
  const blade = new THREE.Mesh(bladeGeo, sharedMats.steel);
  blade.position.set(0.02, 0.68, 0);
  blade.castShadow = true;
  g.add(blade);

  // Ornate Golden Guard (กระบังดาบ)
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.045, 10), sharedMats.gold);
  guard.position.y = 0.11;
  g.add(guard);
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.04), sharedMats.gold);
  crossBar.position.y = 0.11;
  g.add(crossBar);

  // Wrapped Crimson Hilt + Gold Rings
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.027, 0.24, 10), sharedMats.gripRed);
  grip.position.y = -0.02;
  g.add(grip);
  [-0.08, 0.04].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 12), sharedMats.gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);
  });

  // Lotus Golden Pommel (หัวด้ามบัวตูม)
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.085, 8), sharedMats.gold);
  pommel.rotation.x = Math.PI;
  pommel.position.y = -0.17;
  g.add(pommel);

  return g;
}

// 2. Detailed Ancient Flintlock Musket / Rifle (ปืนคาบศิลาโบราณ)
export function createDetailedFlintlockGun(scale = 1.0) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  // Sculpted wooden buttstock (พานท้ายปืน)
  const butt = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.14, 0.36), sharedMats.wood);
  butt.position.set(0, -0.04, 0.34);
  butt.rotation.x = 0.18;
  g.add(butt);

  // Fore-stock (รางปืนไม้)
  const foreStock = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.075, 0.88), sharedMats.wood);
  foreStock.position.set(0, -0.01, -0.22);
  g.add(foreStock);

  // Long Iron Barrel (ลำกล้องเหล็ก)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.08, 12), sharedMats.darkSteel);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.042, -0.36);
  barrel.castShadow = true;
  g.add(barrel);

  // Ramrod underneath barrel (ไม้แยงดินปืน)
  const ramrod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 6), sharedMats.steel);
  ramrod.rotation.x = Math.PI / 2;
  ramrod.position.set(0, -0.03, -0.35);
  g.add(ramrod);

  // 3 Brass Barrel Bands (ปลอกรัดลำกล้องทองเหลือง)
  [-0.08, -0.4, -0.72].forEach((bz) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.09, 0.045), sharedMats.gold);
    band.position.set(0, 0.015, bz);
    g.add(band);
  });

  // Flintlock Hammer & Flash Pan (นกสับคาบศิลา)
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.06, 0.14), sharedMats.gold);
  lockPlate.position.set(0.035, 0.02, 0.08);
  g.add(lockPlate);
  const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.075, 0.03), sharedMats.darkSteel);
  hammer.position.set(0.042, 0.065, 0.1);
  hammer.rotation.x = -0.35;
  g.add(hammer);

  // Trigger Guard (โกร่งไก)
  const tGuard = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 10, Math.PI), sharedMats.gold);
  tGuard.rotation.y = Math.PI / 2;
  tGuard.rotation.z = Math.PI;
  tGuard.position.set(0, -0.055, 0.12);
  g.add(tGuard);

  // Front Sight (ศูนย์หน้า)
  const sight = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.028, 4), sharedMats.gold);
  sight.position.set(0, 0.072, -0.86);
  g.add(sight);

  // Muzzle Flash Node (attached at barrel tip)
  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0 })
  );
  muzzleFlash.position.set(0, 0.042, -0.94);
  muzzleFlash.name = 'muzzleFlash';
  g.add(muzzleFlash);

  return g;
}

// 3. Detailed Royal Spear (หอกทอง)
export function createDetailedSpear(scale = 1.0) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 2.3, 8), sharedMats.wood);
  shaft.position.y = 0.6;
  g.add(shaft);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.12, 8), sharedMats.gold);
  collar.position.y = 1.72;
  g.add(collar);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.42, 4), sharedMats.steel);
  tip.position.y = 1.98;
  g.add(tip);
  return g;
}

// 4. Detailed Recurve Bow (ธนูโบราณ)
export function createDetailedBow(scale = 1.0) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.032, 8, 16, Math.PI), sharedMats.wood);
  bow.rotation.y = Math.PI / 2;
  g.add(bow);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1.1, 4), new THREE.MeshBasicMaterial({ color: 0xeee5d3 }));
  g.add(str);
  return g;
}

// 5. Sorcerer Mystic Staff (ไม้เท้าพ่อมด)
export function createDetailedStaff(scale = 1.0) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 2.1, 8), sharedMats.wood);
  pole.position.y = 0.55;
  g.add(pole);
  const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 12), sharedMats.gold);
  cradle.position.y = 1.66;
  g.add(cradle);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshBasicMaterial({ color: 0xd06bff }));
  orb.position.y = 1.66;
  g.add(orb);
  return g;
}

// 6. Detailed Ancient Royal Shield (โล่ดั้งโบราณ)
export function createDetailedShield(scale = 1.0, faceHex = 0x7d1212) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const faceMat = new THREE.MeshStandardMaterial({ color: faceHex, roughness: 0.45, metalness: 0.25 });

  // Slightly domed circular shield body
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.055, 16), faceMat);
  disc.rotation.x = Math.PI / 2;
  g.add(disc);

  // Golden reinforced rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.038, 8, 18), sharedMats.gold);
  g.add(rim);

  // Central bronze/gold boss dome & spike
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), sharedMats.gold);
  boss.rotation.x = Math.PI / 2;
  boss.position.z = 0.025;
  g.add(boss);

  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), sharedMats.steel);
  spike.rotation.x = Math.PI / 2;
  spike.position.z = 0.16;
  g.add(spike);

  // Decorative gold studs around shield face
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), sharedMats.gold);
    stud.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.03);
    g.add(stud);
  }

  return g;
}
