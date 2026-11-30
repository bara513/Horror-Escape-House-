import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAY5_CUTSCENE_DURATION,
  JUMPSCARE_DURATION,
  createSimulation,
  emitNoise,
  findInteractTarget,
  findNearestNavNode,
  findPathBetweenPoints,
  hasLineOfSight,
  rescueLocalPlayerFromCage,
  resolveCircleAABB,
  stepSimulation,
  type SimInput,
} from './simulation';
import {
  BASEMENT_Y,
  CAGE_TIMER_SECONDS,
  DIFFICULTY_CONFIGS,
  FLOOR_HEIGHT,
  GAME_MODE_CONFIGS,
  GARAGE_SHUTTER_COLLIDER,
  ONE_DAY_CAGE_TIMER_SECONDS,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  PRISON_CAGE_GATE_COLLIDER,
  PRISON_CAGE_SPAWN,
  STATIC_COLLIDERS,
  TURBO_STUN_SECONDS,
} from './houseLayout';

const IDLE_INPUT: SimInput = {
  moveForward: 0,
  moveRight: 0,
  yawDelta: 0,
  pitchDelta: 0,
  toggleCrouchPressed: false,
  interactPressed: false,
  dropPressed: false,
  swapPressed: false,
  toggleFlashlightPressed: false,
};

test('player spawn is collision-free and has open sightline toward bedroom door', () => {
  const sim = createSimulation('normal', 'playing');
  const resolved = resolveCircleAABB(
    PLAYER_SPAWN.x,
    PLAYER_SPAWN.y,
    PLAYER_SPAWN.z,
    PLAYER_RADIUS,
    STATIC_COLLIDERS,
  );
  assert.equal(Math.abs(resolved.x - PLAYER_SPAWN.x) < 1e-5, true);
  assert.equal(Math.abs(resolved.z - PLAYER_SPAWN.z) < 1e-5, true);

  const clear = hasLineOfSight(
    PLAYER_SPAWN.x,
    1.5,
    PLAYER_SPAWN.z,
    PLAYER_SPAWN.x + 3.0,
    1.5,
    PLAYER_SPAWN.z,
    sim.doors,
  );
  assert.equal(clear, true);
});

test('floor slabs block cross-floor line of sight away from both stairwells', () => {
  const sim = createSimulation('normal', 'playing');
  const blockedUpper = hasLineOfSight(
    -7.0,
    1.5,
    5.0,
    -7.0,
    FLOOR_HEIGHT + 1.5,
    5.0,
    sim.doors,
  );
  assert.equal(blockedUpper, false);

  const blockedBasement = hasLineOfSight(
    -7.0,
    1.5,
    -6.0,
    -7.0,
    BASEMENT_Y + 1.5,
    -6.0,
    sim.doors,
  );
  assert.equal(blockedBasement, false);
});

test('navmesh pathfinding connects granny spawn across all 3 floors including Basement and East Garage Wing', () => {
  const sim = createSimulation('normal', 'playing');
  for (const item of sim.items) {
    const path = findPathBetweenPoints(
      sim.granny.x,
      sim.granny.y,
      sim.granny.z,
      item.x,
      item.y,
      item.z,
    );
    assert.ok(path.length >= 1, `Path to ${item.uid} should exist`);
    const last = path[path.length - 1];
    assert.equal(last.x, item.x);
    assert.equal(last.z, item.z);
  }

  const garagePath = findPathBetweenPoints(
    sim.granny.x,
    sim.granny.y,
    sim.granny.z,
    16.2,
    0,
    9.5,
  );
  assert.ok(garagePath.length >= 2, 'Granny can navigate into East Garage Wing');
});

test('Granny never snaps to stair-interior nodes from sideways floor positions (stair edge fix)', () => {
  const nearWestRail = findNearestNavNode(-2.4, 0, -6.8);
  assert.equal(nearWestRail.startsWith('stair_'), false);

  const nearBaseNorthRail = findNearestNavNode(7.6, 0, 3.3);
  assert.equal(nearBaseNorthRail.startsWith('bstair_'), false);
});

