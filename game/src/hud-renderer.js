// HUD and screens: dense readable panels, minimap that fills in, stage map, victory card.
import { PALETTE, drawFlame, drawKeyShape, drawLanternShape, drawWayangFigure } from './maze-renderer.js';
import { PUSAKA_TOOLS } from './pusaka-tools.js';
import { STAGE_CATALOG, totalGuardianCount } from './stage-catalog.js';
import { formatClock, exploredPercent } from './game-state.js';
import { cellIndex } from './maze-generator.js';

export const LAYOUT = {
  width: 1280,
  height: 800,
  viewport: { x: 220, y: 80, w: 840, h: 560, cell: 52 },
  leftPanel: { x: 12, y: 80, w: 196, h: 560 },
  rightPanel: { x: 1072, y: 80, w: 196, h: 560 },
};

const SANS = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

export function toolCardRect(index) {
  return { x: 12 + index * 206, y: 692, w: 196, h: 96 };
}

export function hudButtonRect(name) {
  const order = ['pause', 'help', 'sound', 'map'];
  const i = order.indexOf(name);
  return { x: 1042 + (i % 2) * 114, y: 692 + Math.floor(i / 2) * 50, w: 106, h: 42 };
}

export function stageNodePosition(index) {
  const row = Math.floor(index / 4);
  const colInRow = index % 4;
  const col = row % 2 === 0 ? colInRow : 3 - colInRow;
  return { x: 250 + col * 260, y: 256 + row * 148 };
}

export function mapButtonRect(name) {
  if (name === 'play') return { x: 880, y: 716, w: 240, h: 58 };
  if (name === 'daily') return { x: 160, y: 716, w: 260, h: 58 };
  return { x: 460, y: 716, w: 240, h: 58 };
}

export function victoryButtonRect(name) {
  const order = ['next', 'replay', 'map'];
  const i = order.indexOf(name);
  return { x: 392 + i * 176, y: 648, w: 160, h: 52 };
}

function panel(ctx, rect, fill = PALETTE.panel) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#6b4d1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rect.x + 5, rect.y + 5, rect.w - 10, rect.h - 10, 9);
  ctx.stroke();
}

function label(ctx, text, x, y, size = 14, color = PALETTE.parchmentDim, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${SANS}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function value(ctx, text, x, y, size = 30, color = PALETTE.parchment, align = 'left') {
  ctx.font = `900 ${size}px ${SANS}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawBackdrop(ctx, animT) {
  const gradient = ctx.createRadialGradient(640, 330, 80, 640, 400, 900);
  gradient.addColorStop(0, '#2c2166');
  gradient.addColorStop(0.55, '#1a1442');
  gradient.addColorStop(1, '#0d0926');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  // Batik kawung dots.
  ctx.fillStyle = 'rgba(255,215,106,0.07)';
  for (let y = 26; y < 800; y += 52) {
    for (let x = 26 + ((y / 52) % 2) * 26; x < 1280; x += 52) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Gunungan silhouettes framing the kelir.
  for (const side of [0, 1]) {
    const baseX = side ? 1246 : 34;
    ctx.fillStyle = 'rgba(16,10,44,0.85)';
    ctx.beginPath();
    ctx.moveTo(baseX - 30, 800);
    ctx.quadraticCurveTo(baseX - 34, 430, baseX, 150 + Math.sin(animT * 0.6 + side) * 4);
    ctx.quadraticCurveTo(baseX + 34, 430, baseX + 30, 800);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawToolIcon(ctx, toolId, x, y, size, animT) {
  ctx.save();
  ctx.translate(x, y);
  if (toolId === 'compass') {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-0.7 + Math.sin(animT * 2) * 0.12);
    ctx.fillStyle = PALETTE.crimson;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.62);
    ctx.lineTo(size * 0.2, 0);
    ctx.lineTo(-size * 0.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.parchment;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.62);
    ctx.lineTo(size * 0.2, 0);
    ctx.lineTo(-size * 0.2, 0);
    ctx.closePath();
    ctx.fill();
  } else if (toolId === 'flare') {
    drawFlame(ctx, 0, size * 0.1, size * 0.62, animT);
    ctx.fillStyle = '#8a4d16';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.62, size * 0.42, size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (toolId === 'keris') {
    ctx.strokeStyle = '#a0e6ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, size * 0.6);
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      ctx.lineTo(-size * 0.55 + t * size * 1.25 + Math.sin(t * Math.PI * 3) * size * 0.14,
        size * 0.6 - t * size * 1.3);
    }
    ctx.stroke();
    ctx.strokeStyle = '#8a4d16';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-size * 0.72, size * 0.78);
    ctx.lineTo(-size * 0.42, size * 0.48);
    ctx.stroke();
  } else if (toolId === 'thread') {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(-size * 0.7, size * 0.55);
    ctx.quadraticCurveTo(-size * 0.2, -size * 0.75, size * 0.35, -size * 0.2);
    ctx.quadraticCurveTo(size * 0.7, size * 0.15, size * 0.55, size * 0.6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(-size * 0.7, size * 0.55, 5, 0, Math.PI * 2);
    ctx.arc(size * 0.55, size * 0.6, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 3; i++) {
      const gx = (i - 1) * size * 0.52;
      const gy = i === 1 ? -size * 0.28 : size * 0.28;
      ctx.fillStyle = '#8a4d16';
      ctx.beginPath();
      ctx.arc(gx, gy, size * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(gx, gy, size * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.teal;
    ctx.font = `900 ${size * 0.8}px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('♪', size * 0.72, -size * 0.55);
  }
  ctx.restore();
}

