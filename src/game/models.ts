import * as THREE from 'three';
import type { ItemId, PlayerSkinId } from './types';

export interface GrannyRig {
  root: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  batMesh: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  hairGroup: THREE.Group;
  hijabGroup: THREE.Group;
  hijabDrapeGroup: THREE.Group;
}

export interface OnlinePeerRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  flashlightCone: THREE.Mesh;
  cageIndicator: THREE.Group;
  skinId: PlayerSkinId;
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

function createGrannyTextures() {
  const mkCanvas = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };

  // 1. Elderly Wrinkled Skin Texture
  const skinC = mkCanvas(256, 256);
  const sCtx = skinC.getContext('2d')!;
  const skinGrad = sCtx.createLinearGradient(0, 0, 0, 256);
  skinGrad.addColorStop(0, '#c0ae9a');
  skinGrad.addColorStop(0.55, '#ad9b86');
  skinGrad.addColorStop(1, '#8c7a69');
  sCtx.fillStyle = skinGrad;
  sCtx.fillRect(0, 0, 256, 256);

  // Age spots & mottled pale skin blotches
  for (let i = 0; i < 140; i++) {
    const x = ((i * 73) % 256);
    const y = ((i * 137) % 256);
    const r = 2 + (i % 7);
    sCtx.fillStyle = i % 3 === 0 ? 'rgba(92, 69, 54, 0.16)' : 'rgba(218, 204, 185, 0.14)';
    sCtx.beginPath();
    sCtx.arc(x, y, r, 0, Math.PI * 2);
    sCtx.fill();
  }

  // Deep elderly wrinkle creases
  sCtx.strokeStyle = 'rgba(66, 48, 38, 0.34)';
  sCtx.lineWidth = 1.4;
  for (let y = 18; y < 245; y += 14) {
    sCtx.beginPath();
    sCtx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) {
      sCtx.lineTo(x, y + Math.sin(x * 0.08 + y) * 2.5);
    }
    sCtx.stroke();
  }
  const skinTex = new THREE.CanvasTexture(skinC);
  skinTex.colorSpace = THREE.SRGBColorSpace;

  // 2. Tattered Victorian Nightgown Dress Texture
  const dressC = mkCanvas(256, 256);
  const dCtx = dressC.getContext('2d')!;
  dCtx.fillStyle = '#473e3a';
  dCtx.fillRect(0, 0, 256, 256);
  // Subtle aged fabric vertical weave & faded floral motif
  for (let x = 0; x < 256; x += 6) {
    dCtx.fillStyle = x % 12 === 0 ? 'rgba(255,245,235,0.04)' : 'rgba(15,10,10,0.08)';
    dCtx.fillRect(x, 0, 3, 256);
  }
  for (let i = 0; i < 45; i++) {
    const fx = (i * 59) % 240 + 8;
    const fy = (i * 97) % 200 + 12;
    dCtx.fillStyle = 'rgba(128, 102, 96, 0.16)';
    dCtx.beginPath();
    dCtx.arc(fx, fy, 4, 0, Math.PI * 2);
    dCtx.fill();
  }
  // Grime & dried dark stains near lower hem
  const grimeGrad = dCtx.createLinearGradient(0, 140, 0, 256);
  grimeGrad.addColorStop(0, 'rgba(30, 22, 18, 0)');
  grimeGrad.addColorStop(1, 'rgba(24, 14, 12, 0.65)');
  dCtx.fillStyle = grimeGrad;
  dCtx.fillRect(0, 140, 256, 116);
  dCtx.fillStyle = 'rgba(84, 14, 14, 0.42)';
  dCtx.beginPath();
  dCtx.ellipse(90, 165, 22, 14, 0.4, 0, Math.PI * 2);
  dCtx.ellipse(185, 205, 16, 26, -0.3, 0, Math.PI * 2);
  dCtx.fill();
  const dressTex = new THREE.CanvasTexture(dressC);
  dressTex.colorSpace = THREE.SRGBColorSpace;
  dressTex.wrapS = THREE.RepeatWrapping;
  dressTex.wrapT = THREE.RepeatWrapping;

  // 3. Stained Dingy Cotton Apron Texture
  const apronC = mkCanvas(256, 256);
  const aCtx = apronC.getContext('2d')!;
  aCtx.fillStyle = '#9c907e';
  aCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    aCtx.fillStyle = 'rgba(65, 52, 38, 0.08)';
    aCtx.fillRect((i * 41) % 256, (i * 83) % 256, 8, 2);
  }
  // Stitch border
  aCtx.strokeStyle = 'rgba(60, 48, 38, 0.45)';
  aCtx.setLineDash([6, 4]);
  aCtx.lineWidth = 2;
  aCtx.strokeRect(8, 8, 240, 240);
  // Rust & dried blood smears
  aCtx.fillStyle = 'rgba(92, 18, 16, 0.48)';
  aCtx.beginPath();
  aCtx.ellipse(152, 118, 26, 18, 0.5, 0, Math.PI * 2);
  aCtx.ellipse(84, 188, 18, 30, -0.2, 0, Math.PI * 2);
  aCtx.fill();
  const apronTex = new THREE.CanvasTexture(apronC);
  apronTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Silver-Gray Fibrous Hair Texture
  const hairC = mkCanvas(128, 128);
  const hCtx = hairC.getContext('2d')!;
  hCtx.fillStyle = '#7e7c77';
  hCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 2) {
    hCtx.fillStyle = x % 6 === 0 ? '#bcbab2' : x % 4 === 0 ? '#5b5955' : '#96948e';
    hCtx.fillRect(x, 0, 1.5, 128);
  }
  const hairTex = new THREE.CanvasTexture(hairC);
  hairTex.colorSpace = THREE.SRGBColorSpace;
  hairTex.wrapS = THREE.RepeatWrapping;
  hairTex.wrapT = THREE.RepeatWrapping;

  // 5. Bloodshot Aged Sclera Texture
  const scleraC = mkCanvas(128, 128);
  const scCtx = scleraC.getContext('2d')!;
  scCtx.fillStyle = '#dfd3ba';
  scCtx.fillRect(0, 0, 128, 128);
  scCtx.strokeStyle = 'rgba(145, 28, 24, 0.55)';
  scCtx.lineWidth = 1.3;
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    scCtx.beginPath();
    scCtx.moveTo(64 + Math.cos(ang) * 58, 64 + Math.sin(ang) * 58);
    scCtx.lineTo(
      64 + Math.cos(ang + 0.14) * 26,
      64 + Math.sin(ang + 0.14) * 26,
    );
    scCtx.stroke();
  }
  const scleraTex = new THREE.CanvasTexture(scleraC);
  scleraTex.colorSpace = THREE.SRGBColorSpace;

  return { skinTex, dressTex, apronTex, hairTex, scleraTex };
}

