import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSimulation,
  emitNoise,
  findInteractTarget,
  findPathBetweenPoints,
  hasLineOfSight,
  resolveCircleAABB,
  stepSimulation,
  type SimInput,
} from './simulation';
import {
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

test('floor slab blocks cross-floor line of sight away from stairwell', () => {
  const sim = createSimulation('normal', 'playing');
  const blocked = hasLineOfSight(
    -7.0,
    1.5,
    5.0,
    -7.0,
    FLOOR_HEIGHT + 1.5,
    5.0,
    sim.doors,
  );
  assert.equal(blocked, false);
});

test('navmesh pathfinding connects granny spawn across both floors to all item locations', () => {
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

test('walking up the grand staircase elevates player smoothly from Floor 0 to Floor 1', () => {
  const sim = createSimulation('normal', 'playing');
  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = -3.8;
  sim.player.yaw = 0; // facing -Z (north up stairs)

  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, { ...IDLE_INPUT, moveForward: 1 }, 0.04);
  }

  assert.ok(sim.player.z < -9.4, `Expected player to reach top landing, got z=${sim.player.z}`);
  assert.equal(Math.abs(sim.player.feetY - FLOOR_HEIGHT) < 0.05, true);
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

test('hiding protects player from granny sight when granny did not see player enter', () => {
  const sim = createSimulation('normal', 'playing');
  sim.player.x = -9.5;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 2.95;
  sim.player.yaw = Math.PI / 2;
  const target = findInteractTarget(sim);
  assert.equal(target?.kind, 'hide_enter');

  stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.equal(sim.player.isHidden, true);

  sim.granny.x = -8.0;
  sim.granny.y = 0;
  sim.granny.z = 2.95;
  sim.granny.yaw = Math.PI / 2;
  sim.granny.state = 'patrol';
  stepSimulation(sim, IDLE_INPUT, 0.016);
  assert.equal(sim.granny.state, 'patrol');
});

test('legendary missions unlock hidden escape tools across both floors', () => {
  const sim = createSimulation('normal', 'playing');

  // 1. Fuse -> Breaker Box (Floor 1 Attic) -> reveals Master Key in Electronic Safe
  const masterBefore = sim.items.find((i) => i.uid === 'item_master_key')!;
  assert.equal(masterBefore.revealed, false);

  sim.player.x = -9.9;
  sim.player.feetY = FLOOR_HEIGHT;
  sim.player.y = FLOOR_HEIGHT + 1.65;
  sim.player.z = -3.7;
  sim.player.yaw = Math.PI / 2; // Facing -X toward breaker_box (-11.2, -3.7)
  sim.player.heldItem = 'fuse';

  const fuseEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(fuseEvents.some((e) => e.type === 'mission_step'));
  assert.equal(sim.missions.fuseInstalled, true);
  assert.equal(sim.missions.safeOpened, true);
  assert.equal(masterBefore.revealed, true);

  // 2. Crowbar -> Nailed Crate (Floor 1 Library) -> reveals Wire Cutters
  const wireBefore = sim.items.find((i) => i.uid === 'item_wire_cutters')!;
  assert.equal(wireBefore.revealed, false);

  sim.player.x = 7.5;
  sim.player.feetY = FLOOR_HEIGHT;
  sim.player.y = FLOOR_HEIGHT + 1.65;
  sim.player.z = -3.05;
  sim.player.yaw = -Math.PI / 2; // Facing +X toward crate (8.95, -3.05)
  sim.player.heldItem = 'crowbar';

  const crateEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(crateEvents.some((e) => e.type === 'mission_step'));
  assert.equal(sim.missions.crateOpened, true);
  assert.equal(wireBefore.revealed, true);

  // 3. Clock Cog -> Grandfather Clock (Floor 0 North Hall) -> reveals Padlock Key
  const padlockBefore = sim.items.find((i) => i.uid === 'item_padlock_key')!;
  assert.equal(padlockBefore.revealed, false);

  sim.player.x = -2.85;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = -9.6;
  sim.player.yaw = 0; // Facing -Z toward clock (-2.85, -11.0)
  sim.player.heldItem = 'clock_cog';

  const clockEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(clockEvents.some((e) => e.type === 'mission_step'));
  assert.equal(sim.missions.clockFixed, true);
  assert.equal(padlockBefore.revealed, true);
});

test('stun bow tranquilizes Granny for 22 seconds when shot in open sight', () => {
  const sim = createSimulation('normal', 'playing');
  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 2.0;
  sim.player.yaw = Math.PI; // Facing +Z toward Granny at z=7.0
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

  // Stepping forward while stunned keeps Granny immobilized in place
  const prevZ = sim.granny.z;
  stepSimulation(sim, IDLE_INPUT, 0.05);
  assert.equal(sim.granny.z, prevZ);
});

test('unlocking all 4 front-door locks and interacting triggers escaped victory', () => {
  const sim = createSimulation('normal', 'playing');
  sim.player.x = 0;
  sim.player.feetY = 0;
  sim.player.y = 1.65;
  sim.player.z = 10.4;
  sim.player.yaw = Math.PI;

  const toolOrder: Array<'hammer' | 'wire_cutters' | 'padlock_key' | 'master_key'> = [
    'hammer',
    'wire_cutters',
    'padlock_key',
    'master_key',
  ];

  for (const tool of toolOrder) {
    sim.player.heldItem = tool;
    const events = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
    assert.ok(events.some((e) => e.type === 'unlock'));
  }

  assert.equal(sim.locks.plank, false);
  assert.equal(sim.locks.wire, false);
  assert.equal(sim.locks.padlock, false);
  assert.equal(sim.locks.master, false);

  const winEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(winEvents.some((e) => e.type === 'escape'));
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'escaped');
});

test('getting caught advances days 1 -> 5 and triggers final gameover on day 5', () => {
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
  assert.equal(sim.day, 5);
  assert.equal(sim.gameState, 'playing');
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
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'caught_final');
});
