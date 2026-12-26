import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// ============================================================================
// NAROK UNDERWORLD DIMENSION (ขุมนรกภูมิ — Another Dimension at z = 1200!)
// Built with 8 real CC0 GLB models: devil_imp, skeleton_warrior, skull_phantom,
// hell_dragon, gargoyle, hell_gate, hell_torch, hell_spikes!
// 3-STAGE EVENT CHAIN:
//   Stage 1: Battle the Demon & Skeleton Legions across the Lava Sea
//   Stage 2: Shatter the 3 Obsidian Soul Pillars (เสาโซ่ตรวนแห่งกรรม 3 ต้น)
//   Stage 3: Defeat Lord Yama (พญายมราช 7,500 HP) to open the Golden Return Portal!
// ============================================================================
export function buildNarokDimension(scene, externalAssets, vfx, audio, callbacks = {}) {
  const N = externalAssets?.models?.narok || {};
  const lavaTex = externalAssets?.textures?.lava || null;
  const asianWarriorScene = externalAssets?.asianWarriorGLTF?.scene || externalAssets?.humanMaleGLTF?.scene || null;

  const Z0 = 1200; // Isolated dimension far from Overworld!
  const group = new THREE.Group();
  group.position.set(0, 0, Z0);
  group.visible = false; // Zero rendering cost until player enters Narok!
  scene.add(group);

  let active = false;
  let stage = 1; // 1 = demons + pillars, 2 = Yama boss, 3 = escape portal open!
  let yamaSpawned = false;
  let portalOpen = false;
  let lavaOffset = 0;

  // Materials
  const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x1a1216, roughness: 0.72, metalness: 0.35 });
  const ashRockMat = new THREE.MeshStandardMaterial({ color: 0x2a1a1c, roughness: 0.92 });
  const lavaMat = lavaTex
    ? (() => {
        const t = lavaTex.clone();
        t.needsUpdate = true;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(16, 16);
        return new THREE.MeshBasicMaterial({ map: t, color: 0xff5a18 });
      })()
    : new THREE.MeshBasicMaterial({ color: 0xff4500 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb86228, roughness: 0.34, metalness: 0.85 });
  const runeMat = new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x26262b, roughness: 0.5, metalness: 0.8 });

  // 1. Boiling Lava Sea (แม่น้ำลาวา)
  const lavaSea = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), lavaMat);
  lavaSea.rotation.x = -Math.PI / 2;
  lavaSea.position.y = -0.8;
  group.add(lavaSea);

  // 2. Central Volcanic Obsidian Arena Island + Causeway Bridge from Hell Gate
  const mainArena = new THREE.Mesh(new THREE.CylinderGeometry(42, 48, 2.2, 24), obsidianMat);
  mainArena.position.set(0, -0.5, -18);
  group.add(mainArena);

  const southLanding = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 24), obsidianMat);
  southLanding.position.set(0, -0.5, 48);
  group.add(southLanding);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(10, 2.0, 34), obsidianMat);
  bridge.position.set(0, -0.45, 28);
  group.add(bridge);

  // Glowing crimson judgment rune circle in center of arena
  const runeRing = new THREE.Mesh(new THREE.RingGeometry(10, 11.4, 36), runeMat);
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.set(0, 0.65, -18);
  group.add(runeRing);

  // 3. Gates of Hell (hell_gate.glb) + Gargoyles + Flaming Torches + Hell Spikes
  if (N.hellGate) {
    const gate = N.hellGate.clone(true);
    gate.position.set(0, 0.6, 56);
    gate.traverse((c) => {
      if (c.isMesh && c.material) { c.material = c.material.clone(); c.material.color.lerp(new THREE.Color(0x281014), 0.65); }
    });
    group.add(gate);
  }
  [[-6.5, 38], [6.5, 38], [-6.5, 18], [6.5, 18]].forEach(([gx, gz]) => {
    if (N.gargoyle) {
      const gg = N.gargoyle.clone(true);
      gg.position.set(gx, 0.6, gz);
      gg.rotation.y = gx < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(gg);
    }
  });
  [[-4.6, 42], [4.6, 42], [-4.6, 30], [4.6, 30], [-4.6, 18], [4.6, 18], [-16, -2], [16, -2], [-22, -26], [22, -26]].forEach(([tx, tz]) => {
    if (N.hellTorch) {
      const tt = N.hellTorch.clone(true);
      tt.position.set(tx, 0.6, tz);
      group.add(tt);
    }
  });
  [[-12, 8], [12, 8], [-24, -10], [24, -10]].forEach(([sx, sz]) => {
    if (N.hellSpikes) {
      const sp = N.hellSpikes.clone(true);
      sp.position.set(sx, 0.6, sz);
      group.add(sp);
    }
  });

  // 4. Boiling Copper Cauldron (กระทะทองแดง) & Iron-Thorn Kapok Trees (ต้นงิ้วหนามเหล็ก)
  const cauldron = new THREE.Group();
  cauldron.position.set(-18, 0.6, -18);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 2.8, 3.2, 16), copperMat);
  bowl.position.y = 1.6;
  cauldron.add(bowl);
  const soup = new THREE.Mesh(new THREE.CircleGeometry(4.1, 16), lavaMat);
  soup.rotation.x = -Math.PI / 2;
  soup.position.y = 3.15;
  cauldron.add(soup);
  group.add(cauldron);

  [[24, -4], [26, -32], [-28, -32], [-26, 2]].forEach(([kx, kz]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 13, 7), ironMat);
    trunk.position.set(kx, 6.5, kz);
    group.add(trunk);
    for (let s = 0; s < 6; s++) {
      const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.4, 4), ironMat);
      thorn.position.set(kx + Math.cos(s * 1.1) * 0.72, 2.2 + s * 1.6, kz + Math.sin(s * 1.1) * 0.72);
      thorn.rotation.z = Math.cos(s * 1.1) * -1.1;
      group.add(thorn);
    }
  });

  // 5. Hall of Lord Yama (หอพิพากษาพญายม) at North end of Arena
  const yamaThrone = new THREE.Mesh(new THREE.BoxGeometry(8, 3.4, 5), obsidianMat);
  yamaThrone.position.set(0, 2.3, -48);
  group.add(yamaThrone);
  const yamaBackdrop = new THREE.Mesh(new THREE.BoxGeometry(10, 12, 1.5), obsidianMat);
  yamaBackdrop.position.set(0, 6.6, -51);
  group.add(yamaBackdrop);

  // 6. Circling Hellfire Dragons Overhead (hell_dragon.glb)
  const dragons = [];
  if (N.hellDragon) {
    [0, Math.PI].forEach((ph, idx) => {
      const dr = N.hellDragon.clone(true);
      group.add(dr);
      dragons.push({ mesh: dr, phase: ph, radius: 38 + idx * 14, height: 22 + idx * 6, speed: 0.48 - idx * 0.1 });
    });
  }

  // 7. Dramatic Warm Red-Orange Underworld Light inside Narok (1 light, zero lag!)
  const hellLight = new THREE.PointLight(0xff5222, 180, 130, 1.2);
  hellLight.position.set(0, 18, -12);
  group.add(hellLight);

  // 8. Stage 2: 3 Obsidian Soul Pillars (เสาโซ่ตรวนแห่งกรรม 3 ต้น)
  const pillarSpecs = [
    { x: -16, z: -28 },
    { x: 16, z: -28 },
    { x: 0, z: -38 },
  ];
  const soulPillars = pillarSpecs.map((ps, idx) => {
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0.6, ps.z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 9.5, 6), obsidianMat);
    body.position.y = 4.75;
    pg.add(body);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.3, 0),
      new THREE.MeshBasicMaterial({ color: 0xff2a3c })
    );
    core.position.y = 10.6;
    pg.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.12, 8, 20), runeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 6.2;
    pg.add(ring);
    group.add(pg);
    return { idx, group: pg, core, ring, hp: 500, maxHp: 500, destroyed: false, worldPos: new THREE.Vector3(ps.x, 4.5, Z0 + ps.z) };
  });

  // 9. Stage 1: Underworld Demon & Skeleton Legion (10 real CC0 GLBs!)
  const demons = [];
  const demonSpecs = [
    { kind: 'devilImp', x: -8, z: 16, hp: 180, speed: 6.4 },
    { kind: 'devilImp', x: 8, z: 16, hp: 180, speed: 6.4 },
    { kind: 'skeletonWarrior', x: -12, z: -4, hp: 220, speed: 5.8 },
    { kind: 'skeletonWarrior', x: 12, z: -4, hp: 220, speed: 5.8 },
    { kind: 'skeletonWarrior', x: -20, z: -12, hp: 220, speed: 5.8 },
    { kind: 'skeletonWarrior', x: 20, z: -12, hp: 220, speed: 5.8 },
    { kind: 'skullPhantom', x: -10, z: -22, hp: 260, speed: 6.8 },
    { kind: 'skullPhantom', x: 10, z: -22, hp: 260, speed: 6.8 },
    { kind: 'devilImp', x: 0, z: 6, hp: 180, speed: 6.5 },
    { kind: 'skullPhantom', x: 0, z: -16, hp: 280, speed: 6.8 },
  ];
  demonSpecs.forEach((ds) => {
    const proto = N[ds.kind] || N.devilImp || N.skeletonWarrior;
    const mesh = proto
      ? proto.clone(true)
      : new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 1.4), new THREE.MeshStandardMaterial({ color: 0xcc2222 }));
    mesh.position.set(ds.x, 0.6, ds.z);
    group.add(mesh);
    demons.push({
      mesh, kind: ds.kind, homeX: ds.x, homeZ: ds.z, hp: ds.hp, maxHp: ds.hp,
      alive: true, speed: ds.speed, attackCd: 1.0 + Math.random(), bob: Math.random() * 6,
    });
  });

  // 10. Stage 3 Boss: Lord Yama (👑 พญายมราช, 7,500 HP!)
  let yama = null;
  function spawnYama() {
    if (yamaSpawned) return;
    yamaSpawned = true;
    stage = 2;
    const yg = new THREE.Group();
    if (asianWarriorScene) {
      const m = SkeletonUtils.clone(asianWarriorScene);
      const box = new THREE.Box3().setFromObject(m);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      const s = sz.y > 0.01 ? 5.6 / sz.y : 0.025;
      m.scale.setScalar(s);
      const nb = new THREE.Box3().setFromObject(m);
      m.position.y -= nb.min.y;
      m.traverse((c) => {
        if (c.isMesh && c.material) {
          c.material = c.material.clone();
          c.material.color.setHex(0x8a0d16);
          c.material.emissive?.setHex(0x3a0500);
        }
      });
      yg.add(m);
    } else {
      const fallback = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 5.2, 10), new THREE.MeshStandardMaterial({ color: 0x8a0d16 }));
      fallback.position.y = 2.6;
      yg.add(fallback);
    }
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.18, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
    );
    halo.position.set(0, 4.6, -1.2);
    yg.add(halo);
    yg.position.set(0, 0.6, -34);
    group.add(yg);
    yama = { group: yg, halo, hp: 7500, maxHp: 7500, alive: true, attackCd: 2.0 };
    audio.playVoice?.('yama_challenge', 20000);
    if (callbacks.showToast) callbacks.showToast('👹🔥 เสาโซ่ตรวนแห่งกรรมพังสิ้น! "พญายมราช" เสด็จมาพิพากษาเจ้าแล้ว (7,500 HP)!');
  }

  // 11. Victory Escape Portal (ประตูหวนคืนโลกมนุษย์)
  const portal = new THREE.Group();
  portal.position.set(0, 0.6, -42);
  const pRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.36, 10, 32), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  pRing.position.y = 4.2;
  portal.add(pRing);
  const pCore = new THREE.Mesh(
    new THREE.CircleGeometry(3.5, 28),
    new THREE.MeshBasicMaterial({ color: 0xfff5c0, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  pCore.position.y = 4.2;
  portal.add(pCore);
  portal.visible = false;
  group.add(portal);

  function resetNarok() {
    stage = 1;
    yamaSpawned = false;
    portalOpen = false;
    portal.visible = false;
    if (yama) { group.remove(yama.group); yama = null; }
    soulPillars.forEach((p) => { p.destroyed = false; p.hp = p.maxHp; p.group.visible = true; });
    demons.forEach((d) => { d.alive = true; d.hp = d.maxHp; d.mesh.visible = true; d.mesh.position.set(d.homeX, 0.6, d.homeZ); });
  }

  const getGroundY = (x, z) => {
    const lz = z - Z0;
    if (Math.hypot(x, lz + 18) <= 44) return 0.6;
    if (Math.abs(x) <= 6.2 && lz >= 10 && lz <= 46) return 0.6;
    if (Math.abs(x) <= 12 && lz >= 36 && lz <= 62) return 0.6;
    return -0.2;
  };

  function damageInRadius(center, radius, dmg) {
    if (!active) return false;
    let hit = false;
    const wp = new THREE.Vector3();
    demons.forEach((d) => {
      if (!d.alive) return;
      d.mesh.getWorldPosition(wp);
      if (wp.distanceTo(center) <= radius + 1.5) {
        d.hp -= dmg;
        hit = true;
        vfx.spawnSparks(wp.clone().add(new THREE.Vector3(0, 1.2, 0)), 8, 8, 0xff5a18);
        if (d.hp <= 0) {
          d.alive = false;
          d.mesh.visible = false;
          vfx.spawnExplosion(wp, 5, false);
          if (callbacks.onKill) callbacks.onKill({ type: 'narok_demon' });
        }
      }
    });
    soulPillars.forEach((p) => {
      if (p.destroyed) return;
      if (p.worldPos.distanceTo(center) <= radius + 2.8) {
        p.hp -= dmg;
        hit = true;
        vfx.spawnSparks(p.worldPos, 10, 9, 0xff3344);
        if (p.hp <= 0) {
          p.destroyed = true;
          p.group.visible = false;
          vfx.spawnExplosion(p.worldPos, 16, true);
          audio.playExplosion?.(true);
          const broken = soulPillars.filter((x) => x.destroyed).length;
          if (callbacks.showToast) callbacks.showToast(`🔥 เสาโซ่ตรวนแห่งกรรมพังทลายแล้ว (${broken}/3)!`);
          if (broken >= 3) spawnYama();
        }
      }
    });
    if (yama && yama.alive) {
      yama.group.getWorldPosition(wp);
      if (wp.distanceTo(center) <= radius + 3.2) {
        yama.hp -= dmg;
        hit = true;
        vfx.spawnSparks(wp.clone().add(new THREE.Vector3(0, 2.8, 0)), 12, 10, 0xffaa22);
        if (yama.hp <= 0) {
          yama.alive = false;
          yama.group.visible = false;
          vfx.spawnExplosion(wp, 30, true);
          audio.playNuclearBoom?.();
          stage = 3;
          portalOpen = true;
          portal.visible = true;
          audio.playVoice?.('narok_escape', 20000);
          if (callbacks.showToast) callbacks.showToast('✨👑 พิพากษาสำเร็จ! เอาชนะพญายมราชแล้ว! เดินเข้าประตูทองเพื่อกลับสู่โลกมนุษย์!');
        }
      }
    }
    return hit;
  }

  return {
    isActive: () => active,
    getSpawnPos: () => new THREE.Vector3(0, 2.5, Z0 + 46),
    getGroundY,
    damageInRadius,
    getStatusLabel: () => {
      if (portalOpen) return '✨ ประตูหวนคืนโลกมนุษย์เปิดแล้ว! (เดินเข้าไปหรือกด B)';
      if (yamaSpawned && yama?.alive) return `👹 มหาศึกพญายมราช (${Math.max(0, Math.round(yama.hp))} HP)`;
      const broken = soulPillars.filter((p) => p.destroyed).length;
      return `🔥 นรกภูมิ — ทำลายเสาโซ่ตรวนแห่งกรรม (${broken}/3)`;
    },
    enter() {
      active = true;
      group.visible = true;
      resetNarok();
      audio.playVoice?.('narok_enter', 15000);
      if (callbacks.showToast) callbacks.showToast('🔥💀 เจ้าถูกฉุดลงสู่ขุมนรกภูมิแล้ว! ทำลายเสาโซ่ตรวนแห่งกรรม 3 ต้นเพื่อพบพญายมราช!');
    },
    exit() {
      active = false;
      group.visible = false;
    },
    isAtEscapePortal: (playerPos) => {
      if (!portalOpen) return false;
      return Math.hypot(playerPos.x, playerPos.z - (Z0 - 42)) < 5.5;
    },
    update(dt, playerPos) {
      if (!active) return;
      lavaOffset += dt * 0.08;
      if (lavaMat.map) lavaMat.map.offset.set(lavaOffset, lavaOffset * 0.6);
      runeRing.rotation.z += dt * 0.35;

      dragons.forEach((d) => {
        d.phase += dt * d.speed;
        const x = Math.cos(d.phase) * d.radius;
        const z = -18 + Math.sin(d.phase) * d.radius;
        d.mesh.position.set(x, d.height + Math.sin(d.phase * 3) * 2.5, z);
        d.mesh.rotation.y = -d.phase;
      });

      soulPillars.forEach((p) => {
        if (p.destroyed) return;
        p.core.rotation.y += dt * 2.2;
        p.ring.rotation.z -= dt * 1.4;
      });

      const wp = new THREE.Vector3();
      demons.forEach((d) => {
        if (!d.alive) return;
        d.bob += dt * 4;
        d.mesh.getWorldPosition(wp);
        const dx = playerPos.x - wp.x;
        const dz = playerPos.z - wp.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 62 && dist > 2.4) {
          d.mesh.position.x += (dx / dist) * d.speed * dt;
          d.mesh.position.z += (dz / dist) * d.speed * dt;
          d.mesh.rotation.y = Math.atan2(dx, dz);
        }
        d.mesh.position.y = 0.6 + (d.kind === 'skullPhantom' ? 1.2 + Math.sin(d.bob) * 0.45 : Math.abs(Math.sin(d.bob)) * 0.16);
      });

      if (yama && yama.alive) {
        yama.halo.rotation.z += dt * 1.8;
        yama.group.getWorldPosition(wp);
        const dx = playerPos.x - wp.x;
        const dz = playerPos.z - wp.z;
        const dist = Math.hypot(dx, dz);
        yama.group.rotation.y = Math.atan2(dx, dz);
        if (dist > 6.0) {
          yama.group.position.x += (dx / dist) * 5.2 * dt;
          yama.group.position.z += (dz / dist) * 5.2 * dt;
        }
        yama.attackCd -= dt;
        if (yama.attackCd <= 0) {
          yama.attackCd = 3.2;
          vfx.spawnExplosion(playerPos.clone(), 6, false);
          if (callbacks.onPlayerKnockback) {
            const kDir = new THREE.Vector3(dx, 0, dz).normalize().multiplyScalar(-18);
            kDir.y = 11;
            callbacks.onPlayerKnockback(kDir);
          }
        }
      }

      if (portalOpen) {
        portal.children[0].rotation.z += dt * 1.8;
      }
    },
  };
}
