import * as THREE from 'three';
import {
  BASEMENT_STAIR_BOUNDS,
  BASEMENT_Y,
  FLOOR_HEIGHT,
  STAIR_BOUNDS,
  WALL_HEIGHT,
} from './houseLayout';
import { createContactShadow } from './models';
import type { DoorDef } from './types';

export interface MissionPropRigs {
  breakerLedMat: THREE.MeshStandardMaterial;
  breakerLeverPivot: THREE.Group;
  safeDoorPivot: THREE.Group;
  crateLidPivot: THREE.Group;
  clockPendulumPivot: THREE.Group;
  clockDrawerGroup: THREE.Group;
  boilerValveRig: THREE.Group;
  boilerSteamMesh: THREE.Mesh;
  chestLidPivot: THREE.Group;
  loreNoteMesh: THREE.Mesh;
  cageDoorPivot: THREE.Group;
  cagePadlockMat: THREE.MeshStandardMaterial;
  garageShutterGroup: THREE.Group;
  garageSwitchLedMat: THREE.MeshStandardMaterial;
  carHeadlightMat: THREE.MeshStandardMaterial;
  carHoodPivot: THREE.Group;
  easterPortraitPivot: THREE.Group;
  easterPortraitEyeMat: THREE.MeshStandardMaterial;
  easterBellPivot: THREE.Group;
  easterAltarIdolGroup: THREE.Group;
  easterAltarGlowMat: THREE.MeshStandardMaterial;
}

export interface ManorBuildResult {
  fireLight: THREE.PointLight;
  emberMesh: THREE.Mesh;
  missionRigs: MissionPropRigs;
}