export function buildGrannyModel(shadowMap: THREE.Texture): GrannyRig {
  const root = new THREE.Group();
  const tex = createGrannyTextures();

  // Contact shadow disc
  root.add(createContactShadow(shadowMap, 0.65, 0.015));

  // Shared Horror Elderly Materials
  const dressMat = new THREE.MeshStandardMaterial({
    map: tex.dressTex,
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const apronMat = new THREE.MeshStandardMaterial({
    map: tex.apronTex,
    roughness: 0.9,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const shawlMat = new THREE.MeshStandardMaterial({
    color: 0x322224,
    roughness: 0.94,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    map: tex.skinTex,
    roughness: 0.78,
    metalness: 0.02,
  });
  const socketShadeMat = new THREE.MeshStandardMaterial({
    color: 0x3b2824,
    roughness: 0.88,
    metalness: 0.02,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0x613e3b,
    roughness: 0.74,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    map: tex.hairTex,
    roughness: 0.88,
    metalness: 0.03,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    map: tex.scleraTex,
    roughness: 0.32,
    metalness: 0.02,
  });
  // Subtle eerie cataract/bloodshot iris glint (controlled dynamically in sceneManager)
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x9b8672,
    emissive: 0x52140e,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.05,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x050506,
    roughness: 0.12,
    metalness: 0.05,
  });
  const teethMat = new THREE.MeshStandardMaterial({
    color: 0xb2a173,
    roughness: 0.58,
    metalness: 0.04,
  });
  const mouthCavityMat = new THREE.MeshStandardMaterial({
    color: 0x140405,
    roughness: 0.95,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x1e1714,
    roughness: 0.76,
    metalness: 0.08,
  });
  const brassWireMat = new THREE.MeshStandardMaterial({
    color: 0x6b593a,
    roughness: 0.38,
    metalness: 0.82,
  });
  const glassLensMat = new THREE.MeshStandardMaterial({
    color: 0xdbe6ec,
    transparent: true,
    opacity: 0.22,
    roughness: 0.15,
    metalness: 0.1,
  });
  const batWoodMat = new THREE.MeshStandardMaterial({
    color: 0x633d20,
    roughness: 0.66,
    metalness: 0.05,
  });
  const bloodWoodMat = new THREE.MeshStandardMaterial({
    color: 0x4b1210,
    roughness: 0.5,
    metalness: 0.08,
  });
  const steelNailMat = new THREE.MeshStandardMaterial({
    color: 0x8e959d,
    roughness: 0.35,
    metalness: 0.88,
  });

  // 1. Elderly Ankles & Worn Victorian Granny Boots (grounded at y = 0)
  for (const side of [-1, 1]) {
    const ankle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.033, 0.026, 0.22, 8),
      skinMat,
    );
    ankle.position.set(side * 0.1, 0.16, 0.01);
    root.add(ankle);

    const bootUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.048, 0.1, 10),
      bootMat,
    );
    bootUpper.position.set(side * 0.1, 0.075, 0.01);
    bootUpper.castShadow = true;
    root.add(bootUpper);

    const bootFoot = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.058, 0.175),
      bootMat,
    );
    bootFoot.position.set(side * 0.1, 0.03, 0.045);
    bootFoot.castShadow = true;
    root.add(bootFoot);

    const bootToe = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 8, 8),
      bootMat,
    );
    bootToe.scale.set(1.0, 0.72, 1.15);
    bootToe.position.set(side * 0.1, 0.029, 0.125);
    root.add(bootToe);
  }

  // 2. Pleated & Tattered Nightgown Skirt (y = 0.17 to 1.0)
  const skirtPoints = [
    new THREE.Vector2(0.39, 0.17),
    new THREE.Vector2(0.35, 0.38),
    new THREE.Vector2(0.3, 0.65),
    new THREE.Vector2(0.25, 0.88),
    new THREE.Vector2(0.225, 1.0),
  ];
  const skirtGeo = new THREE.LatheGeometry(skirtPoints, 28);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const vx = sPos.getX(i);
    const vy = sPos.getY(i);
    const vz = sPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const rad = Math.hypot(vx, vz);
    const hemWeight = Math.max(0, 1 - (vy - 0.17) / 0.83);
    const pleat = 1 + Math.sin(ang * 9) * 0.055 * hemWeight;
    const raggedHem = vy < 0.24 ? Math.sin(ang * 7 + 1.1) * 0.028 : 0;
    if (rad > 0.001) {
      sPos.setXYZ(i, vx * pleat, vy + raggedHem, vz * pleat);
    }
  }
  skirtGeo.computeVertexNormals();
  const skirtMesh = new THREE.Mesh(skirtGeo, dressMat);
  skirtMesh.castShadow = true;
  root.add(skirtMesh);

  // Stained Front Apron Skirt Panel + Waist Sash & Back Bow
  const apronSkirtGeo = new THREE.CylinderGeometry(
    0.242,
    0.378,
    0.72,
    18,
    4,
    true,
    -Math.PI * 0.34,
    Math.PI * 0.68,
  );
  const apronSkirt = new THREE.Mesh(apronSkirtGeo, apronMat);
  apronSkirt.position.set(0, 0.61, 0.015);
  apronSkirt.castShadow = true;
  root.add(apronSkirt);

  // 3. Hunched Torso Pivot
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.96, 0);
  torsoPivot.rotation.x = 0.24; // Authentic elderly kyphosis hunch
  root.add(torsoPivot);

  const torsoMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.23, 0.56, 14),
    dressMat,
  );
  torsoMesh.position.y = 0.28;
  torsoMesh.castShadow = true;
  torsoPivot.add(torsoMesh);

  // Apron Waistband + Back Tied Bow (instantly readable grandma silhouette from behind!)
  const waistBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.235, 0.238, 0.055, 16),
    apronMat,
  );
  waistBand.position.y = 0.03;
  torsoPivot.add(waistBand);

  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), apronMat);
  bowKnot.position.set(0, 0.03, -0.24);
  torsoPivot.add(bowKnot);
  for (const side of [-1, 1]) {
    const bowLoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.042, 0.014, 6, 12),
      apronMat,
    );
    bowLoop.position.set(side * 0.055, 0.04, -0.245);
    bowLoop.rotation.y = side * 0.35;
    torsoPivot.add(bowLoop);

    const bowTail = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.16, 0.012),
      apronMat,
    );
    bowTail.position.set(side * 0.03, -0.05, -0.245);
    bowTail.rotation.z = side * -0.18;
    torsoPivot.add(bowTail);
  }

  // Front Apron Chest Bib & Shoulder Straps
  const apronBib = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.32, 0.04),
    apronMat,
  );
  apronBib.position.set(0, 0.27, 0.195);
  apronBib.rotation.x = -0.08;
  torsoPivot.add(apronBib);

  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.2, 0.28),
      apronMat,
    );
    strap.position.set(side * 0.095, 0.48, 0.01);
    strap.rotation.x = 0.1;
    torsoPivot.add(strap);
  }

  // Distinct Hunched Upper Back (kyphosis)
  const humpMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 12, 10),
    shawlMat,
  );
  humpMesh.scale.set(1.12, 0.92, 0.86);
  humpMesh.position.set(0, 0.43, -0.11);
  torsoPivot.add(humpMesh);

  // Draped Knit Cardigan Shawl over Shoulders & Lapels
  const shawlCape = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.29, 0.25, 16, 1, true),
    shawlMat,
  );
  shawlCape.scale.set(1.12, 1, 0.92);
  shawlCape.position.set(0, 0.45, -0.01);
  torsoPivot.add(shawlCape);

  for (const side of [-1, 1]) {
    const shoulderCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 10, 8),
      shawlMat,
    );
    shoulderCap.scale.set(0.86, 0.6, 0.88);
    shoulderCap.position.set(side * 0.185, 0.46, -0.01);
    shoulderCap.rotation.z = side * -0.32;
    torsoPivot.add(shoulderCap);

    const lapel = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.27, 0.04),
      shawlMat,
    );
    lapel.position.set(side * 0.082, 0.41, 0.185);
    lapel.rotation.z = side * 0.22;
    torsoPivot.add(lapel);
  }

  // Tarnished Antique Brass Brooch at Throat
  const brooch = new THREE.Mesh(
    new THREE.TorusGeometry(0.022, 0.006, 6, 14),
    brassWireMat,
  );
  brooch.position.set(0, 0.49, 0.215);
  torsoPivot.add(brooch);

  // Wrinkled Scrawny Neck
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.072, 0.16, 10),
    skinMat,
  );
  neckMesh.position.set(0, 0.58, 0.04);
  torsoPivot.add(neckMesh);

  // 4. Head Pivot & Unmistakably Human Elderly Horror Face
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0.08);
  torsoPivot.add(headPivot);

  // Counter-tilt face slightly upward so hunched Granny glares straight ahead
  const headFrame = new THREE.Group();
  headFrame.rotation.x = -0.16;
  headPivot.add(headFrame);

  // Cranium
  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 18, 14),
    skinMat,
  );
  cranium.scale.set(0.88, 1.05, 0.98);
  cranium.position.set(0, 0.155, 0);
  cranium.castShadow = true;
  headFrame.add(cranium);

  // Distinct Human Lower Jaw & Elderly Pointed Chin
  const jawMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 14, 10),
    skinMat,
  );
  jawMesh.scale.set(0.92, 1.02, 1.05);
  jawMesh.position.set(0, 0.045, 0.042);
  jawMesh.castShadow = true;
  headFrame.add(jawMesh);

  // Gaunt Cheekbones & Human Ears
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.046, 10, 8),
      skinMat,
    );
    cheek.scale.set(1.0, 0.8, 0.9);
    cheek.position.set(side * 0.068, 0.112, 0.092);
    headFrame.add(cheek);

    const ear = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      skinMat,
    );
    ear.scale.set(0.35, 1.15, 0.72);
    ear.position.set(side * 0.128, 0.138, -0.005);
    ear.rotation.y = side * -0.25;
    headFrame.add(ear);
  }

  // Heavy Furrowed Brow Ridge + Angry White-Gray Eyebrows
  const browRidge = new THREE.Mesh(
    new THREE.BoxGeometry(0.165, 0.026, 0.048),
    skinMat,
  );
  browRidge.position.set(0, 0.194, 0.118);
  headFrame.add(browRidge);

  for (const side of [-1, 1]) {
    const eyebrow = new THREE.Mesh(
      new THREE.BoxGeometry(0.058, 0.015, 0.022),
      hairMat,
    );
    eyebrow.position.set(side * 0.048, 0.2, 0.14);
    eyebrow.rotation.z = side * -0.24; // Furious scowl angled down toward nose
    headFrame.add(eyebrow);
  }

  // Recessed Dark Eye Sockets + Pale Bloodshot Sclera + Contracted Pupils
  const createHumanEye = (side: -1 | 1): THREE.Mesh => {
    const socket = new THREE.Mesh(
      new THREE.SphereGeometry(0.033, 10, 8),
      socketShadeMat,
    );
    socket.scale.set(1.15, 0.85, 0.55);
    socket.position.set(side * 0.048, 0.156, 0.11);
    headFrame.add(socket);

    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 12, 10),
      scleraMat,
    );
    sclera.position.set(side * 0.048, 0.156, 0.116);
    headFrame.add(sclera);

    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.0105, 10, 8),
      eyeMat,
    );
    iris.scale.set(1, 1, 0.45);
    iris.position.set(side * 0.048, 0.156, 0.135);
    headFrame.add(iris);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.0052, 8, 8),
      pupilMat,
    );
    pupil.scale.set(1, 1, 0.45);
    pupil.position.set(side * 0.048, 0.156, 0.139);
    headFrame.add(pupil);

    // Sagging lower eye pouch
    const eyeBag = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.012, 0.02),
      skinMat,
    );
    eyeBag.position.set(side * 0.048, 0.128, 0.126);
    headFrame.add(eyeBag);

    return iris;
  };
  const leftEye = createHumanEye(-1);
  const rightEye = createHumanEye(1);

  // Hooked Aquiline Elderly Human Nose
  const noseBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.056, 0.036),
    skinMat,
  );
  noseBridge.position.set(0, 0.138, 0.142);
  noseBridge.rotation.x = -0.35;
  headFrame.add(noseBridge);

  const noseTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 10, 8),
    skinMat,
  );
  noseTip.scale.set(0.88, 0.92, 1.15);
  noseTip.position.set(0, 0.106, 0.16);
  headFrame.add(noseTip);

  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 6, 6),
      skinMat,
    );
    nostril.position.set(side * 0.014, 0.105, 0.144);
    headFrame.add(nostril);
  }

  // Withered Gaping Mouth Cavity, Lips & Crooked Yellowed Teeth
  const mouthCavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.036, 0.036),
    mouthCavityMat,
  );
  mouthCavity.position.set(0, 0.048, 0.114);
  headFrame.add(mouthCavity);

  const upperLip = new THREE.Mesh(
    new THREE.BoxGeometry(0.084, 0.013, 0.025),
    lipMat,
  );
  upperLip.position.set(0, 0.069, 0.126);
  headFrame.add(upperLip);

  const lowerLip = new THREE.Mesh(
    new THREE.BoxGeometry(0.076, 0.012, 0.022),
    lipMat,
  );
  lowerLip.position.set(0, 0.027, 0.124);
  headFrame.add(lowerLip);

  // Subtle recessed crooked elderly teeth inside open mouth
  const toothOffsets = [-0.024, -0.009, 0.009, 0.023];
  for (let i = 0; i < toothOffsets.length; i++) {
    const upperTooth = new THREE.Mesh(
      new THREE.BoxGeometry(0.0085, 0.011, 0.008),
      teethMat,
    );
    upperTooth.position.set(toothOffsets[i], 0.059, 0.122);
    upperTooth.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.1;
    headFrame.add(upperTooth);

    if (i !== 2) {
      const lowerTooth = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, 0.0095, 0.008),
        teethMat,
      );
      lowerTooth.position.set(toothOffsets[i] + 0.003, 0.036, 0.12);
      lowerTooth.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.12;
      headFrame.add(lowerTooth);
    }
  }

  // Perched Half-Moon Granny Reading Glasses (crooked on nose bridge so eyes glare over top!)
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(0, 0.132, 0.148);
  glassesGroup.rotation.z = 0.07; // Slightly crooked
  headFrame.add(glassesGroup);

  const noseWire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.002, 0.002, 0.026, 6),
    brassWireMat,
  );
  noseWire.rotation.z = Math.PI / 2;
  glassesGroup.add(noseWire);

  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.0021, 6, 16),
      brassWireMat,
    );
    rim.scale.set(1.12, 0.78, 1);
    rim.position.set(side * 0.042, 0, 0);
    glassesGroup.add(rim);

    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.024, 14),
      glassLensMat,
    );
    lens.scale.set(1.12, 0.78, 1);
    lens.position.set(side * 0.042, 0, 0);
    glassesGroup.add(lens);

    const earArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0018, 0.0018, 0.14, 5),
      brassWireMat,
    );
    earArm.rotation.x = Math.PI / 2;
    earArm.position.set(side * 0.088, 0.006, -0.07);
    earArm.rotation.y = side * -0.18;
    glassesGroup.add(earArm);
  }

  // Parted Silver-Gray Granny Hair + Side Locks + Rear Bun (hidden when Hijab is equipped)
  const hairGroup = new THREE.Group();
  headFrame.add(hairGroup);

  for (const side of [-1, 1]) {
    const hairSide = new THREE.Mesh(
      new THREE.SphereGeometry(0.146, 12, 10, 0, Math.PI, 0, Math.PI * 0.56),
      hairMat,
    );
    hairSide.position.set(side * 0.026, 0.175, -0.008);
    hairSide.rotation.z = side * -0.28;
    hairSide.rotation.x = -0.18;
    hairGroup.add(hairSide);

    // Swept back silver side locks tucked near ears (hugging skull, not protruding on cheeks)
    const templeLock = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 8, 8),
      hairMat,
    );
    templeLock.scale.set(0.45, 1.45, 0.85);
    templeLock.position.set(side * 0.118, 0.11, -0.015);
    templeLock.rotation.z = side * 0.16;
    templeLock.rotation.x = -0.12;
    hairGroup.add(templeLock);
  }

  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat,
  );
  hairBack.position.set(0, 0.165, -0.02);
  hairBack.rotation.x = -Math.PI * 0.45;
  hairGroup.add(hairBack);

  const hairBun = new THREE.Mesh(
    new THREE.SphereGeometry(0.074, 12, 10),
    hairMat,
  );
  hairBun.position.set(0, 0.195, -0.155);
  hairBun.castShadow = true;
  hairGroup.add(hairBun);

  // Wooden Knitting Needle / Hairpin skewering the bun
  const knittingNeedle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0025, 0.24, 6),
    batWoodMat,
  );
  knittingNeedle.position.set(0, 0.2, -0.16);
  knittingNeedle.rotation.z = Math.PI * 0.36;
  knittingNeedle.rotation.y = 0.25;
  hairGroup.add(knittingNeedle);

  const needleBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 8, 8),
    brassWireMat,
  );
  needleBead.position.set(0.105, 0.245, -0.14);
  hairGroup.add(needleBead);

  // Granny's Embroidered Hijab Cosmetic (Shop Item: 1 تختيمة)
  const hijabGroup = new THREE.Group();
  hijabGroup.visible = false;
  headFrame.add(hijabGroup);

  const hijabClothMat = new THREE.MeshStandardMaterial({
    color: 0x261519,
    roughness: 0.86,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const hijabUnderMat = new THREE.MeshStandardMaterial({
    color: 0x160f11,
    roughness: 0.78,
    metalness: 0.05,
  });
  const hijabGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc9a567,
    roughness: 0.38,
    metalness: 0.65,
  });

  // Forehead satin underscarf band cleanly above brows
  const underCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.146, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.46),
    hijabUnderMat,
  );
  underCap.position.set(0, 0.168, -0.008);
  underCap.rotation.x = -0.35;
  hijabGroup.add(underCap);

  // Outer Hijab Hood Dome wrapping crown & back of head + bun volume underneath
  const hijabHood = new THREE.Mesh(
    new THREE.SphereGeometry(0.162, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hijabClothMat,
  );
  hijabHood.scale.set(0.98, 1.06, 1.06);
  hijabHood.position.set(0, 0.158, -0.022);
  hijabHood.rotation.x = -Math.PI * 0.42;
  hijabHood.castShadow = true;
  hijabGroup.add(hijabHood);

  // Draped side folds framing cheeks & concealing ears/temples cleanly
  for (const side of [-1, 1]) {
    const sideFold = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.088, 0.24, 10),
      hijabClothMat,
    );
    sideFold.scale.set(0.55, 1.0, 1.3);
    sideFold.position.set(side * 0.118, 0.105, 0.015);
    sideFold.rotation.z = side * -0.18;
    sideFold.rotation.x = 0.08;
    hijabGroup.add(sideFold);
  }

  // Face opening embroidered gold trim border & under-chin fold
  const faceTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.011, 8, 22, Math.PI * 1.48),
    hijabGoldMat,
  );
  faceTrim.position.set(0, 0.132, 0.088);
  faceTrim.rotation.z = -Math.PI * 0.24;
  hijabGroup.add(faceTrim);

  const chinFold = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.152, 0.12, 16),
    hijabClothMat,
  );
  chinFold.position.set(0, -0.005, 0.012);
  hijabGroup.add(chinFold);

  // Shoulder & Chest Khimar Drape attached to torso
  const hijabDrapeGroup = new THREE.Group();
  hijabDrapeGroup.visible = false;
  torsoPivot.add(hijabDrapeGroup);

  const chestDrape = new THREE.Mesh(
    new THREE.ConeGeometry(0.31, 0.34, 18, 1, true),
    hijabClothMat,
  );
  chestDrape.scale.set(1.06, 1.0, 0.86);
  chestDrape.position.set(0, 0.48, 0.02);
  chestDrape.castShadow = true;
  hijabDrapeGroup.add(chestDrape);

  const drapeHemTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.285, 0.008, 6, 24),
    hijabGoldMat,
  );
  drapeHemTrim.rotation.x = Math.PI / 2;
  drapeHemTrim.scale.set(1.06, 0.86, 1.0);
  drapeHemTrim.position.set(0, 0.32, 0.02);
  hijabDrapeGroup.add(drapeHemTrim);

  // 5. Left Arm (Cardigan Sleeve + Cuffed Forearm + Clawed Elderly Hand)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.26, 0.48, 0.02);
  torsoPivot.add(leftArmPivot);

  const leftUpperSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.056, 0.25, 10),
    shawlMat,
  );
  leftUpperSleeve.position.y = -0.12;
  leftUpperSleeve.castShadow = true;
  leftArmPivot.add(leftUpperSleeve);

  const leftForearmSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.044, 0.22, 10),
    dressMat,
  );
  leftForearmSleeve.position.y = -0.34;
  leftArmPivot.add(leftForearmSleeve);

  const leftWrist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.022, 0.06, 8),
    skinMat,
  );
  leftWrist.position.y = -0.46;
  leftArmPivot.add(leftWrist);

  const leftPalm = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.058, 0.032),
    skinMat,
  );
  leftPalm.position.set(0, -0.5, 0.01);
  leftArmPivot.add(leftPalm);

  for (let f = 0; f < 4; f++) {
    const finger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.004, 0.055, 5),
      skinMat,
    );
    finger.position.set(-0.018 + f * 0.012, -0.545, 0.02);
    finger.rotation.x = 0.45;
    leftArmPivot.add(finger);
  }

  // 6. Right Arm + Clawed Grip + Bloodstained Nail-Studded Bat
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.26, 0.48, 0.02);
  torsoPivot.add(rightArmPivot);

  const rightUpperSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.056, 0.25, 10),
    shawlMat,
  );
  rightUpperSleeve.position.y = -0.12;
  rightUpperSleeve.castShadow = true;
  rightArmPivot.add(rightUpperSleeve);

  const rightForearmSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.044, 0.22, 10),
    dressMat,
  );
  rightForearmSleeve.position.y = -0.34;
  rightArmPivot.add(rightForearmSleeve);

  const rightWrist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.022, 0.06, 8),
    skinMat,
  );
  rightWrist.position.y = -0.46;
  rightArmPivot.add(rightWrist);

  const rightPalm = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.058, 0.036),
    skinMat,
  );
  rightPalm.position.set(0, -0.5, 0.015);
  rightArmPivot.add(rightPalm);

  const batMesh = new THREE.Group();
  batMesh.position.set(0, -0.49, 0.05);
  batMesh.rotation.x = Math.PI * 0.42;

  const batProfile = [
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.018, 0.03),
    new THREE.Vector2(0.021, 0.24),
    new THREE.Vector2(0.042, 0.56),
    new THREE.Vector2(0.046, 0.72),
    new THREE.Vector2(0.025, 0.75),
    new THREE.Vector2(0.0, 0.76),
  ];
  const batBody = new THREE.Mesh(
    new THREE.LatheGeometry(batProfile, 12),
    batWoodMat,
  );
  batBody.castShadow = true;
  batMesh.add(batBody);

  // Dried bloodstain band near bat head
  const bloodTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.047, 0.042, 0.16, 12),
    bloodWoodMat,
  );
  bloodTip.position.y = 0.64;
  batMesh.add(bloodTip);

  // Nails sticking out of bat barrel
  for (let i = 0; i < 5; i++) {
    const nail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.002, 0.085, 5),
      steelNailMat,
    );
    const angle = (i * Math.PI * 2) / 5;
    nail.position.set(
      Math.cos(angle) * 0.045,
      0.55 + i * 0.032,
      Math.sin(angle) * 0.045,
    );
    nail.rotation.z = Math.PI / 2;
    nail.rotation.y = angle;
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
    hairGroup,
    hijabGroup,
    hijabDrapeGroup,
  };
}

