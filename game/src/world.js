// The world: everything that happens in a game. The skiff catches falling
// energy cores and dodges void mines; a catch feeds the combo, a miss or a
// mine breaks it, and each wave falls faster and thicker than the last.
// Events are returned as a bitmask so the loop can play sounds and announce.
import {
  BEST_KEY,
  FIELD,
  PLAYER,
  LIVES,
  STEP,
  waveCoreQuota,
  coreSpeedRange,
  spawnInterval,
  mineChance,
  GOLDEN_CHANCE,
  PICKUP_CHANCE,
  comboMultiplier,
  CORE_POINTS,
  GOLDEN_POINTS,
  NEAR_MISS_POINTS,
  NEAR_MISS_DISTANCE,
} from './config.js';

export const KIND_CORE = 'core';
export const KIND_GOLDEN = 'golden';
export const KIND_MINE = 'mine';
export const KIND_SHIELD = 'shield';
export const KIND_MAGNET = 'magnet';

export const EVENT_CATCH = 1;
export const EVENT_GOLDEN = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_MISS = 32;
export const EVENT_NEAR_MISS = 64;
export const EVENT_PICKUP = 128;
export const EVENT_DASH = 256;

const STAR_COUNT = 90;

/** Fresh state for a new game; the starfield lives here so shots replay it. */
export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      score: 0,
      best: 0,
      lives: LIVES,
      wave: 1,
      combo: 0,
      multiplier: 1,
      spawnedInWave: 0,
      spawnTimer: 0.6,
      storm: false,
      stormTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      shield: false,
      magnetTimer: 0,
      shake: 0,
      banner: 0,
      bannerText: '',
      player: { x: FIELD.width / 2 - PLAYER.width / 2, vx: 0 },
      items: [],
      particles: [],
      texts: [],
      stars: Array.from({ length: STAR_COUNT }, (_, i) => ({
        x: random.range(0, FIELD.width),
        y: random.range(0, FIELD.height),
        depth: random.range(0.2, 1),
        size: random.range(0.6, 2.2),
        twinkle: random.range(0, Math.PI * 2),
        layer: i % 3,
      })),
    };
  }

  function spawnItem() {
    const wave = state.wave;
    const roll = random.next();
    let kind = KIND_CORE;
    if (roll < PICKUP_CHANCE) kind = random.chance(0.5) ? KIND_SHIELD : KIND_MAGNET;
    else if (roll < PICKUP_CHANCE + mineChance(wave)) kind = KIND_MINE;
    else if (random.chance(GOLDEN_CHANCE)) kind = KIND_GOLDEN;
    const range = coreSpeedRange(wave);
    const speed = random.range(range.min, range.max) * (kind === KIND_GOLDEN ? 1.45 : 1);
    const radius = kind === KIND_MINE ? 16 : kind === KIND_GOLDEN ? 13 : 11;
    state.items.push({
      kind,
      x: random.range(radius + 8, FIELD.width - radius - 8),
      y: -radius * 2,
      radius,
      speed,
      spin: random.range(-2.4, 2.4),
      angle: random.range(0, Math.PI * 2),
      wobble: random.range(0, Math.PI * 2),
      wobbleSpeed: random.range(0.6, 1.8),
      scored: false,
    });
    if (kind === KIND_CORE || kind === KIND_GOLDEN) state.spawnedInWave += 1;
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const velocity = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 40,
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        size: random.range(2, 5),
        colour,
      });
    }
  }

  function floatText(x, y, text, colour) {
    state.texts.push({ x, y, text, colour, life: 0.9, maxLife: 0.9 });
  }

  function startWave(wave) {
    state.wave = wave;
    state.spawnedInWave = 0;
    state.storm = wave % 5 === 0;
    state.stormTimer = state.storm ? 6 : 0;
    state.banner = 1.6;
    state.bannerText = state.storm ? `WAVE ${wave} — METEOR STORM` : `WAVE ${wave}`;
  }

  function reset() {
    const stars = state.stars;
    const fresh = freshState();
    fresh.stars = stars;
    Object.assign(state, fresh);
    startWave(1);
    state.banner = 2.2;
    state.bannerText = 'WAVE 1 — CATCH THE CORES';
  }

  /**
   * Advance the world one fixed step. `move` is -1, 0 or 1 from the keys;
   * `mouseX` steers toward the pointer when given. Returns event flags.
   */
  function step(dt, move, mouseX, dash, attract) {
    let events = 0;
    const player = state.player;

    // --- the skiff: keys steer, the mouse pulls, a dash bursts and pulls cores in.
    if (state.dashCooldown > 0) state.dashCooldown -= dt;
    if (dash && state.dashCooldown <= 0 && state.dashTimer <= 0) {
      state.dashTimer = PLAYER.dashTime;
      state.dashCooldown = PLAYER.dashCooldown;
      events |= EVENT_DASH;
    }
    const speed = state.dashTimer > 0 ? PLAYER.dashSpeed : PLAYER.speed;
    if (state.dashTimer > 0) state.dashTimer -= dt;
    if (mouseX !== null && mouseX !== undefined) {
      const centre = player.x + PLAYER.width / 2;
      const delta = mouseX - centre;
      player.x += Math.max(-speed * dt, Math.min(speed * dt, delta));
    } else if (move !== 0) {
      player.x += move * speed * dt;
    }
    player.x = Math.max(0, Math.min(FIELD.width - PLAYER.width, player.x));
    player.vx = move;

    // --- spawning: a steady fall, doubled during a meteor storm.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnItem();
      if (state.storm) spawnItem();
      state.spawnTimer = spawnInterval(state.wave) * random.range(0.75, 1.25);
    }
    if (state.storm) {
      state.stormTimer -= dt;
      if (state.stormTimer <= 0) state.storm = false;
    }
    if (state.spawnedInWave >= waveCoreQuota(state.wave)) {
      startWave(state.wave + 1);
      events |= EVENT_WAVE;
    }

    // --- falling things: drift, wobble, magnet pull, catch or miss at the scoop.
    const scoopX = player.x + PLAYER.width / 2;
    const scoopY = PLAYER.y - 6;
    const magnet = state.magnetTimer > 0 || state.dashTimer > 0;
    for (let i = state.items.length - 1; i >= 0; i -= 1) {
      const item = state.items[i];
      item.y += item.speed * dt;
      item.angle += item.spin * dt;
      item.wobble += item.wobbleSpeed * dt;
      item.x += Math.sin(item.wobble) * 14 * dt;
      if (magnet && (item.kind === KIND_CORE || item.kind === KIND_GOLDEN)) {
        const dx = scoopX - item.x;
        const dy = scoopY - item.y;
        const distance = Math.hypot(dx, dy);
        if (distance < PLAYER.magnetRadius && distance > 1) {
          const pull = (state.dashTimer > 0 ? 620 : 320) * dt;
          item.x += (dx / distance) * pull;
          item.y += (dy / distance) * pull;
        }
      }
      const dx = item.x - scoopX;
      const dy = item.y - scoopY;
      const caught = Math.abs(dx) < PLAYER.width / 2 + item.radius && Math.abs(dy) < 34;
      if (caught) {
        if (item.kind === KIND_MINE) {
          if (state.shield) {
            state.shield = false;
            burst(item.x, item.y, '#7dd3fc', 22, 260);
            floatText(item.x, item.y - 20, 'SHIELD HELD!', '#7dd3fc');
            events |= EVENT_PICKUP;
          } else {
            state.lives -= 1;
            state.combo = 0;
            state.multiplier = 1;
            state.shake = 14;
            burst(item.x, item.y, '#f87171', 34, 340);
            burst(scoopX, scoopY, '#fca5a5', 18, 220);
            floatText(scoopX, scoopY - 30, 'HULL HIT!', '#f87171');
            events |= EVENT_HIT;
            if (state.lives <= 0) events |= EVENT_OVER;
          }
        } else if (item.kind === KIND_SHIELD) {
          state.shield = true;
          burst(item.x, item.y, '#7dd3fc', 18, 200);
          floatText(item.x, item.y - 20, 'SHIELD UP', '#7dd3fc');
          events |= EVENT_PICKUP;
        } else if (item.kind === KIND_MAGNET) {
          state.magnetTimer = 6;
          burst(item.x, item.y, '#f0abfc', 18, 200);
          floatText(item.x, item.y - 20, 'MAGNET 6s', '#f0abfc');
          events |= EVENT_PICKUP;
        } else {
          const golden = item.kind === KIND_GOLDEN;
          state.combo += 1;
          state.multiplier = comboMultiplier(state.combo);
          const points = (golden ? GOLDEN_POINTS : CORE_POINTS) * state.multiplier;
          state.score += points;
          burst(item.x, item.y, golden ? '#fbbf24' : '#22d3ee', golden ? 26 : 14, golden ? 300 : 200);
          floatText(item.x, item.y - 16, `+${points}`, golden ? '#fbbf24' : '#a5f3fc');
          if (state.multiplier >= 4) floatText(scoopX, scoopY - 44, `COMBO x${state.multiplier}`, '#fde68a');
          events |= golden ? EVENT_GOLDEN : EVENT_CATCH;
        }
        state.items.splice(i, 1);
        continue;
      }
      if (item.y - item.radius > FIELD.height) {
        if (item.kind === KIND_CORE || item.kind === KIND_GOLDEN) {
          if (state.combo >= 4) floatText(scoopX, scoopY - 44, 'COMBO LOST', '#94a3b8');
          state.combo = 0;
          state.multiplier = 1;
          events |= EVENT_MISS;
        } else if (item.kind === KIND_MINE && !item.scored) {
          // A mine that slips past the skiff is a near miss worth a little.
          const near = Math.abs(item.x - scoopX) < PLAYER.width / 2 + NEAR_MISS_DISTANCE;
          if (near) {
            state.score += NEAR_MISS_POINTS;
            floatText(item.x, FIELD.height - 60, `NEAR MISS +${NEAR_MISS_POINTS}`, '#c4b5fd');
            events |= EVENT_NEAR_MISS;
          }
        }
        state.items.splice(i, 1);
      }
    }

    // --- timers, particles, floating text, shake decay.
    if (state.magnetTimer > 0) state.magnetTimer -= dt;
    if (state.banner > 0) state.banner -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 40 * dt);
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.texts.length - 1; i >= 0; i -= 1) {
      const t = state.texts[i];
      t.y -= 42 * dt;
      t.life -= dt;
      if (t.life <= 0) state.texts.splice(i, 1);
    }
    // Thruster sparks while the skiff moves.
    if ((move !== 0 || (mouseX !== null && mouseX !== undefined)) && random.chance(0.5)) {
      state.particles.push({
        x: scoopX + random.range(-14, 14),
        y: PLAYER.y + PLAYER.height - 2,
        vx: random.range(-20, 20),
        vy: random.range(60, 140),
        life: random.range(0.2, 0.4),
        maxLife: 0.4,
        size: random.range(1.5, 3),
        colour: '#f59e0b',
      });
    }
    return events;
  }

  /** Idle drift behind the title screen: stars twinkle, a few cores fall. */
  function stepAmbient(dt) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnItem();
      state.spawnTimer = 1.1;
    }
    for (let i = state.items.length - 1; i >= 0; i -= 1) {
      const item = state.items[i];
      item.y += item.speed * 0.6 * dt;
      item.angle += item.spin * dt;
      if (item.y - item.radius > FIELD.height) state.items.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  return {
    state,
    reset,
    step,
    stepAmbient,
    get bestKey() {
      return BEST_KEY;
    },
  };
}

export { STEP };
