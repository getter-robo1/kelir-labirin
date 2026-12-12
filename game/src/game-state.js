// Run simulation: smooth dalang movement, oil timer, pickups, traps, portals, scoring.
import { STAGE_CATALOG, stageSeedFor } from './stage-catalog.js';
import {
  generateKelirMaze, findCellPath, cellIndex, DIRECTIONS,
} from './maze-generator.js';
import { createGuardians, updateGuardians } from './guardian-ai.js';
import { startingCharges } from './pusaka-tools.js';

export const PLAYER_RADIUS = 0.3;
export const PLAYER_SPEED = 3.1;

export function createRun(stageIndex, seedSalt = 0, seedOverride = null) {
  const stage = STAGE_CATALOG[stageIndex];
  const seed = seedOverride || stageSeedFor(stageIndex, seedSalt);
  const built = generateKelirMaze(stage, seed);
  const run = {
    stageIndex,
    stage,
    seed,
    seedSalt,
    maze: built.maze,
    start: built.start,
    exit: built.exit,
    solution: built.solution,
    keys: built.keys,
    lanterns: built.lanterns,
    oilPickups: built.oilPickups,
    chargePickups: built.chargePickups,
    traps: built.traps,
    portals: built.portals,
    checkpoint: { ...built.checkpoint, reached: false },
    respawn: { ...built.start },
    rng: built.rng,
    player: {
      x: built.start.x, y: built.start.y,
      cellX: built.start.x, cellY: built.start.y,
      facing: 1, moving: false, path: [], pathGoal: null, stuckSeconds: 0,
      invulnerableSeconds: 0,
      walkPhase: 0,
    },
    guardians: createGuardians(stage, built.guardianSpawns, built.exit, built.rng),
    explored: new Set(),
    charges: startingCharges(stageIndex),
    effects: { compassSeconds: 0, flareSeconds: 0, kerisPulseSeconds: 0, gamelanSeconds: 0 },
    compassPath: [],
    threadMark: null,
    threadTrail: [],
    time: 0,
    steps: 0,
    score: 0,
    oil: 100,
    oilMax: 100,
    combo: 0,
    bestCombo: 0,
    comboSeconds: 0,
    deaths: 0,
    keysGot: 0,
    lanternsGot: 0,
    message: 'Find every golden key, then reach the EXIT gate.',
    messageSeconds: 6,
    flashSeconds: 0,
    shakeSeconds: 0,
    finished: false,
    result: null,
    events: [],
    lockedNoticeSeconds: 0,
  };
  revealAroundPlayer(run);
  return run;
}

export function lightRadiusCells(run) {
  const base = 3.4;
  return run.effects.flareSeconds > 0 ? base * 1.85 : base;
}

export function revealAroundPlayer(run) {
  const radius = lightRadiusCells(run);
  const px = run.player.x;
  const py = run.player.y;
  const minX = Math.max(0, Math.floor(px - radius - 1));
  const maxX = Math.min(run.maze.width - 1, Math.ceil(px + radius + 1));
  const minY = Math.max(0, Math.floor(py - radius - 1));
  const maxY = Math.min(run.maze.height - 1, Math.ceil(py + radius + 1));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (Math.hypot(x - px, y - py) <= radius + 0.4) run.explored.add(cellIndex(run.maze, x, y));
    }
  }
}

export function exploredPercent(run) {
  return Math.round((run.explored.size / (run.maze.width * run.maze.height)) * 100);
}

// Rotating gate swing cycle: the leaf holds open, swings shut across the
// passage (rerouting the player), holds shut, then swings open again.
// Returns how open the leaf is, which way it is moving, and the countdown
// in seconds until the next swing change, so the HUD label can warn the
// player before a rotating gate seals their route.
export function rotatingGateSwingState(gate, timeSeconds) {
  const phase = (((timeSeconds + gate.offset) % gate.period) + gate.period) % gate.period / gate.period;
  if (phase < 0.42) {
    return { phase, openAmount: 1, swingLabel: 'OPEN', secondsUntilNextSwing: (0.42 - phase) * gate.period };
  }
  if (phase < 0.55) {
    return {
      phase,
      openAmount: 1 - (phase - 0.42) / 0.13,
      swingLabel: 'CLOSING',
      secondsUntilNextSwing: (0.55 - phase) * gate.period,
    };
  }
  if (phase < 0.86) {
    return { phase, openAmount: 0, swingLabel: 'SHUT', secondsUntilNextSwing: (0.86 - phase) * gate.period };
  }
  return {
    phase,
    openAmount: (phase - 0.86) / 0.14,
    swingLabel: 'OPENING',
    secondsUntilNextSwing: (1 - phase) * gate.period,
  };
}

