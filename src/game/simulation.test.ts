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
  resolveCircleAABB,
  stepSimulation,
  type SimInput,
} from './simulation';
import {
  BASEMENT_Y,
  DIFFICULTY_CONFIGS,
  FLOOR_HEIGHT,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  STATIC_COLLIDERS,
} from './houseLayout';

const IDLE_INPUT: SimInput = {
  moveForward: 0,
  moveRight: 0,
  yawDelta: 0,
  pitchDelta: 0,
  toggleCrouchPressed: false,
  interactPressed: false,
  dropPressed: false,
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

test('navmesh pathfinding connects granny spawn across all 3 floors including Basement', () => {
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
});

test('Granny never snaps to stair-interior nodes from sideways floor positions (stair edge fix)', () => {
  // Position adjacent to the staircase outside the west/east stair railings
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
  sim.player.yaw = 0; // facing -Z up stairs

  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
  }

  assert.ok(sim.player.z < -9.4, `Expected player to reach top landing, got z=${sim.player.z}`);
  assert.equal(Math.abs(sim.player.feetY - FLOOR_HEIGHT) < 0.05, true);

  // Now walk down the basement stairs (+X)
  sim.player.x = 4.6;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 6.0;
  sim.player.yaw = -Math.PI / 2; // facing +X down basement stairs

  for (let i = 0; i < 65; i++) {
    stepSimulation(sim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
  }
  assert.ok(sim.player.x > 10.2, `Expected player at basement landing, got x=${sim.player.x}`);
  assert.equal(Math.abs(sim.player.feetY - BASEMENT_Y) < 0.05, true);
});

test('bear traps start empty and Granny dynamically places one at her last chase position then retreats', () => {
  const sim = createSimulation('nightmare', 'playing');
  assert.equal(sim.traps.length, 0);
  assert.equal(DIFFICULTY_CONFIGS.nightmare.labelAr, 'كابوس');

  // Simulate Granny chasing player at (0, 0, 2.5) then losing sight & chase timer expiring
  sim.granny.x = 0;
  sim.granny.y = 0;
  sim.granny.z = -1.5;
  sim.granny.yaw = Math.PI; // Facing +Z toward player
  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 4.5;

  stepSimulation(sim, IDLE_INPUT, 0.04);
  assert.equal(sim.granny.state, 'chase');
  assert.equal(sim.granny.hasChaseTrail, true);

  // Hide player behind living room wall/closet out of sight and advance chase timeout
  sim.player.isHidden = true;
  sim.player.hiddenSpotId = 'hide_closet_living';
  sim.granny.sawPlayerHide = false;
  sim.granny.stateTimer = 0.02;

  const evs = stepSimulation(sim, IDLE_INPUT, 0.04);
  assert.ok(evs.some((e) => e.type === 'trap_place'));
  assert.equal(sim.traps.length, 1);
  assert.equal(sim.granny.state, 'patrol');
  // Bear trap placed near last chased coords (0, 0, 4.5)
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

  // 1. Steam Valve -> Boiler Unit -> reveals Chemical Acid
  const acidBefore = sim.items.find((i) => i.uid === 'item_chemical_acid')!;
  assert.equal(acidBefore.revealed, false);
  sim.player.x = 8.9;
  sim.player.feetY = BASEMENT_Y;
  sim.player.y = BASEMENT_Y + 1.65;
  sim.player.z = -6.9;
  sim.player.yaw = -Math.PI / 2; // Facing +X toward boiler_unit (10.2, -6.9)
  sim.player.heldItem = 'steam_valve';

  const bEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(bEvents.some((e) => e.type === 'mission_step'));
  assert.equal(sim.missions.boilerFixed, true);
  assert.equal(acidBefore.revealed, true);

  // 2. Chemical Acid -> Rusted Chest -> reveals Clock Cog
  const cogBefore = sim.items.find((i) => i.uid === 'item_clock_cog')!;
  assert.equal(cogBefore.revealed, false);
  sim.player.x = -8.6;
  sim.player.feetY = BASEMENT_Y;
  sim.player.y = BASEMENT_Y + 1.65;
  sim.player.z = 9.2;
  sim.player.yaw = Math.PI / 2; // Facing -X toward rusted_chest (-10.0, 9.2)
  sim.player.heldItem = 'chemical_acid';

  const cEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(cEvents.some((e) => e.type === 'mission_step'));
  assert.equal(sim.missions.chestMelted, true);
  assert.equal(cogBefore.revealed, true);

  // 3. Easter Egg Lore Paper in Basement Torture Room
  sim.player.x = -7.2;
  sim.player.feetY = BASEMENT_Y;
  sim.player.y = BASEMENT_Y + 1.65;
  sim.player.z = 6.6;
  sim.player.yaw = 0; // Facing -Z toward lore_note (-7.2, 5.2)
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

  // Catch triggers Jumpscare timer first
  const eventsDay4 = stepSimulation(sim, IDLE_INPUT, 0.03);
  assert.ok(eventsDay4.some((e) => e.type === 'jumpscare'));
  assert.ok(sim.jumpscareTimer > 0);
  assert.equal(sim.day, 4);

  // Advance through Jumpscare duration -> transitions to Day 5
  const jumpSteps = Math.ceil(JUMPSCARE_DURATION / 0.04) + 2;
  for (let i = 0; i < jumpSteps; i++) {
    stepSimulation(sim, IDLE_INPUT, 0.04);
  }
  assert.equal(sim.jumpscareTimer, 0);
  assert.equal(sim.day, 5);
  assert.ok(sim.dayTransitionTimer > 0);

  // Advance through Day 5 transition
  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, IDLE_INPUT, 0.05);
  }
  assert.equal(sim.dayTransitionTimer, 0);

  // Catch on Day 5 -> Jumpscare -> Basement Execution Cutscene -> caught_final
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
