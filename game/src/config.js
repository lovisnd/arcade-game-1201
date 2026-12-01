// STARFALL SALVAGE — tuning constants. One place holds every number that
// shapes the feel, so balancing is editing this file, not hunting through logic.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;

export const PLAYER = {
  width: 96,
  height: 30,
  y: 588,
  speed: 520,
  dashSpeed: 1500,
  dashTime: 0.22,
  dashCooldown: 1.4,
  magnetRadius: 170,
};

export const LIVES = 3;
export const BEST_KEY = 'starfall-salvage-best';

// A wave ends after this many cores have been spawned; the count grows per wave.
export function waveCoreQuota(wave) {
  return 14 + wave * 4;
}
// Falling speed range (px/s) for cores, scaled by wave.
export function coreSpeedRange(wave) {
  const base = 130 + wave * 16;
  return { min: base, max: base + 110 };
}
// Seconds between spawns, shrinking as waves climb.
export function spawnInterval(wave) {
  return Math.max(0.3, 0.8 - wave * 0.055);
}
// Chance a spawn is a mine instead of a core; climbs with the wave.
export function mineChance(wave) {
  return Math.min(0.34, 0.1 + wave * 0.022);
}
// Chance a core is golden (fast, worth 50); rare at every wave.
export const GOLDEN_CHANCE = 0.07;
// Chance a spawn is a pickup (shield or magnet) instead of anything else.
export const PICKUP_CHANCE = 0.05;

// Combo: every 4 catches without a miss raises the multiplier, up to x8.
export function comboMultiplier(combo) {
  return Math.min(8, 1 + Math.floor(combo / 4));
}
export const CORE_POINTS = 10;
export const GOLDEN_POINTS = 50;
export const NEAR_MISS_POINTS = 5;
export const NEAR_MISS_DISTANCE = 30;
