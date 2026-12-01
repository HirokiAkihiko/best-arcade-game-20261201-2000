// Render — every pixel of Emberfall Harvest. Canvas 2D, drawn shapes only:
// a night sky with twinkling stars and a low moon, two hill ridges, a
// little town with lit windows, and the keeper with her lantern. The HUD
// is deliberately huge and high-contrast: score dead-cent on top, wave
// top-left, lantern-flame lives top-right, combo under the score.
import { COLORS, TUNING } from './config.js';

export function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rng.range(0, TUNING.viewWidth),
      y: rng.range(0, 420),
      r: rng.range(0.8, 2.4),
      twinkle: rng.range(0.5, 2.2),
      phase: rng.range(0, Math.PI * 2),
    });
  }
  return stars;
}

function drawBackground(ctx, stars, time) {
  const g = ctx.createLinearGradient(0, 0, 0, TUNING.viewHeight);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TUNING.viewWidth, TUNING.viewHeight);

  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * s.twinkle + s.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Low moon with a soft halo.
  const moon = ctx.createRadialGradient(1120, 110, 10, 1120, 110, 90);
  moon.addColorStop(0, 'rgba(255, 244, 200, 0.9)');
  moon.addColorStop(0.25, 'rgba(255, 244, 200, 0.28)');
  moon.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = moon;
  ctx.fillRect(1010, 0, 220, 220);
  ctx.fillStyle = '#ffefb0';
  ctx.beginPath();
  ctx.arc(1120, 110, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 190, 120, 0.55)';
  ctx.beginPath();
  ctx.arc(1108, 100, 8, 0, Math.PI * 2);
  ctx.arc(1132, 122, 6, 0, Math.PI * 2);
  ctx.fill();

  // Far ridge, near ridge, then the little town.
  ctx.fillStyle = COLORS.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  for (let x = 0; x <= TUNING.viewWidth; x += 80) {
    ctx.lineTo(x, 540 + Math.sin(x * 0.008 + 1.2) * 26);
  }
  ctx.lineTo(TUNING.viewWidth, TUNING.viewHeight);
  ctx.lineTo(0, TUNING.viewHeight);
  ctx.closePath();
  ctx.fill();

  drawTown(ctx, time);

  ctx.fillStyle = COLORS.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 640);
  for (let x = 0; x <= TUNING.viewWidth; x += 64) {
    ctx.lineTo(x, 622 + Math.sin(x * 0.011 + 4) * 14);
  }
  ctx.lineTo(TUNING.viewWidth, TUNING.viewHeight);
  ctx.lineTo(0, TUNING.viewHeight);
  ctx.closePath();
  ctx.fill();

  // Ground line the embers must not reach.
  ctx.fillStyle = '#0e0b26';
  ctx.fillRect(0, TUNING.groundY, TUNING.viewWidth, TUNING.viewHeight - TUNING.groundY);
  ctx.fillStyle = 'rgba(255, 179, 71, 0.5)';
  ctx.fillRect(0, TUNING.groundY, TUNING.viewWidth, 3);
}

function drawTown(ctx, time) {
  const houses = [
    { x: 60, w: 74, h: 66 }, { x: 150, w: 56, h: 48 }, { x: 220, w: 84, h: 78 },
    { x: 980, w: 70, h: 60 }, { x: 1064, w: 58, h: 46 }, { x: 1136, w: 80, h: 72 },
  ];
  for (const h of houses) {
    const base = 622;
    ctx.fillStyle = '#1d1740';
    ctx.fillRect(h.x, base - h.h, h.w, h.h);
    ctx.fillStyle = '#241c52';
    ctx.beginPath();
    ctx.moveTo(h.x - 6, base - h.h);
    ctx.lineTo(h.x + h.w / 2, base - h.h - 26);
    ctx.lineTo(h.x + h.w + 6, base - h.h);
    ctx.closePath();
    ctx.fill();
    const lit = Math.sin(time * 0.7 + h.x) > -0.4;
    ctx.fillStyle = lit ? COLORS.townGlow : 'rgba(255, 210, 122, 0.18)';
    ctx.fillRect(h.x + 12, base - h.h + 18, 14, 16);
    ctx.fillRect(h.x + h.w - 28, base - h.h + 18, 14, 16);
  }
}

function drawEmber(ctx, e, time) {
  const flicker = 1 + Math.sin(time * 9 + e.phase) * 0.12;
  const glow = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, e.radius * 3.2 * flicker);
  const core = e.kind === 'golden' ? COLORS.golden : COLORS.ember;
  glow.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
  glow.addColorStop(0.35, core);
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.radius * 3.2 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.emberCore;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  // Little flame tongue on top.
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(e.x - 6, e.y - e.radius * 0.5);
  ctx.quadraticCurveTo(e.x + Math.sin(time * 6 + e.phase) * 5, e.y - e.radius * 1.7, e.x + 6, e.y - e.radius * 0.5);
  ctx.closePath();
  ctx.fill();
}

