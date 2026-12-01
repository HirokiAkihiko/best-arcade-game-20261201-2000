// Shots — deterministic staged scenes for the screenshots. The same query
// always renders the same frame: `?shot=title`, `?shot=play` and
// `?shot=over`, each with an optional `&seed=N`. These are real renders of
// the game's own code, with the live HUD, never composites.
import { TUNING } from './config.js';
import { makeRng } from './random.js';
import { spawnCinder, spawnEmber } from './entities.js';

export function buildShotScene(shot, seed) {
  const rng = makeRng(seed);
  const falling = [];
  if (shot === 'title') {
    for (let i = 0; i < 14; i += 1) {
      const e = spawnEmber(rng, 1, TUNING.viewWidth);
      e.y = rng.range(60, 560);
      e.x = rng.range(60, 1220);
      falling.push(e);
    }
    return { falling, score: 0, lives: 3, wave: 1, combo: 0, caught: 0 };
  }
  if (shot === 'over') {
    for (let i = 0; i < 6; i += 1) {
      const e = spawnCinder(rng, 4, TUNING.viewWidth);
      e.y = rng.range(80, 480);
      falling.push(e);
    }
    return { falling, score: 2840, lives: 0, wave: 6, combo: 0, caught: 87 };
  }
  // 'play': a busy mid-wave frame — embers everywhere, one cinder closing
  // in, a golden ember up high, combo already rolling.
  for (let i = 0; i < 16; i += 1) {
    const e = spawnEmber(rng, 3, TUNING.viewWidth);
    e.y = rng.range(40, 560);
    falling.push(e);
  }
  const golden = spawnEmber(rng, 3, TUNING.viewWidth);
  golden.kind = 'golden';
  golden.x = 880;
  golden.y = 150;
  falling.push(golden);
  for (let i = 0; i < 3; i += 1) {
    const c = spawnCinder(rng, 3, TUNING.viewWidth);
    c.y = rng.range(90, 420);
    falling.push(c);
  }
  return { falling, score: 1240, lives: 2, wave: 3, combo: 7, caught: 41 };
}
