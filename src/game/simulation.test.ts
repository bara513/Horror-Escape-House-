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
    PLAYER_SPAWN.z,
    PLAYER_RADIUS,
    STATIC_COLLIDERS,
  );
  assert.equal(Math.abs(resolved.x - PLAYER_SPAWN.x) < 1e-5, true);
  assert.equal(Math.abs(resolved.z - PLAYER_SPAWN.z) < 1e-5, true);

  // Check clear sightline 3m ahead of spawn (+X direction)
  const clear = hasLineOfSight(
    PLAYER_SPAWN.x,
    PLAYER_SPAWN.z,
    PLAYER_SPAWN.x + 3.0,
    PLAYER_SPAWN.z,
    sim.doors,
  );
  assert.equal(clear, true);
});

test('navmesh pathfinding connects granny spawn to all item locations', () => {
  const sim = createSimulation('normal', 'playing');
  for (const item of sim.items) {
    const path = findPathBetweenPoints(sim.granny.x, sim.granny.z, item.x, item.z);
    assert.ok(path.length >= 1, `Path to ${item.uid} should exist`);
    const last = path[path.length - 1];
    assert.equal(last.x, item.x);
    assert.equal(last.z, item.z);
  }
});

test('noise alerts granny to investigate when within hearing radius', () => {
  const sim = createSimulation('normal', 'playing');
  sim.granny.x = 0;
  sim.granny.z = 0;
  sim.granny.state = 'patrol';

  emitNoise(sim, 3.0, 2.0, 15.0, 'سقوط مزهرية');
  assert.equal(sim.granny.state, 'investigate');
  assert.equal(sim.granny.targetX, 3.0);
  assert.equal(sim.granny.targetZ, 2.0);
});

test('hiding protects player from granny sight when granny did not see player enter', () => {
  const sim = createSimulation('normal', 'playing');
  // Put player near living room closet facing it (-X)
  sim.player.x = -9.5;
  sim.player.z = 2.95;
  sim.player.yaw = Math.PI / 2; // +X? Wait: -sin(PI/2)=-1 (-X) -> facing West toward closet!
  const target = findInteractTarget(sim);
  assert.equal(target?.kind, 'hide_enter');

  // Press interact to hide
  stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.equal(sim.player.isHidden, true);

  // Place granny right outside closet looking at it
  sim.granny.x = -8.0;
  sim.granny.z = 2.95;
  sim.granny.yaw = Math.PI / 2;
  sim.granny.state = 'patrol';
  stepSimulation(sim, IDLE_INPUT, 0.016);
  assert.equal(sim.granny.state, 'patrol');
});

test('unlocking all 4 front-door locks and interacting triggers escaped victory', () => {
  const sim = createSimulation('normal', 'playing');
  // Position player in front of Front Exit Door (0, 11.9) facing South (+Z -> yaw = Math.PI)
  sim.player.x = 0;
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

  // Final interact opens door and wins!
  const winEvents = stepSimulation(sim, { ...IDLE_INPUT, interactPressed: true }, 0.016);
  assert.ok(winEvents.some((e) => e.type === 'escape'));
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'escaped');
});

test('getting caught advances days 1 -> 5 and triggers final gameover on day 5', () => {
  const sim = createSimulation('normal', 'playing');
  sim.day = 4;
  sim.player.x = 0;
  sim.player.z = 1.0;
  sim.granny.x = 0;
  sim.granny.z = 1.9;
  sim.granny.state = 'attack_windup';
  sim.granny.windupTimer = 0.01;

  const eventsDay4 = stepSimulation(sim, IDLE_INPUT, 0.03);
  assert.ok(eventsDay4.some((e) => e.type === 'jumpscare'));
  assert.equal(sim.day, 5);
  assert.equal(sim.gameState, 'playing');
  assert.ok(sim.dayTransitionTimer > 0);

  // Finish transition naturally
  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, IDLE_INPUT, 0.05);
  }
  assert.equal(sim.dayTransitionTimer, 0);

  // Catch again on Day 5 -> Game Over
  sim.player.x = 0;
  sim.player.z = 1.0;
  sim.granny.x = 0;
  sim.granny.z = 1.9;
  sim.granny.state = 'attack_windup';
  sim.granny.windupTimer = 0.01;
  stepSimulation(sim, IDLE_INPUT, 0.03);
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'caught_final');
});
