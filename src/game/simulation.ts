import {
  DIFFICULTY_CONFIGS,
  FRONT_DOOR_LOCK_NAMES,
  GRANNY_RADIUS,
  GRANNY_SPAWN,
  HIDING_SPOTS,
  ITEM_CATALOG,
  NAV_GRAPH,
  PATROL_ROUTE,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  STATIC_COLLIDERS,
  createInitialDoors,
  createInitialItems,
  createInitialTraps,
} from './houseLayout';
import type {
  AABB,
  Difficulty,
  DoorDef,
  HidingSpotDef,
  HudSnapshot,
  LockId,
  SimEvent,
  SimulationState,
  Vec2,
  WorldItem,
} from './types';

export interface SimInput {
  moveForward: number; // -1..1
  moveRight: number;   // -1..1
  yawDelta: number;
  pitchDelta: number;
  toggleCrouchPressed: boolean;
  interactPressed: boolean;
  dropPressed: boolean;
  toggleFlashlightPressed: boolean;
}

const NODE_MAP = new Map(NAV_GRAPH.map((n) => [n.id, n]));

export function getDoorCollider(door: DoorDef): AABB | null {
  // Only block movement when mostly closed
  if (door.openProgress > 0.45 && !door.isFrontExit) return null;
  const halfW = door.width * 0.5;
  const halfThick = 0.14;
  if (door.axis === 'z') {
    return {
      id: door.id,
      minX: door.x - halfThick,
      maxX: door.x + halfThick,
      minZ: door.z - halfW,
      maxZ: door.z + halfW,
      height: 2.6,
      materialType: 'wood',
      blocksSight: door.openProgress < 0.35,
    };
  }
  return {
    id: door.id,
    minX: door.x - halfW,
    maxX: door.x + halfW,
    minZ: door.z - halfThick,
    maxZ: door.z + halfThick,
    height: 2.6,
    materialType: 'wood',
    blocksSight: door.openProgress < 0.35,
  };
}

export function resolveCircleAABB(
  x: number,
  z: number,
  radius: number,
  colliders: AABB[],
): Vec2 {
  let px = x;
  let pz = z;

  // Iterate twice to prevent corner tunneling when wedged between two walls
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      const closestX = Math.max(b.minX, Math.min(px, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(pz, b.maxZ));
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          px += (dx / dist) * overlap;
          pz += (dz / dist) * overlap;
        } else {
          // Center inside AABB: push out along shallowest axis
          const penLeft = Math.abs(px - b.minX);
          const penRight = Math.abs(b.maxX - px);
          const penTop = Math.abs(pz - b.minZ);
          const penBottom = Math.abs(b.maxZ - pz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) px = b.minX - radius;
          else if (minPen === penRight) px = b.maxX + radius;
          else if (minPen === penTop) pz = b.minZ - radius;
          else pz = b.maxZ + radius;
        }
      }
    }
  }

  return { x: px, z: pz };
}

function segmentIntersectsAABB(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  box: AABB,
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  let tmin = 0;
  let tmax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (ax < box.minX || ax > box.maxX) return false;
  } else {
    const invD = 1 / dx;
    let t1 = (box.minX - ax) * invD;
    let t2 = (box.maxX - ax) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-8) {
    if (az < box.minZ || az > box.maxZ) return false;
  } else {
    const invD = 1 / dz;
    let t1 = (box.minZ - az) * invD;
    let t2 = (box.maxZ - az) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  return true;
}

export function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  doors: DoorDef[],
): boolean {
  for (let i = 0; i < STATIC_COLLIDERS.length; i++) {
    const c = STATIC_COLLIDERS[i];
    if (!c.blocksSight) continue;
    if (segmentIntersectsAABB(ax, az, bx, bz, c)) return false;
  }
  for (let i = 0; i < doors.length; i++) {
    const dc = getDoorCollider(doors[i]);
    if (dc && dc.blocksSight && segmentIntersectsAABB(ax, az, bx, bz, dc)) {
      return false;
    }
  }
  return true;
}

export function findNearestNavNode(x: number, z: number): string {
  let bestId = NAV_GRAPH[0].id;
  let bestDist = Infinity;
  for (let i = 0; i < NAV_GRAPH.length; i++) {
    const n = NAV_GRAPH[i];
    const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
    if (d < bestDist) {
      bestDist = d;
      bestId = n.id;
    }
  }
  return bestId;
}