test('walking up the grand staircase and down the basement staircase resolves elevations smoothly', () => {
  const sim = createSimulation('normal', 'playing');
  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = -3.8;
  sim.player.yaw = 0;

  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
  }

  assert.ok(sim.player.z < -9.4, `Expected player to reach top landing, got z=${sim.player.z}`);
  assert.equal(Math.abs(sim.player.feetY - FLOOR_HEIGHT) < 0.05, true);

  sim.player.x = 4.6;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 6.0;
  sim.player.yaw = -Math.PI / 2;

  for (let i = 0; i < 65; i++) {
    stepSimulation(sim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
  }
  assert.ok(sim.player.x > 10.2, `Expected player at basement landing, got x=${sim.player.x}`);
  assert.equal(Math.abs(sim.player.feetY - BASEMENT_Y) < 0.05, true);
});

test('crouching player passes cleanly under the stairs sideways and from north without snapping up', () => {
  const sim = createSimulation('normal', 'playing');
  sim.player.x = -2.2;
  sim.player.feetY = 0;
  sim.player.y = 1.0;
  sim.player.z = -6.6;
  sim.player.isCrouching = true;
  sim.player.yaw = -Math.PI / 2;

  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
  }
  assert.ok(sim.player.x > 1.8, `Expected crouched player to cross to East side under stairs, got x=${sim.player.x}`);
  assert.equal(sim.player.feetY, 0);

  const simStand = createSimulation('normal', 'playing');
  simStand.player.x = -2.2;
  simStand.player.feetY = 0;
  simStand.player.y = 1.65;
  simStand.player.z = -6.6;
  simStand.player.isCrouching = false;
  simStand.player.yaw = -Math.PI / 2;

  for (let i = 0; i < 40; i++) {
    stepSimulation(simStand, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
  }
  assert.ok(simStand.player.x < -1.0, `Expected standing player to be blocked by low stair headroom at z=-6.6, got x=${simStand.player.x}`);
});

test('Granny spawns on the upper floor (2nd floor) so player can exit bedroom safely', () => {
  const sim = createSimulation('normal', 'playing');
  assert.equal(sim.granny.y, FLOOR_HEIGHT);

  const bedDoor = sim.doors.find((d) => d.id === 'door_bedroom')!;
  bedDoor.isOpen = true;
  bedDoor.openProgress = 1;
  sim.player.x = -2.4;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = -8.5;

  for (let i = 0; i < 20; i++) {
    stepSimulation(sim, IDLE_INPUT, 0.04);
  }
  assert.notEqual(sim.granny.state, 'chase');
  assert.ok(sim.granny.y >= FLOOR_HEIGHT - 0.5);
});

test('bear traps start empty and Granny dynamically places one at her last chase position then retreats', () => {
  const sim = createSimulation('nightmare', 'playing');
  assert.equal(sim.traps.length, 0);
  assert.equal(DIFFICULTY_CONFIGS.nightmare.labelAr, 'كابوس');

  sim.granny.x = 0;
  sim.granny.y = 0;
  sim.granny.z = -1.5;
  sim.granny.yaw = Math.PI;
  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 4.5;

  stepSimulation(sim, IDLE_INPUT, 0.04);
  assert.equal(sim.granny.state, 'chase');
  assert.equal(sim.granny.hasChaseTrail, true);

  sim.player.isHidden = true;
  sim.player.hiddenSpotId = 'hide_closet_living';
  sim.granny.sawPlayerHide = false;
  sim.granny.stateTimer = 0.02;

  const evs = stepSimulation(sim, IDLE_INPUT, 0.04);
  assert.ok(evs.some((e) => e.type === 'trap_place'));
  assert.equal(sim.traps.length, 1);
  assert.equal(sim.granny.state, 'patrol');
  assert.ok(Math.hypot(sim.traps[0].x - 0, sim.traps[0].z - 4.5) < 0.5);
});

test('noise alerts granny to investigate when within hearing radius', () => {
  const sim = createSimulation('normal', 'playing');
  sim.granny.x = 0;
  sim.granny.y = 0;
  sim.granny.z = 0;
  sim.granny.state = 'patrol';

  emitNoise(sim, 3.0, 0, 2.0, 15.0, 'سقوط مزهرية');
  assert.equal(sim.granny.state, 'investigate');
  assert.equal(sim.granny.targetX, 3.0);
  assert.equal(sim.granny.targetZ, 2.0);
});

