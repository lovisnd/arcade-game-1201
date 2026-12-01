// The screenshot scenes behind ?shot=title|play|storm|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (chase the lowest core, keep clear of mines), so the
// frame is what a short game really looks like and the same seed always
// gives the same frame.
import { FIELD, STEP } from './config.js';
import { KIND_MINE, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 40;
const STORM_SECONDS = 200;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.3;

/** Seconds until moving in `direction` runs the skiff into a mine; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - 96, Math.max(0, player.x + direction * 520 * t));
    for (const item of state.items) {
      if (item.kind !== KIND_MINE) continue;
      const y = item.y + item.speed * t;
      if (y + item.radius > 560 && y - item.radius < 620 && item.x < x + 96 + 14 && item.x + item.radius > x - 14) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the lowest core; else the one hit last. */
function autopilot(state, horizon) {
  const player = state.player;
  let core = null;
  for (const item of state.items) {
    if ((item.kind === 'core' || item.kind === 'golden') && (core === null || item.y > core.y)) core = item;
  }
  const target = core === null ? FIELD.width / 2 : core.x;
  const centre = player.x + 48;
  const wanted = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const direction of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (title, play, storm or end; any other name
 * is title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'storm' && name !== 'end') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.stepAmbient(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'end' ? END_LIMIT_SECONDS : name === 'storm' ? STORM_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  let stormFrames = -1;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, horizon), null, false, false);
    if (events & EVENT_OVER) break;
    // In the storm scene, play until wave 5's meteor storm is raging, then
    // hold the frame a few seconds into it.
    if (name === 'storm') {
      if (world.state.wave === 5 && world.state.storm && stormFrames === -1) stormFrames = 0;
      if (stormFrames >= 0) {
        stormFrames += 1;
        if (stormFrames > 5 / STEP) break;
      }
    }
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
