import * as THREE from 'three';
import type { ItemId } from './types';

export interface GrannyRig {
  root: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  batMesh: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
}

export interface FrontDoorRig {
  root: THREE.Group;
  leftLeaf: THREE.Group;
  rightLeaf: THREE.Group;
  plankLock: THREE.Group;
  wireLock: THREE.Group;
  padlockLock: THREE.Group;
  masterLock: THREE.Group;
}

export function createContactShadow(
  shadowMap: THREE.Texture,
  radius: number,
  yOffset = 0.015,
): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 20);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = yOffset;
  return m;
}

export function buildGrannyModel(shadowMap: THREE.Texture): GrannyRig {
  const root = new THREE.Group();

  // Contact shadow disc
  root.add(createContactShadow(shadowMap, 0.65, 0.015));

  // Shared materials with varied roughness/metalness
  const dressMat = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    roughness: 0.92,
    metalness: 0.02,
  });
  const shawlMat = new THREE.MeshStandardMaterial({
    color: 0x241f1e,
    roughness: 0.88,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xb7ab98,
    roughness: 0.72,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x8f8c86,
    roughness: 0.85,
    metalness: 0.05,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffc857,
    emissive: 0xff6b2b,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.1,
  });
  const batWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4423,
    roughness: 0.62,
    metalness: 0.06,
  });
  const steelNailMat = new THREE.MeshStandardMaterial({
    color: 0x9aa0a8,
    roughness: 0.28,
    metalness: 0.9,
  });

  // 1. Tattered Lathe Dress Skirt (bottom-center grounded at y=0)
  const skirtPoints = [
    new THREE.Vector2(0.42, 0.02),
    new THREE.Vector2(0.36, 0.45),
    new THREE.Vector2(0.28, 0.92),
    new THREE.Vector2(0.24, 1.05),
  ];
  const skirtGeo = new THREE.LatheGeometry(skirtPoints, 14);
  const skirtMesh = new THREE.Mesh(skirtGeo, dressMat);
  skirtMesh.castShadow = true;
  root.add(skirtMesh);

  // 2. Torso Pivot (hunched posture)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.02, 0);
  torsoPivot.rotation.x = 0.22; // Creepy forward hunch
  root.add(torsoPivot);

  const torsoMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.24, 0.56, 12),
    dressMat,
  );
  torsoMesh.position.y = 0.28;
  torsoMesh.castShadow = true;
  torsoPivot.add(torsoMesh);

  // Shawl / hunched shoulders
  const shawlMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 10),
    shawlMat,
  );
  shawlMesh.scale.set(1.15, 0.68, 0.95);
  shawlMesh.position.set(0, 0.48, -0.02);
  torsoPivot.add(shawlMesh);

  // 3. Head Pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.6, 0.08);
  torsoPivot.add(headPivot);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 14, 12),
    skinMat,
  );
  headMesh.scale.set(0.9, 1.12, 0.98);
  headMesh.position.y = 0.14;
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  // Crooked nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 6), skinMat);
  nose.rotation.x = Math.PI / 2.2;
  nose.position.set(0, 0.14, 0.17);
  headPivot.add(nose);

  // Glowing Sunken Eyes
  const eyeGeo = new THREE.SphereGeometry(0.022, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.055, 0.17, 0.14);
  headPivot.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.055, 0.17, 0.14);
  headPivot.add(rightEye);

  // Dark gaping mouth for 3D jumpscare close-ups
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.048, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x120505, roughness: 0.9 }),
  );
  mouth.position.set(0, 0.055, 0.145);
  headPivot.add(mouth);

  // Hair cap + rear bun
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.172, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 0.16, -0.01);
  hairCap.rotation.x = -0.25;
  headPivot.add(hairCap);

  const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), hairMat);
  hairBun.position.set(0, 0.22, -0.17);
  headPivot.add(hairBun);

  // 4. Left Arm
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.27, 0.48, 0.02);
  torsoPivot.add(leftArmPivot);

  const leftSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.045, 0.48, 8),
    shawlMat,
  );
  leftSleeve.position.y = -0.22;
  leftArmPivot.add(leftSleeve);

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), skinMat);
  leftHand.position.y = -0.47;
  leftArmPivot.add(leftHand);

  // 5. Right Arm + Nail-Studded Bat
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.27, 0.48, 0.02);
  torsoPivot.add(rightArmPivot);

  const rightSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.045, 0.48, 8),
    shawlMat,
  );
  rightSleeve.position.y = -0.22;
  rightArmPivot.add(rightSleeve);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), skinMat);
  rightHand.position.y = -0.47;
  rightArmPivot.add(rightHand);

  const batMesh = new THREE.Group();
  batMesh.position.set(0, -0.46, 0.05);
  batMesh.rotation.x = Math.PI * 0.42;

  const batBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.02, 0.72, 10),
    batWoodMat,
  );
  batBody.position.y = 0.34;
  batBody.castShadow = true;
  batMesh.add(batBody);

  // Nails sticking out of bat tip
  for (let i = 0; i < 4; i++) {
    const nail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.002, 0.08, 5),
      steelNailMat,
    );
    nail.position.set(
      Math.cos((i * Math.PI) / 2) * 0.04,
      0.56 + i * 0.03,
      Math.sin((i * Math.PI) / 2) * 0.04,
    );
    nail.rotation.z = Math.PI / 2;
    nail.rotation.y = (i * Math.PI) / 2;
    batMesh.add(nail);
  }
  rightArmPivot.add(batMesh);

  return {
    root,
    torsoPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    batMesh,
    leftEye,
    rightEye,
  };
}

