// Maze renderer: amber lamplight corridors carved into indigo, wayang shadow figures.
import { cellIndex } from './maze-generator.js';
import { lightRadiusCells, rotatingGateSwingState } from './game-state.js';
import { GUARDIAN_TYPES } from './guardian-ai.js';

export const PALETTE = {
  ink: '#14102e',
  panel: '#1d1840',
  panelLight: '#2a2060',
  parchment: '#f3dfae',
  parchmentDim: '#c9b183',
  amber: '#ffb340',
  gold: '#ffd76a',
  teal: '#2fd4c4',
  crimson: '#ff5468',
  violet: '#b388ff',
  wall: '#2b1e5e',
  wallEdge: '#8a6a2f',
  floorA: '#e9cd8f',
  floorB: '#dfc07e',
};

export function worldToScreen(view, worldX, worldY) {
  return {
    x: view.x + view.w / 2 + (worldX - view.camX) * view.cell,
    y: view.y + view.h / 2 + (worldY - view.camY) * view.cell,
  };
}

export function screenToWorld(view, screenX, screenY) {
  return {
    x: view.camX + (screenX - view.x - view.w / 2) / view.cell,
    y: view.camY + (screenY - view.y - view.h / 2) / view.cell,
  };
}

function cellHash(x, y) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function drawFlame(ctx, x, y, size, animT) {
  const flicker = 1 + Math.sin(animT * 11 + x * 0.05) * 0.14;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, flicker);
  const gradient = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 1.5);
  gradient.addColorStop(0, 'rgba(255,236,170,0.95)');
  gradient.addColorStop(0.45, 'rgba(255,179,64,0.75)');
  gradient.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.55, -size * 0.1, size * 0.34, size * 0.55);
  ctx.quadraticCurveTo(0, size * 0.85, -size * 0.34, size * 0.55);
  ctx.quadraticCurveTo(-size * 0.55, -size * 0.1, 0, -size);
  ctx.fill();
  ctx.restore();
}

export function drawKeyShape(ctx, x, y, size, color = PALETTE.gold) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.22);
  ctx.beginPath();
  ctx.arc(-size * 0.45, 0, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.05, 0);
  ctx.lineTo(size * 0.85, 0);
  ctx.moveTo(size * 0.55, 0);
  ctx.lineTo(size * 0.55, size * 0.42);
  ctx.moveTo(size * 0.85, 0);
  ctx.lineTo(size * 0.85, size * 0.55);
  ctx.stroke();
  ctx.restore();
}

export function drawLanternShape(ctx, x, y, size, animT, lit = true) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) drawFlame(ctx, 0, 0, size * 0.52, animT);
  ctx.strokeStyle = '#5a3d16';
  ctx.lineWidth = Math.max(1.6, size * 0.12);
  ctx.strokeRect(-size * 0.42, -size * 0.55, size * 0.84, size * 1.1);
  ctx.beginPath();
  ctx.moveTo(-size * 0.55, -size * 0.55);
  ctx.lineTo(0, -size * 0.85);
  ctx.lineTo(size * 0.55, -size * 0.55);
  ctx.moveTo(-size * 0.42, 0);
  ctx.lineTo(size * 0.42, 0);
  ctx.stroke();
  ctx.restore();
}

