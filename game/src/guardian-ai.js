// Shadow guardians: patrollers walk beats, hunters chase, gatekeepers guard the exit.
import { findCellPath } from './maze-generator.js';

export const GUARDIAN_TYPES = {
  patroller: { name: 'Patroller', speed: 1.55, sight: 3.2, color: '#b388ff' },
  hunter: { name: 'Hunter', speed: 2.05, sight: 6.5, color: '#ff5468' },
  gatekeeper: { name: 'Gatekeeper', speed: 1.85, sight: 5.5, color: '#2fd4c4' },
};

export function createGuardians(stage, spawns, exit, rng) {
  const kinds = [];
  for (let i = 0; i < stage.patrollers; i++) kinds.push('patroller');
  for (let i = 0; i < stage.hunters; i++) kinds.push('hunter');
  for (let i = 0; i < stage.gatekeepers; i++) kinds.push('gatekeeper');
  return kinds.map((kind, i) => {
    const spawn = kind === 'gatekeeper'
      ? nearestFreeCellNear(exit, spawns, i)
      : (spawns[i % Math.max(1, spawns.length)] || exit);
    return {
      kind,
      x: spawn.x,
      y: spawn.y,
      homeX: spawn.x,
      homeY: spawn.y,
      path: [],
      repathSeconds: rng.nextFloat() * 0.5,
      frozenSeconds: 0,
      distractedSeconds: 0,
      phase: rng.nextFloat() * Math.PI * 2,
      facing: 1,
      alert: 0,
    };
  });
}

function nearestFreeCellNear(exit, spawns, offset) {
  if (!spawns.length) return exit;
  const sorted = spawns.slice().sort((a, b) =>
    (Math.abs(a.x - exit.x) + Math.abs(a.y - exit.y)) - (Math.abs(b.x - exit.x) + Math.abs(b.y - exit.y)));
  return sorted[Math.min(offset, sorted.length - 1)];
}

function randomReachableCell(run, fromX, fromY, minDist, maxDist) {
  for (let tries = 0; tries < 24; tries++) {
    const x = run.rng.nextInt(0, run.maze.width);
    const y = run.rng.nextInt(0, run.maze.height);
    const dist = Math.abs(x - fromX) + Math.abs(y - fromY);
    if (dist < minDist || dist > maxDist) continue;
    const path = findCellPath(run.maze, fromX, fromY, x, y);
    if (path && path.length > 2) return path;
  }
  return null;
}

function guardianGoalPath(run, guardian) {
  const gx = Math.round(guardian.x);
  const gy = Math.round(guardian.y);
  const playerDist = Math.hypot(run.player.x - guardian.x, run.player.y - guardian.y);
  const spec = GUARDIAN_TYPES[guardian.kind];

  if (guardian.distractedSeconds > 0) {
    // Flee toward a far corner of the kelir, away from the dalang.
    const awayX = guardian.x < run.player.x ? 0 : run.maze.width - 1;
    const awayY = guardian.y < run.player.y ? 0 : run.maze.height - 1;
    return findCellPath(run.maze, gx, gy, awayX, awayY, true)
      || randomReachableCell(run, gx, gy, 6, 18);
  }
  if (guardian.kind === 'hunter' && playerDist <= spec.sight) {
    guardian.alert = 1;
    return findCellPath(run.maze, gx, gy, run.player.cellX, run.player.cellY);
  }
  if (guardian.kind === 'gatekeeper') {
    const playerNearExit = Math.hypot(run.player.x - run.exit.x, run.player.y - run.exit.y) <= 5;
    if (playerNearExit && playerDist <= spec.sight + 2) {
      guardian.alert = 1;
      return findCellPath(run.maze, gx, gy, run.player.cellX, run.player.cellY);
    }
    const orbit = [
      { x: run.exit.x, y: run.exit.y },
      { x: guardian.homeX, y: guardian.homeY },
    ];
    const target = orbit[Math.floor(run.time / 6 + guardian.phase) % 2];
    return findCellPath(run.maze, gx, gy, target.x, target.y, true)
      || randomReachableCell(run, gx, gy, 2, 6);
  }
  if (guardian.kind === 'patroller' && playerDist <= spec.sight) {
    guardian.alert = Math.min(1, guardian.alert + 0.5);
    return findCellPath(run.maze, gx, gy, run.player.cellX, run.player.cellY);
  }
  guardian.alert = Math.max(0, guardian.alert - 0.4);
  return randomReachableCell(run, gx, gy, 4, 12);
}

// Advance every guardian; returns true when one catches the dalang this frame.
export function updateGuardians(run, dt) {
  let caught = false;
  for (const guardian of run.guardians) {
    guardian.phase += dt * 3;
    if (guardian.frozenSeconds > 0) {
      guardian.frozenSeconds -= dt;
      continue;
    }
    if (guardian.distractedSeconds > 0) guardian.distractedSeconds -= dt;
    guardian.repathSeconds -= dt;
    if (!guardian.path.length || guardian.repathSeconds <= 0) {
      const path = guardianGoalPath(run, guardian);
      if (path && path.length > 1) guardian.path = path.slice(1);
      guardian.repathSeconds = guardian.kind === 'hunter' ? 0.45 : 1.1;
    }
    const spec = GUARDIAN_TYPES[guardian.kind];
    const speed = spec.speed * (guardian.distractedSeconds > 0 ? 1.25 : 1) * (1 + run.stageIndex * 0.012);
    let remaining = speed * dt;
    while (remaining > 0 && guardian.path.length) {
      const target = guardian.path[0];
      const dx = target.x - guardian.x;
      const dy = target.y - guardian.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.02) {
        guardian.path.shift();
        continue;
      }
      const step = Math.min(remaining, dist);
      guardian.x += (dx / dist) * step;
      guardian.y += (dy / dist) * step;
      if (Math.abs(dx) > 0.05) guardian.facing = dx > 0 ? 1 : -1;
      remaining -= step;
      if (step >= dist - 0.001) guardian.path.shift();
    }
    const playerDist = Math.hypot(run.player.x - guardian.x, run.player.y - guardian.y);
    if (playerDist < 0.52 && run.player.invulnerableSeconds <= 0 && !run.finished) caught = true;
  }
  return caught;
}