export function buildItemModel(itemId: ItemId): THREE.Group {
  const g = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7c4f2b,
    roughness: 0.72,
    metalness: 0.05,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xb7c0c9,
    roughness: 0.25,
    metalness: 0.9,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.22,
    metalness: 0.92,
  });
  const redGripMat = new THREE.MeshStandardMaterial({
    color: 0x9b2226,
    roughness: 0.65,
    metalness: 0.05,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c44e,
    emissive: 0x3b2600,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.95,
  });

  if (itemId === 'hammer') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.42, 8), woodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.y = 0.04;
    g.add(handle);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.07), steelMat);
    head.position.set(0.18, 0.05, 0);
    g.add(head);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 8), steelMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(0.13, 0.04, 0);
    g.add(collar);
  } else if (itemId === 'wire_cutters') {
    for (const sign of [-1, 1]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.24, 8), redGripMat);
      grip.rotation.z = Math.PI / 2 + sign * 0.22;
      grip.position.set(-0.08, 0.035, sign * 0.045);
      g.add(grip);

      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.03), steelMat);
      jaw.rotation.y = sign * -0.18;
      jaw.position.set(0.1, 0.035, sign * 0.02);
      g.add(jaw);
    }
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 8), steelMat);
    bolt.position.set(0.03, 0.035, 0);
    g.add(bolt);
  } else if (itemId === 'padlock_key') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 16), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-0.12, 0.03, 0);
    g.add(ring);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.24, 8), brassMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.05, 0.03, 0);
    g.add(shaft);

    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.05), brassMat);
    teeth.position.set(0.14, 0.03, 0.025);
    g.add(teeth);
  } else if (itemId === 'master_key') {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 18), goldMat);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(-0.14, 0.035, 0);
    g.add(bow);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.035, 0),
      new THREE.MeshStandardMaterial({
        color: 0xb91c1c,
        emissive: 0x6b0f0f,
        emissiveIntensity: 0.7,
        roughness: 0.15,
        metalness: 0.3,
      }),
    );
    gem.position.set(-0.14, 0.04, 0);
    g.add(gem);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8), goldMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.06, 0.035, 0);
    g.add(shaft);

    const bit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.065), goldMat);
    bit.position.set(0.16, 0.035, 0.032);
    g.add(bit);
  } else if (itemId === 'fuse') {
    const ceramic = new THREE.MeshStandardMaterial({
      color: 0xd6cfc2,
      roughness: 0.45,
      metalness: 0.1,
    });
    const glowCore = new THREE.MeshStandardMaterial({
      color: 0xff9f1c,
      emissive: 0xff6b00,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 12), ceramic);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.055;
    g.add(body);
    for (const sx of [-0.13, 0.13]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.06, 12), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(sx, 0.055, 0);
      g.add(cap);
    }
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.053, 0.06, 12), glowCore);
    band.rotation.z = Math.PI / 2;
    band.position.y = 0.055;
    g.add(band);
  } else if (itemId === 'crowbar') {
    const ironDark = new THREE.MeshStandardMaterial({
      color: 0x3b424c,
      roughness: 0.35,
      metalness: 0.88,
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 6), ironDark);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(-0.02, 0.04, 0);
    g.add(shaft);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 8), redGripMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(-0.08, 0.04, 0);
    g.add(grip);

    const hook = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.017, 6, 12, Math.PI * 0.9),
      ironDark,
    );
    hook.position.set(0.22, 0.04, 0.05);
    hook.rotation.x = Math.PI / 2;
    hook.rotation.z = -0.3;
    g.add(hook);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.045), steelMat);
    tip.position.set(-0.27, 0.04, 0);
    tip.rotation.z = 0.18;
    g.add(tip);
  } else if (itemId === 'clock_cog') {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 18), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;
    g.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12), brassMat);
    hub.position.y = 0.04;
    g.add(hub);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.026, 0.05), goldMat);
      tooth.position.set(Math.cos(ang) * 0.132, 0.04, Math.sin(ang) * 0.132);
      tooth.rotation.y = -ang + Math.PI / 2;
      g.add(tooth);
    }
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.016, 0.02), brassMat);
      spoke.position.y = 0.04;
      spoke.rotation.y = (s / 4) * Math.PI;
      g.add(spoke);
    }
  } else if (itemId === 'stun_bow') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.055), woodMat);
    stock.position.set(0, 0.05, 0);
    g.add(stock);

    const prod = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.016, 6, 14, Math.PI * 0.78),
      steelMat,
    );
    prod.rotation.x = Math.PI / 2;
    prod.rotation.z = -Math.PI * 0.39;
    prod.position.set(0.04, 0.06, 0);
    g.add(prod);

    const dartShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), steelMat);
    dartShaft.rotation.z = Math.PI / 2;
    dartShaft.position.set(0.12, 0.08, 0);
    g.add(dartShaft);

    const dartTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.02, 0.07, 6),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
    );
    dartTip.rotation.z = -Math.PI / 2;
    dartTip.position.set(0.29, 0.08, 0);
    g.add(dartTip);
  } else if (itemId === 'steam_valve') {
    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.025, 8, 16),
      redGripMat,
    );
    wheel.rotation.x = Math.PI / 2;
    wheel.position.y = 0.06;
    g.add(wheel);

    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.024), redGripMat);
      spoke.position.y = 0.06;
      spoke.rotation.y = (s * Math.PI) / 3;
      g.add(spoke);
    }

    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.07, 6), brassMat);
    nut.position.y = 0.05;
    g.add(nut);
  } else if (itemId === 'chemical_acid') {
    const bottlePts = [
      new THREE.Vector2(0.08, 0),
      new THREE.Vector2(0.11, 0.14),
      new THREE.Vector2(0.045, 0.25),
      new THREE.Vector2(0.045, 0.34),
      new THREE.Vector2(0.06, 0.36),
    ];
    const flaskGeo = new THREE.LatheGeometry(bottlePts, 12);
    const acidMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.15,
    });
    const flask = new THREE.Mesh(flaskGeo, acidMat);
    g.add(flask);

    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.05, 8), woodMat);
    cork.position.y = 0.37;
    g.add(cork);
  } else {
    // Decoy Vase via LatheGeometry
    const pts = [
      new THREE.Vector2(0.06, 0),
      new THREE.Vector2(0.12, 0.12),
      new THREE.Vector2(0.13, 0.24),
      new THREE.Vector2(0.055, 0.34),
      new THREE.Vector2(0.075, 0.4),
    ];
    const vaseGeo = new THREE.LatheGeometry(pts, 14);
    const vaseMat = new THREE.MeshStandardMaterial({
      color: 0x3b6e6c,
      roughness: 0.28,
      metalness: 0.12,
    });
    const vase = new THREE.Mesh(vaseGeo, vaseMat);
    g.add(vase);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.01, 6, 14), brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.4;
    g.add(rim);
  }

  return g;
}