export function findPathBetweenPoints(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
): Vec2[] {
  const startId = findNearestNavNode(fromX, fromZ);
  const goalId = findNearestNavNode(toX, toZ);

  if (startId === goalId) {
    return [{ x: toX, z: toZ }];
  }

  // Dijkstra over nav graph
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const unvisited = new Set<string>(NAV_GRAPH.map((n) => n.id));

  for (const n of NAV_GRAPH) {
    dist.set(n.id, Infinity);
    prev.set(n.id, null);
  }
  dist.set(startId, 0);

  while (unvisited.size > 0) {
    let curr: string | null = null;
    let currD = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < currD) {
        currD = d;
        curr = id;
      }
    }
    if (!curr || currD === Infinity || curr === goalId) break;
    unvisited.delete(curr);

    const currNode = NODE_MAP.get(curr)!;
    for (const nbId of currNode.neighbors) {
      if (!unvisited.has(nbId)) continue;
      const nb = NODE_MAP.get(nbId)!;
      const edgeCost = Math.hypot(nb.x - currNode.x, nb.z - currNode.z);
      const alt = currD + edgeCost;
      if (alt < (dist.get(nbId) ?? Infinity)) {
        dist.set(nbId, alt);
        prev.set(nbId, curr);
      }
    }
  }

  const nodeIds: string[] = [];
  let trace: string | null = goalId;
  while (trace) {
    nodeIds.push(trace);
    trace = prev.get(trace) ?? null;
  }
  nodeIds.reverse();

  const waypoints: Vec2[] = [];
  for (let i = 0; i < nodeIds.length; i++) {
    const n = NODE_MAP.get(nodeIds[i]);
    if (n) waypoints.push({ x: n.x, z: n.z });
  }
  waypoints.push({ x: toX, z: toZ });
  return waypoints;
}

export function createSimulation(
  difficulty: Difficulty = 'normal',
  initialGameState: SimulationState['gameState'] = 'title',
): SimulationState {
  const firstPatrolNode = NODE_MAP.get(PATROL_ROUTE[0])!;
  return {
    gameState: initialGameState,
    difficulty,
    day: 1,
    maxDays: 5,
    elapsedSeconds: 0,
    outcome: 'none',
    dayTransitionTimer: 0,
    dayTransitionMessage: '',
    player: {
      x: PLAYER_SPAWN.x,
      y: 1.65,
      z: PLAYER_SPAWN.z,
      yaw: PLAYER_SPAWN.yaw,
      pitch: 0,
      isCrouching: false,
      isHidden: false,
      hiddenSpotId: null,
      heldItem: null,
      flashlightOn: true,
      trappedTimer: 0,
      bobPhase: 0,
      noiseLevel: 0,
    },
    granny: {
      x: GRANNY_SPAWN.x,
      z: GRANNY_SPAWN.z,
      yaw: GRANNY_SPAWN.yaw,
      state: 'patrol',
      targetX: firstPatrolNode.x,
      targetZ: firstPatrolNode.z,
      patrolIndex: 0,
      pathQueue: findPathBetweenPoints(
        GRANNY_SPAWN.x,
        GRANNY_SPAWN.z,
        firstPatrolNode.x,
        firstPatrolNode.z,
      ),
      stateTimer: 0,
      windupTimer: 0,
      walkPhase: 0,
      lastAlertTime: -10,
      sawPlayerHide: false,
    },
    locks: {
      plank: true,
      wire: true,
      padlock: true,
      master: true,
    },
    doors: createInitialDoors(),
    items: createInitialItems(),
    traps: createInitialTraps(difficulty),
    recentNoise: null,
    hitstopTimer: 0,
    trauma: 0,
    bannerMessage: 'ابحث عن الأدوات الأربع لفتح أقفال الباب الرئيسي والهروب',
    bannerTimer: 4.5,
  };
}