export function buildManorFurniture(
  scene: THREE.Scene,
  textures: {
    woodFloorMap: THREE.Texture;
    woodFloorBump: THREE.Texture;
    carpetMap: THREE.Texture;
    ceilingMap: THREE.Texture;
    contactShadowMap: THREE.Texture;
  },
): ManorBuildResult {
  const shadowMap = textures.contactShadowMap;

  const darkWood = new THREE.MeshStandardMaterial({
    color: 0x3b2416,
    roughness: 0.78,
    metalness: 0.05,
  });
  const oakWood = new THREE.MeshStandardMaterial({
    color: 0x5c3a22,
    roughness: 0.68,
    metalness: 0.06,
  });
  const agedCloth = new THREE.MeshStandardMaterial({
    color: 0x4b2628,
    roughness: 0.94,
    metalness: 0.02,
  });
  const sheetMat = new THREE.MeshStandardMaterial({
    color: 0x9b9080,
    roughness: 0.9,
    metalness: 0.02,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x3e3b38,
    roughness: 0.9,
    metalness: 0.08,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x34383d,
    roughness: 0.35,
    metalness: 0.88,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8963e,
    roughness: 0.25,
    metalness: 0.9,
  });

  // =========================================================================
  // 2ND FLOOR SLAB (y = WALL_HEIGHT..FLOOR_HEIGHT) WITH STAIRWELL CUTOUT
  // =========================================================================
  {
    const slabThickness = FLOOR_HEIGHT - WALL_HEIGHT; // 0.3m
    const slabCenterY = WALL_HEIGHT + slabThickness * 0.5;
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodFloorMap,
      bumpMap: textures.woodFloorBump,
      bumpScale: 0.025,
      roughness: 0.78,
      metalness: 0.05,
    });
    const underMat = new THREE.MeshStandardMaterial({
      color: 0x261a12,
      roughness: 0.94,
      metalness: 0.02,
    });

    const holeMinX = STAIR_BOUNDS.minX - 0.1; // -1.45
    const holeMaxX = STAIR_BOUNDS.maxX + 0.1; // 1.45
    const holeMinZ = STAIR_BOUNDS.endZ - 0.1; // -9.5
    const holeMaxZ = STAIR_BOUNDS.startZ;     // -4.2

    const slabRects: Array<[number, number, number, number]> = [
      // West full strip [-12.2, holeMinX] x [-12.2, 12.2]
      [-12.2, holeMinX, -12.2, 12.2],
      // East full strip [holeMaxX, 12.2] x [-12.2, 12.2]
      [holeMaxX, 12.2, -12.2, 12.2],
      // North landing [holeMinX, holeMaxX] x [-12.2, holeMinZ]
      [holeMinX, holeMaxX, -12.2, holeMinZ],
      // South hallway [holeMinX, holeMaxX] x [holeMaxZ, 12.2]
      [holeMinX, holeMaxX, holeMaxZ, 12.2],
    ];

    for (const [x0, x1, z0, z1] of slabRects) {
      const w = x1 - x0;
      const d = z1 - z0;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(w, slabThickness, d),
        [darkWood, darkWood, slabMat, underMat, darkWood, darkWood],
      );
      box.position.set((x0 + x1) * 0.5, slabCenterY, (z0 + z1) * 0.5);
      box.receiveShadow = true;
      scene.add(box);
    }

    // Floor 1 Crimson Carpet Runner (South gallery & North landing)
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.carpetMap,
      roughness: 0.92,
      metalness: 0.02,
    });
    const carpetF1 = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 14.5), carpetMat);
    carpetF1.rotation.x = -Math.PI / 2;
    carpetF1.position.set(0, FLOOR_HEIGHT + 0.02, 3.6);
    carpetF1.receiveShadow = true;
    scene.add(carpetF1);

    const carpetLanding = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.0), carpetMat);
    carpetLanding.rotation.x = -Math.PI / 2;
    carpetLanding.position.set(0, FLOOR_HEIGHT + 0.02, -10.7);
    carpetLanding.receiveShadow = true;
    scene.add(carpetLanding);
  }

  // =========================================================================
  // GRAND WOODEN STAIRCASE (z=-4.2, y=0  --->  z=-9.4, y=3.8)
  // =========================================================================
  {
    const stairGroup = new THREE.Group();
    const steps = 16;
    const stepW = 2.66;
    const totalZ = STAIR_BOUNDS.startZ - STAIR_BOUNDS.endZ; // 5.2
    const stepDepth = totalZ / steps;
    const stepRise = FLOOR_HEIGHT / steps;

    for (let i = 0; i < steps; i++) {
      const yTop = (i + 1) * stepRise;
      const zCenter = STAIR_BOUNDS.startZ - (i + 0.5) * stepDepth;
      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(stepW, stepRise + 0.04, stepDepth + 0.04),
        i % 2 === 0 ? oakWood : darkWood,
      );
      tread.position.set(0, yTop - stepRise * 0.5, zCenter);
      tread.castShadow = true;
      tread.receiveShadow = true;
      stairGroup.add(tread);

      // Decorative crimson runner strip up the center of the stairs
      const stepCarpet = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.02, stepDepth + 0.02),
        agedCloth,
      );
      stepCarpet.position.set(0, yTop + 0.015, zCenter);
      stairGroup.add(stepCarpet);
    }

    // Sloped Side Stringers + Handrails
    const slopeLen = Math.hypot(totalZ, FLOOR_HEIGHT);
    const slopeAng = Math.atan2(FLOOR_HEIGHT, totalZ);
    for (const sx of [-1.42, 1.42]) {
      const sidePanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.55, slopeLen + 0.2),
        darkWood,
      );
      sidePanel.position.set(sx, FLOOR_HEIGHT * 0.5 + 0.15, (STAIR_BOUNDS.startZ + STAIR_BOUNDS.endZ) * 0.5);
      sidePanel.rotation.x = slopeAng;
      stairGroup.add(sidePanel);

      const handrail = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.1, slopeLen + 0.2),
        oakWood,
      );
      handrail.position.set(sx, FLOOR_HEIGHT * 0.5 + 0.95, (STAIR_BOUNDS.startZ + STAIR_BOUNDS.endZ) * 0.5);
      handrail.rotation.x = slopeAng;
      stairGroup.add(handrail);

      // Vertical Newel Posts at bottom and top
      const postBot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.16), darkWood);
      postBot.position.set(sx, 0.575, STAIR_BOUNDS.startZ);
      stairGroup.add(postBot);

      const postTop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.16), darkWood);
      postTop.position.set(sx, FLOOR_HEIGHT + 0.575, STAIR_BOUNDS.endZ);
      stairGroup.add(postTop);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), brassMat);
      finial.position.set(sx, FLOOR_HEIGHT + 1.2, STAIR_BOUNDS.endZ);
      stairGroup.add(finial);
    }

    // Floor 1 Upper Stairwell Safety Balustrade (South & Side Edges at y = FLOOR_HEIGHT)
    const southRailTop = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.1, 0.14), oakWood);
    southRailTop.position.set(0, FLOOR_HEIGHT + 1.05, -4.1);
    stairGroup.add(southRailTop);
    for (let bx = -1.2; bx <= 1.2; bx += 0.4) {
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6), darkWood);
      bal.position.set(bx, FLOOR_HEIGHT + 0.525, -4.1);
      stairGroup.add(bal);
    }
    for (const sx of [-1.42, 1.42]) {
      const sideTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, totalZ + 0.2), oakWood);
      sideTopRail.position.set(sx, FLOOR_HEIGHT + 1.05, (STAIR_BOUNDS.startZ + STAIR_BOUNDS.endZ) * 0.5);
      stairGroup.add(sideTopRail);
      for (let bz = STAIR_BOUNDS.endZ + 0.3; bz <= STAIR_BOUNDS.startZ - 0.3; bz += 0.55) {
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6), darkWood);
        bal.position.set(sx, FLOOR_HEIGHT + 0.525, bz);
        stairGroup.add(bal);
      }
    }

    scene.add(stairGroup);
  }

  // =========================================================================
  // GROUND FLOOR (FLOOR 0) SLAB (y = -0.3..0.0) WITH BASEMENT STAIRWELL HOLE
  // & BASEMENT STONE FLOOR (y = BASEMENT_Y) + STONE STAIRCASE
  // =========================================================================
  {
    const bSlabThick = 0.3;
    const bSlabCenterY = -bSlabThick * 0.5;
    const floorMatF0 = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodFloorMap,
      bumpMap: textures.woodFloorBump,
      bumpScale: 0.03,
      roughness: 0.78,
      metalness: 0.05,
    });
    const baseCeilMat = new THREE.MeshStandardMaterial({
      color: 0x201e1c,
      map: textures.ceilingMap,
      roughness: 0.96,
      metalness: 0.04,
    });

    const bHoleMinX = BASEMENT_STAIR_BOUNDS.startX - 0.05; // 4.95
    const bHoleMaxX = BASEMENT_STAIR_BOUNDS.endX + 0.15;   // 10.35
    const bHoleMinZ = BASEMENT_STAIR_BOUNDS.minZ - 0.1;    // 4.95
    const bHoleMaxZ = BASEMENT_STAIR_BOUNDS.maxZ + 0.1;    // 7.05

    const f0SlabRects: Array<[number, number, number, number]> = [
      // West main slab [-12.2, bHoleMinX] x [-12.2, 12.2]
      [-12.2, bHoleMinX, -12.2, 12.2],
      // East landing strip [bHoleMaxX, 12.2] x [-12.2, 12.2]
      [bHoleMaxX, 12.2, -12.2, 12.2],
      // North over Kitchen/Storage [bHoleMinX, bHoleMaxX] x [-12.2, bHoleMinZ]
      [bHoleMinX, bHoleMaxX, -12.2, bHoleMinZ],
      // South Fuse Room strip [bHoleMinX, bHoleMaxX] x [bHoleMaxZ, 12.2]
      [bHoleMinX, bHoleMaxX, bHoleMaxZ, 12.2],
    ];

    for (const [x0, x1, z0, z1] of f0SlabRects) {
      const w = x1 - x0;
      const d = z1 - z0;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(w, bSlabThick, d),
        [stoneMat, stoneMat, floorMatF0, baseCeilMat, stoneMat, stoneMat],
      );
      box.position.set((x0 + x1) * 0.5, bSlabCenterY, (z0 + z1) * 0.5);
      box.receiveShadow = true;
      scene.add(box);
    }

    // Solid Cold Stone Basement Floor (y = BASEMENT_Y)
    const basementFloorMat = new THREE.MeshStandardMaterial({
      color: 0x2a292b,
      bumpMap: textures.woodFloorBump,
      bumpScale: 0.02,
      roughness: 0.92,
      metalness: 0.1,
    });
    const basementFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24.4, 24.4),
      basementFloorMat,
    );
    basementFloor.rotation.x = -Math.PI / 2;
    basementFloor.position.y = BASEMENT_Y;
    basementFloor.receiveShadow = true;
    scene.add(basementFloor);

    // Basement Stone Staircase (x=5.0, y=0 ---> x=10.2, y=-3.8)
    const bStairGroup = new THREE.Group();
    const bSteps = 16;
    const bStepD = 1.84;
    const totalX = BASEMENT_STAIR_BOUNDS.endX - BASEMENT_STAIR_BOUNDS.startX; // 5.2
    const bStepRun = totalX / bSteps;
    const bStepRise = Math.abs(BASEMENT_Y) / bSteps;
    const midZ = (BASEMENT_STAIR_BOUNDS.minZ + BASEMENT_STAIR_BOUNDS.maxZ) * 0.5;

    for (let i = 0; i < bSteps; i++) {
      const yTop = -(i * bStepRise);
      const xCenter = BASEMENT_STAIR_BOUNDS.startX + (i + 0.5) * bStepRun;
      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(bStepRun + 0.04, bStepRise + 0.04, bStepD),
        i % 2 === 0 ? stoneMat : new THREE.MeshStandardMaterial({ color: 0x302e2c, roughness: 0.92 }),
      );
      tread.position.set(xCenter, yTop - bStepRise * 0.5, midZ);
      tread.receiveShadow = true;
      bStairGroup.add(tread);
    }

    // Iron handrails + Floor 0 Basement Stairwell Guard Rail
    for (const sz of [BASEMENT_STAIR_BOUNDS.minZ - 0.05, BASEMENT_STAIR_BOUNDS.maxZ + 0.05]) {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(totalX + 0.35, 0.08, 0.08), ironMat);
      topRail.position.set((BASEMENT_STAIR_BOUNDS.startX + BASEMENT_STAIR_BOUNDS.endX) * 0.5, 1.0, sz);
      bStairGroup.add(topRail);
      for (let bx = BASEMENT_STAIR_BOUNDS.startX; bx <= BASEMENT_STAIR_BOUNDS.endX; bx += 0.65) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), ironMat);
        post.position.set(bx, 0.5, sz);
        bStairGroup.add(post);
      }
    }
    const eastEndRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.1), ironMat);
    eastEndRail.position.set(BASEMENT_STAIR_BOUNDS.endX + 0.15, 1.0, midZ);
    bStairGroup.add(eastEndRail);
    for (const bz of [5.3, 6.0, 6.7]) {
      const ePost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), ironMat);
      ePost.position.set(BASEMENT_STAIR_BOUNDS.endX + 0.15, 0.5, bz);
      bStairGroup.add(ePost);
    }

    scene.add(bStairGroup);
  }

  // Helper: Multi-part Bed (supports floor y)
  function addBed(x: number, y: number, z: number, rotY: number) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    g.add(createContactShadow(shadowMap, 1.3, 0.015));

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.35), darkWood);
    frame.position.y = 0.42;
    g.add(frame);

    const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 1.4), darkWood);
    headboard.position.set(-1.02, 0.525, 0);
    g.add(headboard);

    for (const [lx, lz] of [
      [-1.0, -0.62],
      [-1.0, 0.62],
      [1.0, -0.62],
      [1.0, 0.62],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.42, 8), darkWood);
      leg.position.set(lx, 0.21, lz);
      g.add(leg);
    }

    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 1.24), sheetMat);
    mattress.position.set(0.02, 0.58, 0);
    g.add(mattress);

    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 1.26), agedCloth);
    blanket.position.set(0.32, 0.59, 0);
    g.add(blanket);

    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.72), sheetMat);
    pillow.position.set(-0.68, 0.71, 0);
    g.add(pillow);

    scene.add(g);
  }

  // Helper: Slatted Hiding Closet (supports floor y)
  function addCloset(x: number, y: number, z: number, rotY: number) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    g.add(createContactShadow(shadowMap, 0.95, 0.015));

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.15, 0.1), darkWood);
    back.position.set(0, 1.075, -0.58);
    g.add(back);

    const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.15, 1.15), darkWood);
    leftSide.position.set(-0.58, 1.075, 0);
    g.add(leftSide);

    const rightSide = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.15, 1.15), darkWood);
    rightSide.position.set(0.58, 1.075, 0);
    g.add(rightSide);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.14, 1.26), oakWood);
    crown.position.set(0, 2.16, 0);
    g.add(crown);

    for (const dx of [-0.29, 0.29]) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.52, 2.02, 0.06), oakWood);
      door.position.set(dx, 1.02, 0.56);
      g.add(door);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), brassMat);
      handle.position.set(dx > 0 ? dx - 0.18 : dx + 0.18, 1.05, 0.61);
      g.add(handle);
    }

    scene.add(g);
  }

  function addBookshelf(x: number, y: number, z: number, rotY: number) {
    const shelf = new THREE.Group();
    shelf.position.set(x, y, z);
    shelf.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.3, 3.4), darkWood);
    frame.position.y = 1.15;
    shelf.add(frame);
    const bookColors = [0x6b2020, 0x243b2c, 0x3b3220, 0x263147];
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 6; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.32, 0.14),
          new THREE.MeshStandardMaterial({
            color: bookColors[(row + b) % bookColors.length],
            roughness: 0.85,
          }),
        );
        book.position.set(0.28, 0.52 + row * 0.58, -1.2 + b * 0.44);
        shelf.add(book);
      }
    }
    scene.add(shelf);
  }

  // ================= FLOOR 0 FURNITURE =================
  addBed(-10.15, 0, -10.85, 0);
  addBed(10.7, 0, 10.0, Math.PI / 2);
  addCloset(-10.9, 0, 2.95, Math.PI / 2);
  addCloset(10.9, 0, 3.3, -Math.PI / 2);
  addBookshelf(-11.25, 0, 8.0, 0);

  // Nightstand in Bedroom
  {
    const ns = new THREE.Group();
    ns.position.set(-6.95, 0, -11.25);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.78), oakWood);
    body.position.y = 0.38;
    ns.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.84), darkWood);
    top.position.y = 0.76;
    ns.add(top);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), brassMat);
    knob.position.set(0, 0.52, 0.41);
    ns.add(knob);
    scene.add(ns);
  }

  // Living Room: Stone Fireplace + Flickering Ember Glow + Sofa + Coffee Table
  const fireplace = new THREE.Group();
  fireplace.position.set(-11.25, 0, 0);
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 2.8), stoneMat);
  hearth.position.y = 0.1;
  fireplace.add(hearth);
  const chimneyBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 2.4), stoneMat);
  chimneyBase.position.set(-0.08, 1.15, 0);
  fireplace.add(chimneyBase);
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 2.7), darkWood);
  mantel.position.set(0.02, 1.72, 0);
  fireplace.add(mantel);
  const emberMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0xff4500,
      emissiveIntensity: 2.0,
      roughness: 0.4,
    }),
  );
  emberMesh.scale.set(0.7, 0.45, 1.3);
  emberMesh.position.set(0.32, 0.32, 0);
  fireplace.add(emberMesh);
  scene.add(fireplace);

  const fireLight = new THREE.PointLight(0xff7733, 2.6, 11, 1.8);
  fireLight.position.set(-10.3, 0.85, 0);
  scene.add(fireLight);

  // Sofa facing fireplace
  {
    const sofa = new THREE.Group();
    sofa.position.set(-7.7, 0, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 2.6), agedCloth);
    base.position.y = 0.25;
    sofa.add(base);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.72, 2.6), agedCloth);
    back.position.set(0.36, 0.62, 0);
    sofa.add(back);
    for (const sz of [-1.2, 1.2]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 0.22), darkWood);
      arm.position.set(0, 0.34, sz);
      sofa.add(arm);
    }
    scene.add(sofa);
  }

  // Coffee Table (Living Room)
  {
    const ct = new THREE.Group();
    ct.position.set(-5.8, 0, 2.6);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 1.1), oakWood);
    top.position.y = 0.68;
    ct.add(top);
    for (const [lx, lz] of [
      [-0.48, -0.45],
      [0.48, -0.45],
      [-0.48, 0.45],
      [0.48, 0.45],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.08), darkWood);
      leg.position.set(lx, 0.34, lz);
      ct.add(leg);
    }
    scene.add(ct);
  }

  // Study Desk
  {
    const desk = new THREE.Group();
    desk.position.set(-8.5, 0, 9.4);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 1.15), oakWood);
    top.position.y = 0.76;
    desk.add(top);
    const leftPed = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.74, 1.05), darkWood);
    leftPed.position.set(-0.75, 0.37, 0);
    desk.add(leftPed);
    const rightPed = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.74, 1.05), darkWood);
    rightPed.position.set(0.75, 0.37, 0);
    desk.add(rightPed);
    scene.add(desk);
  }

  // Kitchen Table & Counter
  {
    const kt = new THREE.Group();
    kt.position.set(7.6, 0, -7.4);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 1.65), oakWood);
    top.position.y = 0.76;
    kt.add(top);
    for (const [lx, lz] of [
      [-0.8, -0.68],
      [0.8, -0.68],
      [-0.8, 0.68],
      [0.8, 0.68],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), darkWood);
      leg.position.set(lx, 0.38, lz);
      kt.add(leg);
    }
    scene.add(kt);

    const counter = new THREE.Group();
    counter.position.set(11.2, 0, -7.6);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 6.2), darkWood);
    base.position.y = 0.44;
    counter.add(base);
    const cTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.07, 6.3), stoneMat);
    cTop.position.y = 0.91;
    counter.add(cTop);
    scene.add(counter);
  }

  // Storage Crates & Barrels
  {
    const crates = new THREE.Group();
    crates.position.set(9.6, 0, -1.15);
    const bigCrate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.88, 1.3), oakWood);
    bigCrate.position.set(-0.2, 0.44, 0);
    crates.add(bigCrate);
    const smallCrate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.75), darkWood);
    smallCrate.position.set(0.65, 0.325, -0.2);
    crates.add(smallCrate);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.96, 12), oakWood);
    barrel.position.set(0.6, 0.48, 0.65);
    crates.add(barrel);
    scene.add(crates);
  }

  // Fuse Room Workbench
  {
    const wb = new THREE.Group();
    wb.position.set(8.0, 0, 11.0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 1.05), oakWood);
    top.position.y = 0.8;
    wb.add(top);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.76, 0.9), ironMat);
    frame.position.y = 0.38;
    wb.add(frame);
    scene.add(wb);
  }

  // Hallway Side Table
  {
    const hTable = new THREE.Group();
    hTable.position.set(-2.9, 0, -2.0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.07, 1.3), oakWood);
    top.position.y = 0.76;
    hTable.add(top);
    const legCol = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.75, 1.0), darkWood);
    legCol.position.y = 0.375;
    hTable.add(legCol);
    scene.add(hTable);
  }

  // ================= FLOOR 1 FURNITURE =================
  addCloset(-10.9, FLOOR_HEIGHT, -9.9, Math.PI / 2);
  addBed(-10.25, FLOOR_HEIGHT, 9.55, 0);
  addBookshelf(11.2, FLOOR_HEIGHT, -8.5, Math.PI);
  addCloset(10.9, FLOOR_HEIGHT, 10.8, -Math.PI / 2);

  // Master Suite Vanity Table
  {
    const vt = new THREE.Group();
    vt.position.set(-9.8, FLOOR_HEIGHT, 6.5);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.4), oakWood);
    top.position.y = 0.78;
    vt.add(top);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.74, 1.25), darkWood);
    body.position.y = 0.37;
    vt.add(body);
    const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.95), brassMat);
    mirrorFrame.position.set(-0.62, 1.28, 0);
    vt.add(mirrorFrame);
    scene.add(vt);
  }

  // Armory Weapons Workbench
  {
    const aw = new THREE.Group();
    aw.position.set(8.8, FLOOR_HEIGHT, 8.25);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 1.3), oakWood);
    top.position.y = 0.8;
    aw.add(top);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.76, 1.1), ironMat);
    frame.position.y = 0.38;
    aw.add(frame);
    scene.add(aw);
  }

  // ================= 4 LEGENDARY MISSION PROPS =================
  // 1. Breaker Box (Floor 1 Attic Wall)
  const breakerLedMat = new THREE.MeshStandardMaterial({
    color: 0xff2e2e,
    emissive: 0xff2222,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const breakerLeverPivot = new THREE.Group();
  {
    const bb = new THREE.Group();
    bb.position.set(-11.35, FLOOR_HEIGHT + 1.35, -3.7);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.9, 1.1), ironMat);
    bb.add(box);
    const warningStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.37, 0.12, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 }),
    );
    warningStripe.position.y = 0.34;
    bb.add(warningStripe);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), breakerLedMat);
    led.position.set(0.2, 0.28, 0.32);
    bb.add(led);

    breakerLeverPivot.position.set(0.18, 0, -0.35);
    const leverRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), brassMat);
    leverRod.position.set(0.08, 0.15, 0);
    leverRod.rotation.z = -0.5;
    breakerLeverPivot.add(leverRod);
    const leverGrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 }),
    );
    leverGrip.position.set(0.18, 0.3, 0);
    leverGrip.rotation.x = Math.PI / 2;
    breakerLeverPivot.add(leverGrip);
    breakerLeverPivot.rotation.z = 0.65; // Down/Off initially
    bb.add(breakerLeverPivot);
    scene.add(bb);
  }

  // 2. Electronic Safe (Floor 1 Master Suite)
  const safeDoorPivot = new THREE.Group();
  {
    const safe = new THREE.Group();
    safe.position.set(-11.0, FLOOR_HEIGHT, 2.45);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 1.2), ironMat);
    shell.position.y = 0.65;
    safe.add(shell);

    safeDoorPivot.position.set(0.56, 0.65, -0.55);
    const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 1.1), ironMat);
    doorMesh.position.set(0, 0, 0.55);
    safeDoorPivot.add(doorMesh);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 16), brassMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(0.06, 0, 0.55);
    safeDoorPivot.add(wheel);
    safe.add(safeDoorPivot);
    scene.add(safe);
  }

  // 3. Nailed Mission Crate (Floor 1 Secret Library)
  const crateLidPivot = new THREE.Group();
  {
    const crate = new THREE.Group();
    crate.position.set(8.95, FLOOR_HEIGHT, -3.05);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.85, 1.35), oakWood);
    base.position.y = 0.425;
    crate.add(base);
    for (const cy of [0.18, 0.72]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.4), ironMat);
      band.position.y = cy;
      crate.add(band);
    }

    crateLidPivot.position.set(0.68, 0.88, 0);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 1.42), darkWood);
    lid.position.set(-0.68, 0, 0);
    crateLidPivot.add(lid);
    const plankX = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.16), oakWood);
    plankX.position.set(-0.68, 0.07, 0);
    plankX.rotation.y = 0.45;
    crateLidPivot.add(plankX);
    crate.add(crateLidPivot);
    scene.add(crate);
  }

  // 4. Grandfather Clock + Secret Compartment & Pendulum (Floor 0 North Hall)
  const clockPendulumPivot = new THREE.Group();
  const clockDrawerGroup = new THREE.Group();
  {
    const clock = new THREE.Group();
    clock.position.set(-2.9, 0, -11.1);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.25, 0.68), darkWood);
    body.position.y = 1.125;
    clock.add(body);
    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16),
      sheetMat,
    );
    face.rotation.x = Math.PI / 2;
    face.position.set(0, 1.78, 0.35);
    clock.add(face);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.32, 4), darkWood);
    crown.rotation.y = Math.PI / 4;
    crown.position.y = 2.4;
    clock.add(crown);

    clockPendulumPivot.position.set(0, 1.4, 0.36);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6), brassMat);
    rod.position.y = -0.32;
    clockPendulumPivot.add(rod);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 14), brassMat);
    bob.rotation.x = Math.PI / 2;
    bob.position.y = -0.65;
    clockPendulumPivot.add(bob);
    clock.add(clockPendulumPivot);

    // Side/Front Secret Compartment Drawer (slides out +X toward keyhole spot)
    clockDrawerGroup.position.set(0.2, 0.55, 0.1);
    const drawerBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.45), oakWood);
    clockDrawerGroup.add(drawerBox);
    const drawerKnob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), brassMat);
    drawerKnob.position.set(0.29, 0, 0);
    clockDrawerGroup.add(drawerKnob);
    clock.add(clockDrawerGroup);

    scene.add(clock);
  }

  // =========================================================================
  // BASEMENT FURNITURE & MISSION PROPS (y = BASEMENT_Y = -3.8)
  // =========================================================================
  addCloset(-10.9, BASEMENT_Y, -2.85, Math.PI / 2);
  addCloset(10.9, BASEMENT_Y, -1.1, -Math.PI / 2);

  // Chemical Lab Workbench + Glowing Bio Vats (NW Basement)
  {
    const lab = new THREE.Group();
    lab.position.set(-9.55, BASEMENT_Y, -8.7);
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 2.0), ironMat);
    benchTop.position.y = 0.92;
    lab.add(benchTop);
    const benchBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.88, 1.85), stoneMat);
    benchBase.position.y = 0.44;
    lab.add(benchBase);

    const vatGlowMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    });
    const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.65, 12), vatGlowMat);
    vat.position.set(-0.45, 1.28, -0.55);
    lab.add(vat);
    scene.add(lab);
  }

  // Interrogation / Torture Room Desk + Easter Egg Lore Paper + Iron Cage Bars (SW Basement)
  const loreNoteMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.015, 0.52),
    new THREE.MeshStandardMaterial({
      color: 0xf4e4c1,
      emissive: 0x6b4c1a,
      emissiveIntensity: 0.45,
      roughness: 0.8,
    }),
  );
  {
    const desk = new THREE.Group();
    desk.position.set(-7.2, BASEMENT_Y, 5.2);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.09, 1.2), oakWood);
    top.position.y = 0.8;
    desk.add(top);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.76, 1.0), darkWood);
    body.position.y = 0.38;
    desk.add(body);

    loreNoteMesh.position.set(0, 0.86, 0.08);
    loreNoteMesh.rotation.y = 0.22;
    desk.add(loreNoteMesh);

    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.16, 8), sheetMat);
    candle.position.set(-0.42, 0.92, -0.18);
    desk.add(candle);
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0xff7b00, emissiveIntensity: 2.2 }),
    );
    flame.position.set(-0.42, 1.02, -0.18);
    desk.add(flame);
    scene.add(desk);

    // Enclosed Iron Prisoner Cage (North & South side bars + Animated East Gate at x = -9.85)
    const cage = new THREE.Group();
    cage.position.set(-10.85, BASEMENT_Y, 5.5);
    for (const sideZ of [-1.15, 1.15]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.08), ironMat);
      rail.position.set(0, 2.95, sideZ);
      cage.add(rail);
      for (let bx = -0.9; bx <= 0.9; bx += 0.45) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.0, 6), ironMat);
        bar.position.set(bx, 1.5, sideZ);
        cage.add(bar);
      }
    }
    scene.add(cage);
  }

  // Animated Prison Cage Front Gate (at x = -9.85, z = 4.35..6.65)
  const cageDoorPivot = new THREE.Group();
  cageDoorPivot.position.set(-9.85, BASEMENT_Y, 4.35);
  const cagePadlockMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xef4444,
    emissiveIntensity: 0.3,
    roughness: 0.35,
    metalness: 0.85,
  });
  {
    const gateTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.3), ironMat);
    gateTop.position.set(0, 2.95, 1.15);
    cageDoorPivot.add(gateTop);
    const gateBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.3), ironMat);
    gateBot.position.set(0, 0.12, 1.15);
    cageDoorPivot.add(gateBot);
    for (let bz = 0.15; bz <= 2.15; bz += 0.33) {
      const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.9, 6), ironMat);
      vBar.position.set(0, 1.5, bz);
      cageDoorPivot.add(vBar);
    }
    const padlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), cagePadlockMat);
    padlock.position.set(0.05, 1.25, 2.05);
    cageDoorPivot.add(padlock);
    scene.add(cageDoorPivot);
  }

  // Boiler Furnace Unit + Spinning Steam Valve Rig + Escaping Steam Cone (NE Basement)
  const boilerValveRig = new THREE.Group();
  const boilerSteamMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.8, 10),
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: 0x93c5fd,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  {
    const boiler = new THREE.Group();
    boiler.position.set(10.6, BASEMENT_Y, -6.9);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 14), ironMat);
    tank.position.y = 1.1;
    boiler.add(tank);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.8, 10), ironMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(-0.9, 1.45, 0);
    boiler.add(pipe);

    const furnaceGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.45, 0.6),
      new THREE.MeshStandardMaterial({
        color: 0xff5a1f,
        emissive: 0xff4500,
        emissiveIntensity: 2.0,
      }),
    );
    furnaceGlow.position.set(-0.82, 0.6, 0);
    boiler.add(furnaceGlow);

    boilerValveRig.position.set(-0.92, 1.45, 0);
    const valveWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.03, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 }),
    );
    valveWheel.rotation.y = Math.PI / 2;
    boilerValveRig.add(valveWheel);
    boilerValveRig.visible = false;
    boiler.add(boilerValveRig);

    boilerSteamMesh.position.set(-1.3, 1.9, 0);
    boilerSteamMesh.rotation.z = 0.55;
    boiler.add(boilerSteamMesh);

    scene.add(boiler);
  }

  // Rusted Steel Chest in Basement Torture Room (contains clock_cog)
  const chestLidPivot = new THREE.Group();
  {
    const chest = new THREE.Group();
    chest.position.set(-10.0, BASEMENT_Y, 9.2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 1.25), ironMat);
    body.position.y = 0.4;
    chest.add(body);

    const rustBands = new THREE.Mesh(
      new THREE.BoxGeometry(1.44, 0.12, 1.28),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.78, metalness: 0.55 }),
    );
    rustBands.position.y = 0.72;
    chest.add(rustBands);

    chestLidPivot.position.set(-0.7, 0.82, 0);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 1.3), stoneMat);
    lid.position.set(0.7, 0.06, 0);
    chestLidPivot.add(lid);
    chest.add(chestLidPivot);

    scene.add(chest);
  }

  // =========================================================================
  // EAST GARAGE WING (x: 12..20, z: -3..12) + VINTAGE ESCAPE SEDAN & SHUTTER
  // =========================================================================
  const garageShutterGroup = new THREE.Group();
  const garageSwitchLedMat = new THREE.MeshStandardMaterial({
    color: 0xff2e2e,
    emissive: 0xff2222,
    emissiveIntensity: 1.8,
    roughness: 0.25,
  });
  const carHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.05,
    roughness: 0.2,
  });
  const carHoodPivot = new THREE.Group();

  {
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0x35373a,
      bumpMap: textures.woodFloorBump,
      bumpScale: 0.02,
      roughness: 0.92,
      metalness: 0.08,
    });
    const oilStainMat = new THREE.MeshStandardMaterial({
      color: 0x16171a,
      roughness: 0.45,
      metalness: 0.2,
    });
    const garageCeilMat = new THREE.MeshStandardMaterial({
      color: 0x262422,
      map: textures.ceilingMap,
      roughness: 0.95,
    });

    // Concrete Garage Floor & Ceiling Roof
    const gFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 15.2), concreteMat);
    gFloor.rotation.x = -Math.PI / 2;
    gFloor.position.set(16.0, 0.01, 4.5);
    gFloor.receiveShadow = true;
    scene.add(gFloor);

    const gOil = new THREE.Mesh(new THREE.CircleGeometry(1.4, 16), oilStainMat);
    gOil.rotation.x = -Math.PI / 2;
    gOil.position.set(16.2, 0.018, 5.4);
    scene.add(gOil);

    const gCeil = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 15.4), garageCeilMat);
    gCeil.rotation.x = Math.PI / 2;
    gCeil.position.set(16.0, WALL_HEIGHT, 4.5);
    scene.add(gCeil);

    // Outdoor Gravel Driveway leading South from Garage Shutter
    const driveway = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 18),
      new THREE.MeshStandardMaterial({ color: 0x232528, roughness: 0.96 }),
    );
    driveway.rotation.x = -Math.PI / 2;
    driveway.position.set(16.2, -0.02, 21.0);
    scene.add(driveway);

    // Garage Tool Bench against East wall
    const gBench = new THREE.Group();
    gBench.position.set(19.15, 0, 0);
    const gTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 3.4), oakWood);
    gTop.position.y = 0.86;
    gBench.add(gTop);
    const gBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.82, 3.2), ironMat);
    gBase.position.y = 0.41;
    gBench.add(gBase);
    scene.add(gBench);

    // Vintage Horror Escape Sedan at (16.2, 0, 5.4), facing +Z toward Shutter
    const car = new THREE.Group();
    car.position.set(16.2, 0, 5.4);
    car.add(createContactShadow(shadowMap, 2.2, 0.02));

    const carPaintMat = new THREE.MeshStandardMaterial({
      color: 0x3b4d3e, // Faded 1970s moss sedan
      roughness: 0.56,
      metalness: 0.42,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xbec5cc,
      roughness: 0.25,
      metalness: 0.92,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x161618,
      roughness: 0.88,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x18222a,
      roughness: 0.2,
      metalness: 0.5,
    });

    // Lower Chassis & Cabin
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 4.35), carPaintMat);
    lowerBody.position.y = 0.62;
    lowerBody.castShadow = true;
    car.add(lowerBody);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.65, 2.15), carPaintMat);
    cabin.position.set(0, 1.28, -0.35);
    cabin.castShadow = true;
    car.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.48, 2.2), glassMat);
    windshield.position.set(0, 1.28, -0.35);
    car.add(windshield);

    // Front Hood Pivot (raises subtly if battery not installed yet, closes flush once battery ready)
    carHoodPivot.position.set(0, 0.98, 0.75);
    const hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.08, 1.38), carPaintMat);
    hoodMesh.position.set(0, 0.02, 0.69);
    carHoodPivot.add(hoodMesh);
    carHoodPivot.rotation.x = -0.38;
    car.add(carHoodPivot);

    // Chrome Front & Rear Bumpers + Headlights (facing +Z)
    for (const bz of [-2.22, 2.22]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.18, 0.14), chromeMat);
      bumper.position.set(0, 0.42, bz);
      car.add(bumper);
    }
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.08), chromeMat);
    grille.position.set(0, 0.66, 2.18);
    car.add(grille);

    for (const hx of [-0.74, 0.74]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), carHeadlightMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(hx, 0.72, 2.18);
      car.add(lamp);
    }

    // 4 Rubber Tires + Chrome Hubcaps
    for (const [wx, wz] of [
      [-1.06, -1.35],
      [1.06, -1.35],
      [-1.06, 1.35],
      [1.06, 1.35],
    ]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, 0.36, wz);
      car.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 10), chromeMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.36, wz);
      car.add(hub);
    }
    scene.add(car);

    // Rolling Metal Garage Shutter Door at x = 16.2, z = 11.85
    garageShutterGroup.position.set(16.2, 0, 11.85);
    const shutterMat = new THREE.MeshStandardMaterial({
      color: 0x4b5259,
      roughness: 0.48,
      metalness: 0.75,
    });
    for (let sy = 0.25; sy <= 2.95; sy += 0.34) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.3, 0.14), shutterMat);
      slat.position.y = sy;
      garageShutterGroup.add(slat);
    }
    scene.add(garageShutterGroup);

    // Wall Garage Shutter Switch at (13.3, 1.25, 11.45)
    const sw = new THREE.Group();
    sw.position.set(13.3, 1.25, 11.45);
    const swBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.14), ironMat);
    sw.add(swBox);
    const swLed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), garageSwitchLedMat);
    swLed.position.set(0, 0.1, -0.09);
    sw.add(swLed);
    const swBtn = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.1, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 }),
    );
    swBtn.position.set(0, -0.06, -0.09);
    sw.add(swBtn);
    scene.add(sw);
  }

  // =========================================================================
  // HARD SECRET EASTER EGG PROPS (PORTRAIT + ATTIC BELL + BASEMENT ALTAR)
  // =========================================================================
  // 1. Haunted Portrait on Floor 1 Master Suite West Wall (-11.72, FLOOR_HEIGHT + 1.55, 7.75)
  const easterPortraitPivot = new THREE.Group();
  const easterPortraitEyeMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xef4444,
    emissiveIntensity: 0.12,
    roughness: 0.25,
  });
  {
    easterPortraitPivot.position.set(-11.72, FLOOR_HEIGHT + 1.55, 7.75);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.88), darkWood);
    easterPortraitPivot.add(frame);
    const canvas = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.94, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x161214, roughness: 0.9 }),
    );
    canvas.position.x = 0.035;
    easterPortraitPivot.add(canvas);
    const faceShadow = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x5c534b, roughness: 0.85 }),
    );
    faceShadow.scale.set(0.2, 1.25, 0.85);
    faceShadow.position.set(0.06, 0.08, 0);
    easterPortraitPivot.add(faceShadow);
    for (const ez of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), easterPortraitEyeMat);
      eye.position.set(0.085, 0.12, ez);
      easterPortraitPivot.add(eye);
    }
    scene.add(easterPortraitPivot);
  }

  // 2. Attic Rusted Brass Bell on Floor 1 Attic West Wall (-11.62, FLOOR_HEIGHT + 1.55, -7.5)
  const easterBellPivot = new THREE.Group();
  {
    const bracket = new THREE.Group();
    bracket.position.set(-11.72, FLOOR_HEIGHT + 1.68, -7.5);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.08), ironMat);
    arm.position.x = 0.2;
    bracket.add(arm);

    easterBellPivot.position.set(0.36, -0.04, 0);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 6), ironMat);
    chain.position.y = -0.07;
    easterBellPivot.add(chain);
    const bellCone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.18, 0.24, 12),
      brassMat,
    );
    bellCone.position.y = -0.22;
    easterBellPivot.add(bellCone);
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), ironMat);
    clapper.position.y = -0.34;
    easterBellPivot.add(clapper);
    bracket.add(easterBellPivot);
    scene.add(bracket);
  }

  // 3. Basement Ritual Altar in NW Lab Corner (-11.25, BASEMENT_Y, -10.9)
  const easterAltarIdolGroup = new THREE.Group();
  const easterAltarGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  {
    const altar = new THREE.Group();
    altar.position.set(-11.25, BASEMENT_Y, -10.9);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.86, 8), stoneMat);
    pedestal.position.y = 0.43;
    altar.add(pedestal);
    const runeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.025, 6, 16),
      easterAltarGlowMat,
    );
    runeRing.rotation.x = Math.PI / 2;
    runeRing.position.y = 0.87;
    altar.add(runeRing);

    easterAltarIdolGroup.position.set(0, 0.88, 0);
    easterAltarIdolGroup.visible = false;
    const obsMat = new THREE.MeshStandardMaterial({ color: 0x16121b, roughness: 0.25, metalness: 0.4 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.26, 6), obsMat);
    body.position.y = 0.13;
    easterAltarIdolGroup.add(body);
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), obsMat);
    head.position.y = 0.31;
    easterAltarIdolGroup.add(head);
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), easterAltarGlowMat);
    heart.position.set(0.07, 0.18, 0.07);
    easterAltarIdolGroup.add(heart);
    altar.add(easterAltarIdolGroup);
    scene.add(altar);
  }

  return {
    fireLight,
    emberMesh,
    missionRigs: {
      breakerLedMat,
      breakerLeverPivot,
      safeDoorPivot,
      crateLidPivot,
      clockPendulumPivot,
      clockDrawerGroup,
      boilerValveRig,
      boilerSteamMesh,
      chestLidPivot,
      loreNoteMesh,
      cageDoorPivot,
      cagePadlockMat,
      garageShutterGroup,
      garageSwitchLedMat,
      carHeadlightMat,
      carHoodPivot,
      easterPortraitPivot,
      easterPortraitEyeMat,
      easterBellPivot,
      easterAltarIdolGroup,
      easterAltarGlowMat,
    },
  };
}

