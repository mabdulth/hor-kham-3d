import * as THREE from 'three';

// ============================================================================
// WILDLIFE MANAGER: Lightweight Articulated 3D Forest Animals (60 FPS!)
// - กวางป่า (Forest Deer) with antlers
// - เสือโคร่ง (Forest Tiger) with stripes & tail
// - หมูป่า (Wild Boar) with tusks
// All roam, flee on loud combat/player proximity, and die with blood splatter!
// ============================================================================
function createAnimalLabel(text) {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 48;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(20, 32, 18, 0.68)';
  ctx.beginPath();
  ctx.roundRect(10, 8, 200, 32, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 230, 140, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#e8ffcf';
  ctx.font = 'bold 20px Segoe UI, Sarabun, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 110, 25);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.75, 0.38, 1);
  return sp;
}

function buildDeerMesh() {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0xb07c4a, roughness: 0.85 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe6d2b5, roughness: 0.9 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 1.32), furMat);
  body.position.y = 0.92;
  group.add(body);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.3), furMat);
  neck.position.set(0, 1.3, 0.54);
  neck.rotation.x = 0.25;
  group.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.44), furMat);
  head.position.set(0, 1.58, 0.72);
  group.add(head);

  // Antlers
  [-0.1, 0.1].forEach((ax) => {
    const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.45, 5), antlerMat);
    a1.position.set(ax * 1.4, 1.88, 0.62);
    a1.rotation.z = ax > 0 ? -0.35 : 0.35;
    a1.rotation.x = -0.2;
    group.add(a1);
  });

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), bellyMat);
  tail.position.set(0, 0.98, -0.7);
  group.add(tail);

  const legs = [];
  [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.45], [0.2, -0.45]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.14), furMat);
    leg.position.set(lx, 0.34, lz);
    group.add(leg);
    legs.push(leg);
  });

  const lbl = createAnimalLabel('🦌 กวางป่า');
  lbl.position.y = 2.25;
  group.add(lbl);

  return { group, legs };
}

function buildTigerMesh() {
  const group = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xd97324, roughness: 0.75 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x24160e, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.54, 1.55), orangeMat);
  body.position.y = 0.78;
  group.add(body);

  // Dark stripes across back
  [-0.45, -0.15, 0.15, 0.45].forEach((sz) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 0.08), stripeMat);
    stripe.position.set(0, 0.89, sz);
    group.add(stripe);
  });

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.44), orangeMat);
  head.position.set(0, 0.98, 0.88);
  group.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.18), new THREE.MeshStandardMaterial({ color: 0xf2dfc8 }));
  snout.position.set(0, 0.9, 1.12);
  group.add(snout);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.95), orangeMat);
  tail.position.set(0, 0.84, -1.15);
  tail.rotation.x = -0.35;
  group.add(tail);

  const legs = [];
  [[-0.22, 0.52], [0.22, 0.52], [-0.22, -0.52], [0.22, -0.52]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.18), orangeMat);
    leg.position.set(lx, 0.27, lz);
    group.add(leg);
    legs.push(leg);
  });

  const lbl = createAnimalLabel('🐅 เสือโคร่ง');
  lbl.position.y = 1.65;
  group.add(lbl);

  return { group, legs };
}

function buildBoarMesh() {
  const group = new THREE.Group();
  const hideMat = new THREE.MeshStandardMaterial({ color: 0x45352b, roughness: 0.92 });
  const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf2ebd9, roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.54, 1.15), hideMat);
  body.position.y = 0.58;
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), hideMat);
  head.position.set(0, 0.62, 0.68);
  group.add(head);

  // Tusks
  [-0.14, 0.14].forEach((tx) => {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 5), tuskMat);
    tusk.position.set(tx, 0.54, 0.92);
    tusk.rotation.x = 0.7;
    group.add(tusk);
  });

  const legs = [];
  [[-0.22, 0.36], [0.22, 0.36], [-0.22, -0.36], [0.22, -0.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.14), hideMat);
    leg.position.set(lx, 0.18, lz);
    group.add(leg);
    legs.push(leg);
  });

  const lbl = createAnimalLabel('🐗 หมูป่า');
  lbl.position.y = 1.45;
  group.add(lbl);

  return { group, legs };
}

export class WildlifeManager {
  constructor(scene, getGroundY, vfx, onKill) {
    this.scene = scene;
    this.getGroundY = getGroundY;
    this.vfx = vfx;
    this.onKill = onKill;
    this.animals = [];
  }