export function resetDayPositions(sim: SimulationState): void {
  const firstPatrolNode = NODE_MAP.get(PATROL_ROUTE[0])!;
  sim.player.x = PLAYER_SPAWN.x;
  sim.player.z = PLAYER_SPAWN.z;
  sim.player.y = 1.65;
  sim.player.yaw = PLAYER_SPAWN.yaw;
  sim.player.pitch = 0;
  sim.player.isCrouching = false;
  sim.player.isHidden = false;
  sim.player.hiddenSpotId = null;
  sim.player.trappedTimer = 0;
  sim.player.noiseLevel = 0;

  // If player was holding an item when caught, drop it safely in the bedroom so progress is fair
  if (sim.player.heldItem) {
    const item = sim.items.find(
      (it) => it.itemId === sim.player.heldItem && it.pickedUp,
    );
    if (item) {
      item.pickedUp = false;
      item.x = -7.0;
      item.y = 0.2;
      item.z = -8.5;
    }
    sim.player.heldItem = null;
  }

  sim.granny.x = GRANNY_SPAWN.x;
  sim.granny.z = GRANNY_SPAWN.z;
  sim.granny.yaw = GRANNY_SPAWN.yaw;
  sim.granny.state = 'patrol';
  sim.granny.patrolIndex = 0;
  sim.granny.targetX = firstPatrolNode.x;
  sim.granny.targetZ = firstPatrolNode.z;
  sim.granny.pathQueue = findPathBetweenPoints(
    GRANNY_SPAWN.x,
    GRANNY_SPAWN.z,
    firstPatrolNode.x,
    firstPatrolNode.z,
  );
  sim.granny.stateTimer = 0;
  sim.granny.windupTimer = 0;
  sim.granny.sawPlayerHide = false;
  sim.recentNoise = null;
  sim.hitstopTimer = 0;
}

export function emitNoise(
  sim: SimulationState,
  x: number,
  z: number,
  radius: number,
  labelAr: string,
): void {
  const cfg = DIFFICULTY_CONFIGS[sim.difficulty];
  const effectiveRadius = radius * cfg.hearingMultiplier;
  sim.recentNoise = { x, z, radius: effectiveRadius, age: 0, labelAr };
  sim.player.noiseLevel = Math.min(1, Math.max(sim.player.noiseLevel, radius / 18));

  const distToGranny = Math.hypot(sim.granny.x - x, sim.granny.z - z);
  if (
    distToGranny <= effectiveRadius &&
    sim.granny.state !== 'chase' &&
    sim.granny.state !== 'attack_windup' &&
    sim.granny.state !== 'stunned'
  ) {
    sim.granny.state = 'investigate';
    sim.granny.targetX = x;
    sim.granny.targetZ = z;
    sim.granny.stateTimer = 7.5;
    sim.granny.pathQueue = findPathBetweenPoints(sim.granny.x, sim.granny.z, x, z);
  }
}

export function countUnlockedLocks(locks: SimulationState['locks']): number {
  let count = 0;
  if (!locks.plank) count++;
  if (!locks.wire) count++;
  if (!locks.padlock) count++;
  if (!locks.master) count++;
  return count;
}

export type InteractTarget =
  | { kind: 'item'; item: WorldItem; promptAr: string }
  | { kind: 'hide_enter'; spot: HidingSpotDef; promptAr: string }
  | { kind: 'hide_exit'; spot: HidingSpotDef; promptAr: string }
  | { kind: 'door'; door: DoorDef; promptAr: string }
  | { kind: 'front_exit'; door: DoorDef; nextLock: LockId | null; promptAr: string };