export function buildInteriorDoorMesh(
  scene: THREE.Scene,
  d: DoorDef,
): THREE.Group {
  const darkWood = new THREE.MeshStandardMaterial({
    color: 0x3b2416,
    roughness: 0.78,
    metalness: 0.05,
  });
  const oakWood = new THREE.MeshStandardMaterial({
    color: 0x5c3a22,
    roughness: 0.68,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8963e,
    roughness: 0.25,
    metalness: 0.9,
  });

  const frameGroup = new THREE.Group();
  frameGroup.position.set(d.x, d.y, d.z);
  if (d.axis === 'x') frameGroup.rotation.y = Math.PI / 2;

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, d.width + 0.1), darkWood);
  lintel.position.set(0, 3.04, 0);
  frameGroup.add(lintel);

  const pivot = new THREE.Group();
  pivot.position.set(0, 0, -d.width * 0.5);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.58, d.width - 0.06), oakWood);
  slab.position.set(0, 1.29, d.width * 0.5);
  slab.castShadow = true;
  pivot.add(slab);

  for (const py of [0.7, 1.75]) {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.72, d.width * 0.58),
      darkWood,
    );
    panel.position.set(0, py, d.width * 0.5);
    pivot.add(panel);
  }

  for (const side of [-0.075, 0.075]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), brassMat);
    knob.position.set(side, 1.1, d.width - 0.22);
    pivot.add(knob);
  }

  frameGroup.add(pivot);
  scene.add(frameGroup);
  return pivot;
}

export function buildBearTrapMesh(): THREE.Group {
  const g = new THREE.Group();
  const rustIron = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    roughness: 0.55,
    metalness: 0.8,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.028, 6, 14), rustIron);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.03;
  g.add(ring);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 10), rustIron);
  plate.position.y = 0.025;
  g.add(plate);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 4), rustIron);
    tooth.position.set(Math.cos(ang) * 0.28, 0.07, Math.sin(ang) * 0.28);
    g.add(tooth);
  }
  return g;
}