export function drawMinimap(ctx, run, rect, animT) {
  const { maze } = run;
  const scale = Math.min(rect.w / maze.width, rect.h / maze.height);
  const mapW = maze.width * scale;
  const mapH = maze.height * scale;
  const originX = rect.x + (rect.w - mapW) / 2;
  const originY = rect.y + (rect.h - mapH) / 2;
  ctx.fillStyle = '#0d0926';
  ctx.fillRect(originX - 4, originY - 4, mapW + 8, mapH + 8);
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const explored = run.explored.has(cellIndex(maze, x, y));
      ctx.fillStyle = explored ? '#e9cd8f' : '#241b52';
      ctx.fillRect(originX + x * scale, originY + y * scale, Math.max(1, scale - 0.6), Math.max(1, scale - 0.6));
    }
  }
  // Walls on explored cells keep the map honest.
  ctx.strokeStyle = 'rgba(43,30,94,0.9)';
  ctx.lineWidth = Math.max(1, scale * 0.22);
  ctx.beginPath();
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (!run.explored.has(cellIndex(maze, x, y))) continue;
      const walls = maze.walls[cellIndex(maze, x, y)];
      const px = originX + x * scale;
      const py = originY + y * scale;
      if (walls & 1) { ctx.moveTo(px, py); ctx.lineTo(px + scale, py); }
      if (walls & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + scale); }
      if (walls & 4) { ctx.moveTo(px, py + scale); ctx.lineTo(px + scale, py + scale); }
      if (walls & 2) { ctx.moveTo(px + scale, py); ctx.lineTo(px + scale, py + scale); }
    }
  }
  ctx.stroke();
  const dot = (cellX, cellY, color, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(originX + (cellX + 0.5) * scale, originY + (cellY + 0.5) * scale, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const portal of run.portals) {
    if (run.explored.has(cellIndex(maze, portal.x, portal.y))) dot(portal.x, portal.y, PALETTE.teal, Math.max(2.4, scale * 0.3));
  }
  // Rotating gates on the minimap: crimson bars across their passage,
  // teal while the leaf stands open, matching the legend below.
  for (const gate of maze.gates) {
    if (!run.explored.has(cellIndex(maze, gate.ax, gate.ay))
      && !run.explored.has(cellIndex(maze, gate.bx, gate.by))) continue;
    ctx.strokeStyle = gate.openAmount < 0.62 ? '#c2183f' : PALETTE.teal;
    ctx.lineWidth = Math.max(2.2, scale * 0.34);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(originX + (gate.ax + 0.5) * scale, originY + (gate.ay + 0.5) * scale);
    ctx.lineTo(originX + (gate.bx + 0.5) * scale, originY + (gate.by + 0.5) * scale);
    ctx.stroke();
  }
  for (const key of run.keys) {
    if (!key.taken && run.explored.has(cellIndex(maze, key.x, key.y))) dot(key.x, key.y, '#b8860b', Math.max(3, scale * 0.36));
  }
  for (const guardian of run.guardians) {
    const gx = Math.round(guardian.x);
    const gy = Math.round(guardian.y);
    if (run.explored.has(cellIndex(maze, gx, gy))) dot(gx, gy, PALETTE.crimson, Math.max(2.6, scale * 0.32));
  }
  // Exit always marked: the goal is known, the route is the puzzle.
  const exitX = originX + (run.exit.x + 0.5) * scale;
  const exitY = originY + (run.exit.y + 0.5) * scale;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(exitX, exitY, Math.max(5, scale * 0.62) + Math.sin(animT * 5) * 1.2, 0, Math.PI * 2);
  ctx.stroke();
  dot(run.exit.x, run.exit.y, PALETTE.gold, Math.max(3, scale * 0.38));
  dot(run.player.cellX, run.player.cellY, '#241447', Math.max(3.6, scale * 0.44));
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(originX + (run.player.cellX + 0.5) * scale, originY + (run.player.cellY + 0.5) * scale,
    Math.max(4.4, scale * 0.55), 0, Math.PI * 2);
  ctx.stroke();
  return { originX, originY, scale, mapW, mapH };
}