export function findInteractTarget(sim: SimulationState): InteractTarget | null {
  const p = sim.player;

  if (p.isHidden && p.hiddenSpotId) {
    const spot = HIDING_SPOTS.find((s) => s.id === p.hiddenSpotId);
    if (spot) {
      return {
        kind: 'hide_exit',
        spot,
        promptAr: `اخرج من ${spot.labelAr}`,
      };
    }
  }

  // Forward ray in XZ plane from player camera
  const dirX = -Math.sin(p.yaw);
  const dirZ = -Math.cos(p.yaw);

  let bestScore = Infinity;
  let bestTarget: InteractTarget | null = null;

  // 1. Check Front Exit Door first if close
  const frontDoor = sim.doors.find((d) => d.isFrontExit);
  if (frontDoor) {
    const dx = frontDoor.x - p.x;
    const dz = frontDoor.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.65) {
      const dot = (dx * dirX + dz * dirZ) / Math.max(dist, 0.001);
      if (dot > 0.35) {
        const nextLock = getMatchingOrNextLock(sim);
        let promptAr = '';
        if (countUnlockedLocks(sim.locks) === 4) {
          promptAr = 'افتح الباب الرئيسي واهرب!';
        } else if (nextLock.canUnlock) {
          promptAr = `فك ${FRONT_DOOR_LOCK_NAMES[nextLock.lockId!].nameAr}`;
        } else {
          const lockedNames: string[] = [];
          if (sim.locks.plank) lockedNames.push('المطرقة');
          if (sim.locks.wire) lockedNames.push('قاطع الأسلاك');
          if (sim.locks.padlock) lockedNames.push('مفتاح القفل');
          if (sim.locks.master) lockedNames.push('المفتاح الرئيسي');
          promptAr = `الباب مقفل — تحتاج: ${lockedNames[0]}`;
        }
        return {
          kind: 'front_exit',
          door: frontDoor,
          nextLock: nextLock.canUnlock ? nextLock.lockId : null,
          promptAr,
        };
      }
    }
  }

  // 2. Check World Items
  for (let i = 0; i < sim.items.length; i++) {
    const it = sim.items[i];
    if (it.pickedUp) continue;
    const dx = it.x - p.x;
    const dz = it.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.2) {
      const dot = (dx * dirX + dz * dirZ) / Math.max(dist, 0.001);
      if (dot > 0.45) {
        const score = dist - dot * 0.6;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = {
            kind: 'item',
            item: it,
            promptAr: `التقط ${it.nameAr}`,
          };
        }
      }
    }
  }

  // 3. Check Hiding Spots
  for (let i = 0; i < HIDING_SPOTS.length; i++) {
    const spot = HIDING_SPOTS[i];
    const dx = spot.x - p.x;
    const dz = spot.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.35) {
      const dot = (dx * dirX + dz * dirZ) / Math.max(dist, 0.001);
      if (dot > 0.35) {
        const score = dist - dot * 0.5;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = {
            kind: 'hide_enter',
            spot,
            promptAr: `اختبئ في ${spot.labelAr}`,
          };
        }
      }
    }
  }

  // 4. Check Interior Doors
  for (let i = 0; i < sim.doors.length; i++) {
    const door = sim.doors[i];
    if (door.isFrontExit) continue;
    const dx = door.x - p.x;
    const dz = door.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.4) {
      const dot = (dx * dirX + dz * dirZ) / Math.max(dist, 0.001);
      if (dot > 0.4) {
        const score = dist - dot * 0.45;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = {
            kind: 'door',
            door,
            promptAr: door.isOpen
              ? `أغلق ${door.labelAr}`
              : `افتح ${door.labelAr}`,
          };
        }
      }
    }
  }

  return bestTarget;
}

function getMatchingOrNextLock(sim: SimulationState): {
  canUnlock: boolean;
  lockId: LockId | null;
} {
  const held = sim.player.heldItem;
  if (held === 'hammer' && sim.locks.plank) return { canUnlock: true, lockId: 'plank' };
  if (held === 'wire_cutters' && sim.locks.wire) return { canUnlock: true, lockId: 'wire' };
  if (held === 'padlock_key' && sim.locks.padlock) return { canUnlock: true, lockId: 'padlock' };
  if (held === 'master_key' && sim.locks.master) return { canUnlock: true, lockId: 'master' };
  return { canUnlock: false, lockId: null };
}

function setBanner(sim: SimulationState, msg: string, duration = 3.2): void {
  sim.bannerMessage = msg;
  sim.bannerTimer = duration;
}

