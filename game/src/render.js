// Everything drawn: the neon debris field, the salvage skiff, falling cores
// and mines, particles, and every screen — title, play HUD, pause and game
// over. The HUD is drawn on the canvas so a screenshot always shows it:
// score across the top, lives in the top-left corner, wave top-right.
import { FIELD, PLAYER, LIVES } from './config.js';
import { KIND_CORE, KIND_GOLDEN, KIND_MINE, KIND_SHIELD, KIND_MAGNET } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const COLOURS = {
  core: '#22d3ee',
  golden: '#fbbf24',
  mine: '#f87171',
  shield: '#7dd3fc',
  magnet: '#f0abfc',
};

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  let time = 0;

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * window.devicePixelRatio);
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
    context.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawBackground(state) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, '#0b1026');
    gradient.addColorStop(0.55, '#131a3d');
    gradient.addColorStop(1, '#1e1040');
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // A dim planet glow low on the horizon and two drifting nebula blobs.
    const planet = context.createRadialGradient(760, 700, 20, 760, 700, 260);
    planet.addColorStop(0, 'rgba(56, 189, 248, 0.20)');
    planet.addColorStop(1, 'rgba(56, 189, 248, 0)');
    context.fillStyle = planet;
    context.fillRect(480, 380, 480, 260);
    const nebula = context.createRadialGradient(180, 150, 10, 180, 150, 220);
    nebula.addColorStop(0, 'rgba(168, 85, 247, 0.14)');
    nebula.addColorStop(1, 'rgba(168, 85, 247, 0)');
    context.fillStyle = nebula;
    context.fillRect(0, 0, 420, 380);

    for (const star of state.stars) {
      const alpha = 0.35 + 0.55 * Math.abs(Math.sin(time * 1.4 + star.twinkle));
      context.globalAlpha = alpha * star.depth;
      context.fillStyle = star.layer === 0 ? '#e0f2fe' : star.layer === 1 ? '#c4b5fd' : '#fde68a';
      context.fillRect(star.x, star.y, star.size, star.size);
    }
    context.globalAlpha = 1;
  }

  function drawSkiff(state) {
    const player = state.player;
    const x = player.x;
    const y = PLAYER.y;
    const dashing = state.dashTimer > 0;
    context.save();
    context.translate(x + PLAYER.width / 2, y + PLAYER.height / 2);
    if (dashing) {
      context.shadowColor = '#22d3ee';
      context.shadowBlur = 26;
    }
    // Hull: a swept salvage skiff with a glass canopy and a scoop claw above.
    context.fillStyle = '#1e293b';
    context.beginPath();
    context.moveTo(-PLAYER.width / 2, 12);
    context.lineTo(-30, -8);
    context.lineTo(30, -8);
    context.lineTo(PLAYER.width / 2, 12);
    context.lineTo(26, 14);
    context.lineTo(-26, 14);
    context.closePath();
    context.fill();
    context.strokeStyle = dashing ? '#67e8f9' : '#38bdf8';
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = '#7dd3fc';
    context.beginPath();
    context.ellipse(0, -6, 16, 7, 0, 0, Math.PI * 2);
    context.fill();
    // Scoop claw: two prongs that say "catch here".
    context.strokeStyle = '#a5f3fc';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-34, -8);
    context.lineTo(-44, -24);
    context.moveTo(34, -8);
    context.lineTo(44, -24);
    context.stroke();
    // Engine glow.
    const flame = 8 + Math.sin(time * 22) * 3 + (dashing ? 10 : 0);
    const glow = context.createLinearGradient(0, 14, 0, 14 + flame + 8);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.95)');
    glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.moveTo(-10, 14);
    context.lineTo(0, 14 + flame + 8);
    context.lineTo(10, 14);
    context.closePath();
    context.fill();
    context.restore();

    if (state.shield) {
      context.save();
      context.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      context.lineWidth = 2.5;
      context.beginPath();
      context.ellipse(x + PLAYER.width / 2, y + 4, PLAYER.width / 2 + 12, 30, 0, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
    if (state.magnetTimer > 0) {
      context.save();
      context.globalAlpha = 0.35 + 0.15 * Math.sin(time * 6);
      context.strokeStyle = '#f0abfc';
      context.setLineDash([6, 8]);
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(x + PLAYER.width / 2, y, PLAYER.magnetRadius, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
  }

  function drawItem(item) {
    context.save();
    context.translate(item.x, item.y);
    context.rotate(item.angle);
    if (item.kind === KIND_CORE) {
      context.shadowColor = COLOURS.core;
      context.shadowBlur = 14;
      context.fillStyle = COLOURS.core;
      context.beginPath();
      context.moveTo(0, -12);
      context.lineTo(9, -3);
      context.lineTo(12, 7);
      context.lineTo(0, 12);
      context.lineTo(-12, 7);
      context.lineTo(-9, -3);
      context.closePath();
      context.fill();
      context.shadowBlur = 0;
      context.fillStyle = '#ecfeff';
      context.beginPath();
      context.arc(0, 0, 4, 0, Math.PI * 2);
      context.fill();
    } else if (item.kind === KIND_GOLDEN) {
      context.shadowColor = COLOURS.golden;
      context.shadowBlur = 20;
      context.fillStyle = COLOURS.golden;
      context.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const angle = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 15 : 7;
        context.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      context.closePath();
      context.fill();
      context.shadowBlur = 0;
      context.fillStyle = '#fffbeb';
      context.beginPath();
      context.arc(0, 0, 4.5, 0, Math.PI * 2);
      context.fill();
    } else if (item.kind === KIND_MINE) {
      context.shadowColor = COLOURS.mine;
      context.shadowBlur = 14;
      context.fillStyle = '#7f1d1d';
      context.beginPath();
      for (let i = 0; i < 12; i += 1) {
        const angle = (i * Math.PI) / 6;
        const r = i % 2 === 0 ? 18 : 11;
        context.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      context.closePath();
      context.fill();
      context.shadowBlur = 0;
      context.fillStyle = '#ef4444';
      context.beginPath();
      context.arc(0, 0, 7, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fecaca';
      context.beginPath();
      context.arc(-2, -2, 2.5, 0, Math.PI * 2);
      context.fill();
    } else {
      // Pickups: a ring with a letter — S for shield, M for magnet.
      const colour = item.kind === KIND_SHIELD ? COLOURS.shield : COLOURS.magnet;
      context.shadowColor = colour;
      context.shadowBlur = 14;
      context.strokeStyle = colour;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(0, 0, 13, 0, Math.PI * 2);
      context.stroke();
      context.shadowBlur = 0;
      context.fillStyle = colour;
      context.font = 'bold 15px system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(item.kind === KIND_SHIELD ? 'S' : 'M', 0, 1);
    }
    context.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.colour;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
  }

  function drawTexts(state) {
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const t of state.texts) {
      context.globalAlpha = Math.max(0, t.life / t.maxLife);
      context.font = 'bold 17px system-ui, sans-serif';
      context.fillStyle = t.colour;
      context.fillText(t.text, t.x, t.y);
    }
    context.globalAlpha = 1;
  }

  function drawHud(state, best) {
    // Score across the top, centred and big.
    context.textAlign = 'center';
    context.textBaseline = 'top';
    context.font = 'bold 15px system-ui, sans-serif';
    context.fillStyle = '#94a3b8';
    context.fillText('S C O R E', FIELD.width / 2, 10);
    context.font = 'bold 34px system-ui, sans-serif';
    context.fillStyle = '#f8fafc';
    context.fillText(String(state.score), FIELD.width / 2, 28);
    // Combo bar under the score while a streak is alive.
    if (state.combo >= 2) {
      context.font = 'bold 15px system-ui, sans-serif';
      context.fillStyle = '#fde68a';
      context.fillText(`COMBO x${state.multiplier}  ·  ${state.combo} in a row`, FIELD.width / 2, 66);
    }
    // Lives in the top-left corner as hull pips.
    context.textAlign = 'left';
    context.font = 'bold 13px system-ui, sans-serif';
    context.fillStyle = '#94a3b8';
    context.fillText('HULL', 18, 12);
    for (let i = 0; i < LIVES; i += 1) {
      const x = 24 + i * 30;
      const y = 40;
      context.save();
      context.translate(x, y);
      context.fillStyle = i < state.lives ? '#f87171' : '#334155';
      context.beginPath();
      context.moveTo(0, 7);
      context.lineTo(-8, -2);
      context.lineTo(-4, -8);
      context.lineTo(0, -4);
      context.lineTo(4, -8);
      context.lineTo(8, -2);
      context.closePath();
      context.fill();
      context.restore();
    }
    if (state.shield) {
      context.fillStyle = '#7dd3fc';
      context.font = 'bold 13px system-ui, sans-serif';
      context.fillText('SHIELD UP', 18, 58);
    }
    // Wave in the top-right corner, with the dash cooldown under it.
    context.textAlign = 'right';
    context.font = 'bold 13px system-ui, sans-serif';
    context.fillStyle = '#94a3b8';
    context.fillText('WAVE', FIELD.width - 18, 12);
    context.font = 'bold 30px system-ui, sans-serif';
    context.fillStyle = '#f8fafc';
    context.fillText(String(state.wave), FIELD.width - 18, 28);
    const dashReady = state.dashCooldown <= 0;
    context.font = 'bold 13px system-ui, sans-serif';
    context.fillStyle = dashReady ? '#67e8f9' : '#475569';
    context.fillText(dashReady ? 'DASH READY — SPACE / CLICK' : 'DASH…', FIELD.width - 18, 62);
    if (state.magnetTimer > 0) {
      context.fillStyle = '#f0abfc';
      context.fillText(`MAGNET ${Math.ceil(state.magnetTimer)}s`, FIELD.width - 18, 80);
    }
    // Best score, small, bottom-left so it never fights the HUD.
    context.textAlign = 'left';
    context.font = '13px system-ui, sans-serif';
    context.fillStyle = '#64748b';
    context.fillText(`BEST ${Math.max(best, state.score)}`, 18, FIELD.height - 22);
  }

  function drawBanner(state) {
    if (state.banner <= 0) return;
    const alpha = Math.min(1, state.banner / 0.5);
    context.save();
    context.globalAlpha = alpha;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = 'bold 44px system-ui, sans-serif';
    context.fillStyle = '#f8fafc';
    context.shadowColor = '#22d3ee';
    context.shadowBlur = 24;
    context.fillText(state.bannerText, FIELD.width / 2, FIELD.height / 2 - 60);
    context.restore();
  }

  function dim() {
    context.fillStyle = 'rgba(2, 6, 23, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function panel(title, lines, accent) {
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = 'bold 52px system-ui, sans-serif';
    context.fillStyle = accent;
    context.shadowColor = accent;
    context.shadowBlur = 28;
    context.fillText(title, FIELD.width / 2, 190);
    context.shadowBlur = 0;
    context.font = '19px system-ui, sans-serif';
    context.fillStyle = '#e2e8f0';
    lines.forEach((line, i) => {
      context.fillText(line, FIELD.width / 2, 262 + i * 32);
    });
  }

  function drawTitle(state) {
    dim();
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = 'bold 64px system-ui, sans-serif';
    context.fillStyle = '#f8fafc';
    context.shadowColor = '#22d3ee';
    context.shadowBlur = 30;
    context.fillText('STARFALL', FIELD.width / 2, 150);
    context.fillStyle = '#67e8f9';
    context.fillText('SALVAGE', FIELD.width / 2, 220);
    context.shadowBlur = 0;
    context.font = '20px system-ui, sans-serif';
    context.fillStyle = '#e2e8f0';
    context.fillText('Catch the falling cores. Dodge the void mines.', FIELD.width / 2, 300);
    context.fillText('Golden cores pay 50 — chained catches raise your multiplier to x8.', FIELD.width / 2, 332);
    context.fillText('Dash (Space / click) to burst across the field and pull cores in.', FIELD.width / 2, 364);
    context.font = 'bold 22px system-ui, sans-serif';
    context.fillStyle = '#fde68a';
    const blink = 0.6 + 0.4 * Math.sin(time * 4);
    context.globalAlpha = blink;
    context.fillText('CLICK OR PRESS SPACE TO LAUNCH', FIELD.width / 2, 440);
    context.globalAlpha = 1;
    context.font = '15px system-ui, sans-serif';
    context.fillStyle = '#94a3b8';
    context.fillText('Move: mouse or ← → / A D    ·    Pause: P    ·    Mute: M', FIELD.width / 2, 500);
  }

  function drawPaused() {
    dim();
    panel('PAUSED', ['Take a breath, salvage pilot.', 'Press P or click to keep flying.'], '#67e8f9');
  }

  function drawOver(state, best) {
    dim();
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = 'bold 56px system-ui, sans-serif';
    context.fillStyle = '#f87171';
    context.shadowColor = '#ef4444';
    context.shadowBlur = 28;
    context.fillText('GAME OVER', FIELD.width / 2, 170);
    context.shadowBlur = 0;
    context.font = 'bold 15px system-ui, sans-serif';
    context.fillStyle = '#94a3b8';
    context.fillText('F I N A L   S C O R E', FIELD.width / 2, 250);
    context.font = 'bold 72px system-ui, sans-serif';
    context.fillStyle = '#f8fafc';
    context.fillText(String(state.score), FIELD.width / 2, 310);
    const record = state.score >= best && state.score > 0;
    context.font = '20px system-ui, sans-serif';
    context.fillStyle = record ? '#fde68a' : '#e2e8f0';
    context.fillText(record ? `★ NEW BEST — ${state.score} ★` : `Best ${best}  ·  Wave ${state.wave}  ·  ${state.combo} best combo`, FIELD.width / 2, 380);
    context.font = 'bold 22px system-ui, sans-serif';
    context.fillStyle = '#fde68a';
    const blink = 0.6 + 0.4 * Math.sin(time * 4);
    context.globalAlpha = blink;
    context.fillText('PRESS R OR CLICK TO FLY AGAIN', FIELD.width / 2, 452);
    context.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    time += 1 / 60;
    context.save();
    if (state.shake > 0) {
      context.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBackground(state);
    for (const item of state.items) drawItem(item);
    drawParticles(state);
    drawSkiff(state);
    drawTexts(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_PLAY) drawBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) {
      drawHud(state, best);
      drawOver(state, best);
    }
    context.restore();
  }

  return { draw };
}
