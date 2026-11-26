import * as THREE from 'three';
import { createContactShadow } from './models';
import type { DoorDef } from './types';

export function buildManorFurniture(
  scene: THREE.Scene,
  shadowMap: THREE.Texture,
): {
  fireLight: THREE.PointLight;
  trapMeshes: Map<string, THREE.Group>;
  doorPivots: Map<string, THREE.Group>;
  emberMesh: THREE.Mesh;
} {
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

  // Helper: Build multi-part Bed (headboard, posts, frame, mattress, blanket, pillow)
  function addBed(x: number, z: number, rotY: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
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

  // Bedroom Bed & Fuse Room Cot
  addBed(-10.15, -10.85, 0);
  addBed(10.7, 10.0, Math.PI / 2);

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

  // Helper: Build Slatted Hiding Closet
  function addCloset(x: number, z: number, rotY: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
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

    // Slatted front doors (visual peek slats)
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

  addCloset(-10.9, 2.95, Math.PI / 2);
  addCloset(10.9, 3.3, -Math.PI / 2);

  // Living Room: Stone Fireplace + Warm Flickering Ember Glow + Sofa + Coffee Table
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

  // Study Desk & Bookshelf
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

    const shelf = new THREE.Group();
    shelf.position.set(-11.25, 0, 8.0);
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

  // Main Hallway: Grandfather Clock + Side Table + Carpet Runner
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
    scene.add(clock);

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

  // Interior Doors (hinged pivots)
  const doorPivots = new Map<string, THREE.Group>();
  function buildInteriorDoor(d: DoorDef) {
    if (d.isFrontExit) return;
    const frameGroup = new THREE.Group();
    frameGroup.position.set(d.x, 0, d.z);
    if (d.axis === 'x') frameGroup.rotation.y = Math.PI / 2;

    // Door header above doorway
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, d.width + 0.1), darkWood);
    lintel.position.set(0, 3.05, 0);
    frameGroup.add(lintel);

    const pivot = new THREE.Group();
    pivot.position.set(0, 0, -d.width * 0.5);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.58, d.width - 0.06), oakWood);
    slab.position.set(0, 1.29, d.width * 0.5);
    slab.castShadow = true;
    pivot.add(slab);

    for (const side of [-0.07, 0.07]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), brassMat);
      knob.position.set(side, 1.1, d.width - 0.22);
      pivot.add(knob);
    }

    frameGroup.add(pivot);
    scene.add(frameGroup);
    doorPivots.set(d.id, pivot);
  }

  // Build Bear Trap meshes (pool map populated per difficulty in sceneManager)
  const trapMeshes = new Map<string, THREE.Group>();

  // Helper exposed for dynamic doors & traps
  return {
    fireLight,
    trapMeshes,
    doorPivots,
    emberMesh,
    buildInteriorDoor,
  } as unknown as {
    fireLight: THREE.PointLight;
    trapMeshes: Map<string, THREE.Group>;
    doorPivots: Map<string, THREE.Group>;
    emberMesh: THREE.Mesh;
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
  frameGroup.position.set(d.x, 0, d.z);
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

  // Raised Victorian door panel trim on both sides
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