export function stepSimulation(
  sim: SimulationState,
  input: SimInput,
  rawDt: number,
): SimEvent[] {
  const events: SimEvent[] = [];
  const dt = Math.min(rawDt, 0.05);

  if (sim.gameState !== 'playing') {
    return events;
  }

  // Decay trauma & banners in real dt
  sim.trauma = Math.max(0, sim.trauma - dt * 1.4);
  if (sim.bannerTimer > 0) {
    sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
    if (sim.bannerTimer === 0) sim.bannerMessage = '';
  }

  // Day transition beat (after being caught)
  if (sim.dayTransitionTimer > 0) {
    sim.dayTransitionTimer = Math.max(0, sim.dayTransitionTimer - dt);
    if (sim.dayTransitionTimer === 0) {
      resetDayPositions(sim);
      sim.dayTransitionMessage = '';
      setBanner(sim, `اليوم ${sim.day} من ${sim.maxDays} — كن أكثر حذراً!`, 3.5);
    }
    return events;
  }

  // Hitstop freeze
  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return events;
  }

  sim.elapsedSeconds += dt;
  const cfg = DIFFICULTY_CONFIGS[sim.difficulty];
  const p = sim.player;

  // Decay instantaneous HUD noise meter
  p.noiseLevel = Math.max(0, p.noiseLevel - dt * 1.6);

  // Flashlight toggle
  if (input.toggleFlashlightPressed) {
    p.flashlightOn = !p.flashlightOn;
    events.push({ type: 'flashlight' });
  }

  // Crouch toggle
  if (input.toggleCrouchPressed && !p.isHidden) {
    p.isCrouching = !p.isCrouching;
  }

  // Camera look
  p.yaw += input.yawDelta;
  p.pitch = Math.max(-1.35, Math.min(1.35, p.pitch + input.pitchDelta));

  // Interaction
  if (input.interactPressed) {
    const target = findInteractTarget(sim);
    if (target) {
      if (target.kind === 'hide_exit') {
        p.isHidden = false;
        p.hiddenSpotId = null;
        p.x = target.spot.exitX;
        p.z = target.spot.exitZ;
        p.y = 1.65;
        events.push({ type: 'hide_exit' });
      } else if (target.kind === 'hide_enter') {
        p.isHidden = true;
        p.hiddenSpotId = target.spot.id;
        p.isCrouching = false;
        p.x = target.spot.x;
        p.z = target.spot.z;
        p.yaw = target.spot.lookYaw;
        p.pitch = 0;
        p.y = target.spot.type === 'bed' ? 0.52 : 1.45;
        // Check if Granny currently has direct sight of player entering!
        const distG = Math.hypot(sim.granny.x - p.x, sim.granny.z - p.z);
        sim.granny.sawPlayerHide =
          sim.granny.state === 'chase' &&
          distG < cfg.sightRange &&
          hasLineOfSight(sim.granny.x, sim.granny.z, p.x, p.z, sim.doors);
        events.push({ type: 'hide_enter' });
      } else if (target.kind === 'item') {
        // Swap if already holding an item
        if (p.heldItem) {
          const prevItem = sim.items.find(
            (it) => it.itemId === p.heldItem && it.pickedUp,
          );
          if (prevItem) {
            prevItem.pickedUp = false;
            prevItem.x = target.item.x;
            prevItem.y = target.item.y;
            prevItem.z = target.item.z;
          }
        }
        target.item.pickedUp = true;
        p.heldItem = target.item.itemId;
        setBanner(sim, `التقطت ${target.item.nameAr} — ${target.item.hintAr}`, 3.5);
        events.push({ type: 'pickup', itemId: target.item.itemId });
      } else if (target.kind === 'door') {
        target.door.isOpen = !target.door.isOpen;
        emitNoise(sim, target.door.x, target.door.z, 7.5, 'صرير باب');
        events.push({ type: 'door', x: target.door.x, z: target.door.z });
      } else if (target.kind === 'front_exit') {
        if (countUnlockedLocks(sim.locks) === 4) {
          target.door.isOpen = true;
          target.door.openProgress = 1;
          sim.gameState = 'gameover';
          sim.outcome = 'escaped';
          events.push({ type: 'escape' });
          return events;
        } else if (target.nextLock) {
          sim.locks[target.nextLock] = false;
          // Consume single-use tool or keep? Classic Granny: padlock key / master key used on door, tools stay usable or drop cleanly. Let's consume the lock item so HUD slot clears nicely!
          p.heldItem = null;
          const remaining = 4 - countUnlockedLocks(sim.locks);
          emitNoise(sim, target.door.x, target.door.z, 12.0, 'صوت فك قفل!');
          setBanner(
            sim,
            remaining === 0
              ? 'فُتحت جميع الأقفال! تفاعل مع الباب الرئيسي للهروب الآن!'
              : `تم فك ${FRONT_DOOR_LOCK_NAMES[target.nextLock].nameAr}! متبقي ${remaining} أقفال`,
            4.0,
          );
          events.push({ type: 'unlock', lockId: target.nextLock, x: target.door.x, z: target.door.z });
        } else {
          emitNoise(sim, target.door.x, target.door.z, 6.0, 'طرق على الباب المقفل');
          setBanner(sim, 'الباب مقفل! ابحث عن الأداة المناسبة في غرف المنزل', 3.0);
          events.push({ type: 'lock_rattle' });
        }
      }
    }
  }

  // Drop item [G]
  if (input.dropPressed && p.heldItem && !p.isHidden) {
    const heldId = p.heldItem;
    const item = sim.items.find((it) => it.itemId === heldId && it.pickedUp);
    if (item) {
      const fwdX = -Math.sin(p.yaw);
      const fwdZ = -Math.cos(p.yaw);
      const dropPos = resolveCircleAABB(
        p.x + fwdX * 0.9,
        p.z + fwdZ * 0.9,
        0.2,
        STATIC_COLLIDERS,
      );
      item.pickedUp = false;
      item.x = dropPos.x;
      item.y = 0.16;
      item.z = dropPos.z;
      p.heldItem = null;
      const noiseRadius = heldId === 'decoy_vase' ? 22.0 : 16.0;
      emitNoise(
        sim,
        dropPos.x,
        dropPos.z,
        noiseRadius,
        `سقوط ${ITEM_CATALOG[heldId].nameAr}`,
      );
      setBanner(sim, `ألقيت ${ITEM_CATALOG[heldId].nameAr} — صوت عالٍ قد يجذب الجدة!`, 2.8);
      events.push({ type: 'drop', itemId: heldId, x: dropPos.x, z: dropPos.z });
    }
  }

  // Build active colliders (static + closed doors)
  const activeColliders: AABB[] = [...STATIC_COLLIDERS];
  for (let i = 0; i < sim.doors.length; i++) {
    const d = sim.doors[i];
    const targetOpen = d.isOpen ? 1 : 0;
    d.openProgress += (targetOpen - d.openProgress) * Math.min(1, dt * 8);
    const col = getDoorCollider(d);
    if (col) activeColliders.push(col);
  }

  // Bear trap cooldowns
  for (let i = 0; i < sim.traps.length; i++) {
    const tr = sim.traps[i];
    if (tr.triggered && tr.cooldown > 0) {
      tr.cooldown = Math.max(0, tr.cooldown - dt);
      if (tr.cooldown === 0) tr.triggered = false;
    }
  }

  // Player Movement
  if (p.trappedTimer > 0) {
    p.trappedTimer = Math.max(0, p.trappedTimer - dt);
    sim.trauma = Math.max(sim.trauma, 0.25);
  } else if (!p.isHidden) {
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);

    let moveX = fwdX * input.moveForward + rightX * input.moveRight;
    let moveZ = fwdZ * input.moveForward + rightZ * input.moveRight;
    const len = Math.hypot(moveX, moveZ);

    if (len > 0.01) {
      moveX /= len;
      moveZ /= len;
      const speed = p.isCrouching ? 2.1 : 3.9;
      const nextPos = resolveCircleAABB(
        p.x + moveX * speed * dt,
        p.z + moveZ * speed * dt,
        PLAYER_RADIUS,
        activeColliders,
      );
      const movedDist = Math.hypot(nextPos.x - p.x, nextPos.z - p.z);
      p.x = nextPos.x;
      p.z = nextPos.z;

      const prevPhase = Math.floor(p.bobPhase / Math.PI);
      p.bobPhase += movedDist * (p.isCrouching ? 1.8 : 2.5);
      const nextPhase = Math.floor(p.bobPhase / Math.PI);
      if (nextPhase !== prevPhase) {
        events.push({ type: 'footstep' });
        if (!p.isCrouching) {
          emitNoise(sim, p.x, p.z, 5.2, 'خطوات');
        }
      }
    }

    // Smooth crouch eye height
    const targetEyeY = p.isCrouching ? 1.0 : 1.65;
    p.y += (targetEyeY - p.y) * Math.min(1, dt * 10);

    // Check Bear Traps
    if (!p.isCrouching) {
      for (let i = 0; i < sim.traps.length; i++) {
        const tr = sim.traps[i];
        if (!tr.triggered) {
          const d = Math.hypot(p.x - tr.x, p.z - tr.z);
          if (d < 0.65) {
            tr.triggered = true;
            tr.cooldown = 14.0;
            p.trappedTimer = 1.9;
            sim.hitstopTimer = 0.05;
            sim.trauma = 0.65;
            emitNoise(sim, tr.x, tr.z, 24.0, 'مصيدة دب!');
            setBanner(sim, 'وقعت في مصيدة الدب! الجدة سمعت الصوت!', 3.0);
            events.push({ type: 'trap_snap', x: tr.x, z: tr.z });
          }
        }
      }
    }
  }

  // Age recent noise
  if (sim.recentNoise) {
    sim.recentNoise.age += dt;
    if (sim.recentNoise.age > 4.0) sim.recentNoise = null;
  }

  // Granny AI Update
  stepGrannyAI(sim, dt, activeColliders, events);

  return events;
}

