// Deterministic screenshot scenes: rich mid-run states rendered by the real game.
import { createRun, revealAroundPlayer, rotatingGateSwingState } from './game-state.js';
import { cellIndex, findCellPath } from './maze-generator.js';
import { compassTarget } from './pusaka-tools.js';

function revealAlongPath(run, cells, radius) {
  for (const cell of cells) {
    for (let y = Math.floor(cell.y - radius); y <= Math.ceil(cell.y + radius); y++) {
      for (let x = Math.floor(cell.x - radius); x <= Math.ceil(cell.x + radius); x++) {
        if (x < 0 || y < 0 || x >= run.maze.width || y >= run.maze.height) continue;
        if (Math.hypot(x - cell.x, y - cell.y) <= radius) run.explored.add(cellIndex(run.maze, x, y));
      }
    }
  }
}

// Catch the rotating gate nearest the dalang mid-swing: leaf diagonal
// across its passage, countdown label lit, route visibly about to seal.
// The gate offset is set so the real swing cycle agrees with the leaf
// angle and countdown the renderer draws at run.time.
function stageRotatingGateMidSwingNearPlayer(run) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const gate of run.maze.gates) {
    const distance = Math.hypot((gate.ax + gate.bx) / 2 - run.player.x,
      (gate.ay + gate.by) / 2 - run.player.y);
    if (distance < nearestDistance) {
      nearest = gate;
      nearestDistance = distance;
    }
  }
  if (!nearest) return;
  const midClosingPhase = 0.49;
  nearest.offset = ((midClosingPhase * nearest.period - run.time) % nearest.period
    + nearest.period) % nearest.period;
  nearest.openAmount = rotatingGateSwingState(nearest, run.time).openAmount;
  run.explored.add(cellIndex(run.maze, nearest.ax, nearest.ay));
  run.explored.add(cellIndex(run.maze, nearest.bx, nearest.by));
}

function richMidRunRun(solutionFraction, seedSalt = 6) {
  const run = createRun(5, seedSalt);
  const solution = run.solution;
  const atIndex = Math.max(4, Math.min(solution.length - 2, Math.floor(solution.length * solutionFraction)));
  const here = solution[atIndex];
  run.player.x = here.x;
  run.player.y = here.y;
  run.player.cellX = here.x;
  run.player.cellY = here.y;
  run.player.facing = 1;
  run.player.walkPhase = 2.4;
  run.explored.clear();
  revealAlongPath(run, solution.slice(0, atIndex + 1), 2.3);
  revealAlongPath(run, [run.start, run.checkpoint], 2.6);
  revealAlongPath(run, run.lanterns.slice(0, 6), 1.7);
  revealAroundPlayer(run);
  // One key banked, six lanterns lit, checkpoint reached: a run well under way.
  if (run.keys[0]) run.keys[0].taken = true;
  run.keysGot = 1;
  run.lanterns.slice(0, 6).forEach((lantern) => { lantern.taken = true; });
  run.lanternsGot = 6;
  run.checkpoint.reached = true;
  run.respawn = { x: run.checkpoint.x, y: run.checkpoint.y };
  run.time = 107;
  run.steps = 238;
  run.score = 8450;
  run.oil = 62;
  run.combo = 3;
  run.bestCombo = 4;
  run.comboSeconds = 4;
  run.charges = [2, 1, 2, 1, 1];
  run.message = 'One key banked. The EXIT gate still needs its second key.';
  run.messageSeconds = 9;
  // Guardians staged in view: hunter behind, patroller ahead, gatekeeper at the gate.
  const behind = solution[Math.max(0, atIndex - 7)];
  const westBeat = solution[Math.max(0, atIndex - 21)];
  run.anchorIndex = atIndex;
  if (run.guardians[0]) { run.guardians[0].x = westBeat.x; run.guardians[0].y = westBeat.y; }
  const farBehind = solution[Math.max(0, atIndex - 13)];
  if (run.guardians[1]) { run.guardians[1].x = farBehind.x; run.guardians[1].y = farBehind.y; }
  const hunter = run.guardians.find((g) => g.kind === 'hunter');
  if (hunter) { hunter.x = behind.x; hunter.y = behind.y; hunter.alert = 1; }
  const keeper = run.guardians.find((g) => g.kind === 'gatekeeper');
  if (keeper) {
    const nearExit = solution[Math.max(0, solution.length - 4)];
    keeper.x = nearExit.x;
    keeper.y = nearExit.y;
  }
  for (const guardian of run.guardians) {
    run.explored.add(cellIndex(run.maze, Math.round(guardian.x), Math.round(guardian.y)));
  }
  run.explored.add(cellIndex(run.maze, run.exit.x, run.exit.y));
  stageRotatingGateMidSwingNearPlayer(run);
  return run;
}

