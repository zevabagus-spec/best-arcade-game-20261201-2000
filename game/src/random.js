// Prism Panic — a tiny seeded random number generator (mulberry32).
// Live play seeds it from the clock; screenshot staging seeds it with a fixed
// number so a staged scene renders the same way every time.

export function createRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) drawn from rng. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** An integer in [min, max] drawn from rng. */
export function rangeInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One element of items, drawn from rng. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