// Advance every rotating gate leaf on its swing cycle. A leaf never crushes
// the dalang: while he stands in the gate cells it stays at least part open.
export function updateRotatingGateSwingCycle(run) {
  for (const gate of run.maze.gates) {
    const swing = rotatingGateSwingState(gate, run.time);
    const occupied = (Math.round(run.player.x) === gate.ax && Math.round(run.player.y) === gate.ay)
      || (Math.round(run.player.x) === gate.bx && Math.round(run.player.y) === gate.by);
    gate.openAmount = occupied ? Math.max(gate.openAmount, 0.7) : swing.openAmount;
  }
}

function wallSegmentsNear(run, x, y) {
  const segments = [];
  const cx = Math.round(x);
  const cy = Math.round(y);
  for (let gy = cy - 1; gy <= cy + 1; gy++) {
    for (let gx = cx - 1; gx <= cx + 1; gx++) {
      if (gx < 0 || gy < 0 || gx >= run.maze.width || gy >= run.maze.height) continue;
      const walls = run.maze.walls[cellIndex(run.maze, gx, gy)];
      if (walls & 1) segments.push([gx - 0.5, gy - 0.5, gx + 0.5, gy - 0.5]);
      if (walls & 4) segments.push([gx - 0.5, gy + 0.5, gx + 0.5, gy + 0.5]);
      if (walls & 8) segments.push([gx - 0.5, gy - 0.5, gx - 0.5, gy + 0.5]);
      if (walls & 2) segments.push([gx + 0.5, gy - 0.5, gx + 0.5, gy + 0.5]);
    }
  }
  // Closed rotating gates block like walls.
  for (const gate of run.maze.gates) {
    if (gate.openAmount >= 0.62) continue;
    if (Math.abs(gate.ax - x) > 2 && Math.abs(gate.bx - x) > 2) continue;
    if (Math.abs(gate.ay - y) > 2 && Math.abs(gate.by - y) > 2) continue;
    if (gate.ax === gate.bx) segments.push([gate.ax - 0.5, gate.ay + 0.5, gate.ax + 0.5, gate.ay + 0.5]);
    else segments.push([gate.ax + 0.5, gate.ay - 0.5, gate.ax + 0.5, gate.ay + 0.5]);
  }
  return segments;
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSq = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / lengthSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function collidesWithWalls(run, x, y) {
  if (x < -0.5 + PLAYER_RADIUS || y < -0.5 + PLAYER_RADIUS) return true;
  if (x > run.maze.width - 0.5 - PLAYER_RADIUS || y > run.maze.height - 0.5 - PLAYER_RADIUS) return true;
  for (const seg of wallSegmentsNear(run, x, y)) {
    if (distanceToSegment(x, y, seg[0], seg[1], seg[2], seg[3]) < PLAYER_RADIUS) return true;
  }
  return false;
}

function movePlayer(run, dx, dy) {
  const player = run.player;
  if (dx !== 0 && !collidesWithWalls(run, player.x + dx, player.y)) player.x += dx;
  if (dy !== 0 && !collidesWithWalls(run, player.x, player.y + dy)) player.y += dy;
}

export function orderWalkToCell(run, cellX, cellY) {
  const path = findCellPath(run.maze, run.player.cellX, run.player.cellY, cellX, cellY);
  if (!path || path.length < 2) return false;
  run.player.path = path.slice(1);
  run.player.pathGoal = { x: cellX, y: cellY };
  run.player.stuckSeconds = 0;
  return true;
}

function setMessage(run, text, seconds = 3.5) {
  run.message = text;
  run.messageSeconds = seconds;
}

export function sayMessage(run, text, seconds = 3.5) {
  setMessage(run, text, seconds);
}

function respawnDalang(run, reason) {
  run.deaths++;
  run.player.x = run.respawn.x;
  run.player.y = run.respawn.y;
  run.player.path = [];
  run.player.invulnerableSeconds = 2;
  run.combo = 0;
  run.flashSeconds = 0.45;
  run.shakeSeconds = 0.35;
  if (reason === 'caught') {
    run.oil = Math.max(12, run.oil - 10);
    run.score = Math.max(0, run.score - 150);
    setMessage(run, 'A shadow guardian caught you! -10 oil, back to the checkpoint.');
    run.events.push({ type: 'caught' });
  } else {
    run.oil = 42;
    run.score = Math.max(0, run.score - 200);
    setMessage(run, 'The lamp died. You relight it at the checkpoint with 42 oil.');
    run.events.push({ type: 'caught' });
  }
}

function finishRun(run) {
  run.finished = true;
  const timeBonus = Math.max(0, Math.round((run.stage.parSeconds * 1.6 - run.time) * 4));
  const oilBonus = Math.round(run.oil * 8);
  const lanternBonus = run.lanternsGot * 40;
  const total = run.score + timeBonus + oilBonus + lanternBonus;
  let stars = 1;
  if (run.time <= run.stage.parSeconds && run.deaths <= 1) stars = 2;
  if (run.time <= run.stage.parSeconds * 0.78 && run.lanternsGot >= Math.ceil(run.stage.lanterns * 0.6) && run.deaths === 0) stars = 3;
  const grade = stars === 3 ? 'S' : stars === 2 ? 'A' : run.deaths <= 2 ? 'B' : 'C';
  run.result = { stars, grade, timeBonus, oilBonus, lanternBonus, total };
  run.score = total;
  run.events.push({ type: 'victory' });
}

function collectAtPlayerCell(run) {
  const { cellX, cellY } = run.player;
  for (const key of run.keys) {
    if (!key.taken && key.x === cellX && key.y === cellY) {
      key.taken = true;
      run.keysGot++;
      run.score += 250;
      run.events.push({ type: 'key' });
      setMessage(run, run.keysGot >= run.stage.keys
        ? 'All keys found. The EXIT gate is open!'
        : `Golden key ${run.keysGot}/${run.stage.keys}. ${run.stage.keys - run.keysGot} still hidden.`);
    }
  }
  for (const lantern of run.lanterns) {
    if (!lantern.taken && lantern.x === cellX && lantern.y === cellY) {
      lantern.taken = true;
      run.lanternsGot++;
      run.combo++;
      run.bestCombo = Math.max(run.bestCombo, run.combo);
      run.comboSeconds = 6;
      const gained = 100 * Math.min(run.combo, 5);
      run.score += gained;
      run.oil = Math.min(run.oilMax, run.oil + 3);
      run.events.push({ type: 'lantern' });
      setMessage(run, `Lantern lit +${gained} (combo x${Math.min(run.combo, 5)}).`, 2.2);
    }
  }
  for (const oil of run.oilPickups) {
    if (!oil.taken && oil.x === cellX && oil.y === cellY) {
      oil.taken = true;
      run.oil = Math.min(run.oilMax, run.oil + 26);
      run.events.push({ type: 'oil' });
      setMessage(run, 'Lamp oil +26. The flame stands taller.', 2.2);
    }
  }
  for (const charge of run.chargePickups) {
    if (!charge.taken && charge.x === cellX && charge.y === cellY) {
      charge.taken = true;
      run.charges[charge.tool] = Math.min(5, run.charges[charge.tool] + 1);
      run.events.push({ type: 'charge' });
      setMessage(run, 'A pusaka charge glows back to life.', 2.2);
    }
  }
  for (const trap of run.traps) {
    if (trap.x === cellX && trap.y === cellY && trap.rearmSeconds <= 0) {
      trap.rearmSeconds = 5;
      run.oil = Math.max(1, run.oil - 7);
      run.combo = 0;
      run.flashSeconds = 0.3;
      run.shakeSeconds = 0.25;
      run.events.push({ type: 'trap' });
      setMessage(run, 'Thorn trap! Wrong turns cost lamp oil (-7).');
    }
  }
  for (const portal of run.portals) {
    if (portal.x === cellX && portal.y === cellY && portal.cooldown <= 0) {
      const other = run.portals[portal.pair];
      portal.cooldown = 2;
      other.cooldown = 2;
      run.player.x = other.x;
      run.player.y = other.y;
      run.player.path = [];
      run.events.push({ type: 'portal' });
      setMessage(run, 'The shadow portal folds the kelir in two.', 2.4);
      break;
    }
  }
  if (!run.checkpoint.reached && run.checkpoint.x === cellX && run.checkpoint.y === cellY) {
    run.checkpoint.reached = true;
    run.respawn = { x: cellX, y: cellY };
    run.score += 100;
    run.events.push({ type: 'checkpoint' });
    setMessage(run, 'Checkpoint brazier lit. You will respawn here.');
  }
  if (cellX === run.exit.x && cellY === run.exit.y) {
    if (run.keysGot >= run.stage.keys) {
      finishRun(run);
    } else if (run.lockedNoticeSeconds <= 0) {
      run.lockedNoticeSeconds = 3;
      run.events.push({ type: 'locked' });
      setMessage(run, `EXIT gate is chained. Keys ${run.keysGot}/${run.stage.keys} — keep searching.`);
    }
  }
}

// Advance the whole run one frame. input: {x, y} desired direction, already normalized-ish.
export function updateRun(run, dt, input) {
  if (run.finished) return;
  run.time += dt;
  run.oil -= (100 / run.stage.oilSeconds) * dt;
  if (run.messageSeconds > 0) run.messageSeconds -= dt;
  if (run.flashSeconds > 0) run.flashSeconds -= dt;
  if (run.shakeSeconds > 0) run.shakeSeconds -= dt;
  if (run.lockedNoticeSeconds > 0) run.lockedNoticeSeconds -= dt;
  if (run.player.invulnerableSeconds > 0) run.player.invulnerableSeconds -= dt;
  for (const key of ['compassSeconds', 'flareSeconds', 'kerisPulseSeconds', 'gamelanSeconds']) {
    if (run.effects[key] > 0) run.effects[key] -= dt;
  }
  if (run.comboSeconds > 0) {
    run.comboSeconds -= dt;
    if (run.comboSeconds <= 0) run.combo = 0;
  }
  for (const trap of run.traps) if (trap.rearmSeconds > 0) trap.rearmSeconds -= dt;
  for (const portal of run.portals) if (portal.cooldown > 0) portal.cooldown -= dt;

  // Rotating gates swing open and shut on their own slow cycle.
  updateRotatingGateSwingCycle(run);

  const player = run.player;
  const previousX = player.x;
  const previousY = player.y;
  let moveX = input.x;
  let moveY = input.y;
  if (moveX !== 0 || moveY !== 0) {
    player.path = [];
    player.pathGoal = null;
  }
  if (!player.path.length && moveX === 0 && moveY === 0) {
    player.moving = false;
  } else if (player.path.length) {
    const target = player.path[0];
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.06) {
      player.path.shift();
    } else {
      moveX = dx / dist;
      moveY = dy / dist;
    }
  }
  const magnitude = Math.hypot(moveX, moveY);
  player.moving = magnitude > 0.01;
  if (player.moving) {
    const speed = PLAYER_SPEED * dt / Math.max(1, magnitude);
    movePlayer(run, moveX * speed, moveY * speed);
    if (Math.abs(moveX) > 0.1) player.facing = moveX > 0 ? 1 : -1;
    player.walkPhase += dt * 9;
    if (run.threadMark) {
      const last = run.threadTrail[run.threadTrail.length - 1];
      if (!last || Math.hypot(player.x - last.x, player.y - last.y) > 0.45) {
        run.threadTrail.push({ x: player.x, y: player.y });
        if (run.threadTrail.length > 220) run.threadTrail.shift();
      }
    }
  }

  // A rotating gate may shut across a click-walk route: repath around it instead of pushing the wall.
  if (player.pathGoal && player.path.length) {
    const moved = Math.hypot(player.x - previousX, player.y - previousY);
    player.stuckSeconds = moved < PLAYER_SPEED * dt * 0.25 ? player.stuckSeconds + dt : 0;
    if (player.stuckSeconds > 0.7) {
      player.stuckSeconds = 0;
      const repath = findCellPath(run.maze, player.cellX, player.cellY, player.pathGoal.x, player.pathGoal.y);
      if (repath && repath.length > 1) {
        player.path = repath.slice(1);
      } else {
        player.path = [];
        player.pathGoal = null;
        setMessage(run, 'A rotating gate shut your route. Click again when it swings open.', 2.6);
      }
    }
  } else if (!player.path.length) {
    player.pathGoal = null;
    player.stuckSeconds = 0;
  }

  const newCellX = Math.max(0, Math.min(run.maze.width - 1, Math.round(player.x)));
  const newCellY = Math.max(0, Math.min(run.maze.height - 1, Math.round(player.y)));
  if (newCellX !== player.cellX || newCellY !== player.cellY) {
    player.cellX = newCellX;
    player.cellY = newCellY;
    run.steps++;
    run.events.push({ type: 'step' });
    collectAtPlayerCell(run);
  }
  revealAroundPlayer(run);

  if (updateGuardians(run, dt)) respawnDalang(run, 'caught');
  if (run.oil <= 0 && !run.finished) respawnDalang(run, 'dark');
}

export function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export { DIRECTIONS };
