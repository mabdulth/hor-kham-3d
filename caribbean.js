import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { createRealisticWaterMaterial } from './ayutthaya.js?v=21';

// ============================================================================
// CARIBBEAN OCEAN WORLD (มหาสมุทรแคริบเบียน):
// - Massive reflective turquoise sea using animated normal-map ripples
// - Real Black Pearl (pirate) & Dutch Galleon (navy/player) 3D ship models
// - Walkable ship decks (walk freely, ride moving ships, board enemy ships!)
// - Armed deck crewmen on every pirate & navy ship
// - Dynamic Pirate vs Royal Navy Naval Battles & Coastal Fortress Cannon Duels
// ============================================================================
export function buildCaribbeanWorld(scene, externalAssets, vfx, audio, callbacks = {}) {
  const seaLevel = -0.35;
  const shipProto = externalAssets?.models?.ship || null;
  const cannonProto = externalAssets?.models?.cannon || null;
  const barrelProto = externalAssets?.models?.barrel || null;
  const humanMaleProto = externalAssets?.humanMaleGLTF?.scene || externalAssets?.soldierGLTF?.scene || null;
  const harborPos = new THREE.Vector3(128, 0.8, -30);
  const caribbeanRoot = new THREE.Group();
  scene.add(caribbeanRoot);
  let zoneEnabled = true;

  function makeShipMesh(faction = 'navy') {
    const g = new THREE.Group();
    if (shipProto) {
      const s = shipProto.clone(true);
      s.scale.setScalar(1.0);
      // CRITICAL: dutch_ship_medium.gltf hull length (24.07m) lies along local X, width (6.81m) along Z!
      // Rotate +90° Y so every ship sails bow-first along local +Z, matching getShipDeckInfo & crew centerline!
      s.rotation.y = Math.PI / 2;
      if (faction === 'pirate') {
        const darkHull = new THREE.Color(0x16141a);
        const darkSail = new THREE.Color(0x281e22);
        s.traverse((child) => {
          if (child.isMesh && child.material) {
            child.material = child.material.clone();
            const isSail = /sail|cloth|canvas/i.test(child.name) || /sail|cloth|canvas/i.test(child.material.name || '');
            child.material.color.lerp(isSail ? darkSail : darkHull, isSail ? 0.65 : 0.72);
          }
        });
      }
      g.add(s);
    } else {
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(6, 3.2, 18),
        new THREE.MeshStandardMaterial({ color: faction === 'pirate' ? 0x2b1d14 : 0x5c361e, roughness: 0.78 })
      );
      hull.position.y = 1.2;
      g.add(hull);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 13, 6), new THREE.MeshStandardMaterial({ color: 0x3b2212 }));
      mast.position.y = 7.5;
      g.add(mast);
      const sail = new THREE.Mesh(
        new THREE.PlaneGeometry(8, 7),
        new THREE.MeshStandardMaterial({ color: faction === 'pirate' ? 0x1e1b22 : 0xf5ecd8, side: THREE.DoubleSide })
      );
      sail.position.set(0, 8.5, 0.4);
      g.add(sail);
    }

    // Faction pennant flag high above the mainmast for instant identification!
    const flagCol = faction === 'pirate' ? 0x141414 : (faction === 'player' ? 0xffc83b : 0x1e40af);
    const trimCol = faction === 'pirate' ? 0xd92626 : (faction === 'player' ? 0x7d1212 : 0xfacc15);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 5), new THREE.MeshStandardMaterial({ color: trimCol }));
    pole.position.set(0, 17.5, 0);
    g.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 3.2), new THREE.MeshBasicMaterial({ color: flagCol }));
    flag.position.set(0, 18.8, -1.6);
    g.add(flag);
    return g;
  }

  // Attach 3 armed crewmen onto the deck of every Pirate & Navy ship!
  const allCrew = [];
  function attachShipCrew(shipObj) {
    if (!humanMaleProto) return;
    const isPirate = shipObj.faction === 'pirate';
    const deckOffsets = [[-1.5, 2.95, -4.2], [1.5, 2.95, 0.0], [-1.2, 2.95, 4.2]];
    deckOffsets.forEach(([ox, oy, oz]) => {
      const m = SkeletonUtils.clone(humanMaleProto);
      m.scale.setScalar(1.0);
      const tint = new THREE.Color(isPirate ? 0x2a1414 : 0x1d4085);
      m.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = false;
          c.material = c.material.clone();
          c.material.color.lerp(tint, 0.36);
        }
      });
      m.position.set(ox, oy, oz);
      shipObj.mesh.add(m);
      allCrew.push({
        mesh: m,
        ship: shipObj,
        faction: shipObj.faction,
        hp: 95,
        alive: true,
        attackCooldown: 1.0 + Math.random(),
      });
    });
  }

  // 1. Massive Realistic Animated Caribbean Ocean (normal-map ripples + sunlight reflection!)
  const oceanWater = createRealisticWaterMaterial(0x0ea5c6, 0x033c54, 24, 38);
  const oceanMat = oceanWater.material;
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(520, 860, 1, 1), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(378, seaLevel, 0);
  caribbeanRoot.add(ocean);

  // Golden sandy beach strip blending land into sea
  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 720),
    new THREE.MeshStandardMaterial({ color: 0xdec287, roughness: 0.94 })
  );
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(118, 0.12, 0);
  caribbeanRoot.add(beach);

  // 2. Royal Wooden Harbor Pier (ท่าเรือหลวง — summon ship here!)
  const pierGroup = new THREE.Group();
  pierGroup.position.set(128, 0.6, -30);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.85 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(30, 0.55, 8), woodMat);
  deck.position.set(12, 0, 0);
  pierGroup.add(deck);
  for (let px = -2; px <= 26; px += 7) {
    [-3.4, 3.4].forEach((pz) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.2, 6), woodMat);
      piling.position.set(px, -1.5, pz);
      pierGroup.add(piling);
    });
  }
  if (barrelProto) {
    [[4, 2.5], [5.4, 2.4], [18, -2.6], [19.4, -2.4]].forEach(([bx, bz]) => {
      const b = barrelProto.clone(true);
      b.position.set(bx, 0.28, bz);
      pierGroup.add(b);
    });
  }
  // Golden beacon pillar on pier tip so player spots the harbor easily!
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.85, 36, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  beacon.position.set(25, 18, 0);
  pierGroup.add(beacon);
  caribbeanRoot.add(pierGroup);

  // 3. Three Tropical Caribbean Islands + 2 Destructible Coastal Stone Sea Fortresses
  const islandSpecs = [
    { name: 'เกาะโจรสลัด Tortuga', x: 280, z: -140, radius: 48, height: 6.2, faction: 'pirate', hasFort: true },
    { name: 'เกาะราชนาวี Port Royal', x: 290, z: 130, radius: 50, height: 6.5, faction: 'navy', hasFort: true },
    { name: 'เกาะขุมทรัพย์ (Treasure Island)', x: 430, z: -10, radius: 42, height: 5.5, faction: 'neutral', hasFort: false },
  ];
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xdcc084, roughness: 0.94 });
  const grassIslandMat = new THREE.MeshStandardMaterial({ color: 0x336928, roughness: 0.88 });
  const stoneFortMat = new THREE.MeshStandardMaterial({ color: 0x7a7266, roughness: 0.86 });
  const fortresses = [];

  islandSpecs.forEach((isl) => {
    const ig = new THREE.Group();
    ig.position.set(isl.x, seaLevel, isl.z);

    const sandCone = new THREE.Mesh(new THREE.CylinderGeometry(isl.radius * 0.68, isl.radius, isl.height * 0.55, 14), sandMat);
    sandCone.position.y = isl.height * 0.25;
    ig.add(sandCone);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(isl.radius * 0.52, isl.radius * 0.68, isl.height * 0.52, 14), grassIslandMat);
    topCap.position.y = isl.height * 0.72;
    ig.add(topCap);

    // Lightweight palm trees around island
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });
    for (let t = 0; t < 12; t++) {
      const a = (t / 12) * Math.PI * 2 + 0.3;
      const r = isl.radius * (0.45 + (t % 3) * 0.1);
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 8.5, 5), trunkMat);
      tr.position.set(px, isl.height + 3.2, pz);
      tr.rotation.z = Math.cos(a) * 0.16;
      ig.add(tr);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.2, 6), leafMat);
      crown.position.set(px - Math.cos(a) * 0.7, isl.height + 7.6, pz);
      ig.add(crown);
    }

    if (barrelProto) {
      for (let b = 0; b < 4; b++) {
        const bm = barrelProto.clone(true);
        bm.position.set(-8 + b * 1.8, isl.height + 0.05, 10);
        ig.add(bm);
      }
    }

    if (isl.faction === 'neutral') {
      // Golden Treasure Chest glow on Treasure Island!
      const chest = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 1.6), new THREE.MeshStandardMaterial({ color: 0xffc83b, metalness: 0.85, roughness: 0.25 }));
      chest.position.set(0, isl.height + 0.85, 0);
      ig.add(chest);
      const aura = new THREE.Mesh(new THREE.ConeGeometry(3.5, 28, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      aura.position.set(0, isl.height + 14, 0);
      ig.add(aura);
    }

    if (isl.hasFort) {
      const fortGroup = new THREE.Group();
      fortGroup.position.set(0, isl.height, 0);
      const keep = new THREE.Mesh(new THREE.BoxGeometry(26, 9, 26), stoneFortMat);
      keep.position.y = 4.5;
      fortGroup.add(keep);
      [[-13, -13], [13, -13], [-13, 13], [13, 13]].forEach(([tx, tz]) => {
        const tow = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 13, 8), stoneFortMat);
        tow.position.set(tx, 6.5, tz);
        fortGroup.add(tow);
        if (cannonProto) {
          const cm = cannonProto.clone(true);
          cm.position.set(tx, 13.0, tz);
          cm.rotation.y = Math.atan2(-tx, -tz);
          fortGroup.add(cm);
        }
      });
      ig.add(fortGroup);
      fortresses.push({
        name: isl.name,
        faction: isl.faction,
        group: fortGroup,
        worldPos: new THREE.Vector3(isl.x, seaLevel + isl.height + 5, isl.z),
        hp: 2600,
        maxHp: 2600,
        destroyed: false,
        fireCooldown: 2.0 + Math.random() * 2.0,
      });
    }

    caribbeanRoot.add(ig);
  });

  // 4. Six Autonomous Sailing Galleons in OPEN SEA LANES (zero island clipping!)
  const ships = [];
  const fleetSpecs = [
    { faction: 'pirate', cx: 205, cz: -85, rX: 32, rZ: 55, speed: 10.6, phase: 0 },
    { faction: 'pirate', cx: 365, cz: -145, rX: 35, rZ: 55, speed: 9.8, phase: 2.1 },
    { faction: 'pirate', cx: 225, cz: -25, rX: 28, rZ: 45, speed: 10.4, phase: 4.2 },
    { faction: 'navy', cx: 210, cz: 80, rX: 32, rZ: 55, speed: 10.4, phase: 1.0 },
    { faction: 'navy', cx: 370, cz: 135, rX: 35, rZ: 55, speed: 9.6, phase: 3.1 },
    { faction: 'navy', cx: 235, cz: 20, rX: 28, rZ: 45, speed: 10.0, phase: 5.2 },
  ];
  fleetSpecs.forEach((fs) => {
    const mesh = makeShipMesh(fs.faction);
    caribbeanRoot.add(mesh);
    const shipRec = {
      ...fs,
      mesh,
      hp: 650,
      maxHp: 650,
      alive: true,
      sinking: false,
      sinkTimer: 0,
      respawnTimer: 0,
      fireCooldown: 2.5 + Math.random() * 2.5,
      bobPhase: Math.random() * Math.PI * 2,
      curPhase: fs.phase,
      dx: 0,
      dz: 0,
    };
    attachShipCrew(shipRec);
    ships.push(shipRec);
  });

  // Towering 3D Curling Tsunami Waves (triggered by Surya Chakra, Meteor Storm, Mega Beam, or Ocean Blast!)
  const tsunamis = [];
  const tsunamiWallMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5c6,
    emissive: 0x03445c,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
  });
  const tsunamiFoamMat = new THREE.MeshBasicMaterial({
    color: 0xe6fbff,
    transparent: true,
    opacity: 0.9,
  });

  function spawnTsunamiWave(origin, dirX = 1, dirZ = 0, power = 1.2) {
    // 360° EXPANDING CIRCULAR MEGA-TSUNAMI: sweeps ocean, ships, fortresses, beach & INLAND city/trees!
    const height = 14 + power * 8;
    const g = new THREE.Group();

    const wallGeo = new THREE.CylinderGeometry(1.0, 1.18, 1.0, 44, 1, true);
    wallGeo.translate(0, 0.5, 0);
    const wall = new THREE.Mesh(wallGeo, tsunamiWallMat);
    g.add(wall);

    const crestGeo = new THREE.TorusGeometry(1.0, 0.085, 10, 44);
    crestGeo.rotateX(Math.PI / 2);
    const crest = new THREE.Mesh(crestGeo, tsunamiFoamMat);
    crest.position.y = 0.96;
    g.add(crest);

    const apronGeo = new THREE.RingGeometry(0.84, 1.28, 44);
    apronGeo.rotateX(-Math.PI / 2);
    const apron = new THREE.Mesh(apronGeo, tsunamiFoamMat);
    apron.position.y = 0.04;
    g.add(apron);

    const startR = 9;
    g.position.set(origin.x, seaLevel, origin.z);
    g.scale.set(startR, height, startR);
    caribbeanRoot.add(g);

    audio.playExplosion?.(true);
    vfx.spawnSmokePlume(g.position.clone().add(new THREE.Vector3(0, 4, 0)), 10, 6, 7, 0xd8f8ff);

    tsunamis.push({
      group: g,
      origin: new THREE.Vector3(origin.x, seaLevel, origin.z),
      radius: startR,
      maxRadius: 190 + power * 55,
      height,
      speed: 34 + power * 8,
      life: 7.2,
      age: 0,
      sweepTimer: 0,
      power,
      hitSet: new Set(),
      damage: 520 + power * 420,
    });
  }

  function triggerShipSink(s) {
    if (s.sinking || !s.alive) return;
    s.sinking = true;
    s.sinkTimer = 3.5;
    s.respawnTimer = 26;
    vfx.spawnExplosion(s.mesh.position.clone().add(new THREE.Vector3(0, 3.5, 0)), 14, true);
    audio.playExplosion?.(false);
    audio.playVoice?.('ship_sunk', 10000);
    allCrew.forEach((cr) => { if (cr.ship === s) { cr.alive = false; cr.mesh.visible = false; } });
    if (callbacks.onKill) callbacks.onKill({ type: 'ship' });
    if (callbacks.showToast) {
      callbacks.showToast(s.faction === 'pirate' ? '🏴‍☠️💥 เรือโจรสลัดกำลังจมลงสู่ก้นมหาสมุทร!' : '⚓💥 เรือราชนาวีกำลังอับปาง!');
    }
  }

  function damageShipsInRadius(center, radius, dmg) {
    let hitAny = false;
    ships.forEach((s) => {
      if (!s.alive || s.sinking) return;
      const dist = s.mesh.position.distanceTo(center);
      if (dist <= radius + 9.0) {
        s.hp -= dmg;
        hitAny = true;
        vfx.spawnExplosion(s.mesh.position.clone().add(new THREE.Vector3(0, 3.2, 0)), 8, false);
        if (s.hp <= 0) triggerShipSink(s);
      }
    });
    fortresses.forEach((f) => {
      if (f.destroyed) return;
      if (f.worldPos.distanceTo(center) <= radius + 16.0) {
        f.hp -= dmg;
        hitAny = true;
        vfx.spawnExplosion(f.worldPos, 10, false);
        if (f.hp <= 0) {
          f.destroyed = true;
          f.group.visible = false;
          vfx.spawnExplosion(f.worldPos, 22, true);
          if (callbacks.showToast) callbacks.showToast(`🏰💥 ป้อมปราการชายทะเล ${f.name} ถูกถล่มราบคาบ!`);
        }
      }
    });
    damageShipCrewInRadius(center, radius + 4, dmg);
    return hitAny;
  }

  // Active Naval Cannonballs
  const cannonballs = [];
  let battleToastCooldown = 0;

  function fireCannonball(origin, target, ownerFaction) {
    const dx = target.x - origin.x;
    const dz = target.z - origin.z;
    const horiz = Math.hypot(dx, dz) || 1;
    const speed = 58;
    const t = horiz / speed;
    const gravity = 15;
    const vy = (target.y - origin.y + 0.5 * gravity * t * t) / Math.max(0.25, t);

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 8, 8),
      new THREE.MeshBasicMaterial({ color: ownerFaction === 'player' ? 0xffe066 : 0x1c1c1e })
    );
    ball.position.copy(origin);
    caribbeanRoot.add(ball);
    vfx.spawnSmokePlume(origin, 3, 1.8, 2.5, 0xdcd9d2);
    cannonballs.push({
      mesh: ball,
      ownerFaction,
      vel: new THREE.Vector3((dx / horiz) * speed, vy, (dz / horiz) * speed),
      gravity,
      life: 4.5,
    });
  }

  // 5. Player-Summonable & Sailable Royal Flagship!
  let playerShip = null;
  let sailingPlayerShip = false;

  function summonOrTogglePlayerShip(playerPos) {
    if (!playerShip) {
      playerShip = {
        mesh: makeShipMesh('player'),
        pos: new THREE.Vector3(Math.max(148, playerPos.x), seaLevel, Math.abs(playerPos.x) < 120 ? -30 : playerPos.z),
        yaw: Math.PI / 2,
        speed: 0,
        bobPhase: 0,
      };
      playerShip.mesh.position.copy(playerShip.pos);
      caribbeanRoot.add(playerShip.mesh);
      sailingPlayerShip = true;
      if (callbacks.showToast) callbacks.showToast('⛵ เสกเรือสำเภาหลวงออกมหาสมุทรแคริบเบียนแล้ว! (W/S แล่น / A/D เลี้ยว / คลิกซ้าย ยิงปืนใหญ่ / N ลงเรือ)');
      return { boarded: true, pos: playerShip.pos.clone() };
    }
    sailingPlayerShip = !sailingPlayerShip;
    if (sailingPlayerShip && playerPos.distanceTo(playerShip.pos) > 35) {
      // Teleport ship near player at the harbor/ocean!
      playerShip.pos.set(Math.max(148, playerPos.x), seaLevel, Math.abs(playerPos.x) < 120 ? -30 : playerPos.z);
    }
    if (callbacks.showToast) {
      callbacks.showToast(sailingPlayerShip
        ? '⛵ ขึ้นพังงาเรือสำเภาหลวงแล้ว! (W/S แล่น / A/D เลี้ยว / คลิกซ้าย ยิงปืนใหญ่ / N ลงเดินบนดาดฟ้าเรือ)'
        : '🚶 ลงเดินบนดาดฟ้าเรือแล้ว! เทียบเรือแล้วกระโดดข้ามไปสู้กับโจรสลัดอีกลำได้เลย!');
    }
    return { boarded: sailingPlayerShip, pos: playerShip.pos.clone() };
  }

  function getShipDeckInfo(x, z) {
    const candidates = [];
    if (playerShip) candidates.push({ mesh: playerShip.mesh, dx: playerShip.dx || 0, dz: playerShip.dz || 0, ship: playerShip });
    for (let i = 0; i < ships.length; i++) {
      if (ships[i].alive) candidates.push({ mesh: ships[i].mesh, dx: ships[i].dx || 0, dz: ships[i].dz || 0, ship: ships[i] });
    }
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      const rx = x - c.mesh.position.x;
      const rz = z - c.mesh.position.z;
      const cos = Math.cos(-c.mesh.rotation.y);
      const sin = Math.sin(-c.mesh.rotation.y);
      const lx = rx * cos - rz * sin;
      const lz = rx * sin + rz * cos;
      if (Math.abs(lx) <= 4.6 && Math.abs(lz) <= 11.2) {
        return { deckY: c.mesh.position.y + 3.05, dx: c.dx, dz: c.dz, ship: c.ship };
      }
    }
    return null;
  }

  function damageShipCrewInRadius(center, radius, dmg) {
    const wp = new THREE.Vector3();
    allCrew.forEach((cr) => {
      if (!cr.alive || !cr.ship.alive) return;
      cr.mesh.getWorldPosition(wp);
      if (wp.distanceTo(center) <= radius) {
        cr.hp -= dmg;
        vfx.spawnBloodSplatter(wp.clone().add(new THREE.Vector3(0, 1.3, 0)), 8);
        if (cr.hp <= 0) {
          cr.alive = false;
          cr.mesh.visible = false;
          if (callbacks.onKill) callbacks.onKill({ type: 'ship_crew' });
          if (callbacks.showToast && cr.faction === 'pirate') callbacks.showToast('⚔️🏴‍☠️ สังหารโจรสลัดบนเรือสำเร็จ!');
        }
      }
    });
  }

  function firePlayerShipBroadsides() {
    if (!playerShip || !sailingPlayerShip) return;
    audio.playCannonBoom?.();
    const rightDir = new THREE.Vector3(Math.cos(playerShip.yaw), 0, -Math.sin(playerShip.yaw));
    [-1, 1].forEach((side) => {
      [-3, 3].forEach((off) => {
        const origin = playerShip.pos.clone()
          .add(new THREE.Vector3(0, 4.2, 0))
          .addScaledVector(rightDir, side * 3.8);
        origin.x += Math.sin(playerShip.yaw) * off;
        origin.z += Math.cos(playerShip.yaw) * off;
        const target = origin.clone().addScaledVector(rightDir, side * 85);
        target.y = seaLevel + 0.5;
        fireCannonball(origin, target, 'player');
      });
    });
  }

  function getIslandGroundY(x, z) {
    if (x < 120) return null;
    for (let i = 0; i < islandSpecs.length; i++) {
      const isl = islandSpecs[i];
      const d = Math.hypot(x - isl.x, z - isl.z);
      if (d < isl.radius) {
        if (d < isl.radius * 0.52) return seaLevel + isl.height;
        const t = (d - isl.radius * 0.52) / (isl.radius * 0.48);
        return seaLevel + isl.height * (1 - t);
      }
    }
    return null;
  }

  function isInOcean(x, z) {
    if (x < 126 || x > 620 || z < -420 || z > 420) return false;
    if (getIslandGroundY(x, z) !== null) return false;
    // Standing on the Royal Harbor Pier
    if (x >= 126 && x <= 156 && Math.abs(z + 30) <= 4.2) return false;
    return true;
  }

  let oceanPhase = 0;
  return {
    seaLevel,
    harborPos,
    islandSpecs,
    ships,
    fortresses,
    isInOcean,
    getIslandGroundY,
    getShipDeckInfo,
    damageShipCrewInRadius,
    damageShipsInRadius,
    spawnTsunamiWave,
    summonOrTogglePlayerShip,
    firePlayerShipBroadsides,
    isSailingPlayerShip: () => sailingPlayerShip,
    setVisible: (vis) => {
      zoneEnabled = !!vis;
      caribbeanRoot.visible = zoneEnabled;
    },
    getPlayerShipHelmPos: () => playerShip
      ? new THREE.Vector3(playerShip.pos.x, playerShip.pos.y + 6.4, playerShip.pos.z)
      : null,
    update(dt, playerPos, moveF = 0, moveR = 0) {
      const shouldShow = zoneEnabled && (sailingPlayerShip || tsunamis.length > 0 || (playerPos && playerPos.x > 42));
      caribbeanRoot.visible = shouldShow;
      if (!shouldShow) return;
      oceanWater.update(dt);
      battleToastCooldown = Math.max(0, battleToastCooldown - dt);

      // Update Player Flagship sailing & track frame displacement
      if (playerShip) {
        const oldX = playerShip.pos.x;
        const oldZ = playerShip.pos.z;
        playerShip.bobPhase += dt * 2.1;
        if (sailingPlayerShip) {
          playerShip.yaw -= moveR * dt * 1.25;
          const targetSpd = moveF * 28;
          playerShip.speed = THREE.MathUtils.lerp(playerShip.speed, targetSpd, dt * 2.2);
          const nx = THREE.MathUtils.clamp(playerShip.pos.x + Math.sin(playerShip.yaw) * playerShip.speed * dt, 138, 560);
          const nz = THREE.MathUtils.clamp(playerShip.pos.z + Math.cos(playerShip.yaw) * playerShip.speed * dt, -340, 340);
          if (getIslandGroundY(nx, nz) === null) {
            playerShip.pos.x = nx;
            playerShip.pos.z = nz;
          } else {
            playerShip.speed *= -0.25;
          }
        } else {
          playerShip.speed *= Math.max(0, 1 - dt * 2);
        }
        playerShip.dx = playerShip.pos.x - oldX;
        playerShip.dz = playerShip.pos.z - oldZ;
        playerShip.mesh.position.set(playerShip.pos.x, seaLevel + Math.sin(playerShip.bobPhase) * 0.35, playerShip.pos.z);
        playerShip.mesh.rotation.y = playerShip.yaw;
        playerShip.mesh.rotation.z = Math.sin(playerShip.bobPhase * 0.7) * 0.04;
      }

      // Update 360° Expanding Circular Mega-Tsunami Waves (sweeps ocean & INLAND terrain!)
      for (let i = tsunamis.length - 1; i >= 0; i--) {
        const w = tsunamis[i];
        w.age += dt;
        w.life -= dt;
        w.sweepTimer -= dt;
        w.radius += w.speed * dt;
        const fade = w.life < 1.6 ? Math.max(0.05, w.life / 1.6) : 1.0;
        const curH = w.height * Math.min(1.0, w.age / 0.45) * fade;
        w.group.scale.set(w.radius, Math.max(0.5, curH), w.radius);

        if (w.sweepTimer <= 0) {
          w.sweepTimer = 0.24;
          if (callbacks.onTsunamiRingSweep) {
            callbacks.onTsunamiRingSweep(w.origin, w.radius, w.power);
          }
          // Random spray plumes around the advancing circular water wall
          for (let k = 0; k < 4; k++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = new THREE.Vector3(
              w.origin.x + Math.cos(ang) * w.radius,
              seaLevel + 3.5,
              w.origin.z + Math.sin(ang) * w.radius
            );
            vfx.spawnSmokePlume(sp, 2, 3.2, 4.0, 0xe0faff);
          }
        }
        ships.forEach((s) => {
          if (!s.alive || s.sinking || w.hitSet.has(s)) return;
          const dist = Math.hypot(s.mesh.position.x - w.origin.x, s.mesh.position.z - w.origin.z);
          if (Math.abs(dist - w.radius) < 20) {
            w.hitSet.add(s);
            s.hp -= w.damage;
            s.mesh.rotation.z += 0.42;
            vfx.spawnSmokePlume(s.mesh.position.clone().add(new THREE.Vector3(0, 3.5, 0)), 6, 4.5, 5.5, 0xdff8ff);
            if (s.hp <= 0) triggerShipSink(s);
          }
        });
        fortresses.forEach((f) => {
          if (f.destroyed || w.hitSet.has(f)) return;
          const dist = Math.hypot(f.worldPos.x - w.origin.x, f.worldPos.z - w.origin.z);
          if (Math.abs(dist - w.radius) < 26) {
            w.hitSet.add(f);
            f.hp -= w.damage * 1.25;
            if (f.hp <= 0) {
              f.destroyed = true;
              f.group.visible = false;
              vfx.spawnExplosion(f.worldPos, 22, true);
              if (callbacks.showToast) callbacks.showToast(`🌊💥 คลื่นสึนามิซัดป้อมปราการ ${f.name} พังทลาย!`);
            }
          }
        });
        if (w.life <= 0 || w.radius >= w.maxRadius) {
          caribbeanRoot.remove(w.group);
          tsunamis.splice(i, 1);
        }
      }

      // Autonomous Galleon Patrol, Realistic Sinking Sequence & Naval Battles
      ships.forEach((s) => {
        if (s.sinking) {
          s.dx = 0; s.dz = 0;
          s.sinkTimer -= dt;
          s.mesh.position.y -= dt * 3.8;
          s.mesh.rotation.x += dt * 0.16;
          s.mesh.rotation.z += dt * 0.24;
          if (Math.random() < 0.28) {
            vfx.spawnSmokePlume(s.mesh.position.clone().add(new THREE.Vector3(0, 2.5, 0)), 2, 2.2, 3.2, 0x333333);
          }
          if (s.sinkTimer <= 0) {
            s.sinking = false;
            s.alive = false;
            s.mesh.visible = false;
          }
          return;
        }
        if (!s.alive) {
          s.dx = 0; s.dz = 0;
          s.respawnTimer -= dt;
          if (s.respawnTimer <= 0) {
            s.alive = true;
            s.sinking = false;
            s.hp = s.maxHp;
            s.mesh.visible = true;
            s.mesh.rotation.x = 0;
            s.mesh.rotation.z = 0;
            allCrew.forEach((cr) => { if (cr.ship === s) { cr.alive = true; cr.hp = 95; cr.mesh.visible = true; } });
          }
          return;
        }
        const ox = s.mesh.position.x, oz = s.mesh.position.z;
        s.curPhase += dt * (s.speed / 70);
        s.bobPhase += dt * 2.0;
        const nx = s.cx + Math.cos(s.curPhase) * s.rX;
        const nz = s.cz + Math.sin(s.curPhase) * s.rZ;
        const tx = -Math.sin(s.curPhase) * s.rX;
        const tz = Math.cos(s.curPhase) * s.rZ;
        s.dx = nx - ox;
        s.dz = nz - oz;
        s.mesh.position.set(nx, seaLevel + Math.sin(s.bobPhase) * 0.38, nz);
        s.mesh.rotation.y = Math.atan2(tx, tz);
        s.mesh.rotation.z = Math.cos(s.bobPhase * 0.8) * 0.05;

        // Crew on Pirate ships fight player when boarded!
        if (s.faction === 'pirate' && playerPos.distanceTo(s.mesh.position) < 14) {
          const wp = new THREE.Vector3();
          allCrew.forEach((cr) => {
            if (!cr.alive || cr.ship !== s) return;
            cr.mesh.getWorldPosition(wp);
            if (wp.distanceTo(playerPos) < 13) {
              cr.attackCooldown -= dt;
              if (cr.attackCooldown <= 0) {
                cr.attackCooldown = 1.6;
                vfx.spawnSlashArc(wp.clone().add(new THREE.Vector3(0, 1.2, 0)), s.mesh.rotation.y, 0xff5555);
                if (callbacks.onPlayerHit) callbacks.onPlayerHit();
              }
            }
          });
        }
        s.mesh.rotation.z = Math.cos(s.bobPhase * 0.8) * 0.05;

        s.fireCooldown -= dt;
        if (s.fireCooldown <= 0) {
          // Find opposing ship within 115m
          const foe = ships.find((o) => o.alive && o.faction !== s.faction && o.mesh.position.distanceTo(s.mesh.position) < 115);
          if (foe) {
            s.fireCooldown = 3.2 + Math.random() * 2.0;
            fireCannonball(s.mesh.position.clone().add(new THREE.Vector3(0, 4.5, 0)), foe.mesh.position.clone().add(new THREE.Vector3(0, 3.0, 0)), s.faction);
            if (battleToastCooldown <= 0 && playerPos.distanceTo(s.mesh.position) < 210) {
              battleToastCooldown = 14;
              if (callbacks.showToast) callbacks.showToast('⚔️⛵ สงครามทางทะเลปะทุขึ้น! เรือโจรสลัดกำลังยิงถล่มกองทัพราชนาวีหลวง!');
            }
          }
        }
      });

      // Coastal Sea Fortresses Fire at Opposing Ships!
      fortresses.forEach((f) => {
        if (f.destroyed) return;
        f.fireCooldown -= dt;
        if (f.fireCooldown <= 0) {
          const foe = ships.find((s) => s.alive && s.faction !== f.faction && s.mesh.position.distanceTo(f.worldPos) < 135);
          if (foe) {
            f.fireCooldown = 3.6 + Math.random() * 1.8;
            fireCannonball(f.worldPos.clone().add(new THREE.Vector3(0, 4, 0)), foe.mesh.position.clone().add(new THREE.Vector3(0, 3, 0)), f.faction);
          }
        }
      });

      // Update Cannonballs
      for (let i = cannonballs.length - 1; i >= 0; i--) {
        const cb = cannonballs[i];
        cb.life -= dt;
        cb.vel.y -= cb.gravity * dt;
        cb.mesh.position.addScaledVector(cb.vel, dt);

        let hit = false;
        ships.forEach((s) => {
          if (hit || !s.alive || s.faction === cb.ownerFaction) return;
          if (cb.mesh.position.distanceTo(s.mesh.position.clone().add(new THREE.Vector3(0, 4, 0))) < 8.5) {
            s.hp -= cb.ownerFaction === 'player' ? 220 : 95;
            vfx.spawnExplosion(cb.mesh.position, 6, false);
            hit = true;
            if (s.hp <= 0) {
              triggerShipSink(s);
            }
          }
        });
        fortresses.forEach((f) => {
          if (hit || f.destroyed || f.faction === cb.ownerFaction) return;
          if (cb.mesh.position.distanceTo(f.worldPos) < 16) {
            f.hp -= cb.ownerFaction === 'player' ? 260 : 80;
            vfx.spawnExplosion(cb.mesh.position, 8, false);
            hit = true;
            if (f.hp <= 0) {
              f.destroyed = true;
              f.group.visible = false;
              vfx.spawnExplosion(f.worldPos, 22, true);
              if (callbacks.showToast) callbacks.showToast(`🏰💥 ป้อมปราการชายทะเล ${f.name} ถูกถล่มราบคาบ!`);
            }
          }
        });
        if (cb.mesh.position.y <= seaLevel || cb.life <= 0) {
          if (cb.mesh.position.y <= seaLevel) {
            vfx.spawnSmokePlume(cb.mesh.position, 3, 2.2, 2.8, 0xd8f3ff);
          }
          hit = true;
        }
        if (hit) {
          caribbeanRoot.remove(cb.mesh);
          cannonballs.splice(i, 1);
        }
      }
    },
  };
}
