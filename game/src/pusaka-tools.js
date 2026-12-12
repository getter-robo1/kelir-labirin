// The five pusaka (heirloom tools): compass, lamp oil, shadow keris, golden thread, gamelan.
import { findCellPath } from './maze-generator.js';

export const PUSAKA_TOOLS = [
  { id: 'compass', name: 'Kompas Dalang', short: 'COMPASS', hotkey: '1', blurb: 'Shows the golden route' },
  { id: 'flare', name: 'Minyak Lampu', short: 'LAMP FLARE', hotkey: '2', blurb: 'Widens your lamplight' },
  { id: 'keris', name: 'Keris Bayang', short: 'KERIS', hotkey: '3', blurb: 'Freezes nearby guardians' },
  { id: 'thread', name: 'Benang Emas', short: 'GOLD THREAD', hotkey: '4', blurb: 'Mark, then snap back' },
  { id: 'gamelan', name: 'Gamelan Kecil', short: 'GAMELAN', hotkey: '5', blurb: 'Lures guardians away' },
];

export function startingCharges(stageIndex) {
  const bonus = stageIndex >= 5 ? 1 : 0;
  return [2 + bonus, 2, 1 + bonus, 1, 1 + bonus];
}

export function compassTarget(run) {
  const remainingKeys = run.keys.filter((key) => !key.taken);
  if (!remainingKeys.length) return { x: run.exit.x, y: run.exit.y, label: 'EXIT' };
  let best = null;
  let bestPath = null;
  for (const key of remainingKeys) {
    const path = findCellPath(run.maze, run.player.cellX, run.player.cellY, key.x, key.y, true);
    if (path && (!bestPath || path.length < bestPath.length)) {
      best = key;
      bestPath = path;
    }
  }
  return best ? { x: best.x, y: best.y, label: 'KEY' } : { x: run.exit.x, y: run.exit.y, label: 'EXIT' };
}

// Activate one pusaka. Returns a message for the HUD, or null when it cannot fire.
export function activatePusaka(run, toolIndex) {
  const tool = PUSAKA_TOOLS[toolIndex];
  if (!tool || run.finished) return null;
  if (tool.id === 'thread' && !run.threadMark) {
    run.threadMark = { x: run.player.cellX, y: run.player.cellY };
    run.threadTrail = [{ x: run.player.x, y: run.player.y }];
    run.events.push({ type: 'thread' });
    return 'Golden thread tied here. Press 4 again to snap back.';
  }
  if (run.charges[toolIndex] <= 0) {
    run.events.push({ type: 'denied' });
    return `${tool.name} is empty. Find a glowing charge pickup.`;
  }
  run.charges[toolIndex]--;

  if (tool.id === 'compass') {
    const target = compassTarget(run);
    run.compassPath = findCellPath(run.maze, run.player.cellX, run.player.cellY, target.x, target.y, true) || [];
    run.effects.compassSeconds = 4.5;
    run.events.push({ type: 'compass' });
    return `Kompas Dalang points to the nearest ${target.label}.`;
  }
  if (tool.id === 'flare') {
    run.effects.flareSeconds = 9;
    run.oil = Math.min(run.oilMax, run.oil + 6);
    run.events.push({ type: 'flare' });
    return 'Minyak Lampu flares: lamplight widens.';
  }
  if (tool.id === 'keris') {
    let frozen = 0;
    for (const guardian of run.guardians) {
      const dist = Math.hypot(guardian.x - run.player.x, guardian.y - run.player.y);
      if (dist <= 6.5) {
        guardian.frozenSeconds = Math.max(guardian.frozenSeconds, 4);
        frozen++;
      }
    }
    run.effects.kerisPulseSeconds = 0.7;
    run.events.push({ type: 'keris' });
    return frozen ? `Keris Bayang froze ${frozen} guardian${frozen > 1 ? 's' : ''}.` : 'Keris Bayang swings at empty shadow.';
  }
  if (tool.id === 'thread') {
    const mark = run.threadMark;
    run.threadMark = null;
    run.threadTrail = [];
    run.player.x = mark.x;
    run.player.y = mark.y;
    run.player.path = [];
    run.player.invulnerableSeconds = Math.max(run.player.invulnerableSeconds, 1.2);
    run.events.push({ type: 'thread' });
    return 'Benang Emas snaps you back to the marked junction.';
  }
  if (tool.id === 'gamelan') {
    let lured = 0;
    for (const guardian of run.guardians) {
      const dist = Math.hypot(guardian.x - run.player.x, guardian.y - run.player.y);
      if (dist <= 10) {
        guardian.distractedSeconds = Math.max(guardian.distractedSeconds, 5);
        guardian.path = [];
        guardian.repathSeconds = 0;
        lured++;
      }
    }
    run.effects.gamelanSeconds = 1.6;
    run.events.push({ type: 'gamelan' });
    return lured ? `Gamelan Kecil lures ${lured} guardian${lured > 1 ? 's' : ''} away.` : 'Gamelan notes echo through empty corridors.';
  }
  return null;
}
