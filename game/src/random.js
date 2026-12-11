// Seeded random source. The seed decides the pass: regions, the quest, where the gear and the
// quest's target sit, and how the pass changes when you walk back. Two runs of one seed see the
// same mountain.

export function createRandom(seed) {
  let a = (seed ^ 0x9e3779b9) | 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n). */
export function randInt(random, n) {
  return Math.floor(random() * n) % Math.max(1, n);
}

/** A random element of an array. */
export function pick(random, items) {
  return items[randInt(random, items.length)];
}

/** A shuffled copy of an array (Fisher-Yates on the seeded source). */
export function shuffled(random, items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randInt(random, i + 1);
    const hold = copy[i];
    copy[i] = copy[j];
    copy[j] = hold;
  }
  return copy;
}
