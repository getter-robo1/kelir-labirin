// The twelve kelir (shadow screens): grid, guardians, keys and tools grow stage by stage.
export const STAGE_CATALOG = [
  { name: 'Kelir Pertama', subtitle: 'First Screen', width: 11, height: 8, keys: 1, lanterns: 6, patrollers: 1, hunters: 0, gatekeepers: 0, traps: 2, gates: 0, portals: 0, oilSeconds: 150, parSeconds: 75 },
  { name: 'Sungai Bengawan', subtitle: 'River of Shadows', width: 13, height: 9, keys: 1, lanterns: 7, patrollers: 1, hunters: 0, gatekeepers: 0, traps: 3, gates: 1, portals: 0, oilSeconds: 165, parSeconds: 90 },
  { name: 'Hutan Dandaka', subtitle: 'Forest of Exile', width: 14, height: 10, keys: 2, lanterns: 8, patrollers: 2, hunters: 0, gatekeepers: 0, traps: 4, gates: 1, portals: 1, oilSeconds: 180, parSeconds: 105 },
  { name: 'Gua Kiskenda', subtitle: 'Cave of the Monkey King', width: 15, height: 10, keys: 2, lanterns: 8, patrollers: 2, hunters: 1, gatekeepers: 0, traps: 5, gates: 2, portals: 1, oilSeconds: 190, parSeconds: 115 },
  { name: 'Taman Soka', subtitle: 'Garden of Sorrow', width: 17, height: 11, keys: 2, lanterns: 9, patrollers: 2, hunters: 1, gatekeepers: 0, traps: 6, gates: 2, portals: 1, oilSeconds: 205, parSeconds: 130 },
  { name: 'Alengka Terbakar', subtitle: 'Burning Alengka', width: 19, height: 12, keys: 2, lanterns: 10, patrollers: 2, hunters: 1, gatekeepers: 1, traps: 7, gates: 3, portals: 1, oilSeconds: 220, parSeconds: 145 },
  { name: 'Jembatan Situbanda', subtitle: 'Bridge to the Island', width: 20, height: 13, keys: 3, lanterns: 10, patrollers: 3, hunters: 1, gatekeepers: 1, traps: 8, gates: 3, portals: 2, oilSeconds: 235, parSeconds: 160 },
  { name: 'Istana Indraprastha', subtitle: 'Palace of Illusions', width: 21, height: 13, keys: 3, lanterns: 11, patrollers: 3, hunters: 2, gatekeepers: 1, traps: 9, gates: 3, portals: 2, oilSeconds: 250, parSeconds: 175 },
  { name: 'Medan Kurukshetra', subtitle: 'Field of the Great War', width: 23, height: 14, keys: 3, lanterns: 12, patrollers: 3, hunters: 2, gatekeepers: 1, traps: 10, gates: 4, portals: 2, oilSeconds: 265, parSeconds: 190 },
  { name: 'Gunung Mahameru', subtitle: 'Mountain of the Gods', width: 24, height: 15, keys: 3, lanterns: 12, patrollers: 4, hunters: 2, gatekeepers: 1, traps: 11, gates: 4, portals: 2, oilSeconds: 280, parSeconds: 205 },
  { name: 'Samudra Mantana', subtitle: 'Churning of the Ocean', width: 26, height: 16, keys: 4, lanterns: 13, patrollers: 4, hunters: 3, gatekeepers: 1, traps: 12, gates: 5, portals: 2, oilSeconds: 300, parSeconds: 225 },
  { name: 'Kelir Terakhir', subtitle: 'The Final Screen', width: 28, height: 17, keys: 4, lanterns: 14, patrollers: 4, hunters: 3, gatekeepers: 2, traps: 14, gates: 6, portals: 3, oilSeconds: 330, parSeconds: 255 },
];

export function stageSeedFor(stageIndex, salt = 0) {
  return `kelir-stage-${stageIndex + 1}-salt-${salt}`;
}

export function totalGuardianCount(stage) {
  return stage.patrollers + stage.hunters + stage.gatekeepers;
}
