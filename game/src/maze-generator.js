// Procedural kelir maze generation: carved corridors, loops, gates, portals and pickups.
import { createSeededRandom } from './seeded-random.js';

export const WALL_NORTH = 1;
export const WALL_EAST = 2;
export const WALL_SOUTH = 4;
export const WALL_WEST = 8;
export const DIRECTIONS = [
  { dx: 0, dy: -1, wall: WALL_NORTH, opposite: WALL_SOUTH, name: 'north' },
  { dx: 1, dy: 0, wall: WALL_EAST, opposite: WALL_WEST, name: 'east' },
  { dx: 0, dy: 1, wall: WALL_SOUTH, opposite: WALL_NORTH, name: 'south' },
  { dx: -1, dy: 0, wall: WALL_WEST, opposite: WALL_EAST, name: 'west' },
];

export function cellIndex(maze, x, y) {
  return y * maze.width + x;
}

export function insideMaze(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height;
}

export function edgeKey(ax, ay, bx, by) {
  return ax < bx || (ax === bx && ay < by) ? `${ax},${ay}|${bx},${by}` : `${bx},${by}|${ax},${ay}`;
}

export function gateOnEdge(maze, ax, ay, bx, by) {
  return maze.gateByEdge.get(edgeKey(ax, ay, bx, by)) || null;
}

export function isPassageOpen(maze, x, y, dir) {
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (!insideMaze(maze, nx, ny)) return false;
  if (maze.walls[cellIndex(maze, x, y)] & dir.wall) return false;
  const gate = gateOnEdge(maze, x, y, nx, ny);
  if (gate && gate.openAmount < 0.62) return false;
  return true;
}

export function openNeighbors(maze, x, y) {
  const result = [];
  for (const dir of DIRECTIONS) {
    if (isPassageOpen(maze, x, y, dir)) result.push({ x: x + dir.dx, y: y + dir.dy, dir });
  }
  return result;
}

export function cellDegree(maze, x, y) {
  let degree = 0;
  for (const dir of DIRECTIONS) {
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (insideMaze(maze, nx, ny) && !(maze.walls[cellIndex(maze, x, y)] & dir.wall)) degree++;
  }
  return degree;
}