export function setGrannyHijab(rig: GrannyRig, equipped: boolean): void {
  rig.hijabGroup.visible = equipped;
  rig.hijabDrapeGroup.visible = equipped;
  rig.hairGroup.visible = !equipped;
}

export function buildOnlinePeerModel(
  displayName: string,
  shadowMap: THREE.Texture,
  skinId: PlayerSkinId = 'classic',
): OnlinePeerRig {
  const root = new THREE.Group();
  root.add(createContactShadow(shadowMap, 0.48, 0.015));

  const coatHex =
    skinId === 'crimson'
      ? 0x7c1622
      : skinId === 'hazmat'
        ? 0xd4a017
        : skinId === 'shadow'
          ? 0x16181f
          : 0x263547;
  const pantsHex =
    skinId === 'hazmat'
      ? 0xb5850c
      : skinId === 'crimson'
        ? 0x261114
        : 0x15181e;

  const coatMat = new THREE.MeshStandardMaterial({
    color: coatHex,
    roughness: skinId === 'hazmat' ? 0.48 : 0.78,
    metalness: skinId === 'shadow' ? 0.18 : 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinId === 'shadow' ? 0xc0c6d0 : 0xd4b698,
    roughness: 0.72,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsHex,
    roughness: 0.85,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd166,
    emissiveIntensity: 0.9,
  });

  // Legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.78, 8), pantsMat);
    leg.position.set(side * 0.1, 0.39, 0);
    leg.castShadow = true;
    root.add(leg);
  }

  // Jacket / Suit Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.64, 12), coatMat);
  torso.position.y = 1.08;
  torso.castShadow = true;
  root.add(torso);

  // Skin-specific torso accents
  if (skinId === 'crimson') {
    const goldTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.018, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xe2b34f, roughness: 0.3, metalness: 0.85 }),
    );
    goldTrim.rotation.x = Math.PI / 2;
    goldTrim.position.y = 1.38;
    root.add(goldTrim);
  } else if (skinId === 'hazmat') {
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.38, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x2f3640, roughness: 0.5, metalness: 0.55 }),
    );
    tank.position.set(0, 1.12, 0.22);
    root.add(tank);
  } else if (skinId === 'shadow') {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.036, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 }),
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.4;
    root.add(scarf);
  }

  // Arms
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.56, 8), coatMat);
  leftArm.position.set(-0.24, 1.08, 0);
  root.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.56, 8), coatMat);
  rightArm.position.set(0.24, 1.08, -0.08);
  rightArm.rotation.x = Math.PI * 0.38;
  root.add(rightArm);

  // Flashlight Bulb + Volumetric Cone
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), lanternMat);
  bulb.position.set(0.24, 1.08, -0.34);
  root.add(bulb);

  const flashlightCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.6, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  flashlightCone.rotation.x = Math.PI / 2;
  flashlightCone.position.set(0.24, 1.06, -1.15);
  root.add(flashlightCone);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.54, 0);
  root.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  if (skinId === 'hazmat') {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.11, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.7,
        roughness: 0.18,
        metalness: 0.4,
      }),
    );
    visor.position.set(0, 0.01, -0.125);
    headGroup.add(visor);
  } else if (skinId === 'shadow') {
    const mask = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.15, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.6 }),
    );
    mask.position.set(0, -0.02, -0.12);
    headGroup.add(mask);
  }

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    coatMat,
  );
  cap.position.y = 0.02;
  headGroup.add(cap);

  // Caged Distress Indicator Ring (shown when teammate is locked in basement prison cage)
  const cageIndicator = new THREE.Group();
  cageIndicator.visible = false;
  const distressRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.025, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  distressRing.rotation.x = Math.PI / 2;
  distressRing.position.y = 0.08;
  cageIndicator.add(distressRing);
  root.add(cageIndicator);

  // Floating Name Tag Sprite above Companion
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(14, 11, 9, 0.78)';
  ctx.fillRect(10, 8, 236, 48);
  ctx.strokeStyle =
    skinId === 'crimson'
      ? 'rgba(239, 68, 68, 0.85)'
      : skinId === 'hazmat'
        ? 'rgba(250, 204, 21, 0.85)'
        : skinId === 'shadow'
          ? 'rgba(148, 163, 184, 0.85)'
          : 'rgba(212, 162, 76, 0.75)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 8, 236, 48);
  ctx.fillStyle = '#f3e9d6';
  ctx.font = 'bold 26px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayName.slice(0, 16), 128, 33);

  const spriteTex = new THREE.CanvasTexture(canvas);
  spriteTex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: spriteTex, transparent: true, depthTest: false }),
  );
  sprite.position.set(0, 1.92, 0);
  sprite.scale.set(1.25, 0.32, 1);
  root.add(sprite);

  return {
    root,
    headGroup,
    leftArm,
    rightArm,
    flashlightCone,
    cageIndicator,
    skinId,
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
  } else if (itemId === 'car_battery') {
    const casingMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      roughness: 0.6,
      metalness: 0.25,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.22), casingMat);
    body.position.y = 0.11;
    g.add(body);
    const label = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.1, 0.23),
      new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0x854d0e, emissiveIntensity: 0.45 }),
    );
    label.position.y = 0.11;
    g.add(label);
    const posPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8), redGripMat);
    posPost.position.set(-0.09, 0.24, 0);
    g.add(posPost);
    const negPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8), steelMat);
    negPost.position.set(0.09, 0.24, 0);
    g.add(negPost);
  } else if (itemId === 'car_fuel') {
    const canMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.48,
      metalness: 0.2,
    });
    const can = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.16), canMat);
    can.position.y = 0.17;
    g.add(can);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.06, 0.17),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
    );
    stripe.position.y = 0.17;
    g.add(stripe);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.04), canMat);
    handle.position.set(-0.03, 0.36, 0);
    g.add(handle);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.12, 8), brassMat);
    spout.position.set(0.09, 0.38, 0);
    spout.rotation.z = -0.35;
    g.add(spout);
  } else if (itemId === 'car_key') {
    const fob = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.03, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.3 }),
    );
    fob.position.set(-0.06, 0.03, 0);
    g.add(fob);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 6, 14), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-0.14, 0.03, 0);
    g.add(ring);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.035), steelMat);
    blade.position.set(0.06, 0.03, 0);
    g.add(blade);
  } else if (itemId === 'cursed_idol') {
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x16121b,
      roughness: 0.25,
      metalness: 0.4,
    });
    const crimsonGemMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 1.5,
      roughness: 0.15,
      metalness: 0.2,
    });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 8), obsidianMat);
    plinth.position.y = 0.04;
    g.add(plinth);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.22, 6), obsidianMat);
    torso.position.y = 0.19;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), obsidianMat);
    head.position.y = 0.35;
    g.add(head);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), crimsonGemMat);
    core.position.set(0, 0.22, 0.065);
    g.add(core);
    for (const sx of [-0.06, 0.06]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 5), goldMat);
      horn.position.set(sx, 0.43, 0);
      horn.rotation.z = sx < 0 ? 0.4 : -0.4;
      g.add(horn);
    }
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
