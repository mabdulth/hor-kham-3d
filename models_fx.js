import * as THREE from 'three';

// ============================================================================
// REALISTIC 3D FX MODELS (Built from real Three.js & Poly Haven textures):
// 1. Craggy Molten Meteor Model (Icosahedron displaced + normalMap + lava wake)
// 2. Volumetric 3D Fire Cluster (UV-scrolling crossed flame cones)
// 3. Colossal Mega-Lightning Plasma Beam (Core + 2 plasma tunnels + 4 helical coils)
// ============================================================================

function cloneTex(tex, rx, ry) {
  if (!tex) return null;
  const c = tex.clone();
  c.wrapS = THREE.RepeatWrapping;
  c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return c;
}

// 1. Craggy Molten Asteroid / Meteor
export function createMeteorModel(radius = 2.0, extTextures = {}) {
  const group = new THREE.Group();

  const geo = new THREE.IcosahedronGeometry(radius, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;
    const disp = 1 + 0.18 * Math.sin(nx * 3.7) * Math.cos(ny * 4.1) + 0.09 * Math.cos(nz * 7.3 - nx * 5.2);
    pos.setXYZ(i, vx * disp, vy * disp, vz * disp);
  }
  geo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x6b4538,
    map: extTextures.meteorRockDiff || null,
    normalMap: extTextures.meteorRockNor || null,
    emissiveMap: extTextures.lava || null,
    emissive: new THREE.Color(0xff4800),
    emissiveIntensity: 2.4,
    roughness: 0.75,
    metalness: 0.15,
  });

  const rockMesh = new THREE.Mesh(geo, rockMat);
  rockMesh.castShadow = false;
  rockMesh.receiveShadow = false;
  group.add(rockMesh);

  // Fire wake / corona oriented behind motion vector (+Y in local cone space)
  const flameMats = [];
  const lavaWakeTex = cloneTex(extTextures.lava, 2, 3);
  const cloudWakeTex = cloneTex(extTextures.plasmaCloud, 2, 3);

  const wakeGeo1 = new THREE.CylinderGeometry(radius * 0.55, radius * 1.45, radius * 3.6, 14, 1, true);
  const wakeMat1 = new THREE.MeshBasicMaterial({
    map: lavaWakeTex,
    color: 0xff7711,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wake1 = new THREE.Mesh(wakeGeo1, wakeMat1);
  wake1.position.y = radius * 1.5;
  group.add(wake1);
  flameMats.push(wakeMat1);

  const wakeGeo2 = new THREE.CylinderGeometry(radius * 0.35, radius * 1.25, radius * 4.4, 14, 1, true);
  const wakeMat2 = new THREE.MeshBasicMaterial({
    map: cloudWakeTex,
    color: 0xffcc44,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wake2 = new THREE.Mesh(wakeGeo2, wakeMat2);
  wake2.position.y = radius * 2.0;
  group.add(wake2);
  flameMats.push(wakeMat2);

  return { group, rockMesh, flameMats };
}

// 2. Volumetric 3D Fire Cluster
export function createRealisticFireCluster(scale = 1.0, extTextures = {}) {
  const group = new THREE.Group();
  const scrollMaps = [];
  const flameMeshes = [];

  for (let i = 0; i < 3; i++) {
    const tex = cloneTex(extTextures.lava, 1.5, 2.0);
    if (tex) {
      tex.offset.y = Math.random();
      scrollMaps.push(tex);
    }
    const geo = new THREE.CylinderGeometry(0.12 * scale, 0.75 * scale, 2.2 * scale, 10, 1, true);
    geo.translate(0, 1.1 * scale, 0);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: i === 0 ? 0xffaa33 : 0xff6611,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.y = (i * Math.PI) / 3;
    m.position.set((i - 1) * 0.14 * scale, 0, (i % 2 ? 0.1 : -0.1) * scale);
    group.add(m);
    flameMeshes.push(m);
  }

  // Bright yellow-white inner core cone
  const coreGeo = new THREE.ConeGeometry(0.36 * scale, 1.35 * scale, 8, 1, true);
  coreGeo.translate(0, 0.67 * scale, 0);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfff0aa,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(core);
  flameMeshes.push(core);

  const seed = Math.random() * 10;
  return {
    group,
    update(dt, elapsed = 0) {
      for (let i = 0; i < scrollMaps.length; i++) {
        scrollMaps[i].offset.y -= dt * (2.6 + i * 0.5);
        scrollMaps[i].offset.x += dt * 0.3;
      }
      const flicker = 0.88 + Math.sin(elapsed * 16 + seed) * 0.14 + Math.cos(elapsed * 23 + seed) * 0.08;
      for (let i = 0; i < flameMeshes.length; i++) {
        flameMeshes[i].scale.y = flicker + (i % 2 === 0 ? 0.08 : -0.05);
      }
      group.rotation.y += dt * 0.9;
    },
  };
}

// 3. Colossal 3D Plasma Mega-Lightning Beam (oriented along +Y from y=0 to y=length)
export function createMegaLightningBeamModel(length = 220, extTextures = {}) {
  const group = new THREE.Group();
  const scrollMaps = [];

  // Layer 1: Pure white blinding core
  const coreGeo = new THREE.CylinderGeometry(1.8, 2.2, length, 14, 1, true);
  coreGeo.translate(0, length / 2, 0);
  const core = new THREE.Mesh(
    coreGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  group.add(core);

  // Layer 2: Scrolling cyan plasma tunnel
  const cyanTex = cloneTex(extTextures.plasmaCloud, 2, 10);
  if (cyanTex) scrollMaps.push({ tex: cyanTex, speed: 8.5 });
  const midGeo = new THREE.CylinderGeometry(3.8, 4.6, length, 16, 1, true);
  midGeo.translate(0, length / 2, 0);
  const midTunnel = new THREE.Mesh(
    midGeo,
    new THREE.MeshBasicMaterial({
      map: cyanTex,
      color: 0x3be8ff,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  group.add(midTunnel);

  // Layer 3: Outer violet-blue energy sheath
  const violetTex = cloneTex(extTextures.plasmaCloud, 3, 7);
  if (violetTex) scrollMaps.push({ tex: violetTex, speed: 5.5 });
  const outerGeo = new THREE.CylinderGeometry(6.5, 7.8, length, 16, 1, true);
  outerGeo.translate(0, length / 2, 0);
  const outerSheath = new THREE.Mesh(
    outerGeo,
    new THREE.MeshBasicMaterial({
      map: violetTex,
      color: 0x8a5cff,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  group.add(outerSheath);

  // Layer 4: 4 jagged helical lightning coils wrapping 0..length
  const coilGroup = new THREE.Group();
  const coilMat = new THREE.MeshBasicMaterial({
    color: 0xdffbff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let c = 0; c < 4; c++) {
    const pts = [];
    const segs = 32;
    const phaseOffset = (c * Math.PI) / 2;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const y = t * length;
      const angle = phaseOffset + t * Math.PI * 10;
      const r = 4.8 + (Math.random() - 0.5) * 2.2;
      pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const path = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) {
      path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(path, segs, 0.24, 5, false), coilMat);
    coilGroup.add(coil);
  }
  group.add(coilGroup);

  // Muzzle Vortex Rings at base
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(3.6, 0.35, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0x7df3ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
  );
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.8;
  group.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(5.2, 0.28, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
  );
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 2.6;
  group.add(ring2);

  return {
    group,
    update(dt) {
      for (let i = 0; i < scrollMaps.length; i++) {
        scrollMaps[i].tex.offset.y -= dt * scrollMaps[i].speed;
      }
      midTunnel.rotation.y += dt * 4.5;
      outerSheath.rotation.y -= dt * 3.0;
      coilGroup.rotation.y += dt * 9.5;
      ring1.rotation.z += dt * 11;
      ring2.rotation.z -= dt * 8;
      const s = 0.92 + Math.random() * 0.16;
      coilGroup.scale.set(s, 1, s);
    },
  };
}

// 4. Blazing Surya Chakra (สุริยจักร — Spinning Solar Disc with 12 Razor Blades)
export function createSuryaChakraModel(radius = 1.0, extTextures = null) {
  const group = new THREE.Group();
  const spinGroup = new THREE.Group();
  group.add(spinGroup);

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xffd24d,
    emissive: new THREE.Color(0xff7a00),
    emissiveIntensity: 2.2,
    metalness: 0.9,
    roughness: 0.18,
  });

  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, radius * 0.085, 10, 32), rimMat);
  spinGroup.add(outerRim);

  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.45, radius * 0.055, 8, 24), rimMat);
  spinGroup.add(innerRim);

  // 12 curved/angled razor sun-blades
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffe484,
    emissive: new THREE.Color(0xff6200),
    emissiveIntensity: 2.6,
    metalness: 0.92,
    roughness: 0.15,
  });
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.z = angle;

    const blade = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.14, radius * 0.56, 4), bladeMat);
    blade.position.set(0, radius * 1.08, 0);
    blade.rotation.z = -0.38;
    blade.scale.set(0.85, 1.0, 0.25);
    holder.add(blade);

    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.055, radius * 0.48, radius * 0.04), rimMat);
    spoke.position.set(0, radius * 0.66, 0);
    holder.add(spoke);

    spinGroup.add(holder);
  }

  // White-gold radiant sun core
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff6cc });
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.28, 14, 14), coreMat);
  group.add(core);

  // Additive fiery corona halo
  const haloMat = new THREE.MeshBasicMaterial({
    map: extTextures?.plasmaCloud || null,
    color: 0xff9d2e,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(radius * 0.22, radius * 1.55, 28), haloMat);
  group.add(halo);

  let phase = 0;
  return {
    group,
    spinGroup,
    halo,
    update(dt, spinSpeed = 12) {
      phase += dt;
      spinGroup.rotation.z -= dt * spinSpeed;
      halo.rotation.z += dt * (spinSpeed * 0.35);
      const pulse = 1.0 + Math.sin(phase * 14) * 0.09;
      halo.scale.setScalar(pulse);
      core.scale.setScalar(1.0 + Math.cos(phase * 18) * 0.08);
    },
  };
}