test('basement missions & lore easter egg paper unlock clock_cog and readingLore', () => {
  const sim = createSimulation('normal', 'playing');

  const acidBefore = sim.items.find((i) => i.uid === 'item_chemical_acid')!;
  assert.equal(acidBefore.revealed, false);
  sim.player.x = 8.9;
  sim.player.feetY = BASEMENT_Y;
  sim.player.y = BASEMENT_Y + 1.65;
  sim.player.z = -6.9;
  sim.player.yaw = -Math.PI / 2;
  sim.player.heldItem = 'steam_valve';

  const bEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(bEvents.some((e) => e.type === 'mission_step'));
  assert.equal(sim.missions.boilerFixed, true);
  assert.equal(acidBefore.revealed, true);

  const cogBefore = sim.items.find((i) => i.uid === 'item_clock_cog')!;
  assert.equal(cogBefore.revealed, false);
  sim.player.x = -8.6;
  sim.player.feetY = BASEMENT_Y;
  sim.player.y = BASEMENT_Y + 1.65;
  sim.player.z = 9.2;
  sim.player.yaw = Math.PI / 2;
  sim.player.heldItem = 'chemical_acid';

  const cEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(cEvents.some((e) => e.type === 'mission_step'));
  assert.equal(sim.missions.chestMelted, true);
  assert.equal(cogBefore.revealed, true);

  sim.player.x = -7.2;
  sim.player.feetY = BASEMENT_Y;
  sim.player.y = BASEMENT_Y + 1.65;
  sim.player.z = 6.6;
  sim.player.yaw = 0;
  const loreEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(loreEvents.some((e) => e.type === 'lore_open'));
  assert.equal(sim.missions.loreFound, true);
  assert.equal(sim.readingLore, true);
  const loreTarget = findInteractTarget(sim);
  assert.equal(loreTarget?.kind, 'mission');
});

test('stun bow tranquilizes Granny for 22 seconds when shot in open sight', () => {
  const sim = createSimulation('normal', 'playing');
  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 2.0;
  sim.player.yaw = Math.PI;
  sim.player.pitch = -0.05;
  sim.player.heldItem = 'stun_bow';

  sim.granny.x = 0;
  sim.granny.y = 0;
  sim.granny.z = 7.0;
  sim.granny.state = 'chase';

  const events = stepSimulation(sim, { ...IDLE_INPUT, dropPressed: true }, 0.016);
  assert.ok(events.some((e) => e.type === 'bow_shot'));
  assert.ok(events.some((e) => e.type === 'granny_stun'));
  assert.equal(sim.granny.state, 'stunned');
  assert.ok(sim.granny.stunTimer > 21.0);
  assert.equal(sim.missions.grannyStunCount, 1);
});

test('catching player plays 3D jumpscare first, then advances day; Day 5 plays execution cutscene before caught_final', () => {
  const sim = createSimulation('normal', 'playing');
  sim.day = 4;
  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 1.0;
  sim.granny.x = 0;
  sim.granny.y = 0;
  sim.granny.z = 1.9;
  sim.granny.state = 'attack_windup';
  sim.granny.windupTimer = 0.01;

  const eventsDay4 = stepSimulation(sim, IDLE_INPUT, 0.03);
  assert.ok(eventsDay4.some((e) => e.type === 'jumpscare'));
  assert.ok(sim.jumpscareTimer > 0);
  assert.equal(sim.day, 4);

  const jumpSteps = Math.ceil(JUMPSCARE_DURATION / 0.04) + 2;
  for (let i = 0; i < jumpSteps; i++) {
    stepSimulation(sim, IDLE_INPUT, 0.04);
  }
  assert.equal(sim.jumpscareTimer, 0);
  assert.equal(sim.day, 5);
  assert.ok(sim.dayTransitionTimer > 0);

  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, IDLE_INPUT, 0.05);
  }
  assert.equal(sim.dayTransitionTimer, 0);

  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 1.0;
  sim.granny.x = 0;
  sim.granny.y = 0;
  sim.granny.z = 1.9;
  sim.granny.state = 'attack_windup';
  sim.granny.windupTimer = 0.01;
  stepSimulation(sim, IDLE_INPUT, 0.03);
  assert.ok(sim.jumpscareTimer > 0);

  for (let i = 0; i < jumpSteps; i++) {
    stepSimulation(sim, IDLE_INPUT, 0.04);
  }
  assert.ok(sim.day5CutsceneTimer > 0, 'Day 5 should play basement execution cutscene after jumpscare');
  assert.equal(sim.gameState, 'playing');

  const cutSteps = Math.ceil(DAY5_CUTSCENE_DURATION / 0.04) + 2;
  for (let i = 0; i < cutSteps; i++) {
    stepSimulation(sim, IDLE_INPUT, 0.04);
  }
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'caught_final');
});