// Stylized wayang kulit silhouette: profile head, tall headdress, jointed arms.
export function drawWayangFigure(ctx, x, y, size, options) {
  const { color, facing = 1, phase = 0, kind = 'dalang', frozen = false, alert = 0 } = options;
  const bob = Math.sin(phase * 2.2) * size * 0.045;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing, 1);
  ctx.fillStyle = 'rgba(10,6,28,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.52, size * 0.42, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  // Skirt / lower body with carved scallops.
  ctx.beginPath();
  ctx.moveTo(-size * 0.1, size * 0.05);
  ctx.lineTo(size * 0.16, size * 0.05);
  ctx.lineTo(size * 0.34, size * 0.52);
  for (let i = 0; i < 4; i++) {
    ctx.quadraticCurveTo(size * (0.22 - i * 0.16), size * 0.4, size * (0.14 - i * 0.16), size * 0.52);
  }
  ctx.closePath();
  ctx.fill();
  // Torso leaning forward.
  ctx.beginPath();
  ctx.moveTo(-size * 0.12, size * 0.08);
  ctx.quadraticCurveTo(-size * 0.16, -size * 0.3, size * 0.02, -size * 0.42);
  ctx.quadraticCurveTo(size * 0.2, -size * 0.34, size * 0.18, size * 0.08);
  ctx.closePath();
  ctx.fill();
  // Long jointed arms.
  const swing = Math.sin(phase * 2.2) * size * 0.1;
  ctx.lineWidth = size * 0.11;
  ctx.beginPath();
  ctx.moveTo(size * 0.08, -size * 0.3);
  ctx.quadraticCurveTo(size * 0.42, -size * 0.18 + swing, size * 0.52, size * 0.14 + swing);
  ctx.moveTo(-size * 0.04, -size * 0.28);
  ctx.quadraticCurveTo(-size * 0.34, -size * 0.05 - swing, -size * 0.4, size * 0.24 - swing);
  ctx.stroke();
  // Profile head with pointed nose and tall headdress.
  ctx.beginPath();
  ctx.arc(size * 0.1, -size * 0.56, size * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(size * 0.22, -size * 0.6);
  ctx.lineTo(size * 0.44, -size * 0.5);
  ctx.lineTo(size * 0.2, -size * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  if (kind === 'hunter') {
    ctx.moveTo(-size * 0.02, -size * 0.66);
    ctx.quadraticCurveTo(-size * 0.3, -size * 1.05, size * 0.05, -size * 1.18);
    ctx.quadraticCurveTo(size * 0.16, -size * 0.9, size * 0.2, -size * 0.68);
  } else if (kind === 'gatekeeper') {
    ctx.moveTo(-size * 0.08, -size * 0.64);
    ctx.lineTo(-size * 0.08, -size * 1.08);
    ctx.lineTo(size * 0.06, -size * 0.92);
    ctx.lineTo(size * 0.16, -size * 1.14);
    ctx.lineTo(size * 0.26, -size * 0.66);
  } else if (kind === 'patroller') {
    ctx.moveTo(-size * 0.04, -size * 0.64);
    ctx.quadraticCurveTo(size * 0.02, -size * 1.0, size * 0.3, -size * 1.02);
    ctx.quadraticCurveTo(size * 0.18, -size * 0.8, size * 0.24, -size * 0.64);
  } else {
    ctx.moveTo(-size * 0.04, -size * 0.64);
    ctx.quadraticCurveTo(-size * 0.22, -size * 1.02, size * 0.14, -size * 1.16);
    ctx.quadraticCurveTo(size * 0.3, -size * 0.92, size * 0.24, -size * 0.64);
  }
  ctx.closePath();
  ctx.fill();
  // Eye: gold for the dalang, red for alert guardians.
  ctx.fillStyle = kind === 'dalang' ? PALETTE.gold : (alert > 0.3 ? '#ff2e4d' : '#ffd76a');
  ctx.beginPath();
  ctx.arc(size * 0.17, -size * 0.58, Math.max(1.6, size * 0.045), 0, Math.PI * 2);
  ctx.fill();
  if (frozen) {
    ctx.strokeStyle = 'rgba(160,230,255,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -size * 0.25, size * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      ctx.moveTo(Math.cos(angle) * size * 0.55, -size * 0.25 + Math.sin(angle) * size * 0.55);
      ctx.lineTo(Math.cos(angle) * size * 0.82, -size * 0.25 + Math.sin(angle) * size * 0.82);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawExitGate(ctx, run, view, animT) {
  const pos = worldToScreen(view, run.exit.x, run.exit.y);
  const cell = view.cell;
  const unlocked = run.keysGot >= run.stage.keys;
  const glow = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, cell * 1.7);
  glow.addColorStop(0, unlocked ? 'rgba(47,212,196,0.55)' : 'rgba(255,215,106,0.5)');
  glow.addColorStop(1, 'rgba(255,215,106,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, cell * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // Split gapura towers.
  for (const side of [-1, 1]) {
    const baseX = pos.x + side * cell * 0.34;
    ctx.fillStyle = unlocked ? '#14524c' : '#4a3410';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(baseX - cell * 0.16, pos.y + cell * 0.46);
    ctx.lineTo(baseX - cell * 0.11, pos.y - cell * 0.1);
    ctx.lineTo(baseX - cell * 0.05, pos.y - cell * 0.3);
    ctx.lineTo(baseX, pos.y - cell * 0.58);
    ctx.lineTo(baseX + cell * 0.05, pos.y - cell * 0.3);
    ctx.lineTo(baseX + cell * 0.11, pos.y - cell * 0.1);
    ctx.lineTo(baseX + cell * 0.16, pos.y + cell * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const yy = pos.y + cell * (0.28 - i * 0.24);
      ctx.moveTo(baseX - cell * 0.13, yy);
      ctx.lineTo(baseX + cell * 0.13, yy);
    }
    ctx.stroke();
  }
  if (!unlocked) {
    ctx.strokeStyle = '#d8d2e8';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(pos.x - cell * 0.36, pos.y - cell * 0.18);
    ctx.quadraticCurveTo(pos.x, pos.y + cell * 0.08, pos.x + cell * 0.36, pos.y - cell * 0.18);
    ctx.moveTo(pos.x - cell * 0.36, pos.y + cell * 0.2);
    ctx.quadraticCurveTo(pos.x, pos.y - cell * 0.04, pos.x + cell * 0.36, pos.y + cell * 0.2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawKeyShape(ctx, pos.x, pos.y + cell * 0.02, cell * 0.3, '#e8e2f5');
  } else {
    drawFlame(ctx, pos.x, pos.y - cell * 0.05, cell * 0.3, animT);
  }
  ctx.font = `800 ${Math.max(13, cell * 0.34)}px "Avenir Next", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  const label = unlocked ? 'EXIT OPEN' : 'EXIT';
  const labelWidth = ctx.measureText(label).width + 14;
  const labelX = Math.max(view.x + labelWidth / 2 + 3, Math.min(view.x + view.w - labelWidth / 2 - 3, pos.x));
  const labelY = Math.max(view.y + 4, pos.y - cell * 0.98);
  ctx.fillRect(labelX - labelWidth / 2, labelY, labelWidth, cell * 0.42);
  ctx.fillStyle = unlocked ? PALETTE.teal : PALETTE.gold;
  ctx.fillText(label, labelX, labelY + cell * 0.31);
}

function drawWallSegment(ctx, x1, y1, x2, y2, cell) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(20,12,48,0.55)';
  ctx.lineWidth = cell * 0.3;
  ctx.beginPath();
  ctx.moveTo(x1 + 3, y1 + 4);
  ctx.lineTo(x2 + 3, y2 + 4);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.wall;
  ctx.lineWidth = cell * 0.27;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.wallEdge;
  ctx.lineWidth = Math.max(1.6, cell * 0.045);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  // Carved ukiran dots along the wall.
  ctx.fillStyle = 'rgba(255,215,106,0.5)';
  for (let t = 0.18; t < 0.95; t += 0.22) {
    ctx.beginPath();
    ctx.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, Math.max(1.3, cell * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
}

// One rotating gate: a wide crimson-or-teal carved leaf on a gold pivot,
// caught mid-swing across its passage, with a dashed swing arc and an
// arrowhead showing which way the leaf is rotating. Crimson means the
// leaf is closing or shut and the route through it is sealed; teal means
// it stands open. The leaf angle follows gate.openAmount from the swing
// cycle in game-state, so a screenshot reads the mechanic at a glance.
export function drawRotatingGateLeafWithSwingArc(ctx, run, view, gate) {
  const midX = (gate.ax + gate.bx) / 2;
  const midY = (gate.ay + gate.by) / 2;
  const pos = worldToScreen(view, midX, midY);
  const cell = view.cell;
  const horizontalPassage = gate.ay === gate.by;
  const openAngle = horizontalPassage ? Math.PI / 2 : 0;
  const angle = openAngle + (1 - gate.openAmount) * Math.PI * 0.48;
  const swing = rotatingGateSwingState(gate, run.time);
  const sealing = gate.openAmount < 0.62;
  const leafColor = sealing ? '#c2183f' : '#0f766e';

  // Dashed arc tracing the sweep of the leaf tip, from open to shut.
  const tipRadius = cell * 0.54;
  const tipAngleOpen = openAngle - Math.PI / 2;
  const tipAngleShut = openAngle + Math.PI * 0.48 - Math.PI / 2;
  ctx.save();
  ctx.strokeStyle = sealing ? 'rgba(255,84,104,0.9)' : 'rgba(47,212,196,0.8)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, tipRadius, tipAngleOpen, tipAngleShut);
  ctx.stroke();
  ctx.setLineDash([]);
  // Arrowhead on the arc at the leaf tip, pointing along the swing.
  const tipAngle = angle - Math.PI / 2;
  const tipX = pos.x + Math.cos(tipAngle) * tipRadius;
  const tipY = pos.y + Math.sin(tipAngle) * tipRadius;
  const swingDirection = swing.swingLabel === 'OPENING' ? -1 : 1;
  const tangent = tipAngle + swingDirection * Math.PI / 2;
  ctx.fillStyle = sealing ? PALETTE.crimson : PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(tipX + Math.cos(tangent) * 9, tipY + Math.sin(tangent) * 9);
  ctx.lineTo(tipX + Math.cos(tangent + 2.5) * 8, tipY + Math.sin(tangent + 2.5) * 8);
  ctx.lineTo(tipX + Math.cos(tangent - 2.5) * 8, tipY + Math.sin(tangent - 2.5) * 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // The leaf itself: wide, striped, gold-edged, unmistakable against walls.
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(angle);
  ctx.fillStyle = leafColor;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-cell * 0.12, -cell * 0.5, cell * 0.24, cell, 5);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-cell * 0.12, -cell * 0.5, cell * 0.24, cell, 5);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,215,106,0.85)';
  ctx.lineWidth = 3;
  for (let stripeY = -cell * 0.42; stripeY < cell * 0.5; stripeY += cell * 0.2) {
    ctx.beginPath();
    ctx.moveTo(-cell * 0.14, stripeY + cell * 0.08);
    ctx.lineTo(cell * 0.14, stripeY - cell * 0.08);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // Gold pivot ring with a rotation arrow around it.
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, cell * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, cell * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 ${Math.max(13, cell * 0.3)}px "Avenir Next", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('↻', pos.x, pos.y + cell * 0.11);
  return pos;
}

// The rotating gate nearest the dalang gets a countdown label —
// "ROTATING GATE ↻ CLOSING 0.5s" — drawn through the darkness like the
// EXIT sign, so the player can time the swing or reroute before it shuts.
export function drawNearestRotatingGateCountdownLabel(ctx, run, view, isExplored) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const gate of run.maze.gates) {
    if (!isExplored(gate.ax, gate.ay) && !isExplored(gate.bx, gate.by)) continue;
    const distance = Math.hypot((gate.ax + gate.bx) / 2 - run.player.x,
      (gate.ay + gate.by) / 2 - run.player.y);
    if (distance < nearestDistance) {
      nearest = gate;
      nearestDistance = distance;
    }
  }
  if (!nearest || nearestDistance > lightRadiusCells(run) + 0.9) return;
  const pos = drawRotatingGateLeafWithSwingArc(ctx, run, view, nearest);
  const swing = rotatingGateSwingState(nearest, run.time);
  const text = `ROTATING GATE ↻ ${swing.swingLabel} ${swing.secondsUntilNextSwing.toFixed(1)}s`;
  ctx.font = '900 15px "Avenir Next", sans-serif';
  const labelWidth = ctx.measureText(text).width + 20;
  const labelHeight = 25;
  const labelX = Math.max(view.x + labelWidth / 2 + 4,
    Math.min(view.x + view.w - labelWidth / 2 - 4, pos.x));
  const playerPos = worldToScreen(view, run.player.x, run.player.y);
  let labelY = pos.y - view.cell * 0.95 - labelHeight;
  const overlapsPlayer = Math.abs(labelX - playerPos.x) < labelWidth / 2 + 34
    && labelY < playerPos.y + 38 && labelY + labelHeight > playerPos.y - 48;
  if (labelY < view.y + 4 || overlapsPlayer) labelY = pos.y + view.cell * 0.78;
  if (labelY + labelHeight > view.y + view.h - 4) labelY = pos.y - view.cell * 0.95 - labelHeight;
  ctx.fillStyle = 'rgba(20,16,46,0.94)';
  ctx.strokeStyle = nearest.openAmount < 0.62 ? PALETTE.crimson : PALETTE.teal;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(labelX - labelWidth / 2, labelY, labelWidth, labelHeight, 7);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(text, labelX, labelY + 17.5);
}

export function drawMazeScene(ctx, run, view, animT) {
  const { maze } = run;
  ctx.save();
  ctx.beginPath();
  ctx.rect(view.x, view.y, view.w, view.h);
  ctx.clip();
  const bg = ctx.createLinearGradient(view.x, view.y, view.x, view.y + view.h);
  bg.addColorStop(0, '#1a1442');
  bg.addColorStop(1, '#100c2c');
  ctx.fillStyle = bg;
  ctx.fillRect(view.x, view.y, view.w, view.h);

  const minCellX = Math.max(0, Math.floor(view.camX - view.w / view.cell / 2 - 1));
  const maxCellX = Math.min(maze.width - 1, Math.ceil(view.camX + view.w / view.cell / 2 + 1));
  const minCellY = Math.max(0, Math.floor(view.camY - view.h / view.cell / 2 - 1));
  const maxCellY = Math.min(maze.height - 1, Math.ceil(view.camY + view.h / view.cell / 2 + 1));

  // Floors: lit parchment where explored, dark batik where the fog still hides the kelir.
  for (let y = minCellY; y <= maxCellY; y++) {
    for (let x = minCellX; x <= maxCellX; x++) {
      const pos = worldToScreen(view, x, y);
      const half = view.cell / 2;
      const explored = run.explored.has(cellIndex(maze, x, y));
      if (explored) {
        ctx.fillStyle = (x + y) % 2 ? PALETTE.floorA : PALETTE.floorB;
        ctx.fillRect(pos.x - half, pos.y - half, view.cell, view.cell);
        ctx.strokeStyle = 'rgba(122,84,32,0.18)';
        ctx.lineWidth = 1;
        ctx.strokeRect(pos.x - half + 0.5, pos.y - half + 0.5, view.cell - 1, view.cell - 1);
        if (cellHash(x, y) > 0.72) {
          ctx.strokeStyle = 'rgba(122,84,32,0.35)';
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, view.cell * 0.16, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, view.cell * 0.07, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = (x + y) % 2 ? '#171238' : '#130f30';
        ctx.fillRect(pos.x - half, pos.y - half, view.cell, view.cell);
        ctx.fillStyle = 'rgba(179,136,255,0.13)';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const isExplored = (x, y) => x >= 0 && y >= 0 && x < maze.width && y < maze.height
    && run.explored.has(cellIndex(maze, x, y));

  // Golden thread trail.
  if (run.threadTrail.length > 1) {
    ctx.strokeStyle = 'rgba(255,215,106,0.85)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    run.threadTrail.forEach((point, i) => {
      const pos = worldToScreen(view, point.x, point.y);
      if (i === 0) ctx.moveTo(pos.x, pos.y);
      else ctx.lineTo(pos.x, pos.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (run.threadMark) {
    const pos = worldToScreen(view, run.threadMark.x, run.threadMark.y);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, view.cell * 0.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Pickups and hazards on explored cells.
  for (const trap of run.traps) {
    if (!isExplored(trap.x, trap.y)) continue;
    const pos = worldToScreen(view, trap.x, trap.y);
    const armed = trap.rearmSeconds <= 0;
    ctx.fillStyle = armed ? '#7a1f2e' : 'rgba(122,31,46,0.35)';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(pos.x + i * view.cell * 0.24 - view.cell * 0.1, pos.y + view.cell * 0.3);
      ctx.lineTo(pos.x + i * view.cell * 0.24, pos.y - view.cell * (armed ? 0.3 : 0.05));
      ctx.lineTo(pos.x + i * view.cell * 0.24 + view.cell * 0.1, pos.y + view.cell * 0.3);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const portal of run.portals) {
    if (!isExplored(portal.x, portal.y)) continue;
    const pos = worldToScreen(view, portal.x, portal.y);
    for (let ring = 0; ring < 3; ring++) {
      ctx.strokeStyle = ring % 2 ? 'rgba(179,136,255,0.85)' : 'rgba(47,212,196,0.9)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, view.cell * (0.34 - ring * 0.09), animT * (1.4 + ring * 0.5), animT * (1.4 + ring * 0.5) + Math.PI * 1.45);
      ctx.stroke();
    }
  }
  const checkpointPos = worldToScreen(view, run.checkpoint.x, run.checkpoint.y);
  if (isExplored(run.checkpoint.x, run.checkpoint.y)) {
    ctx.fillStyle = '#4a3410';
    ctx.beginPath();
    ctx.moveTo(checkpointPos.x - view.cell * 0.3, checkpointPos.y + view.cell * 0.34);
    ctx.lineTo(checkpointPos.x + view.cell * 0.3, checkpointPos.y + view.cell * 0.34);
    ctx.lineTo(checkpointPos.x + view.cell * 0.18, checkpointPos.y + view.cell * 0.12);
    ctx.lineTo(checkpointPos.x - view.cell * 0.18, checkpointPos.y + view.cell * 0.12);
    ctx.closePath();
    ctx.fill();
    if (run.checkpoint.reached) drawFlame(ctx, checkpointPos.x, checkpointPos.y - view.cell * 0.08, view.cell * 0.24, animT);
  }
  for (const oil of run.oilPickups) {
    if (oil.taken || !isExplored(oil.x, oil.y)) continue;
    const pos = worldToScreen(view, oil.x, oil.y);
    ctx.fillStyle = '#8a4d16';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + view.cell * 0.08, view.cell * 0.2, view.cell * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(pos.x - view.cell * 0.07, pos.y - view.cell * 0.34, view.cell * 0.14, view.cell * 0.2);
    drawFlame(ctx, pos.x, pos.y - view.cell * 0.05, view.cell * 0.16, animT);
    ctx.font = `800 ${Math.max(10, view.cell * 0.24)}px "Avenir Next", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5a3d16';
    ctx.fillText('OIL', pos.x, pos.y + view.cell * 0.52);
  }
  const toolColors = [PALETTE.gold, PALETTE.amber, '#a0e6ff', PALETTE.gold, PALETTE.teal];
  for (const charge of run.chargePickups) {
    if (charge.taken || !isExplored(charge.x, charge.y)) continue;
    const pos = worldToScreen(view, charge.x, charge.y);
    const pulse = 1 + Math.sin(animT * 4 + charge.x) * 0.12;
    ctx.fillStyle = toolColors[charge.tool];
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, view.cell * 0.17 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,46,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 ${Math.max(11, view.cell * 0.26)}px "Avenir Next", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(String(charge.tool + 1), pos.x, pos.y + view.cell * 0.1);
  }
  for (const lantern of run.lanterns) {
    if (lantern.taken || !isExplored(lantern.x, lantern.y)) continue;
    const pos = worldToScreen(view, lantern.x, lantern.y);
    drawLanternShape(ctx, pos.x, pos.y, view.cell * 0.42, animT + lantern.x * 0.7);
  }
  for (const key of run.keys) {
    if (key.taken || !isExplored(key.x, key.y)) continue;
    const pos = worldToScreen(view, key.x, key.y);
    const bobY = Math.sin(animT * 3 + key.x) * 3;
    const glow = ctx.createRadialGradient(pos.x, pos.y + bobY, 2, pos.x, pos.y + bobY, view.cell * 0.8);
    glow.addColorStop(0, 'rgba(255,215,106,0.65)');
    glow.addColorStop(1, 'rgba(255,215,106,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y + bobY, view.cell * 0.8, 0, Math.PI * 2);
    ctx.fill();
    drawKeyShape(ctx, pos.x, pos.y + bobY, view.cell * 0.42);
    ctx.font = `800 ${Math.max(10, view.cell * 0.24)}px "Avenir Next", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5a3d16';
    ctx.fillText('KEY', pos.x, pos.y + view.cell * 0.55);
  }

  // Walls only where the lamplight has revealed at least one side.
  for (let y = minCellY; y <= maxCellY; y++) {
    for (let x = minCellX; x <= maxCellX; x++) {
      const walls = maze.walls[cellIndex(maze, x, y)];
      const pos = worldToScreen(view, x, y);
      const half = view.cell / 2;
      if ((walls & 1) && (isExplored(x, y) || isExplored(x, y - 1))) {
        drawWallSegment(ctx, pos.x - half, pos.y - half, pos.x + half, pos.y - half, view.cell);
      }
      if ((walls & 8) && (isExplored(x, y) || isExplored(x - 1, y))) {
        drawWallSegment(ctx, pos.x - half, pos.y - half, pos.x - half, pos.y + half, view.cell);
      }
      if (y === maze.height - 1 && (walls & 4) && isExplored(x, y)) {
        drawWallSegment(ctx, pos.x - half, pos.y + half, pos.x + half, pos.y + half, view.cell);
      }
      if (x === maze.width - 1 && (walls & 2) && isExplored(x, y)) {
        drawWallSegment(ctx, pos.x + half, pos.y - half, pos.x + half, pos.y + half, view.cell);
      }
    }
  }

  // Rotating gates: striped leaves swinging across their passages.
  for (const gate of maze.gates) {
    if (!isExplored(gate.ax, gate.ay) && !isExplored(gate.bx, gate.by)) continue;
    drawRotatingGateLeafWithSwingArc(ctx, run, view, gate);
  }

  // Guardians, then the dalang with his lamp.
  for (const guardian of run.guardians) {
    const gx = Math.round(guardian.x);
    const gy = Math.round(guardian.y);
    if (!isExplored(gx, gy) && Math.hypot(guardian.x - run.player.x, guardian.y - run.player.y) > lightRadiusCells(run)) continue;
    const pos = worldToScreen(view, guardian.x, guardian.y);
    const spec = GUARDIAN_TYPES[guardian.kind];
    drawWayangFigure(ctx, pos.x, pos.y, view.cell * 0.62, {
      color: '#1b123f',
      facing: guardian.facing,
      phase: guardian.phase,
      kind: guardian.kind,
      frozen: guardian.frozenSeconds > 0,
      alert: guardian.alert,
    });
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - view.cell * 0.12, view.cell * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `800 ${Math.max(10, view.cell * 0.23)}px "Avenir Next", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ink;
    const label = guardian.frozenSeconds > 0 ? 'FROZEN' : guardian.distractedSeconds > 0 ? 'LURED' : spec.name.toUpperCase();
    const labelWidth = ctx.measureText(label).width + 10;
    const labelX = Math.max(view.x + labelWidth / 2 + 3, Math.min(view.x + view.w - labelWidth / 2 - 3, pos.x));
    // A gatekeeper beside the EXIT would hide its label under the EXIT
    // sign drawn above the gate, so its label flips above the figure.
    const guardsExit = Math.hypot(guardian.x - run.exit.x, guardian.y - run.exit.y) < 1.6;
    let labelY = pos.y + view.cell * 0.42;
    if (guardsExit || labelY + view.cell * 0.34 > view.y + view.h - 3) {
      labelY = Math.max(view.y + 3, pos.y - view.cell * 0.98);
    }
    ctx.fillRect(labelX - labelWidth / 2, labelY, labelWidth, view.cell * 0.34);
    ctx.fillStyle = spec.color;
    ctx.fillText(label, labelX, labelY + view.cell * 0.25);
    if (guardian.distractedSeconds > 0) {
      ctx.fillStyle = PALETTE.teal;
      ctx.font = `900 ${Math.max(14, view.cell * 0.4)}px Georgia, serif`;
      ctx.fillText('♪', pos.x + view.cell * 0.4, pos.y - view.cell * 0.7 + Math.sin(animT * 6) * 3);
      ctx.fillText('♫', pos.x - view.cell * 0.45, pos.y - view.cell * 0.5 + Math.cos(animT * 5) * 3);
    }
  }

  const playerPos = worldToScreen(view, run.player.x, run.player.y);
  const lampGlow = ctx.createRadialGradient(playerPos.x, playerPos.y, 4, playerPos.x, playerPos.y, view.cell * lightRadiusCells(run));
  lampGlow.addColorStop(0, 'rgba(255,214,130,0.34)');
  lampGlow.addColorStop(0.55, 'rgba(255,179,64,0.14)');
  lampGlow.addColorStop(1, 'rgba(255,179,64,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(playerPos.x, playerPos.y, view.cell * lightRadiusCells(run), 0, Math.PI * 2);
  ctx.fill();
  const blink = run.player.invulnerableSeconds > 0 && Math.floor(animT * 10) % 2 === 0;
  if (!blink) {
    drawWayangFigure(ctx, playerPos.x, playerPos.y, view.cell * 0.66, {
      color: '#241447',
      facing: run.player.facing,
      phase: run.player.walkPhase,
      kind: 'dalang',
    });
    drawFlame(ctx, playerPos.x + run.player.facing * view.cell * 0.42, playerPos.y - view.cell * 0.05, view.cell * 0.2, animT);
  }
  ctx.font = `900 ${Math.max(11, view.cell * 0.26)}px "Avenir Next", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(playerPos.x - 22, playerPos.y + view.cell * 0.44, 44, view.cell * 0.36);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('YOU', playerPos.x, playerPos.y + view.cell * 0.44 + view.cell * 0.27);

  if (run.effects.kerisPulseSeconds > 0) {
    const progress = 1 - run.effects.kerisPulseSeconds / 0.7;
    ctx.strokeStyle = `rgba(160,230,255,${0.85 * (1 - progress)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(playerPos.x, playerPos.y, view.cell * (0.6 + progress * 5.6), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (run.effects.gamelanSeconds > 0) {
    ctx.fillStyle = PALETTE.teal;
    ctx.font = `900 ${Math.max(18, view.cell * 0.55)}px Georgia, serif`;
    for (let i = 0; i < 5; i++) {
      const angle = animT * 2 + (i / 5) * Math.PI * 2;
      ctx.fillText(i % 2 ? '♫' : '♪',
        playerPos.x + Math.cos(angle) * view.cell * 1.5,
        playerPos.y + Math.sin(angle) * view.cell * 1.1);
    }
  }

  // Darkness beyond the lamp: explored corridors stay readable but dim.
  const darkness = ctx.createRadialGradient(
    playerPos.x, playerPos.y, view.cell * lightRadiusCells(run) * 0.55,
    playerPos.x, playerPos.y, view.cell * lightRadiusCells(run) * 1.65);
  darkness.addColorStop(0, 'rgba(12,8,36,0)');
  darkness.addColorStop(0.62, 'rgba(12,8,36,0.38)');
  darkness.addColorStop(1, 'rgba(12,8,36,0.72)');
  ctx.fillStyle = darkness;
  ctx.fillRect(view.x, view.y, view.w, view.h);

  // The EXIT gate burns through the dark so the goal is always findable.
  drawExitGate(ctx, run, view, animT);

  // So does the nearest rotating gate, with its swing countdown label.
  drawNearestRotatingGateCountdownLabel(ctx, run, view, isExplored);

  // Compass route glows through the dark.
  if (run.effects.compassSeconds > 0 && run.compassPath.length > 1) {
    ctx.strokeStyle = 'rgba(255,215,106,0.95)';
    ctx.lineWidth = 4;
    ctx.setLineDash([1, 11]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    run.compassPath.forEach((cell, i) => {
      const pos = worldToScreen(view, cell.x, cell.y);
      if (i === 0) ctx.moveTo(pos.x, pos.y);
      else ctx.lineTo(pos.x, pos.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const goal = run.compassPath[run.compassPath.length - 1];
    const goalPos = worldToScreen(view, goal.x, goal.y);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(goalPos.x, goalPos.y, view.cell * (0.42 + Math.sin(animT * 5) * 0.06), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (run.player.path.length) {
    ctx.fillStyle = 'rgba(243,223,174,0.75)';
    for (const cell of run.player.path) {
      const pos = worldToScreen(view, cell.x, cell.y);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawExitDirectionArrow(ctx, run, view, animT);
  ctx.restore();

  ctx.strokeStyle = '#6b4d1f';
  ctx.lineWidth = 3;
  ctx.strokeRect(view.x + 1, view.y + 1, view.w - 2, view.h - 2);
}

// Edge arrow: the EXIT (or nearest key) is always findable, even off-screen.
export function drawExitDirectionArrow(ctx, run, view, animT) {
  const remainingKeys = run.keys.filter((key) => !key.taken);
  const target = remainingKeys.length
    ? remainingKeys.slice().sort((a, b) =>
      Math.hypot(a.x - run.player.x, a.y - run.player.y) - Math.hypot(b.x - run.player.x, b.y - run.player.y))[0]
    : run.exit;
  const targetPos = worldToScreen(view, target.x, target.y);
  const inside = targetPos.x > view.x + 40 && targetPos.x < view.x + view.w - 40
    && targetPos.y > view.y + 40 && targetPos.y < view.y + view.h - 40;
  if (inside) return;
  const playerPos = worldToScreen(view, run.player.x, run.player.y);
  const angle = Math.atan2(targetPos.y - playerPos.y, targetPos.x - playerPos.x);
  const edgeX = Math.max(view.x + 44, Math.min(view.x + view.w - 44, playerPos.x + Math.cos(angle) * view.w));
  const edgeY = Math.max(view.y + 44, Math.min(view.y + view.h - 44, playerPos.y + Math.sin(angle) * view.h));
  const pulse = 1 + Math.sin(animT * 5) * 0.1;
  ctx.save();
  ctx.translate(edgeX, edgeY);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(20,16,46,0.88)';
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-6, -10);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = '900 13px "Avenir Next", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  const labelY = edgeY > view.y + view.h - 70 ? edgeY - 38 : edgeY + 46;
  ctx.fillText(remainingKeys.length ? 'KEY' : 'EXIT', edgeX, labelY);
}