export function buildFrontExitDoorGroup(): FrontDoorRig {
  const root = new THREE.Group();
  root.position.set(0, 0, 11.9);

  const frameWood = new THREE.MeshStandardMaterial({
    color: 0x2a1a10,
    roughness: 0.85,
    metalness: 0.05,
  });
  const doorWood = new THREE.MeshStandardMaterial({
    color: 0x452816,
    roughness: 0.72,
    metalness: 0.06,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x40444b,
    roughness: 0.4,
    metalness: 0.85,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd49b35,
    roughness: 0.25,
    metalness: 0.9,
  });
  const plankWood = new THREE.MeshStandardMaterial({
    color: 0x7c5733,
    roughness: 0.88,
    metalness: 0.02,
  });
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.55,
    metalness: 0.15,
  });

  // Solid Jambs & Lintel
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 0.42), frameWood);
  leftJamb.position.set(-1.35, 1.4, 0);
  root.add(leftJamb);

  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 0.42), frameWood);
  rightJamb.position.set(1.35, 1.4, 0);
  root.add(rightJamb);

  const header = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.7, 0.42), frameWood);
  header.position.set(0, 3.15, 0);
  root.add(header);

  // Left & Right Door Leaves
  const leftLeaf = new THREE.Group();
  leftLeaf.position.set(-1.24, 0, 0);
  const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.76, 0.12), doorWood);
  leftPanel.position.set(0.62, 1.38, 0);
  leftLeaf.add(leftPanel);
  const leftHandle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), brassMat);
  leftHandle.position.set(1.12, 1.18, -0.09);
  leftLeaf.add(leftHandle);
  root.add(leftLeaf);

  const rightLeaf = new THREE.Group();
  rightLeaf.position.set(1.24, 0, 0);
  const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.76, 0.12), doorWood);
  rightPanel.position.set(-0.62, 1.38, 0);
  rightLeaf.add(rightPanel);
  const rightHandle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), brassMat);
  rightHandle.position.set(-1.12, 1.18, -0.09);
  rightLeaf.add(rightHandle);
  root.add(rightLeaf);

  // Lock 1: Wooden Plank across doors
  const plankLock = new THREE.Group();
  const plank = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.2, 0.07), plankWood);
  plank.position.set(0, 1.65, -0.1);
  plank.rotation.z = -0.05;
  plankLock.add(plank);
  for (const nx of [-1.0, 1.0]) {
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 6), ironMat);
    nail.rotation.x = Math.PI / 2;
    nail.position.set(nx, 1.65, -0.14);
    plankLock.add(nail);
  }
  root.add(plankLock);

  // Lock 2: Electric Wire Lock
  const wireLock = new THREE.Group();
  const breakerBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.12), ironMat);
  breakerBox.position.set(0.55, 2.05, -0.11);
  wireLock.add(breakerBox);
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2a1f,
      emissiveIntensity: 2.2,
    }),
  );
  led.position.set(0.55, 2.15, -0.18);
  wireLock.add(led);
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.7, 1.98, -0.1),
    new THREE.Vector3(0, 1.9, -0.14),
    new THREE.Vector3(0.55, 2.02, -0.14),
  ]);
  const cableMesh = new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 12, 0.024, 6, false),
    wireMat,
  );
  wireLock.add(cableMesh);
  root.add(wireLock);

  // Lock 3: Brass Padlock & Chain
  const padlockLock = new THREE.Group();
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 16), ironMat);
  chain.scale.set(1.3, 0.55, 1);
  chain.position.set(0, 1.18, -0.1);
  padlockLock.add(chain);
  const padlockBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.08), brassMat);
  padlockBody.position.set(0, 1.06, -0.14);
  padlockLock.add(padlockBody);
  const shackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.016, 6, 12, Math.PI),
    ironMat,
  );
  shackle.position.set(0, 1.17, -0.14);
  padlockLock.add(shackle);
  root.add(padlockLock);

  // Lock 4: Heavy Master Deadbolt
  const masterLock = new THREE.Group();
  const deadboltPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.07), ironMat);
  deadboltPlate.position.set(0, 0.72, -0.11);
  masterLock.add(deadboltPlate);
  const keyhole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      emissive: 0x452b00,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.9,
    }),
  );
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.set(0, 0.72, -0.14);
  masterLock.add(keyhole);
  root.add(masterLock);

  return {
    root,
    leftLeaf,
    rightLeaf,
    plankLock,
    wireLock,
    padlockLock,
    masterLock,
  };
}
