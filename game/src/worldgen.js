// Generation of the seeded mountain pass. Nine regions form a west-east chain: the traveller
// starts in region 1 (the foot of the pass), the high regions hold the quest's end, and each seed
// lays one quest - recover a relic, break a curse or drive out a beast - with a true clue, gear
// that gates danger, and decoys that punish guesswork.

import { MAP, QUEST_KINDS } from './config.js';
import { pick, randInt, shuffled } from './random.js';

/** Terrain glyph vocabulary. Walls are ^ (peaks) and % (rock), floors are . and , (scree). */
export const TERRAIN = {
  peak: '^',
  rock: '%',
  floor: '.',
  scree: ',',
  chasm: '~',
  dark: '#',
  fog: '"',
  cold: '*',
  exit: '>',
};

const REGION_NAMES = [
  'the foot of the pass', 'the pine terrace', 'the stone bridge', 'the hanging valley',
  'the high shelf', 'the narrow crest', 'the cloud hollow', 'the last col', 'the summit court',
];

/**
 * Carve one region: a rocky floor between two peak walls, with a path that always links its west
 * and east doors, hazards the seed scatters, and the region's exits to its neighbours.
 */
function carveRegion(random, index) {
  const cols = MAP.cols;
  const rows = MAP.rows;
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    const row = [];
    for (let x = 0; x < cols; x += 1) row.push(x === 0 || x === cols - 1 || y === 0 || y === rows - 1 ? TERRAIN.peak : TERRAIN.floor);
    cells.push(row);
  }
  // A wandering ridge: bands of rock the path must thread around.
  const bands = 3 + randInt(random, 3);
  for (let b = 0; b < bands; b += 1) {
    const y = 2 + randInt(random, rows - 4);
    const from = 2 + randInt(random, cols - 10);
    const len = 6 + randInt(random, 14);
    for (let x = from; x < Math.min(cols - 2, from + len); x += 1) cells[y][x] = TERRAIN.rock;
    if (random() < 0.5) cells[Math.max(1, y - 1)][from + randInt(random, len)] = TERRAIN.rock;
  }
  // Hazards, laid on floor cells so the path stays walkable: each is gear-gated.
  const hazardBudget = { chasm: 0, dark: 0, fog: 0, cold: 0 };
  const hazardCount = 1 + randInt(random, 2 + Math.min(3, index));
  const kinds = shuffled(random, ['chasm', 'dark', 'fog', 'cold']);
  for (let h = 0; h < hazardCount; h += 1) hazardBudget[kinds[h]] += 1;
  const hazards = [];
  for (const kind of Object.keys(hazardBudget)) {
    for (let n = 0; n < hazardBudget[kind]; n += 1) {
      for (let tries = 0; tries < 40; tries += 1) {
        const x = 2 + randInt(random, cols - 4);
        const y = 2 + randInt(random, rows - 4);
        if (cells[y][x] === TERRAIN.floor) {
          cells[y][x] = kind === 'chasm' ? TERRAIN.chasm : kind === 'dark' ? TERRAIN.dark : kind === 'fog' ? TERRAIN.fog : TERRAIN.cold;
          hazards.push({ x, y, kind });
          break;
        }
      }
    }
  }
  // Doors: west and east at mid height; the chain's ends face the void on one side.
  const doorY = 3 + randInt(random, rows - 6);
  const west = index > 0;
  const east = index < 8;
  if (west) cells[doorY][1] = TERRAIN.floor;
  if (east) cells[doorY][cols - 2] = TERRAIN.floor;
  // A guaranteed straight corridor at the door height so west and east always connect.
  for (let x = 2; x < cols - 2; x += 1) if (cells[doorY][x] === TERRAIN.rock) cells[doorY][x] = TERRAIN.scree;
  return {
    index,
    name: REGION_NAMES[index],
    cells,
    hazards,
    doorY,
    west,
    east,
    /** Things placed on this region: gear, the clue, decoys, the beast, the shrine or the relic. */
    features: [],
  };
}

/** The first free floor cell of a region, scanning from a seeded point. */
function freeCell(region, random, avoid) {
  const cols = MAP.cols;
  const rows = MAP.rows;
  for (let tries = 0; tries < 200; tries += 1) {
    const x = 2 + randInt(random, cols - 4);
    const y = 2 + randInt(random, rows - 4);
    const glyph = region.cells[y][x];
    const taken = region.features.some((f) => f.x === x && f.y === y);
    const reserved = (avoid ?? []).some((a) => a.x === x && a.y === y);
    if ((glyph === TERRAIN.floor || glyph === TERRAIN.scree) && !taken && !reserved) return { x, y };
  }
  return { x: 2, y: region.doorY };
}

/**
 * Build the whole pass for a seed: nine regions, one quest, the true clue, the gear that gates
 * the run's dangers, decoy targets, and the traveller's start.
 */
export function createPass(random) {
  const regions = [];
  for (let i = 0; i < 9; i += 1) regions.push(carveRegion(random, i));
  const quest = pick(random, QUEST_KINDS);
  // Gear: the quest's key item plus two of the hazard gears, spread over the first six regions.
  const questGear = quest === 'beast' ? 'spear' : quest === 'curse' ? 'charm' : 'rope';
  const others = shuffled(random, ['lantern', 'cloak', 'rope', 'charm', 'spear'].filter((g) => g !== questGear)).slice(0, 2);
  const gearNames = [questGear, ...others];
  const placed = [];
  gearNames.forEach((name) => {
    const region = regions[randInt(random, 6)];
    const at = freeCell(region, random, placed);
    region.features.push({ kind: 'gear', name, x: at.x, y: at.y });
    placed.push(at);
  });
  // The quest's target lives in the last three regions; decoys in the first six.
  const endRegion = regions[6 + randInt(random, 3)];
  const targetAt = freeCell(endRegion, random, placed);
  const target = quest === 'relic'
    ? { kind: 'relic', x: targetAt.x, y: targetAt.y }
    : quest === 'curse'
      ? { kind: 'shrine', x: targetAt.x, y: targetAt.y }
      : { kind: 'beast', x: targetAt.x, y: targetAt.y };
  endRegion.features.push(target);
  placed.push(targetAt);
  // Decoys: two false relics / shrines / lairs that answer wrongly without the true clue.
  const decoyKind = quest === 'relic' ? 'decoy-relic' : quest === 'curse' ? 'decoy-shrine' : 'decoy-beast';
  for (let d = 0; d < 2; d += 1) {
    const region = regions[randInt(random, 6)];
    const at = freeCell(region, random, placed);
    region.features.push({ kind: decoyKind, x: at.x, y: at.y });
    placed.push(at);
  }
  // The true clue: an inscription that names the region where the true target sits. One false
  // inscription lies, so the clue must be read against the pass itself.
  const clueRegion = regions[1 + randInt(random, 5)];
  const clueAt = freeCell(clueRegion, random, placed);
  const lieRegion = regions[randInt(random, 6)];
  clueRegion.features.push({ kind: 'clue', truth: endRegion.index, x: clueAt.x, y: clueAt.y });
  placed.push(clueAt);
  lieRegion.features.push({ kind: 'lie', truth: lieRegion.index, x: clueAt.x, y: clueAt.y === 2 ? 3 : 2 });
  // The traveller starts in the south-west.
  const start = { region: 0, x: 2, y: regions[0].doorY };
  return { quest, regions, start, targetRegion: endRegion.index };
}
