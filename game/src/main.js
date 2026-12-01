// Emberfall Harvest — the game itself. A lantern-keeper catches falling
// embers and dodges cinders across escalating waves. One rule learned in
// ten seconds (catch the glow, dodge the ash); the mastery is in the
// combo, the last-second catches and the dash.
import { COLORS, TUNING } from './config.js';
import { hashSeed, makeRng } from './random.js';
import { SoundEngine } from './audio.js';
import { Input } from './input.js';
import {
  addPopup,
  burst,
  spawnCinder,
  spawnEmber,
  spawnPowerUp,
  updateFalling,
  updateParticles,
  updatePopups,
} from './entities.js';
import { WaveDirector } from './waves.js';
import {
  drawGameOver,
  drawHud,
  drawPaused,
  drawTitle,
  drawWorld,
  makeStars,
} from './render.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const autoplay = params.get('autoplay') === '1';
const seed = hashSeed(params.get('seed') || 'emberfall-1');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / TUNING.viewWidth, window.innerHeight / TUNING.viewHeight);
  canvas.width = Math.round(TUNING.viewWidth * scale * window.devicePixelRatio);
  canvas.height = Math.round(TUNING.viewHeight * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(TUNING.viewWidth * scale)}px`;
  canvas.style.height = `${Math.round(TUNING.viewHeight * scale)}px`;
  ctx.setTransform(canvas.width / TUNING.viewWidth, 0, 0, canvas.height / TUNING.viewHeight, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const sound = new SoundEngine();
const input = new Input(canvas);
input.onFirstGesture = () => {
  sound.ensure();
  sound.startMusic();
};

const rng = makeRng(seed);
const state = {
  mode: 'title',
  time: 0,
  score: 0,
  best: Number(window.localStorage.getItem('emberfall-best') || 0),
  lives: TUNING.startLives,
  combo: 0,
  comboTimer: 0,
  multiplier: 1,
  wave: new WaveDirector(rng),
  falling: [],
  particles: [],
  popups: [],
  timers: { magnet: 0, wide: 0, slow: 0 },
  stars: makeStars(rng, 110),
  player: { x: 640, vx: 0, dashTimer: 0, dashCooldown: 0, catchRadius: TUNING.catchRadius },
  stats: { caught: 0, missed: 0, cindersHit: 0, dashes: 0 },
  shake: 0,
  flash: 0,
  flashColor: '#ff5a6e',
};

function resetGame() {
  state.mode = 'playing';
  state.score = 0;
  state.lives = TUNING.startLives;
  state.combo = 0;
  state.comboTimer = 0;
  state.multiplier = 1;
  state.wave = new WaveDirector(rng);
  state.falling = [];
  state.particles = [];
  state.popups = [];
  state.timers = { magnet: 0, wide: 0, slow: 0 };
  state.player = { x: 640, vx: 0, dashTimer: 0, dashCooldown: 0, catchRadius: TUNING.catchRadius };
  state.stats = { caught: 0, missed: 0, cindersHit: 0, dashes: 0 };
  state.shake = 0;
  state.flash = 0;
  sound.ensure();
  sound.startMusic();
}

function saveBest() {
  if (state.score > state.best) {
    state.best = state.score;
    window.localStorage.setItem('emberfall-best', String(state.best));
  }
}

function catchEmber(e) {
  const lastSecond = e.y > TUNING.groundY - TUNING.lastSecondLine;
  state.combo += 1;
  state.comboTimer = TUNING.comboWindow;
  state.multiplier = Math.min(1 + (state.combo - 1) * TUNING.comboStep, TUNING.comboMax);
  let value = Math.round((e.kind === 'golden' ? TUNING.goldenValue : TUNING.emberBaseValue) * state.multiplier);
  if (lastSecond) value += TUNING.lastSecondBonus;
  state.score += value;
  state.stats.caught += 1;
  const color = e.kind === 'golden' ? COLORS.golden : COLORS.ember;
  burst(state.particles, e.x, e.y, color, e.kind === 'golden' ? 22 : 12, 190);
  addPopup(state.popups, e.x, e.y - 18, `+${value}${lastSecond ? ' LAST SECOND!' : ''}`, color);
  if (e.kind === 'golden') sound.goldenChime();
  else sound.catchBlip(state.combo);
  state.shake = Math.max(state.shake, TUNING.shakeOnCatch);
  if (state.wave.onCatch()) {
    state.score += TUNING.waveClearBonus;
    sound.waveClear();
  }
}

function hitCinder(e) {
  state.lives -= 1;
  state.stats.cindersHit += 1;
  state.combo = 0;
  state.multiplier = 1;
  state.comboTimer = 0;
  burst(state.particles, e.x, e.y, '#ff5a6e', 26, 260);
  state.shake = TUNING.shakeOnHit;
  state.flash = 0.28;
  state.flashColor = '#ff5a6e';
  sound.cinderHit();
  if (state.lives <= 0) endGame();
}

function applyPowerUp(kind, x, y) {
  if (kind === 'magnet') state.timers.magnet = TUNING.magnetTime;
  if (kind === 'wide') state.timers.wide = TUNING.wideTime;
  if (kind === 'slow') state.timers.slow = TUNING.slowTime;
  addPopup(state.popups, x, y - 18, kind.toUpperCase() + '!', COLORS.good);
  burst(state.particles, x, y, COLORS.good, 18, 200);
  sound.powerUp();
}

function endGame() {
  state.mode = 'over';
  saveBest();
  sound.gameOver();
  sound.stopMusic();
}

function updatePlayer(dt) {
  const p = state.player;
  const dir = input.steerDirection();
  let targetVx = 0;
  if (dir !== 0) {
    targetVx = dir * (p.dashTimer > 0 ? TUNING.playerDashSpeed : TUNING.playerSpeed);
    input.mouseActive = false;
  } else if (input.mouseActive && input.mouseX !== null) {
    const dx = input.mouseX - p.x;
    if (Math.abs(dx) > 6) targetVx = Math.max(-TUNING.playerSpeed, Math.min(TUNING.playerSpeed, dx * 9));
  }
  if (autoplay) targetVx = autoplaySteer();
  p.vx += (targetVx - p.vx) * Math.min(1, dt * 14);
  p.x += p.vx * dt;
  p.x = Math.max(40, Math.min(TUNING.viewWidth - 40, p.x));
  if (p.dashTimer > 0) p.dashTimer -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  const dash = autoplay ? autoplayDash() : input.dashRequested();
  if (dash && p.dashCooldown <= 0) {
    p.dashTimer = TUNING.dashTime;
    p.dashCooldown = TUNING.dashCooldown;
    state.stats.dashes += 1;
    sound.dashWhoosh();
  }
  p.catchRadius = state.timers.wide > 0
    ? TUNING.wideCatchRadius
    : TUNING.catchRadius + (p.dashTimer > 0 ? TUNING.dashCatchBonus : 0);
}

// The autoplay bot: steers toward the lowest ember, dashes when a cinder
// is about to land on the keeper. Only used with ?autoplay=1, for testing.
function autoplaySteer() {
  let best = null;
  for (const e of state.falling) {
    if (e.kind === 'cinder') continue;
    if (e.kind === 'magnet' || e.kind === 'wide' || e.kind === 'slow') continue;
    if (!best || e.y > best.y) best = e;
  }
  if (!best) return 0;
  const dx = best.x - state.player.x;
  if (Math.abs(dx) < 8) return 0;
  return dx > 0 ? TUNING.playerSpeed : -TUNING.playerSpeed;
}

function autoplayDash() {
  for (const e of state.falling) {
    if (e.kind !== 'cinder') continue;
    if (Math.abs(e.x - state.player.x) < 60 && e.y > 480 && state.player.dashCooldown <= 0) return true;
  }
  return false;
}

function updatePlaying(dt) {
  updatePlayer(dt);
  for (const key of Object.keys(state.timers)) {
    if (state.timers[key] > 0) state.timers[key] -= dt;
  }
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      state.multiplier = 1;
    }
  }
  const slowFactor = state.timers.slow > 0 ? TUNING.slowFactor : 1;
  const spawn = state.wave.tick(dt);
  if (spawn === 'ember') state.falling.push(spawnEmber(rng, state.wave.wave, TUNING.viewWidth));
  else if (spawn === 'cinder') state.falling.push(spawnCinder(rng, state.wave.wave, TUNING.viewWidth));
  else if (spawn === 'powerup') state.falling.push(spawnPowerUp(rng, TUNING.viewWidth));

  const p = state.player;
  const catchY = TUNING.playerY - 34;
  for (let i = state.falling.length - 1; i >= 0; i -= 1) {
    const e = state.falling[i];
    if (state.timers.magnet > 0 && (e.kind === 'ember' || e.kind === 'golden')) {
      const dx = p.x - e.x;
      e.x += Math.max(-260, Math.min(260, dx * 2.4)) * dt;
    }
    updateFalling(e, dt, slowFactor);
    const dx = e.x - p.x;
    const dy = e.y - catchY;
    const caught = Math.abs(dx) < p.catchRadius && Math.abs(dy) < 42;
    if (caught) {
      if (e.kind === 'cinder') {
        // Dashing through a cinder phases through it, unharmed.
        if (p.dashTimer > 0) {
          burst(state.particles, e.x, e.y, '#b9c0ff', 14, 220);
          addPopup(state.popups, e.x, e.y - 18, 'PHASED!', '#b9c0ff');
        } else {
          hitCinder(e);
        }
      } else if (e.kind === 'magnet' || e.kind === 'wide' || e.kind === 'slow') {
        applyPowerUp(e.kind, e.x, e.y);
      } else {
        catchEmber(e);
      }
      state.falling.splice(i, 1);
      continue;
    }
    if (e.y >= TUNING.groundY) {
      if (e.kind === 'ember' || e.kind === 'golden') {
        state.stats.missed += 1;
        state.combo = 0;
        state.multiplier = 1;
        state.comboTimer = 0;
        burst(state.particles, e.x, TUNING.groundY, 'rgba(255,179,71,0.7)', 8, 120);
        sound.emberLost();
      }
      state.falling.splice(i, 1);
    }
  }
  updateParticles(state.particles, dt);
  updatePopups(state.popups, dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
  if (state.flash > 0) state.flash -= dt;
}

// Staged screenshot scenes: deterministic, one frame, HUD included.
function setupShot() {
  const scene = buildShotScene(shot, seed);
  state.falling = scene.falling;
  state.score = scene.score;
  state.lives = scene.lives;
  state.wave = new WaveDirector(makeRng(seed));
  state.wave.wave = scene.wave;
  state.wave.caughtThisWave = Math.min(scene.caught, state.wave.quota() - 1);
  state.combo = scene.combo;
  state.multiplier = scene.combo > 1 ? Math.min(1 + (scene.combo - 1) * TUNING.comboStep, TUNING.comboMax) : 1;
  state.comboTimer = TUNING.comboWindow * 0.7;
  state.player.x = 640;
  state.player.catchRadius = TUNING.catchRadius;
  if (shot === 'over') {
    state.mode = 'over';
    state.stats.caught = scene.caught;
    state.best = Math.max(state.best, scene.score);
  } else if (shot === 'title') {
    state.mode = 'title';
  } else {
    state.mode = 'playing';
  }
}

if (shot) setupShot();
if (autoplay && !shot) resetGame();

function frame(now) {
  const dt = Math.min((now - (frame.last || now)) / 1000, 0.05);
  frame.last = now;
  state.time += dt;
  if (input.consume('KeyM')) sound.setMuted(!sound.muted);
  if (state.mode === 'title') {
    if (input.consume('Enter') || input.consume('PointerDown') || input.consume('Space')) resetGame();
    for (const e of state.falling) updateFalling(e, dt, 1);
  } else if (state.mode === 'playing') {
    if (input.consume('KeyP')) state.mode = 'paused';
    else updatePlaying(dt);
  } else if (state.mode === 'paused') {
    if (input.consume('KeyP') || input.consume('Enter')) state.mode = 'playing';
  } else if (state.mode === 'over') {
    if (input.consume('KeyR') || input.consume('Enter') || input.consume('PointerDown') || input.consume('Space')) resetGame();
    updateParticles(state.particles, dt);
  }
  input.endFrame();
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'over') drawGameOver(ctx, state);
  else {
    drawWorld(ctx, state, state.time);
    drawHud(ctx, state);
    if (state.mode === 'paused') drawPaused(ctx);
  }
  if (state.flash > 0) {
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = Math.min(state.flash * 1.6, 0.45);
    ctx.fillRect(-20, -20, TUNING.viewWidth + 40, TUNING.viewHeight + 40);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // Exposed for the automated playtest: score, lives, mode, wave.
  window.__emberfall = {
    mode: state.mode,
    score: state.score,
    lives: state.lives,
    wave: state.wave.wave,
    caught: state.stats.caught,
    missed: state.stats.missed,
    falling: state.falling.length,
  };
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
