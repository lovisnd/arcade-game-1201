// A tiny seeded random source (mulberry32) so a screenshot seed always
// replays the same falling pattern, and live play can take a fresh one.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with probability p. */
    chance(p) {
      return next() < p;
    },
    /** One element of an array, uniformly. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** Restart the stream from a new seed (replays the same pattern again). */
    reseed(newSeed) {
      state = (newSeed >>> 0) || 1;
    },
  };
}