test('Garage Car Escape route: battery, fuel, car key, loud garage shutter, and driving out', () => {
  const sim = createSimulation('normal', 'playing', { preferredRoute: 'car' });

  // Closed garage shutter blocks player exit at z=11.85
  const blocked = resolveCircleAABB(16.2, 0, 11.7, PLAYER_RADIUS, [GARAGE_SHUTTER_COLLIDER]);
  assert.ok(blocked.z < 11.65);

  // Move player to escape car (16.2, 0, 8.2) facing -Z toward car (16.2, 5.4)
  sim.player.x = 16.2;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 8.4;
  sim.player.yaw = 0;

  // 1. Install Battery
  sim.player.heldItem = 'car_battery';
  let evs = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(evs.some((e) => e.type === 'car_step' && e.carStepId === 'battery'));
  assert.equal(sim.car.batteryInstalled, true);
  assert.equal(sim.player.heldItem, null);

  // 2. Fill Fuel
  sim.player.heldItem = 'car_fuel';
  evs = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(evs.some((e) => e.type === 'car_step' && e.carStepId === 'fuel'));
  assert.equal(sim.car.fueled, true);

  // 3. Insert Car Key
  sim.player.heldItem = 'car_key';
  evs = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(evs.some((e) => e.type === 'car_step' && e.carStepId === 'key'));
  assert.equal(sim.car.keyInserted, true);

  // 4. Open Garage Shutter Switch at (13.3, 11.45)
  sim.player.x = 13.3;
  sim.player.z = 10.2;
  sim.player.yaw = Math.PI; // facing +Z toward switch
  evs = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(evs.some((e) => e.type === 'car_step' && e.carStepId === 'garage_door'));
  assert.equal(sim.car.garageDoorOpen, true);

  // 5. Drive Escape Car out!
  sim.player.x = 16.2;
  sim.player.z = 8.4;
  sim.player.yaw = 0;
  evs = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(evs.some((e) => e.type === 'escape' && e.route === 'car'));
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'escaped');
  assert.equal(sim.escapeRouteUsed, 'car');
});