// 5. Rotating Cosmic Universe Sky Dome (จักรวาลหมุนบนฟ้า)
export function createCosmicSkyDome() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Deep cosmic void
  ctx.fillStyle = '#03040e';
  ctx.fillRect(0, 0, 1024, 512);

  // Swirling golden / violet / cyan nebula bands
  const nebulae = [
    { x: 260, y: 180, r: 220, col: 'rgba(110, 42, 195, 0.34)' },
    { x: 520, y: 140, r: 260, col: 'rgba(255, 162, 48, 0.28)' },
    { x: 780, y: 200, r: 230, col: 'rgba(32, 165, 225, 0.28)' },
    { x: 512, y: 60, r: 200, col: 'rgba(255, 218, 120, 0.32)' },
  ];
  nebulae.forEach((n) => {
    const g = ctx.createRadialGradient(n.x, n.y, 12, n.x, n.y, n.r);
    g.addColorStop(0, n.col);
    g.addColorStop(1, 'rgba(3, 4, 14, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
  });

  // Spiral galaxy ribbons
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 3; b++) {
    const grad = ctx.createLinearGradient(0, 120 + b * 60, 1024, 280 - b * 40);
    grad.addColorStop(0, 'rgba(80, 40, 160, 0)');
    grad.addColorStop(0.5, b === 1 ? 'rgba(255, 190, 80, 0.16)' : 'rgba(100, 190, 255, 0.14)');
    grad.addColorStop(1, 'rgba(80, 40, 160, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(512, 175 + b * 18, 520, 38 + b * 12, (b - 1) * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Golden celestial mandala near zenith
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 210, 95, 0.35)';
  ctx.lineWidth = 2;
  for (let r = 34; r <= 118; r += 28) {
    ctx.beginPath();
    ctx.arc(512, 92, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // ~900 crisp twinkling stars
  const starColors = ['#ffffff', '#ffe7b3', '#cfe9ff', '#ffd0f0'];
  for (let i = 0; i < 900; i++) {
    const sx = Math.random() * 1024;
    const sy = Math.random() * 480;
    const sr = Math.random() < 0.08 ? 2.1 : (Math.random() < 0.3 ? 1.4 : 0.85);
    ctx.fillStyle = starColors[i % starColors.length];
    ctx.globalAlpha = 0.45 + Math.random() * 0.55;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(420, 32, 24),
    new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    })
  );
  dome.visible = false;
  return dome;
}
