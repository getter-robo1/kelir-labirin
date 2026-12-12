// Kelir Labirin boot: screens, camera, progress saving, and the main loop.
import { createRun, updateRun, orderWalkToCell, sayMessage } from './game-state.js';
import { activatePusaka } from './pusaka-tools.js';
import { drawMazeScene, screenToWorld } from './maze-renderer.js';
import {
  LAYOUT, drawBackdrop, drawHud, drawStageMap, drawVictoryCard, drawHelpCard, drawPauseCard,
  toolCardRect, hudButtonRect, stageNodePosition, mapButtonRect, victoryButtonRect,
} from './hud-renderer.js';
import { createInputController, pointInRect } from './input-controls.js';
import { createGamelanAudio } from './gamelan-audio.js';
import { setupScreenshotScene } from './screenshot-scenes.js';
import { dailyKelirSeed, hashSeedText } from './seeded-random.js';

const PROGRESS_KEY = 'kelir-labirin-progress-v1';
const canvas = document.getElementById('kelir-canvas');
const ctx = canvas.getContext('2d');
const audio = createGamelanAudio();

function freshProgress() {
  return { unlocked: 1, stars: Array(12).fill(0), bestTimes: Array(12).fill(null) };
}

function loadProgress() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(PROGRESS_KEY) || 'null');
    if (saved && Array.isArray(saved.stars) && Array.isArray(saved.bestTimes)) {
      return {
        unlocked: Math.max(1, Math.min(12, saved.unlocked || 1)),
        stars: Array.from({ length: 12 }, (_, i) => saved.stars[i] || 0),
        bestTimes: Array.from({ length: 12 }, (_, i) => saved.bestTimes[i] || null),
      };
    }
  } catch (error) {
    // Storage may be unavailable; the game still plays with fresh progress.
  }
  return freshProgress();
}

function saveProgress() {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(app.progress));
  } catch (error) {
    // Ignore storage failures (private mode, file protocol).
  }
}

const app = {
  screen: 'map',
  run: createRun(0, 0),
  progress: loadProgress(),
  selectedStage: 0,
  paused: false,
  helpOpen: false,
  muted: false,
  recordedFinish: false,
  animT: 0,
  shotMode: false,
};
app.selectedStage = Math.min(app.progress.unlocked - 1, 11);
app.run = createRun(app.selectedStage, 0);

function startStage(stageIndex, seedSalt = 0, seedOverride = null) {
  app.run = createRun(stageIndex, seedSalt, seedOverride);
  app.selectedStage = stageIndex;
  app.screen = 'play';
  app.paused = false;
  app.helpOpen = false;
  app.recordedFinish = false;
  input.clearHeld();
}

function startDailyKelir() {
  const seed = dailyKelirSeed();
  const stageIndex = hashSeedText(seed) % 12;
  startStage(stageIndex, 0, seed);
  sayMessage(app.run, `Daily Kelir ${seed}: same maze for every dalang today.`, 5);
}

function usePusaka(toolIndex) {
  if (app.screen !== 'play' || app.paused || app.helpOpen || app.run.finished) return;
  const message = activatePusaka(app.run, toolIndex);
  if (message) sayMessage(app.run, message, 3.6);
  drainEvents();
}

function drainEvents() {
  for (const event of app.run.events) audio.play(event.type);
  app.run.events.length = 0;
}

function recordFinishIfNeeded() {
  if (!app.run.finished || app.recordedFinish) return;
  app.recordedFinish = true;
  const index = app.run.stageIndex;
  app.progress.stars[index] = Math.max(app.progress.stars[index] || 0, app.run.result.stars);
  const previousBest = app.progress.bestTimes[index];
  if (!previousBest || app.run.time < previousBest) app.progress.bestTimes[index] = Math.round(app.run.time);
  app.progress.unlocked = Math.max(app.progress.unlocked, Math.min(12, index + 2));
  saveProgress();
}

function toggleMute() {
  app.muted = !app.muted;
  audio.setMuted(app.muted);
}

function handleKeyDown(key) {
  audio.unlock();
  if (app.helpOpen) {
    if (key === 'h' || key === 'escape' || key === 'enter') app.helpOpen = false;
    return;
  }
  if (app.screen === 'map') {
    if (key === 'arrowright' || key === 'd') {
      app.selectedStage = Math.min(app.progress.unlocked - 1, app.selectedStage + 1);
    } else if (key === 'arrowleft' || key === 'a') {
      app.selectedStage = Math.max(0, app.selectedStage - 1);
    } else if (key === 'enter' || key === ' ') {
      startStage(app.selectedStage, 0);
    } else if (key === 'h') {
      app.helpOpen = true;
    }
    return;
  }
  if (app.run.finished) {
    if (key === 'enter') startStage(Math.min(11, app.run.stageIndex + 1), 0);
    else if (key === 'r') startStage(app.run.stageIndex, app.run.seedSalt, app.run.seed);
    else if (key === 'escape') app.screen = 'map';
    return;
  }
  if (key >= '1' && key <= '5') usePusaka(Number(key) - 1);
  else if (key === 'p') app.paused = !app.paused;
  else if (key === 'h') app.helpOpen = true;
  else if (key === 'm') toggleMute();
  else if (key === 'r') startStage(app.run.stageIndex, app.run.seedSalt, app.run.seed);
  else if (key === 'escape') {
    if (app.paused) app.paused = false;
    else app.screen = 'map';
  }
}