function drawCinder(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.age * e.spin);
  ctx.fillStyle = COLORS.cinderCore;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? e.radius + 5 : e.radius - 3;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.cinder;
  ctx.beginPath();
  ctx.arc(0, 0, e.radius - 6, 0, Math.PI * 2);
  ctx.fill();
  // Two angry ember eyes.
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.arc(-5, -3, 2.6, 0, Math.PI * 2);
  ctx.arc(5, -3, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  void time;
}

function drawPowerUp(ctx, e, time) {
  const bob = Math.sin(time * 4 + e.phase) * 3;
  ctx.save();
  ctx.translate(e.x, e.y + bob);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  glow.addColorStop(0, 'rgba(125, 255, 176, 0.8)');
  glow.addColorStop(1, 'rgba(125, 255, 176, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0e2b1a';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.good;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = COLORS.good;
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(e.kind === 'magnet' ? 'M' : e.kind === 'wide' ? 'W' : 'S', 0, 1);
  ctx.restore();
}

function drawKeeper(ctx, player, time, dashing) {
  const x = player.x;
  const y = TUNING.playerY;
  const lean = player.vx * 0.00045;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  // Glow of the lantern she carries.
  const glow = ctx.createRadialGradient(0, -34, 4, 0, -34, 110);
  glow.addColorStop(0, 'rgba(255, 207, 94, 0.5)');
  glow.addColorStop(1, 'rgba(255, 207, 94, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -34, 110, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = dashing ? '#7d5cff' : '#3b2f7a';
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.quadraticCurveTo(20, -30, 24, 6);
  ctx.lineTo(-24, 6);
  ctx.quadraticCurveTo(-20, -30, 0, -58);
  ctx.closePath();
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#2c2360';
  ctx.beginPath();
  ctx.arc(0, -52, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9b0';
  ctx.beginPath();
  ctx.arc(0, -50, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1740';
  ctx.beginPath();
  ctx.arc(-3.5, -51, 1.8, 0, Math.PI * 2);
  ctx.arc(3.5, -51, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // The lantern, held out to the side, swinging gently.
  const swing = Math.sin(time * 3.2) * 0.12 + lean * 2;
  ctx.save();
  ctx.translate(26, -30);
  ctx.rotate(swing);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.fillStyle = '#ffcf5e';
  ctx.beginPath();
  ctx.moveTo(-5, -14);
  ctx.lineTo(5, -14);
  ctx.lineTo(8, 8);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(0, -3, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
  // Catch ring, so the player can read the catch radius at a glance.
  ctx.strokeStyle = 'rgba(255, 207, 94, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(x, y - 34, player.catchRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawWorld(ctx, state, time) {
  drawBackground(ctx, state.stars, time);
  for (const e of state.falling) {
    if (e.kind === 'cinder') drawCinder(ctx, e, time);
    else if (e.kind === 'magnet' || e.kind === 'wide' || e.kind === 'slow') drawPowerUp(ctx, e, time);
    else drawEmber(ctx, e, time);
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(1 - p.age / p.life, 0);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawKeeper(ctx, state.player, time, state.player.dashTimer > 0);
  for (const p of state.popups) {
    ctx.globalAlpha = Math.max(1 - p.age / p.life, 0);
    ctx.fillStyle = p.color;
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, state) {
  // A soft scrim across the top so falling embers never wash out the HUD.
  const scrim = ctx.createLinearGradient(0, 0, 0, 132);
  scrim.addColorStop(0, 'rgba(8, 10, 30, 0.62)');
  scrim.addColorStop(1, 'rgba(8, 10, 30, 0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, TUNING.viewWidth, 132);
  ctx.textBaseline = 'alphabetic';
  // Score, dead-cent on top.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 44px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8;
  ctx.fillText(String(state.score).padStart(6, '0'), TUNING.viewWidth / 2, 52);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('S C O R E', TUNING.viewWidth / 2, 74);
  // Combo meter under the score.
  if (state.combo > 1) {
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText(`COMBO x${state.multiplier.toFixed(2).replace(/0$/, '')}  ·  ${state.combo} IN A ROW`, TUNING.viewWidth / 2, 102);
    const w = 180 * Math.min(state.comboTimer / TUNING.comboWindow, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(TUNING.viewWidth / 2 - 90, 110, 180, 5);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(TUNING.viewWidth / 2 - 90, 110, w, 5);
  }
  // Wave, top-left, with quota progress.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`WAVE ${state.wave.wave}`, 28, 50);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`CAUGHT ${state.wave.caughtThisWave}/${state.wave.quota()} THIS WAVE`, 28, 74);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(28, 84, 150, 6);
  ctx.fillStyle = COLORS.good;
  ctx.fillRect(28, 84, 150 * state.wave.progress(), 6);
  // Lives: lantern flames, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('LIVES', TUNING.viewWidth - 28, 34);
  for (let i = 0; i < TUNING.startLives; i += 1) {
    const cx = TUNING.viewWidth - 44 - i * 36;
    const lit = i < state.lives;
    ctx.fillStyle = lit ? COLORS.lantern : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(cx, 44);
    ctx.quadraticCurveTo(cx - 9, 58, cx, 72);
    ctx.quadraticCurveTo(cx + 9, 58, cx, 44);
    ctx.closePath();
    ctx.fill();
    if (lit) {
      ctx.fillStyle = COLORS.emberCore;
      ctx.beginPath();
      ctx.arc(cx, 60, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Dash cooldown, bottom-cent.
  const dashReady = state.player.dashCooldown <= 0;
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = dashReady ? COLORS.good : COLORS.hudDim;
  ctx.fillText(dashReady ? 'DASH READY — SPACE / CLICK' : 'DASH RECHARGING…', TUNING.viewWidth / 2, TUNING.viewHeight - 14);
  // Active power-up timers, bottom-left.
  let line = 0;
  for (const [name, left] of Object.entries(state.timers)) {
    if (left <= 0) continue;
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = COLORS.good;
    ctx.fillText(`${name.toUpperCase()} ${left.toFixed(0)}s`, 28, TUNING.viewHeight - 16 - line * 20);
    line += 1;
  }
  // Wave banner.
  if (state.wave.bannerTimer > 0) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(state.wave.bannerTimer, 1);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(state.wave.bannerText, TUNING.viewWidth / 2, 300);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = COLORS.good;
    ctx.fillText(`WAVE BONUS +${TUNING.waveClearBonus}`, TUNING.viewWidth / 2, 340);
    ctx.globalAlpha = 1;
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 12, 34, 0.82)';
  ctx.strokeStyle = 'rgba(255, 207, 94, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

export function drawTitle(ctx, state) {
  drawBackground(ctx, state.stars, state.time);
  // A few drifting embers behind the panel, for life.
  for (const e of state.falling) drawEmber(ctx, e, state.time);
  ctx.fillStyle = 'rgba(8, 10, 30, 0.45)';
  ctx.fillRect(0, 0, TUNING.viewWidth, TUNING.viewHeight);
  panel(ctx, 290, 110, 700, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.lantern;
  ctx.font = 'bold 74px sans-serif';
  ctx.fillText('EMBERFALL', 640, 210);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('H A R V E S T', 640, 262);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '20px sans-serif';
  ctx.fillText('Catch the falling embers. Dodge the cinders.', 640, 312);
  ctx.fillText('Keep the town’s lanterns lit — three flames, then dark.', 640, 342);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('← → / A D or MOUSE to move    ·    SPACE / CLICK to dash', 640, 402);
  ctx.fillText('Golden embers pay 5×    ·    Last-second catches pay extra', 640, 434);
  ctx.fillStyle = state.time % 1 < 0.65 ? COLORS.good : 'rgba(125,255,176,0.25)';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY', 640, 500);
  if (state.best > 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`BEST SCORE  ${state.best}`, 640, 544);
  }
}

export function drawGameOver(ctx, state) {
  drawBackground(ctx, state.stars, state.time);
  ctx.fillStyle = 'rgba(8, 8, 24, 0.62)';
  ctx.fillRect(0, 0, TUNING.viewWidth, TUNING.viewHeight);
  panel(ctx, 340, 120, 600, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 62px sans-serif';
  ctx.fillText('GAME OVER', 640, 210);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '20px sans-serif';
  ctx.fillText('The last lantern went dark.', 640, 248);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('FINAL SCORE', 640, 312);
  ctx.font = 'bold 72px sans-serif';
  ctx.fillStyle = COLORS.lantern;
  ctx.fillText(String(state.score), 640, 392);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`WAVE ${state.wave.wave}   ·   ${state.stats.caught} EMBERS CAUGHT   ·   BEST ${Math.max(state.best, state.score)}`, 640, 436);
  ctx.fillStyle = state.time % 1 < 0.65 ? COLORS.good : 'rgba(125,255,176,0.25)';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', 640, 510);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 8, 24, 0.55)';
  ctx.fillRect(0, 0, TUNING.viewWidth, TUNING.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('PAUSED', 640, 340);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Press P to keep playing', 640, 380);
}