test('Shop perks: speed boost increases speed, dual backpack swaps two items, and starter vase spawns in hand', () => {
  const baseSim = createSimulation('normal', 'playing');
  const perkSim = createSimulation('normal', 'playing', {
    perks: { speedBoost: true, extraSlot: true, starterVase: true },
  });

  // Starter vase spawns in hand
  assert.equal(perkSim.player.heldItem, 'decoy_vase');

  // Speed boost +14% check over identical unobstructed straight walk
  baseSim.player.x = 0;
  baseSim.player.z = 5.0;
  baseSim.player.yaw = 0;
  perkSim.player.x = 0;
  perkSim.player.z = 5.0;
  perkSim.player.yaw = 0;

  for (let i = 0; i < 10; i++) {
    stepSimulation(baseSim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
    stepSimulation(perkSim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
  }
  const baseMoved = 5.0 - baseSim.player.z;
  const perkMoved = 5.0 - perkSim.player.z;
  assert.ok(perkMoved > baseMoved * 1.11, `Expected +14% speed perk (${perkMoved} vs ${baseMoved})`);

  // Dual backpack: picking up 2nd item fills secondaryItem, [Q] swaps slots
  const hammer = perkSim.items.find((i) => i.uid === 'item_hammer')!;
  perkSim.player.x = hammer.x;
  perkSim.player.feetY = hammer.y - 0.25;
  perkSim.player.y = perkSim.player.feetY + 1.65;
  perkSim.player.z = hammer.z + 0.8;
  perkSim.player.yaw = 0;

  stepSimulation(perkSim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.equal(perkSim.player.heldItem, 'hammer');
  assert.equal(perkSim.player.secondaryItem, 'decoy_vase');

  const swapEvs = stepSimulation(perkSim, { ...IDLE_INPUT, swapPressed: true }, 0.016);
  assert.ok(swapEvs.some((e) => e.type === 'swap'));
  assert.equal(perkSim.player.heldItem, 'decoy_vase');
  assert.equal(perkSim.player.secondaryItem, 'hammer');
});

test('Online co-op capture locks survivor inside Basement Prisoner Cage until teammate rescues or timer expires', () => {
  const sim = createSimulation('normal', 'playing', { onlineMode: true });
  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 1.0;
  sim.granny.x = 0;
  sim.granny.y = 0;
  sim.granny.z = 1.9;
  sim.granny.state = 'attack_windup';
  sim.granny.windupTimer = 0.01;

  // Catch plays jumpscare first
  stepSimulation(sim, IDLE_INPUT, 0.03);
  assert.ok(sim.jumpscareTimer > 0);

  // After jumpscare in onlineMode, survivor is locked inside Basement Prisoner Cage instead of advancing Day
  const jumpSteps = Math.ceil(JUMPSCARE_DURATION / 0.04) + 2;
  let cagedEventSeen = false;
  for (let i = 0; i < jumpSteps; i++) {
    const evs = stepSimulation(sim, IDLE_INPUT, 0.04);
    if (evs.some((e) => e.type === 'caged')) cagedEventSeen = true;
  }
  assert.equal(cagedEventSeen, true);
  assert.equal(sim.day, 1);
  assert.equal(sim.player.isCaged, true);
  assert.ok(sim.player.cagedTimer > CAGE_TIMER_SECONDS - 1);
  assert.ok(Math.hypot(sim.player.x - PRISON_CAGE_SPAWN.x, sim.player.z - PRISON_CAGE_SPAWN.z) < 0.5);

  // Cage gate blocks caged player from walking out
  const gateBlocked = resolveCircleAABB(
    -10.1,
    BASEMENT_Y,
    5.5,
    PLAYER_RADIUS,
    [PRISON_CAGE_GATE_COLLIDER],
  );
  assert.ok(gateBlocked.x <= PRISON_CAGE_GATE_COLLIDER.minX);

  // Rescue frees player to PRISON_CAGE_RESCUE_EXIT
  const rescued = rescueLocalPlayerFromCage(sim, 'خالد');
  assert.equal(rescued, true);
  assert.equal(sim.player.isCaged, false);
  assert.ok(sim.player.x > -9.5);

  // Teammate rescuing another caged survivor at prison_cage emits 'rescue' event
  sim.anyTeammateCaged = true;
  sim.player.x = -8.6;
  sim.player.feetY = BASEMENT_Y;
  sim.player.y = BASEMENT_Y + 1.65;
  sim.player.z = 5.5;
  sim.player.yaw = Math.PI / 2; // facing -X toward prison_cage
  const rescueEvs = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(rescueEvs.some((e) => e.type === 'rescue'));
});

test('Peaceful difficulty keeps Granny inert against proximity, noise, stun bow, and bear traps', () => {
  const sim = createSimulation('peaceful', 'playing');
  assert.equal(DIFFICULTY_CONFIGS.peaceful.labelAr, 'مسالم');

  const initialGrannyX = sim.granny.x;
  const initialGrannyZ = sim.granny.z;

  // Put player right beside Granny in open sight
  sim.player.x = initialGrannyX;
  sim.player.feetY = FLOOR_HEIGHT;
  sim.player.y = FLOOR_HEIGHT + 1.65;
  sim.player.z = initialGrannyZ + 1.1;
  sim.player.yaw = 0;

  for (let i = 0; i < 15; i++) {
    stepSimulation(sim, IDLE_INPUT, 0.04);
  }
  assert.equal(sim.granny.x, initialGrannyX);
  assert.equal(sim.granny.z, initialGrannyZ);
  assert.equal(sim.jumpscareTimer, 0);
  assert.equal(sim.traps.length, 0);

  // Loud noise does not alert Granny
  emitNoise(sim, initialGrannyX, FLOOR_HEIGHT, initialGrannyZ + 2.0, 30.0, 'ضجيج اختبار');
  assert.equal(sim.granny.state, 'patrol');

  // Shooting stun bow does not stun Granny in peaceful mode
  sim.player.heldItem = 'stun_bow';
  sim.player.pitch = 0;
  const bowEvents = stepSimulation(sim, { ...IDLE_INPUT, dropPressed: true }, 0.016);
  assert.ok(bowEvents.some((e) => e.type === 'bow_shot'));
  assert.equal(bowEvents.some((e) => e.type === 'granny_stun'), false);
  assert.notEqual(sim.granny.state, 'stunned');
});

test('Game modes: blackout config, turbo speed + shorter 12s stun, and one_day single-life & 22s cage rules', () => {
  const blackoutSim = createSimulation('normal', 'playing', { gameMode: 'blackout' });
  assert.equal(blackoutSim.gameMode, 'blackout');
  assert.equal(GAME_MODE_CONFIGS.blackout.labelAr, 'الظلام الدامس');

  // Turbo mode speeds up player movement (~1.28x) and shortens stun duration to TURBO_STUN_SECONDS (12s)
  const classicSim = createSimulation('normal', 'playing', { gameMode: 'classic' });
  const turboSim = createSimulation('normal', 'playing', { gameMode: 'turbo' });
  classicSim.player.x = 0;
  classicSim.player.z = 5.0;
  classicSim.player.yaw = 0;
  turboSim.player.x = 0;
  turboSim.player.z = 5.0;
  turboSim.player.yaw = 0;

  for (let i = 0; i < 10; i++) {
    stepSimulation(classicSim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
    stepSimulation(turboSim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
  }
  const classicDist = 5.0 - classicSim.player.z;
  const turboDist = 5.0 - turboSim.player.z;
  assert.ok(turboDist > classicDist * 1.24, `Expected ~1.28x turbo speed (${turboDist} vs ${classicDist})`);

  turboSim.player.x = 0;
  turboSim.player.feetY = 0;
  turboSim.player.y = 1.65;
  turboSim.player.z = 2.0;
  turboSim.player.yaw = Math.PI;
  turboSim.player.pitch = -0.05;
  turboSim.player.heldItem = 'stun_bow';
  turboSim.granny.x = 0;
  turboSim.granny.y = 0;
  turboSim.granny.z = 7.0;
  turboSim.granny.state = 'chase';
  stepSimulation(turboSim, { ...IDLE_INPUT, dropPressed: true }, 0.016);
  assert.equal(turboSim.granny.state, 'stunned');
  assert.ok(turboSim.granny.stunTimer <= TURBO_STUN_SECONDS && turboSim.granny.stunTimer > TURBO_STUN_SECONDS - 1);

  // One-day solo mode: maxDays = 1, catching player plays execution cutscene after jumpscare
  const oneDaySolo = createSimulation('normal', 'playing', { gameMode: 'one_day' });
  assert.equal(oneDaySolo.maxDays, 1);
  oneDaySolo.player.x = 0;
  oneDaySolo.player.feetY = 0;
  oneDaySolo.player.y = 1.65;
  oneDaySolo.player.z = 1.0;
  oneDaySolo.granny.x = 0;
  oneDaySolo.granny.y = 0;
  oneDaySolo.granny.z = 1.9;
  oneDaySolo.granny.state = 'attack_windup';
  oneDaySolo.granny.windupTimer = 0.01;
  stepSimulation(oneDaySolo, IDLE_INPUT, 0.03);
  assert.ok(oneDaySolo.jumpscareTimer > 0);
  const jumpSteps = Math.ceil(JUMPSCARE_DURATION / 0.04) + 2;
  for (let i = 0; i < jumpSteps; i++) {
    stepSimulation(oneDaySolo, IDLE_INPUT, 0.04);
  }
  assert.ok(oneDaySolo.day5CutsceneTimer > 0, 'One-day mode should proceed directly to final execution cutscene');

  // One-day online mode: prison cage countdown is ONE_DAY_CAGE_TIMER_SECONDS (22s)
  const oneDayOnline = createSimulation('normal', 'playing', { onlineMode: true, gameMode: 'one_day' });
  oneDayOnline.player.x = 0;
  oneDayOnline.player.feetY = 0;
  oneDayOnline.player.y = 1.65;
  oneDayOnline.player.z = 1.0;
  oneDayOnline.granny.x = 0;
  oneDayOnline.granny.y = 0;
  oneDayOnline.granny.z = 1.9;
  oneDayOnline.granny.state = 'attack_windup';
  oneDayOnline.granny.windupTimer = 0.01;
  stepSimulation(oneDayOnline, IDLE_INPUT, 0.03);
  for (let i = 0; i < jumpSteps; i++) {
    stepSimulation(oneDayOnline, IDLE_INPUT, 0.04);
  }
  assert.equal(oneDayOnline.player.isCaged, true);
  assert.ok(
    oneDayOnline.player.cagedTimer <= ONE_DAY_CAGE_TIMER_SECONDS &&
      oneDayOnline.player.cagedTimer > ONE_DAY_CAGE_TIMER_SECONDS - 1.5,
  );
});

test('Hard 3-stage secret Easter Egg (dark crouched portrait -> 3x attic bell -> under-stair cursed idol -> basement altar 60s stun)', () => {
  const sim = createSimulation('normal', 'playing');

  // Hidden cursed idol starts unrevealed
  const idolBefore = sim.items.find((i) => i.uid === 'item_cursed_idol')!;
  assert.equal(idolBefore.revealed, false);

  // Stage 1: Floor 1 Master Suite West wall portrait at (-11.2, FLOOR_HEIGHT + 1.35, 7.75)
  sim.player.x = -9.8;
  sim.player.feetY = FLOOR_HEIGHT;
  sim.player.y = FLOOR_HEIGHT + 1.65;
  sim.player.z = 7.75;
  sim.player.yaw = Math.PI / 2; // facing -X

  // With flashlight ON & standing, portrait gives riddle hint and does NOT unlock
  sim.player.flashlightOn = true;
  sim.player.isCrouching = false;
  stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.equal(sim.missions.easterPortrait, false);

  // Flashlight OFF + crouching unlocks Stage 1
  sim.player.flashlightOn = false;
  sim.player.isCrouching = true;
  const stage1Evs = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(stage1Evs.some((e) => e.type === 'mission_step' && e.missionId === 'easter_portrait'));
  assert.equal(sim.missions.easterPortrait, true);

  // Stage 2: Floor 1 Attic West wall bell at (-11.45, FLOOR_HEIGHT + 1.35, -7.5) rung 3 times
  sim.player.x = -9.8;
  sim.player.feetY = FLOOR_HEIGHT;
  sim.player.y = FLOOR_HEIGHT + 1.0;
  sim.player.z = -7.5;
  sim.player.yaw = Math.PI / 2; // facing -X
  for (let ring = 1; ring <= 3; ring++) {
    const bellEvs = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
    assert.ok(bellEvs.some((e) => e.type === 'easter_bell'));
    assert.equal(sim.missions.easterBellCount, ring);
  }
  assert.equal(idolBefore.revealed, true);

  // Pick up cursed_idol hidden under the Grand Staircase (0.0, 0.22, -7.6) while crouching
  sim.player.x = 0.0;
  sim.player.feetY = 0;
  sim.player.y = 1.0;
  sim.player.z = -6.8;
  sim.player.isCrouching = true;
  sim.player.yaw = 0; // facing -Z
  stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.equal(sim.player.heldItem, 'cursed_idol');

  // Stage 3: Place idol on Basement NW Lab Altar (-11.15, BASEMENT_Y + 0.9, -10.9)
  sim.player.x = -9.8;
  sim.player.feetY = BASEMENT_Y;
  sim.player.y = BASEMENT_Y + 1.0;
  sim.player.z = -10.9;
  sim.player.yaw = Math.PI / 2; // facing -X
  const stage3Evs = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(stage3Evs.some((e) => e.type === 'mission_step' && e.missionId === 'easter_altar'));
  assert.equal(sim.missions.easterCompleted, true);
  assert.equal(sim.player.heldItem, null);
  assert.equal(sim.granny.state, 'stunned');
  assert.ok(sim.granny.stunTimer >= 59.5);
});