function stepGrannyAI(
  sim: SimulationState,
  dt: number,
  activeColliders: AABB[],
  events: SimEvent[],
): void {
  const g = sim.granny;
  const p = sim.player;
  const cfg = DIFFICULTY_CONFIGS[sim.difficulty];

  // Day-based speed escalation (+5% per day after day 1)
  const dayMult = 1 + (sim.day - 1) * 0.055;

  const distToPlayer = Math.hypot(p.x - g.x, p.z - g.z);
  const canSeePlayer = checkGrannySight(sim);

  if (canSeePlayer) {
    if (g.state !== 'chase' && g.state !== 'attack_windup') {
      g.state = 'chase';
      if (sim.elapsedSeconds - g.lastAlertTime > 4.0) {
        g.lastAlertTime = sim.elapsedSeconds;
        events.push({ type: 'granny_alert' });
      }
    }
    g.targetX = p.x;
    g.targetZ = p.z;
    g.stateTimer = 4.5; // memory persistence after losing sight
  }

  if (g.state === 'attack_windup') {
    g.windupTimer -= dt;
    // Face player during windup
    g.yaw = Math.atan2(-(p.x - g.x), -(p.z - g.z));
    if (g.windupTimer <= 0) {
      if (distToPlayer < 1.95 && (!p.isHidden || g.sawPlayerHide)) {
        // Player Caught!
        sim.hitstopTimer = 0.07;
        sim.trauma = 0.95;
        events.push({ type: 'jumpscare' });

        if (sim.day >= sim.maxDays) {
          sim.gameState = 'gameover';
          sim.outcome = 'caught_final';
        } else {
          sim.day += 1;
          sim.dayTransitionTimer = 2.1;
          sim.dayTransitionMessage = `أمسكت بك الجدة... بداية اليوم ${sim.day}`;
        }
        return;
      } else {
        // Player dodged out of reach!
        g.state = 'chase';
        g.stateTimer = 3.0;
      }
    }
    return;
  }

  if (g.state === 'chase') {
    if (distToPlayer < 1.55 && (!p.isHidden || g.sawPlayerHide)) {
      g.state = 'attack_windup';
      g.windupTimer = 0.36;
      return;
    }

    if (canSeePlayer) {
      // Direct steer when line of sight is open
      g.pathQueue = [{ x: p.x, z: p.z }];
    } else {
      g.stateTimer -= dt;
      if (g.pathQueue.length === 0) {
        g.pathQueue = findPathBetweenPoints(g.x, g.z, g.targetX, g.targetZ);
      }
      if (g.stateTimer <= 0) {
        g.state = 'patrol';
        const nextNode = NODE_MAP.get(PATROL_ROUTE[g.patrolIndex])!;
        g.pathQueue = findPathBetweenPoints(g.x, g.z, nextNode.x, nextNode.z);
      }
    }
  } else if (g.state === 'investigate') {
    g.stateTimer -= dt;
    if (g.pathQueue.length === 0 || g.stateTimer <= 0) {
      g.state = 'patrol';
      const nextNode = NODE_MAP.get(PATROL_ROUTE[g.patrolIndex])!;
      g.pathQueue = findPathBetweenPoints(g.x, g.z, nextNode.x, nextNode.z);
    }
  } else if (g.state === 'patrol') {
    if (g.pathQueue.length === 0) {
      g.patrolIndex = (g.patrolIndex + 1) % PATROL_ROUTE.length;
      const nextNode = NODE_MAP.get(PATROL_ROUTE[g.patrolIndex])!;
      g.pathQueue = findPathBetweenPoints(g.x, g.z, nextNode.x, nextNode.z);
    }
  }

  // Granny automatically opens interior doors she approaches
  for (let i = 0; i < sim.doors.length; i++) {
    const d = sim.doors[i];
    if (d.isFrontExit || d.isOpen) continue;
    if (Math.hypot(d.x - g.x, d.z - g.z) < 1.6) {
      d.isOpen = true;
      events.push({ type: 'door', x: d.x, z: d.z });
    }
  }

  // Advance along pathQueue
  if (g.pathQueue.length > 0) {
    const wp = g.pathQueue[0];
    const dx = wp.x - g.x;
    const dz = wp.z - g.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.45) {
      g.pathQueue.shift();
    } else {
      const speed =
        (g.state === 'chase'
          ? cfg.grannyChaseSpeed
          : g.state === 'investigate'
            ? cfg.grannyPatrolSpeed * 1.18
            : cfg.grannyPatrolSpeed) * dayMult;

      const nx = dx / dist;
      const nz = dz / dist;
      const desiredYaw = Math.atan2(-nx, -nz);
      // Smooth turn
      let diff = desiredYaw - g.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      g.yaw += diff * Math.min(1, dt * 7);

      // Ignore interior doors in Granny's collider list since she opens them
      const grannyCols = activeColliders.filter(
        (c) => !c.id.startsWith('door_') || c.id === 'door_front_exit',
      );
      const nextPos = resolveCircleAABB(
        g.x + nx * speed * dt,
        g.z + nz * speed * dt,
        GRANNY_RADIUS,
        grannyCols,
      );
      const moved = Math.hypot(nextPos.x - g.x, nextPos.z - g.z);
      g.x = nextPos.x;
      g.z = nextPos.z;
      g.walkPhase += moved * 3.2;

      // Unstick if blocked by corner
      if (moved < speed * dt * 0.15 && g.pathQueue.length > 1) {
        g.pathQueue.shift();
      }
    }
  }
}

