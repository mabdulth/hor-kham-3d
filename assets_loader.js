import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============================================================================
// FAST EXTERNAL ASSET LOADER:
// Loads hero real 3D models (Soldier.glb, Michelle.glb, cannon_01,
// bolt_action_rifle_7_62, chinese_armchair) + PBR textures & FX textures
// (lavatile.jpg, cloud.png, spark1.png, boulder_01 diff/nor) for 60 FPS speed!
// ============================================================================
function normalizeScene(rawScene, targetHeight) {
  const wrapper = new THREE.Group();
  const clone = rawScene.clone(true);
  clone.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = false;
      c.receiveShadow = false;
    }
  });
  wrapper.add(clone);

  const box = new THREE.Box3().setFromObject(wrapper);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = targetHeight / Math.max(0.01, size.y);
  clone.scale.setScalar(scale);
  clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  return wrapper;
}

export async function loadAllExternalAssets() {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const loadTex = (url, rx = 1, ry = 1, isColor = true) =>
    new Promise((resolve) => {
      texLoader.load(
        url,
        (t) => {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(rx, ry);
          if (isColor) t.colorSpace = THREE.SRGBColorSpace;
          resolve(t);
        },
        undefined,
        () => resolve(null)
      );
    });

  const safeGLTF = (url) => gltfLoader.loadAsync(url).catch(() => null);

  const [
    soldierGLTF,
    humanMaleGLTF,
    humanFemaleGLTF,
    asianWarriorGLTF,
    michelleGLTF,
    cannonGLTF,
    rifleGLTF,
    throneGLTF,
    shipGLTF,
    sofaGLTF,
    cabinetGLTF,
    consoleGLTF,
    teaTableGLTF,
    vaseGLTF,
    lanternGLTF,
    barrelGLTF,
    brassDeityGLTF,
    rowboatGLTF,
    marketStandGLTF,
    riceCropGLTF,
    bananasGLTF,
    lycheeGLTF,
    fernGLTF,
    nDevilImp,
    nSkelWarrior,
    nSkullPhantom,
    nHellDragon,
    nGargoyle,
    nHellGate,
    nHellTorch,
    nHellSpikes,
    texCobble,
    texRoof,
    texPlaster,
    texLava,
    texPlasmaCloud,
    texSpark,
    texMeteorDiff,
    texMeteorNor,
  ] = await Promise.all([
    safeGLTF('./assets/Soldier.glb'),
    safeGLTF('./assets/human_male.glb'),
    safeGLTF('./assets/human_female.glb'),
    safeGLTF('./assets/asian_warrior.glb'),
    safeGLTF('./assets/Michelle.glb'),
    safeGLTF('./assets/cannon_01/cannon_01.gltf'),
    safeGLTF('./assets/bolt_action_rifle_7_62/bolt_action_rifle_7_62.gltf'),
    safeGLTF('./assets/chinese_armchair/chinese_armchair.gltf'),
    safeGLTF('./assets/dutch_ship_medium/dutch_ship_medium.gltf'),
    safeGLTF('./assets/chinese_sofa/chinese_sofa.gltf'),
    safeGLTF('./assets/chinese_cabinet/chinese_cabinet.gltf'),
    safeGLTF('./assets/chinese_console_table/chinese_console_table.gltf'),
    safeGLTF('./assets/chinese_tea_table/chinese_tea_table.gltf'),
    safeGLTF('./assets/brass_vase_01/brass_vase_01.gltf'),
    safeGLTF('./assets/brass_diya_lantern/brass_diya_lantern.gltf'),
    safeGLTF('./assets/Barrel_01/Barrel_01.gltf'),
    safeGLTF('./assets/brass_deity/gothic_statue.gltf'),
    safeGLTF('./assets/rowboat.glb'),
    safeGLTF('./assets/market_stand.glb'),
    safeGLTF('./assets/grass_medium_01/grass_medium_01.gltf'),
    safeGLTF('./assets/bananas/bananas.gltf'),
    safeGLTF('./assets/food_lychee_01/food_lychee_01.gltf'),
    safeGLTF('./assets/fern_02/fern_02.gltf'),
    safeGLTF('./assets/narok/devil_imp.glb'),
    safeGLTF('./assets/narok/skeleton_warrior.glb'),
    safeGLTF('./assets/narok/skull_phantom.glb'),
    safeGLTF('./assets/narok/hell_dragon.glb'),
    safeGLTF('./assets/narok/gargoyle.glb'),
    safeGLTF('./assets/narok/hell_gate.glb'),
    safeGLTF('./assets/narok/hell_torch.glb'),
    safeGLTF('./assets/narok/hell_spikes.glb'),
    loadTex('./assets/textures/cobblestone_02_diff.jpg', 20, 20, true),
    loadTex('./assets/textures/clay_roof_tiles_02_diff.jpg', 4, 3, true),
    loadTex('./assets/textures/clay_plaster_diff.jpg', 6, 2, true),
    loadTex('./assets/textures/lavatile.jpg', 3, 3, true),
    loadTex('./assets/textures/cloud.png', 2, 6, true),
    loadTex('./assets/textures/spark1.png', 1, 1, true),
    loadTex('./assets/boulder_01/textures/boulder_01_diff_1k.jpg', 2, 2, true),
    loadTex('./assets/boulder_01/textures/boulder_01_nor_gl_1k.jpg', 2, 2, false), // MUST stay linear!
  ]);

  if (texSpark) {
    texSpark.wrapS = THREE.ClampToEdgeWrapping;
    texSpark.wrapT = THREE.ClampToEdgeWrapping;
  }

  let brassDeity = null;
  if (brassDeityGLTF) {
    brassDeity = normalizeScene(brassDeityGLTF.scene, 4.1);
    // Transform CC0 sculpted statue into gleaming antique golden brass deity!
    brassDeity.traverse((c) => {
      if (c.isMesh && c.material) {
        c.material = c.material.clone();
        c.material.color.setHex(0xe5b94c);
        c.material.metalness = 0.88;
        c.material.roughness = 0.24;
        c.material.emissive?.setHex(0x281800);
      }
    });
  }

  let riceCrop = null;
  if (riceCropGLTF) {
    riceCrop = normalizeScene(riceCropGLTF.scene, 0.95);
    riceCrop.traverse((c) => {
      if (c.isMesh && c.material) {
        c.material = c.material.clone();
        c.material.color.lerp(new THREE.Color(0xcbc438), 0.58);
      }
    });
  }

  return {
    soldierGLTF,
    humanMaleGLTF,
    humanFemaleGLTF,
    asianWarriorGLTF,
    michelleGLTF,
    models: {
      cannon: cannonGLTF ? normalizeScene(cannonGLTF.scene, 1.65) : null,
      rifle: rifleGLTF ? normalizeScene(rifleGLTF.scene, 0.24) : null,
      throneChair: throneGLTF ? normalizeScene(throneGLTF.scene, 2.5) : null,
      ship: shipGLTF ? normalizeScene(shipGLTF.scene, 16.0) : null,
      sofa: sofaGLTF ? normalizeScene(sofaGLTF.scene, 1.25) : null,
      cabinet: cabinetGLTF ? normalizeScene(cabinetGLTF.scene, 2.2) : null,
      consoleTable: consoleGLTF ? normalizeScene(consoleGLTF.scene, 1.1) : null,
      teaTable: teaTableGLTF ? normalizeScene(teaTableGLTF.scene, 0.68) : null,
      vase: vaseGLTF ? normalizeScene(vaseGLTF.scene, 0.85) : null,
      lantern: lanternGLTF ? normalizeScene(lanternGLTF.scene, 0.45) : null,
      barrel: barrelGLTF ? normalizeScene(barrelGLTF.scene, 1.05) : null,
      brassDeity,
      rowboat: rowboatGLTF ? normalizeScene(rowboatGLTF.scene, 1.35) : null,
      marketStand: marketStandGLTF ? normalizeScene(marketStandGLTF.scene, 2.85) : null,
      riceCrop,
      bananas: bananasGLTF ? normalizeScene(bananasGLTF.scene, 0.42) : null,
      lychee: lycheeGLTF ? normalizeScene(lycheeGLTF.scene, 0.34) : null,
      fern: fernGLTF ? normalizeScene(fernGLTF.scene, 1.1) : null,
      narok: {
        devilImp: nDevilImp ? normalizeScene(nDevilImp.scene, 1.85) : null,
        skeletonWarrior: nSkelWarrior ? normalizeScene(nSkelWarrior.scene, 2.05) : null,
        skullPhantom: nSkullPhantom ? normalizeScene(nSkullPhantom.scene, 2.2) : null,
        hellDragon: nHellDragon ? normalizeScene(nHellDragon.scene, 11.0) : null,
        gargoyle: nGargoyle ? normalizeScene(nGargoyle.scene, 3.8) : null,
        hellGate: nHellGate ? normalizeScene(nHellGate.scene, 14.5) : null,
        hellTorch: nHellTorch ? normalizeScene(nHellTorch.scene, 2.6) : null,
        hellSpikes: nHellSpikes ? normalizeScene(nHellSpikes.scene, 1.4) : null,
      },
    },
    textures: {
      cobble: texCobble,
      roof: texRoof,
      plaster: texPlaster,
      lava: texLava,
      plasmaCloud: texPlasmaCloud,
      spark: texSpark,
      meteorRockDiff: texMeteorDiff,
      meteorRockNor: texMeteorNor,
    },
  };
}
