// Entities — everything that falls, floats or bursts in Emberfall Harvest:
// embers (catch these), golden embers (worth five), cinders (dodge these),
// power-ups (magnet / wide lantern / slow fall) and the particle bursts
// and floating score popups that make a catch feel like a catch.
import { TUNING } from './config.js';

let nextId = 1;

export function spawnEmber(rng, wave, width) {
  const golden = rng.chance(TUNING.goldenChance);
  return {
    id: nextId,
    kind: golden ? 'golden' : 'ember',
    x: rng.range(50, width - 50),
    y: -24,
    vx: rng.range(-26, 26),
    vy: rng.range(0.85, 1.15) * fallSpeedFor(wave, rng),
    radius: golden ? 15 : 11,
    sway: rng.range(0.6, 1.8),
    phase: rng.range(0, Math.PI * 2),
    spin: rng.range(-1.4, 1.4),
    age: 0,
  };
}

export function spawnCinder(rng, wave, width) {
  return {
    id: nextId,
    kind: 'cinder',
    x: rng.range(50, width - 50),
    y: -28,
    vx: rng.range(-40, 40),
    vy: rng.range(0.9, 1.2) * fallSpeedFor(wave, rng) * 1.12,
    radius: 16,
    sway: rng.range(0.4, 1.1),
    phase: rng.range(0, Math.PI * 2),
    spin: rng.range(-2.2, 2.2),
    age: 0,
  };
}

export function spawnPowerUp(rng, width) {
  const kinds = ['magnet', 'wide', 'slow'];
  return {
    id: nextId,
    kind: rng.pick(kinds),
    x: rng.range(70, width - 70),
    y: -24,
    vx: 0,
    vy: 110,
    radius: 15,
    sway: 1.1,
    phase: 0,
    spin: 0.8,
    age: 0,
  };
}

export function fallSpeedFor(wave, rng) {
  const speed = Math.min(
    TUNING.fallSpeedBase + (wave - 1) * TUNING.fallSpeedStep,
    TUNING.fallSpeedMax,
  );
  return speed * (rng ? rng.range(0.92, 1.08) : 1);
}

export function updateFalling(item, dt, slowFactor) {
  item.age += dt;
  item.y += item.vy * slowFactor * dt;
  item.x += (item.vx + Math.sin(item.age * item.sway + item.phase) * 34) * dt;
  if (item.x < 24) item.x = 24;
  if (item.x > 1256) item.x = 1256;
}

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 40,
      life: 0.55 + Math.random() * 0.35,
      age: 0,
      size: 2 + Math.random() * 4,
      color,
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
}

export function addPopup(popups, x, y, text, color) {
  popups.push({ x, y, text, color, age: 0, life: 0.9 });
}

export function updatePopups(popups, dt) {
  for (let i = popups.length - 1; i >= 0; i -= 1) {
    const p = popups[i];
    p.age += dt;
    p.y -= 44 * dt;
    if (p.age >= p.life) popups.splice(i, 1);
  }
}