  spawnAll() {
    const spots = [
      // Deer
      { type: 'deer', x: -24, z: 22 }, { type: 'deer', x: -30, z: 32 },
      { type: 'deer', x: 26, z: 28 }, { type: 'deer', x: 34, z: 14 },
      { type: 'deer', x: -64, z: -22 }, { type: 'deer', x: 66, z: -18 },
      // Tigers
      { type: 'tiger', x: -38, z: 42 }, { type: 'tiger', x: 40, z: 38 },
      { type: 'tiger', x: -68, z: -48 }, { type: 'tiger', x: 68, z: -42 },
      // Boars
      { type: 'boar', x: -16, z: 42 }, { type: 'boar', x: 18, z: 46 },
      { type: 'boar', x: -26, z: 54 }, { type: 'boar', x: 24, z: 58 },
    ];

    spots.forEach((s) => {
      const built = s.type === 'deer' ? buildDeerMesh() : (s.type === 'tiger' ? buildTigerMesh() : buildBoarMesh());
      const y = this.getGroundY(s.x, s.z);
      built.group.position.set(s.x, y, s.z);
      built.group.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(built.group);

      this.animals.push({
        type: s.type,
        group: built.group,
        legs: built.legs,
        hp: s.type === 'tiger' ? 95 : 55,
        alive: true,
        deathTime: 0,
        speed: s.type === 'deer' ? 4.4 : (s.type === 'tiger' ? 5.0 : 3.6),
        dirAngle: Math.random() * Math.PI * 2,
        turnTimer: 2 + Math.random() * 4,
        walkPhase: Math.random() * 6,
      });
    });
  }

  damageInRadius(center, radius, dmg) {
    this.animals.forEach((a) => {
      if (!a.alive) return;
      if (a.group.position.distanceTo(center) <= radius) {
        a.hp -= dmg;
        this.vfx.spawnBloodSplatter(a.group.position.clone().add(new THREE.Vector3(0, 0.75, 0)), 8);
        if (a.hp <= 0) {
          a.alive = false;
          a.deathTime = 0;
          this.vfx.spawnBloodPool(a.group.position);
          if (this.onKill) this.onKill(a);
        } else {
          // Flee away from hit!
          const dx = a.group.position.x - center.x;
          const dz = a.group.position.z - center.z;
          a.dirAngle = Math.atan2(dx, dz);
          a.turnTimer = 3.5;
        }
      }
    });
  }

  update(dt, playerPos) {
    this.animals.forEach((a) => {
      if (!a.alive) {
        if (a.deathTime < 0.55) {
          a.deathTime += dt;
          const t = Math.min(1, a.deathTime / 0.5);
          a.group.rotation.z = t * (Math.PI / 2);
        }
        return;
      }

      const dPlayer = a.group.position.distanceTo(playerPos);
      let moveSpeed = a.speed * 0.48;

      // Deer & Boar flee from close player; Tiger holds ground/prowls faster
      if (dPlayer < 12 && a.type !== 'tiger') {
        a.dirAngle = Math.atan2(a.group.position.x - playerPos.x, a.group.position.z - playerPos.z);
        moveSpeed = a.speed * 1.35;
      } else {
        a.turnTimer -= dt;
        if (a.turnTimer <= 0) {
          a.turnTimer = 2.5 + Math.random() * 4.5;
          a.dirAngle += (Math.random() - 0.5) * 2.2;
        }
      }

      const nx = a.group.position.x + Math.sin(a.dirAngle) * moveSpeed * dt;
      const nz = a.group.position.z + Math.cos(a.dirAngle) * moveSpeed * dt;

      // Keep animals in forest outside palace inner compound
      const inPalace = Math.abs(nx) < 55 && nz < -10 && nz > -115;
      if (inPalace || Math.abs(nx) > 120 || Math.abs(nz) > 120) {
        a.dirAngle += Math.PI * 0.75;
      } else {
        a.group.position.x = nx;
        a.group.position.z = nz;
        a.group.position.y = this.getGroundY(nx, nz);
        a.group.rotation.y = a.dirAngle;

        a.walkPhase += dt * (moveSpeed * 3.1);
        a.legs[0].rotation.x = Math.sin(a.walkPhase) * 0.45;
        a.legs[1].rotation.x = -Math.sin(a.walkPhase) * 0.45;
        a.legs[2].rotation.x = -Math.sin(a.walkPhase) * 0.45;
        a.legs[3].rotation.x = Math.sin(a.walkPhase) * 0.45;
      }
    });
  }
}