// Prepare app state for ?shot=cover|map|pusaka|victory. Rendering stays fully real.
export function setupScreenshotScene(app, shotName) {
  app.paused = false;
  app.helpOpen = false;
  if (shotName === 'map') {
    app.screen = 'map';
    app.selectedStage = 5;
    app.progress = {
      unlocked: 8,
      stars: [3, 3, 2, 3, 2, 2, 1, 0, 0, 0, 0, 0],
      bestTimes: [58, 74, 96, 101, 118, 132, 151, null, null, null, null, null],
    };
    app.run = richMidRunRun(0.8);
    return true;
  }
  if (shotName === 'cover') {
    app.screen = 'play';
    app.run = richMidRunRun(0.86);
    return true;
  }
  if (shotName === 'pusaka') {
    app.screen = 'play';
    const run = richMidRunRun(0.52, 2);
    const target = compassTarget(run);
    run.compassPath = findCellPath(run.maze, run.player.cellX, run.player.cellY, target.x, target.y, true) || [];
    run.effects.compassSeconds = 4;
    run.effects.flareSeconds = 7;
    run.effects.gamelanSeconds = 1.4;
    run.effects.kerisPulseSeconds = 0.35;
    revealAlongPath(run, run.compassPath.slice(0, 9), 1.6);
    const frozen = run.guardians[0];
    if (frozen) {
      const nearPlayer = run.solution[Math.min(run.solution.length - 1, run.anchorIndex + 3)];
      frozen.x = nearPlayer.x;
      frozen.y = nearPlayer.y;
      frozen.frozenSeconds = 3.2;
      run.explored.add(cellIndex(run.maze, nearPlayer.x, nearPlayer.y));
    }
    const lured = run.guardians.find((g) => g.kind === 'hunter');
    if (lured) lured.distractedSeconds = 4;
    run.threadMark = { x: run.checkpoint.x, y: run.checkpoint.y };
    run.threadTrail = run.solution.slice(Math.max(0, Math.floor(run.solution.length * 0.52) - 14),
      Math.floor(run.solution.length * 0.52) + 1).map((cell) => ({ x: cell.x, y: cell.y }));
    run.message = 'Gamelan lures the hunter away. Compass route to the KEY is lit.';
    run.messageSeconds = 9;
    app.run = run;
    return true;
  }
  if (shotName === 'victory') {
    app.screen = 'play';
    const run = richMidRunRun(0.97);
    run.keys.forEach((key) => { key.taken = true; });
    run.keysGot = run.stage.keys;
    run.lanterns.slice(0, 8).forEach((lantern) => { lantern.taken = true; });
    run.lanternsGot = 8;
    run.time = 96;
    run.steps = 264;
    run.oil = 48;
    run.bestCombo = 5;
    run.finished = true;
    stageRotatingGateMidSwingNearPlayer(run);
    run.result = { stars: 3, grade: 'S', timeBonus: 544, oilBonus: 384, lanternBonus: 320, total: 12840 };
    run.score = run.result.total;
    app.run = run;
    return true;
  }
  return false;
}
