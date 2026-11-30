// A small seeded random number generator (mulberry32): the same seed gives the
// same wilds, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let state = seed | 0;
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    /** A float in [0, 1). */
    next,
    /** An integer in [min, max). */
    int(min, max) {
      return min + Math.floor(next() * (max - min));
    },
    /** A float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** One element of `items`, uniformly. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
  };
}