// Breadth-first distances over open passages; rotating gates count as passable when asked.
export function breadthFirstDistances(maze, startX, startY, ignoreGates = false) {
  const dist = new Int32Array(maze.width * maze.height).fill(-1);
  const queue = [{ x: startX, y: startY }];
  dist[cellIndex(maze, startX, startY)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const dir of DIRECTIONS) {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      if (!insideMaze(maze, nx, ny)) continue;
      if (maze.walls[cellIndex(maze, cur.x, cur.y)] & dir.wall) continue;
      if (!ignoreGates) {
        const gate = gateOnEdge(maze, cur.x, cur.y, nx, ny);
        if (gate && gate.openAmount < 0.62) continue;
      }
      const idx = cellIndex(maze, nx, ny);
      if (dist[idx] !== -1) continue;
      dist[idx] = dist[cellIndex(maze, cur.x, cur.y)] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

// Shortest cell path from start to goal (inclusive), or null when a closed gate blocks every route.
export function findCellPath(maze, startX, startY, goalX, goalY, ignoreGates = false) {
  if (startX === goalX && startY === goalY) return [{ x: startX, y: startY }];
  const prev = new Int32Array(maze.width * maze.height).fill(-2);
  const queue = [{ x: startX, y: startY }];
  prev[cellIndex(maze, startX, startY)] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const dir of DIRECTIONS) {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      if (!insideMaze(maze, nx, ny)) continue;
      if (maze.walls[cellIndex(maze, cur.x, cur.y)] & dir.wall) continue;
      if (!ignoreGates) {
        const gate = gateOnEdge(maze, cur.x, cur.y, nx, ny);
        if (gate && gate.openAmount < 0.62) continue;
      }
      const idx = cellIndex(maze, nx, ny);
      if (prev[idx] !== -2) continue;
      prev[idx] = cellIndex(maze, cur.x, cur.y);
      if (nx === goalX && ny === goalY) {
        const path = [];
        let at = idx;
        while (at !== -1) {
          path.push({ x: at % maze.width, y: Math.floor(at / maze.width) });
          at = prev[at];
        }
        return path.reverse();
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function carvePerfectMaze(width, height, rng) {
  const walls = new Uint8Array(width * height).fill(15);
  const visited = new Uint8Array(width * height);
  const stack = [{ x: 0, y: height - 1 }];
  visited[(height - 1) * width] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRECTIONS.filter((dir) => {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      return nx >= 0 && ny >= 0 && nx < width && ny < height && !visited[ny * width + nx];
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const dir = rng.pick(options);
    const nx = cur.x + dir.dx;
    const ny = cur.y + dir.dy;
    walls[cur.y * width + cur.x] &= ~dir.wall;
    walls[ny * width + nx] &= ~dir.opposite;
    visited[ny * width + nx] = 1;
    stack.push({ x: nx, y: ny });
  }
  return walls;
}

function braidLoops(maze, rng, loopChance) {
  // Knock through some dead-end walls so chases and detours have escape loops.
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (cellDegree(maze, x, y) !== 1 || !rng.chance(loopChance)) continue;
      const closed = DIRECTIONS.filter((dir) => {
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        return insideMaze(maze, nx, ny) && (maze.walls[cellIndex(maze, x, y)] & dir.wall);
      });
      if (!closed.length) continue;
      const dir = rng.pick(closed);
      maze.walls[cellIndex(maze, x, y)] &= ~dir.wall;
      maze.walls[cellIndex(maze, x + dir.dx, y + dir.dy)] &= ~dir.opposite;
    }
  }
}

function spreadCells(candidates, count, minGap) {
  const chosen = [];
  for (const cell of candidates) {
    if (chosen.length >= count) break;
    if (chosen.every((c) => Math.abs(c.x - cell.x) + Math.abs(c.y - cell.y) >= minGap)) chosen.push(cell);
  }
  if (chosen.length < count) {
    for (const cell of candidates) {
      if (chosen.length >= count) break;
      if (!chosen.includes(cell)) chosen.push(cell);
    }
  }
  return chosen;
}

// Build one complete kelir: maze plus exit, keys, lanterns, traps, gates, portals, spawns.
export function generateKelirMaze(stage, seed) {
  const rng = createSeededRandom(seed);
  const maze = {
    width: stage.width,
    height: stage.height,
    walls: carvePerfectMaze(stage.width, stage.height, rng),
    gates: [],
    gateByEdge: new Map(),
  };
  braidLoops(maze, rng, 0.55);

  const start = { x: 0, y: stage.height - 1 };
  const distFromStart = breadthFirstDistances(maze, start.x, start.y, true);
  const allCells = [];
  for (let y = 0; y < stage.height; y++) {
    for (let x = 0; x < stage.width; x++) {
      allCells.push({ x, y, dist: distFromStart[cellIndex(maze, x, y)], degree: cellDegree(maze, x, y) });
    }
  }
  const farthest = allCells.slice().sort((a, b) => b.dist - a.dist)[0];
  const exit = { x: farthest.x, y: farthest.y };
  const solution = findCellPath(maze, start.x, start.y, exit.x, exit.y, true) || [start, exit];
  const solutionSet = new Set(solution.map((c) => cellIndex(maze, c.x, c.y)));
  const reserved = new Set([cellIndex(maze, start.x, start.y), cellIndex(maze, exit.x, exit.y)]);
  const take = (cells) => {
    for (const c of cells) reserved.add(cellIndex(maze, c.x, c.y));
    return cells;
  };

  // Keys hide in far dead ends, away from the direct solution when possible.
  const keyCandidates = rng.shuffle(allCells.filter((c) => !reserved.has(cellIndex(maze, c.x, c.y)) && c.dist > 6))
    .sort((a, b) => (b.degree === 1) - (a.degree === 1) || b.dist - a.dist);
  const keys = take(spreadCells(keyCandidates, stage.keys, 6)).map((c) => ({ x: c.x, y: c.y, taken: false }));

  const deadEnds = rng.shuffle(allCells.filter((c) => c.degree === 1 && !reserved.has(cellIndex(maze, c.x, c.y))));
  const openCells = rng.shuffle(allCells.filter((c) => !reserved.has(cellIndex(maze, c.x, c.y)) && c.dist > 3));
  const lanternPool = deadEnds.concat(openCells);
  const lanterns = take(spreadCells(lanternPool, stage.lanterns, 3)).map((c) => ({ x: c.x, y: c.y, taken: false }));

  const oilCells = take(spreadCells(rng.shuffle(allCells.filter((c) => !reserved.has(cellIndex(maze, c.x, c.y)) && c.dist > 5)), 3, 6));
  const oilPickups = oilCells.map((c) => ({ x: c.x, y: c.y, taken: false }));
  const chargeCells = take(spreadCells(rng.shuffle(allCells.filter((c) => !reserved.has(cellIndex(maze, c.x, c.y)) && c.dist > 4)), 5, 5));
  const chargePickups = chargeCells.map((c, i) => ({ x: c.x, y: c.y, tool: i % 5, taken: false }));

  const trapCandidates = rng.shuffle(allCells.filter((c) =>
    !reserved.has(cellIndex(maze, c.x, c.y)) && c.degree === 2 && c.dist > 5));
  const traps = take(spreadCells(trapCandidates, stage.traps, 4))
    .map((c) => ({ x: c.x, y: c.y, rearmSeconds: 0 }));

  const portalCells = take(spreadCells(
    rng.shuffle(allCells.filter((c) => !reserved.has(cellIndex(maze, c.x, c.y)) && c.dist > 8)),
    stage.portals * 2, 9));
  const portals = [];
  for (let i = 0; i + 1 < portalCells.length; i += 2) {
    portals.push({ x: portalCells[i].x, y: portalCells[i].y, pair: portals.length + 1, cooldown: 0 });
    portals.push({ x: portalCells[i + 1].x, y: portalCells[i + 1].y, pair: portals.length - 1, cooldown: 0 });
  }

  // Rotating gates sit on open passages; they cycle, so no route is ever sealed forever.
  const gateEdges = [];
  for (let y = 0; y < stage.height; y++) {
    for (let x = 0; x < stage.width; x++) {
      for (const dir of [DIRECTIONS[1], DIRECTIONS[2]]) {
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        if (!insideMaze(maze, nx, ny)) continue;
        if (maze.walls[cellIndex(maze, x, y)] & dir.wall) continue;
        const nearStart = Math.abs(x - start.x) + Math.abs(y - start.y) < 3;
        const nearExit = Math.abs(x - exit.x) + Math.abs(y - exit.y) < 2;
        if (!nearStart && !nearExit) gateEdges.push({ ax: x, ay: y, bx: nx, by: ny });
      }
    }
  }
  const chosenGates = spreadCells(rng.shuffle(gateEdges).map((e) => ({ ...e, x: e.ax, y: e.ay })), stage.gates, 5);
  maze.gates = chosenGates.map((e, i) => ({
    ax: e.ax, ay: e.ay, bx: e.bx, by: e.by,
    period: 7 + i * 1.3,
    offset: rng.nextFloat() * 7,
    openAmount: 1,
  }));
  for (const gate of maze.gates) maze.gateByEdge.set(edgeKey(gate.ax, gate.ay, gate.bx, gate.by), gate);

  const checkpointCell = solution[Math.floor(solution.length * 0.55)] || start;
  const spawnPool = rng.shuffle(allCells.filter((c) => c.dist > 9 && !reserved.has(cellIndex(maze, c.x, c.y))));
  const guardianSpawns = spreadCells(spawnPool, stage.patrollers + stage.hunters + stage.gatekeepers, 5);

  return {
    maze, start, exit, solution, solutionSet, keys, lanterns, oilPickups,
    chargePickups, traps, portals,
    checkpoint: { x: checkpointCell.x, y: checkpointCell.y },
    guardianSpawns,
    rng,
  };
}