function handlePointer(x, y) {
  audio.unlock();
  if (app.helpOpen) {
    app.helpOpen = false;
    return;
  }
  if (app.screen === 'map') {
    for (let i = 0; i < 12; i++) {
      const pos = stageNodePosition(i);
      if (Math.hypot(x - pos.x, y - pos.y) <= 48 && i < app.progress.unlocked) {
        if (app.selectedStage === i) startStage(i, 0);
        else app.selectedStage = i;
        return;
      }
    }
    if (pointInRect(x, y, mapButtonRect('play'))) startStage(app.selectedStage, 0);
    else if (pointInRect(x, y, mapButtonRect('daily'))) startDailyKelir();
    else if (pointInRect(x, y, mapButtonRect('help'))) app.helpOpen = true;
    return;
  }
  if (app.run.finished) {
    if (pointInRect(x, y, victoryButtonRect('next'))) startStage(Math.min(11, app.run.stageIndex + 1), 0);
    else if (pointInRect(x, y, victoryButtonRect('replay'))) startStage(app.run.stageIndex, app.run.seedSalt, app.run.seed);
    else if (pointInRect(x, y, victoryButtonRect('map'))) app.screen = 'map';
    return;
  }
  for (let i = 0; i < 5; i++) {
    if (pointInRect(x, y, toolCardRect(i))) {
      usePusaka(i);
      return;
    }
  }
  if (pointInRect(x, y, hudButtonRect('pause'))) { app.paused = !app.paused; return; }
  if (pointInRect(x, y, hudButtonRect('help'))) { app.helpOpen = true; return; }
  if (pointInRect(x, y, hudButtonRect('sound'))) { toggleMute(); return; }
  if (pointInRect(x, y, hudButtonRect('map'))) { app.screen = 'map'; return; }
  const view = currentView();
  if (pointInRect(x, y, view) && !app.paused) {
    const world = screenToWorld(view, x, y);
    const cellX = Math.max(0, Math.min(app.run.maze.width - 1, Math.round(world.x)));
    const cellY = Math.max(0, Math.min(app.run.maze.height - 1, Math.round(world.y)));
    if (!orderWalkToCell(app.run, cellX, cellY)) {
      sayMessage(app.run, 'No open route there right now — a rotating gate may be shut.', 2.6);
    }
  }
}

const input = createInputController(canvas, { onKeyDown: handleKeyDown, onPointer: handlePointer });

function currentView() {
  const base = LAYOUT.viewport;
  const cellsWide = base.w / base.cell;
  const cellsHigh = base.h / base.cell;
  const maze = app.run.maze;
  const clampCam = (value, size, span) => {
    if (size <= span) return (size - 1) / 2;
    return Math.max(span / 2 - 0.5, Math.min(size - span / 2 - 0.5, value));
  };
  let camX = clampCam(app.run.player.x, maze.width, cellsWide);
  let camY = clampCam(app.run.player.y, maze.height, cellsHigh);
  if (app.run.shakeSeconds > 0 && !app.shotMode) {
    camX += (Math.random() - 0.5) * 0.14;
    camY += (Math.random() - 0.5) * 0.14;
  }
  return { ...base, camX, camY };
}

function render() {
  drawBackdrop(ctx, app.animT);
  if (app.screen === 'map') {
    drawStageMap(ctx, app, app.animT);
  } else {
    drawMazeScene(ctx, app.run, currentView(), app.animT);
    drawHud(ctx, app, app.animT);
    if (app.run.flashSeconds > 0) {
      ctx.fillStyle = `rgba(255,46,77,${Math.min(0.32, app.run.flashSeconds * 0.7)})`;
      ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
    }
    if (app.run.finished) drawVictoryCard(ctx, app, app.animT);
    else if (app.paused) drawPauseCard(ctx);
  }
  if (app.helpOpen) drawHelpCard(ctx);
}

let lastTimestamp = performance.now();
function frame(timestamp) {
  const dt = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
  lastTimestamp = timestamp;
  if (!app.shotMode) {
    app.animT += dt;
    if (app.screen === 'play' && !app.paused && !app.helpOpen && !app.run.finished) {
      updateRun(app.run, dt, input.direction());
      drainEvents();
      recordFinishIfNeeded();
    }
  }
  render();
  window.requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName && setupScreenshotScene(app, shotName)) {
  app.shotMode = true;
  app.animT = 2.35;
} else if (params.get('stage')) {
  const stageIndex = Math.max(0, Math.min(11, Number(params.get('stage')) - 1 || 0));
  startStage(stageIndex, Number(params.get('salt') || 0));
}

// Small handle for automated verification: real state, real simulation steps.
window.__kelirLabirin = {
  app,
  startStage,
  usePusaka,
  simulate(seconds, direction = { x: 1, y: 0 }) {
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) updateRun(app.run, 1 / 60, direction);
    drainEvents();
    recordFinishIfNeeded();
    render();
    return {
      screen: app.screen,
      player: { x: app.run.player.x, y: app.run.player.y },
      steps: app.run.steps,
      time: app.run.time,
      oil: app.run.oil,
      explored: app.run.explored.size,
      finished: app.run.finished,
    };
  },
};

render();
window.requestAnimationFrame(frame);