export function drawHud(ctx, app, animT) {
  const run = app.run;
  // Top bar: title plus the timed, counted run.
  panel(ctx, { x: 12, y: 10, w: 1256, h: 60 });
  ctx.font = `900 27px ${SERIF}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('KELIR LABIRIN', 30, 50);
  label(ctx, `STAGE ${run.stageIndex + 1}/12 · ${run.stage.name}`, 30, 66, 12.5, PALETTE.parchmentDim);
  const stats = [
    ['TIME', formatClock(run.time), PALETTE.parchment],
    ['STEPS', String(run.steps), PALETTE.parchment],
    ['SCORE', run.score.toLocaleString('en-US'), PALETTE.gold],
  ];
  stats.forEach(([name, text, color], i) => {
    const x = 470 + i * 168;
    label(ctx, name, x, 32, 14, PALETTE.parchmentDim);
    value(ctx, text, x, 62, 31, color);
  });
  label(ctx, 'KEYS', 982, 32, 14, PALETTE.parchmentDim);
  for (let i = 0; i < run.stage.keys; i++) {
    drawKeyShape(ctx, 1006 + i * 34, 50, 15, i < run.keysGot ? PALETTE.gold : 'rgba(201,177,131,0.35)');
  }
  value(ctx, `${run.keysGot}/${run.stage.keys}`, 982 + run.stage.keys * 34 + 8, 62, 26, PALETTE.gold);
  label(ctx, 'LANTERNS', 1140, 32, 14, PALETTE.parchmentDim);
  drawLanternShape(ctx, 1158, 50, 15, animT);
  value(ctx, `${run.lanternsGot}/${run.stage.lanterns}`, 1182, 62, 26, PALETTE.amber);

  // Left panel: oil, objective, run state.
  panel(ctx, LAYOUT.leftPanel);
  const lx = LAYOUT.leftPanel.x + 16;
  label(ctx, 'LAMP OIL', lx, 112, 16, PALETTE.amber);
  drawFlame(ctx, lx + 118, 104, 13, animT);
  value(ctx, `${Math.max(0, Math.ceil(run.oil))}`, lx + 138, 116, 28, run.oil < 25 ? PALETTE.crimson : PALETTE.amber);
  ctx.fillStyle = '#0d0926';
  ctx.beginPath();
  ctx.roundRect(lx, 126, 164, 22, 8);
  ctx.fill();
  const oilGradient = ctx.createLinearGradient(lx, 0, lx + 164, 0);
  oilGradient.addColorStop(0, '#ff7a2e');
  oilGradient.addColorStop(1, PALETTE.gold);
  ctx.fillStyle = run.oil < 25 ? PALETTE.crimson : oilGradient;
  ctx.beginPath();
  ctx.roundRect(lx + 2, 128, Math.max(4, 160 * Math.max(0, run.oil) / run.oilMax), 18, 7);
  ctx.fill();
  label(ctx, run.effects.flareSeconds > 0 ? `FLARE ${run.effects.flareSeconds.toFixed(0)}s` : 'oil drains as you walk',
    lx, 168, 13, run.effects.flareSeconds > 0 ? PALETTE.gold : PALETTE.parchmentDim);

  label(ctx, 'OBJECTIVE', lx, 202, 15, PALETTE.teal);
  ctx.font = `700 15px ${SANS}`;
  ctx.fillStyle = PALETTE.parchment;
  ctx.textAlign = 'left';
  const objective = run.keysGot >= run.stage.keys
    ? 'Gate open.\nReach the EXIT!'
    : `Find ${run.stage.keys - run.keysGot} more\nkey${run.stage.keys - run.keysGot > 1 ? 's' : ''}, then EXIT.`;
  objective.split('\n').forEach((line, i) => ctx.fillText(line, lx, 226 + i * 20));

  const rows = [
    ['MAP EXPLORED', `${exploredPercent(run)}%`],
    ['COMBO', run.combo > 1 ? `x${Math.min(run.combo, 5)}` : '—'],
    ['CAUGHT', String(run.deaths)],
    ['CHECKPOINT', run.checkpoint.reached ? 'LIT' : 'DARK'],
    ['GUARDIANS', String(run.guardians.length)],
    ['MAZE', `${run.maze.width} x ${run.maze.height}`],
  ];
  rows.forEach(([name, text], i) => {
    const y = 300 + i * 42;
    label(ctx, name, lx, y, 13.5);
    value(ctx, text, lx + 164, y + 2, 21, PALETTE.parchment, 'right');
  });
  label(ctx, 'HUNTER chases you', lx, 540, 13.5, PALETTE.crimson);
  label(ctx, 'GATEKEEPER guards EXIT', lx, 561, 13.5, PALETTE.teal);
  label(ctx, 'MOVE  WASD / arrows', lx, 588, 13.5, PALETTE.parchment);
  label(ctx, 'CLICK  walk there', lx, 609, 13.5, PALETTE.parchment);
  label(ctx, '1-5  pusaka tools', lx, 630, 13.5, PALETTE.parchment);

  // Right panel: filling minimap plus legend.
  panel(ctx, LAYOUT.rightPanel);
  const rx = LAYOUT.rightPanel.x + 14;
  label(ctx, 'MAP', rx, 108, 18, PALETTE.gold);
  label(ctx, `${exploredPercent(run)}% lit`, rx + 168, 108, 14, PALETTE.parchmentDim, 'right');
  drawMinimap(ctx, run, { x: rx, y: 118, w: 168, h: 190 }, animT);
  const legend = [
    ['#241447', 'YOU'],
    [PALETTE.gold, 'EXIT gate'],
    ['#b8860b', 'KEY'],
    [PALETTE.crimson, 'GUARDIAN'],
    [PALETTE.teal, 'PORTAL'],
    ['#c2183f', 'ROTATING GATE'],
    ['#e9cd8f', 'explored'],
    ['#241b52', 'unexplored'],
  ];
  legend.forEach(([color, text], i) => {
    const y = 342 + i * 28;
    if (text === 'ROTATING GATE') {
      // Mini leaf icon: a crimson bar caught diagonal on its gold pivot.
      ctx.save();
      ctx.translate(rx + 9, y - 5);
      ctx.rotate(0.7);
      ctx.fillStyle = color;
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.4;
      ctx.fillRect(-2.6, -8, 5.2, 16);
      ctx.strokeRect(-2.6, -8, 5.2, 16);
      ctx.restore();
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(rx + 9, y - 5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(rx + 9, y - 5, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(243,223,174,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    label(ctx, text, rx + 26, y, 15, PALETTE.parchment);
  });
  label(ctx, run.effects.compassSeconds > 0 ? 'COMPASS ROUTE ON' : 'compass: press 1',
    rx, 576, 14, run.effects.compassSeconds > 0 ? PALETTE.gold : PALETTE.parchmentDim);
  label(ctx, `seed ${run.seed.slice(0, 18)}`, rx, 600, 11.5, 'rgba(201,177,131,0.75)');

  // Message strip.
  panel(ctx, { x: 12, y: 650, w: 1256, h: 34 }, '#171238');
  ctx.font = `800 17px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = run.messageSeconds > 0 ? PALETTE.parchment : 'rgba(201,177,131,0.7)';
  ctx.fillText(run.message, 640, 673);

  // Pusaka tool bar.
  PUSAKA_TOOLS.forEach((tool, i) => {
    const rect = toolCardRect(i);
    const active = (tool.id === 'compass' && run.effects.compassSeconds > 0)
      || (tool.id === 'flare' && run.effects.flareSeconds > 0)
      || (tool.id === 'thread' && run.threadMark)
      || (tool.id === 'gamelan' && run.effects.gamelanSeconds > 0);
    panel(ctx, rect, active ? '#3a2a12' : PALETTE.panel);
    if (active) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 11);
      ctx.stroke();
    }
    drawToolIcon(ctx, tool.id, rect.x + 36, rect.y + 42, 26, animT);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(rect.x + 20, rect.y + 18, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 15px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(tool.hotkey, rect.x + 20, rect.y + 23);
    label(ctx, tool.short, rect.x + 66, rect.y + 30, 16.5, PALETTE.parchment);
    label(ctx, tool.name, rect.x + 66, rect.y + 50, 13, PALETTE.parchmentDim);
    label(ctx, tool.id === 'thread' && run.threadMark ? 'MARKED: press 4' : tool.blurb,
      rect.x + 16, rect.y + 84, 12.5, active ? PALETTE.gold : PALETTE.parchmentDim);
    for (let pip = 0; pip < 5; pip++) {
      ctx.fillStyle = pip < run.charges[i] ? PALETTE.gold : 'rgba(201,177,131,0.25)';
      ctx.beginPath();
      ctx.arc(rect.x + 72 + pip * 15, rect.y + 66, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    label(ctx, `x${run.charges[i]}`, rect.x + 152, rect.y + 71, 15, PALETTE.gold);
  });

  const buttons = [
    ['pause', app.paused ? 'RESUME' : 'PAUSE'],
    ['help', 'HELP'],
    ['sound', app.muted ? 'SOUND OFF' : 'SOUND ON'],
    ['map', 'STAGE MAP'],
  ];
  for (const [name, text] of buttons) {
    const rect = hudButtonRect(name);
    panel(ctx, rect, '#241b52');
    label(ctx, text, rect.x + rect.w / 2, rect.y + 27, 14.5, PALETTE.parchment, 'center');
  }
}

function drawStars(ctx, x, y, count, size, alignCenter = true) {
  for (let i = 0; i < 3; i++) {
    const sx = alignCenter ? x + (i - 1) * size * 1.5 : x + i * size * 1.5;
    ctx.fillStyle = i < count ? PALETTE.gold : 'rgba(201,177,131,0.3)';
    ctx.beginPath();
    for (let point = 0; point < 10; point++) {
      const angle = -Math.PI / 2 + (point / 10) * Math.PI * 2;
      const radius = point % 2 ? size * 0.45 : size;
      const px = sx + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (point === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
}

export function drawStageMap(ctx, app, animT) {
  drawBackdrop(ctx, animT);
  ctx.textAlign = 'center';
  ctx.font = `900 74px ${SERIF}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('KELIR LABIRIN', 640, 96);
  ctx.font = `700 21px ${SANS}`;
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillText('A wayang shadow maze — 12 kelir · 5 pusaka · 3 guardian kinds', 640, 130);
  const totalStars = app.progress.stars.reduce((sum, n) => sum + n, 0);
  label(ctx, `STARS ${totalStars}/36   ·   unlocked ${app.progress.unlocked}/12 kelir`, 640, 162, 16, PALETTE.teal, 'center');
  drawWayangFigure(ctx, 118, 300, 74, { color: '#120c30', facing: 1, phase: animT * 0.7, kind: 'dalang' });
  drawFlame(ctx, 168, 292, 20, animT);
  drawWayangFigure(ctx, 1162, 300, 74, { color: '#120c30', facing: -1, phase: animT * 0.7 + 2, kind: 'hunter', alert: 1 });

  // Winding path through the twelve screens.
  ctx.strokeStyle = 'rgba(255,215,106,0.55)';
  ctx.lineWidth = 4;
  ctx.setLineDash([2, 12]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const pos = stageNodePosition(i);
    if (i === 0) ctx.moveTo(pos.x, pos.y);
    else {
      const prev = stageNodePosition(i - 1);
      ctx.quadraticCurveTo((prev.x + pos.x) / 2, (prev.y + pos.y) / 2 + (i % 2 ? 26 : -26), pos.x, pos.y);
    }
  }
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 12; i++) {
    const stage = STAGE_CATALOG[i];
    const pos = stageNodePosition(i);
    const locked = i >= app.progress.unlocked;
    const selected = i === app.selectedStage;
    ctx.fillStyle = locked ? '#241b52' : selected ? '#6b4d1f' : '#2a2060';
    ctx.strokeStyle = selected ? PALETTE.gold : locked ? 'rgba(201,177,131,0.4)' : PALETTE.amber;
    ctx.lineWidth = selected ? 4 : 2.4;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, selected ? 47 : 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    if (locked) {
      ctx.font = `900 30px ${SANS}`;
      ctx.fillStyle = 'rgba(201,177,131,0.65)';
      ctx.fillText('🔒', pos.x, pos.y + 11);
    } else {
      ctx.font = `900 36px ${SERIF}`;
      ctx.fillStyle = PALETTE.parchment;
      ctx.fillText(String(i + 1), pos.x, pos.y + 13);
    }
    drawStars(ctx, pos.x, pos.y + 60, app.progress.stars[i] || 0, 11);
    label(ctx, stage.name, pos.x, pos.y - 54, 16, locked ? 'rgba(201,177,131,0.6)' : PALETTE.parchment, 'center');
    if (app.progress.bestTimes[i]) {
      label(ctx, formatClock(app.progress.bestTimes[i]), pos.x, pos.y + 34, 12.5, PALETTE.teal, 'center');
    }
  }

  const stage = STAGE_CATALOG[app.selectedStage];
  panel(ctx, { x: 160, y: 640, w: 960, h: 62 }, 'rgba(29,24,64,0.92)');
  label(ctx, `${app.selectedStage + 1}. ${stage.name} — ${stage.subtitle}`, 186, 668, 19, PALETTE.gold);
  label(ctx, `${stage.width}x${stage.height} maze · ${stage.keys} keys · ${stage.lanterns} lanterns · ${totalGuardianCount(stage)} guardians · par ${formatClock(stage.parSeconds)}`,
    186, 692, 15, PALETTE.parchment);
  const daily = mapButtonRect('daily');
  const help = mapButtonRect('help');
  const play = mapButtonRect('play');
  panel(ctx, daily, '#241b52');
  label(ctx, 'DAILY KELIR', daily.x + daily.w / 2, daily.y + 37, 18, PALETTE.teal, 'center');
  panel(ctx, help, '#241b52');
  label(ctx, 'HOW TO PLAY', help.x + help.w / 2, help.y + 37, 18, PALETTE.parchment, 'center');
  panel(ctx, play, '#6b4d1f');
  label(ctx, '▶  ENTER KELIR', play.x + play.w / 2, play.y + 38, 20, PALETTE.gold, 'center');
}

export function drawVictoryCard(ctx, app, animT) {
  const run = app.run;
  const result = run.result;
  ctx.fillStyle = 'rgba(10,7,32,0.72)';
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  panel(ctx, { x: 340, y: 84, w: 600, h: 628 }, '#1d1840');
  ctx.textAlign = 'center';
  ctx.font = `900 52px ${SERIF}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('KELIR CLEARED!', 640, 162);
  label(ctx, `${run.stage.name} — ${run.stage.subtitle}`, 640, 192, 18, PALETTE.parchment, 'center');
  drawStars(ctx, 640, 248, result.stars, 34);
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(852, 248, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `900 44px ${SERIF}`;
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(result.grade, 852, 264);
  label(ctx, 'GRADE', 852, 306, 13, PALETTE.parchmentDim, 'center');
  drawWayangFigure(ctx, 428, 262, 52, { color: '#120c30', facing: 1, phase: animT, kind: 'dalang' });
  drawFlame(ctx, 462, 254, 15, animT);

  const rows = [
    ['TIME', formatClock(run.time), `par ${formatClock(run.stage.parSeconds)}`],
    ['STEPS', String(run.steps), `${exploredPercent(run)}% map lit`],
    ['LANTERNS', `${run.lanternsGot}/${run.stage.lanterns}`, `best combo x${Math.min(run.bestCombo, 5)}`],
    ['KEYS', `${run.keysGot}/${run.stage.keys}`, run.deaths ? `caught ${run.deaths}x` : 'never caught'],
    ['OIL LEFT', `${Math.max(0, Math.ceil(run.oil))}`, `+${result.oilBonus} bonus`],
    ['TIME BONUS', `+${result.timeBonus}`, `lanterns +${result.lanternBonus}`],
  ];
  rows.forEach(([name, text, note], i) => {
    const y = 356 + i * 40;
    label(ctx, name, 420, y, 16, PALETTE.parchmentDim);
    value(ctx, text, 650, y + 2, 25, PALETTE.parchment, 'right');
    label(ctx, note, 676, y, 15, PALETTE.teal);
  });
  ctx.strokeStyle = 'rgba(255,215,106,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(420, 592);
  ctx.lineTo(860, 592);
  ctx.stroke();
  label(ctx, 'TOTAL SCORE', 420, 626, 18, PALETTE.gold);
  value(ctx, result.total.toLocaleString('en-US'), 860, 628, 34, PALETTE.gold, 'right');

  const buttons = [['next', 'NEXT KELIR ▶'], ['replay', 'REPLAY'], ['map', 'STAGE MAP']];
  for (const [name, text] of buttons) {
    const rect = victoryButtonRect(name);
    panel(ctx, rect, name === 'next' ? '#6b4d1f' : '#241b52');
    label(ctx, text, rect.x + rect.w / 2, rect.y + 34, 17, name === 'next' ? PALETTE.gold : PALETTE.parchment, 'center');
  }
}

export function drawHelpCard(ctx) {
  ctx.fillStyle = 'rgba(10,7,32,0.78)';
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  panel(ctx, { x: 290, y: 70, w: 700, h: 660 });
  ctx.textAlign = 'center';
  ctx.font = `900 42px ${SERIF}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('HOW TO PLAY', 640, 128);
  const lines = [
    ['GOAL', 'Collect every golden KEY, then reach the EXIT gate.'],
    ['MOVE', 'WASD / arrow keys, click a corridor to walk there, or touch.'],
    ['LAMP OIL', 'Oil drains with time. Lanterns, oil flasks and speed keep you lit.'],
    ['MAP', 'Explored corridors stay lit on the minimap. Fog hides the rest.'],
    ['1 COMPASS', 'Kompas Dalang draws the golden route to key or exit.'],
    ['2 FLARE', 'Minyak Lampu widens your light and reveals more map.'],
    ['3 KERIS', 'Keris Bayang freezes guardians near you for 4 seconds.'],
    ['4 THREAD', 'Benang Emas: press once to mark, again to snap back.'],
    ['5 GAMELAN', 'Gamelan Kecil lures guardians away with music.'],
    ['GUARDIANS', 'Patrollers walk beats. Hunters chase. Gatekeepers guard EXIT.'],
    ['HAZARDS', 'Thorn traps burn oil. Rotating gates swing shut. Portals fold space.'],
    ['SCORE', 'Lantern combos, keys, oil left and a fast time raise your grade.'],
  ];
  lines.forEach(([name, text], i) => {
    const y = 176 + i * 42;
    label(ctx, name, 340, y, 16, PALETTE.teal);
    label(ctx, text, 520, y, 16, PALETTE.parchment);
  });
  label(ctx, 'P pause · R restart · M mute · H help · Esc stage map', 640, 702, 16, PALETTE.gold, 'center');
}

export function drawPauseCard(ctx) {
  ctx.fillStyle = 'rgba(10,7,32,0.66)';
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  panel(ctx, { x: 440, y: 280, w: 400, h: 220 });
  ctx.textAlign = 'center';
  ctx.font = `900 48px ${SERIF}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('PAUSED', 640, 362);
  label(ctx, 'The lamp waits. Press P or tap RESUME.', 640, 404, 17, PALETTE.parchment, 'center');
  label(ctx, 'R restart kelir · Esc stage map', 640, 440, 15, PALETTE.parchmentDim, 'center');
}