function checkGrannySight(sim: SimulationState): boolean {
  const g = sim.granny;
  const p = sim.player;
  if (p.isHidden && !g.sawPlayerHide) return false;

  const cfg = DIFFICULTY_CONFIGS[sim.difficulty];
  const dx = p.x - g.x;
  const dz = p.z - g.z;
  const dist = Math.hypot(dx, dz);
  if (dist > cfg.sightRange) return false;
  if (dist < 1.35) return hasLineOfSight(g.x, g.z, p.x, p.z, sim.doors);

  const dirX = -Math.sin(g.yaw);
  const dirZ = -Math.cos(g.yaw);
  const dot = (dx * dirX + dz * dirZ) / dist;
  if (dot < cfg.sightFovCos) return false;

  return hasLineOfSight(g.x, g.z, p.x, p.z, sim.doors);
}

export function getHudSnapshot(
  sim: SimulationState,
  bestTimeSeconds: number | null,
): HudSnapshot {
  const interact = sim.gameState === 'playing' && sim.dayTransitionTimer <= 0
    ? findInteractTarget(sim)
    : null;

  return {
    gameState: sim.gameState,
    difficulty: sim.difficulty,
    day: sim.day,
    maxDays: sim.maxDays,
    elapsedSeconds: sim.elapsedSeconds,
    outcome: sim.outcome,
    dayTransitionActive: sim.dayTransitionTimer > 0,
    dayTransitionMessage: sim.dayTransitionMessage,
    heldItem: sim.player.heldItem,
    isCrouching: sim.player.isCrouching,
    isHidden: sim.player.isHidden,
    flashlightOn: sim.player.flashlightOn,
    trapped: sim.player.trappedTimer > 0,
    noiseLevel: sim.player.noiseLevel,
    grannyAlertState: sim.granny.state,
    grannyDistance: Math.hypot(sim.player.x - sim.granny.x, sim.player.z - sim.granny.z),
    locks: { ...sim.locks },
    locksUnlockedCount: countUnlockedLocks(sim.locks),
    interactPrompt: interact ? interact.promptAr : null,
    bannerMessage: sim.bannerTimer > 0 ? sim.bannerMessage : null,
    bestTimeSeconds,
  };
}
