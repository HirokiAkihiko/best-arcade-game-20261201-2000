// WaveDirector — the difficulty curve of Emberfall Harvest. Each wave asks
// the keeper to catch a quota of embers; spawn intervals shrink, fall speeds
// rise and cinders get more common as waves climb. Clearing a wave pays a
// bonus and opens the next one a little faster and a little meaner.
import { TUNING } from './config.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 1;
    this.caughtThisWave = 0;
    this.spawnTimer = 0.4;
    this.bannerTimer = 0;
    this.bannerText = '';
  }

  quota() {
    return TUNING.waveQuotaBase + (this.wave - 1) * TUNING.waveQuotaStep;
  }

  spawnInterval() {
    const t = TUNING.spawnIntervalBase * Math.pow(0.88, this.wave - 1);
    return Math.max(t, TUNING.spawnIntervalMin);
  }

  cinderChance() {
    return Math.min(
      TUNING.cinderChanceBase + (this.wave - 1) * TUNING.cinderChanceStep,
      TUNING.cinderChanceMax,
    );
  }

  // Returns 'ember' | 'cinder' | 'powerup' | null each frame.
  tick(dt) {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      return null;
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return null;
    this.spawnTimer = this.spawnInterval() * this.rng.range(0.75, 1.25);
    const roll = this.rng.next();
    if (roll < TUNING.powerUpChance) return 'powerup';
    if (roll < TUNING.powerUpChance + this.cinderChance()) return 'cinder';
    return 'ember';
  }

  onCatch() {
    this.caughtThisWave += 1;
    if (this.caughtThisWave >= this.quota()) {
      this.wave += 1;
      this.caughtThisWave = 0;
      this.bannerTimer = 1.6;
      this.bannerText = `WAVE ${this.wave}`;
      this.spawnTimer = 0.9;
      return true;
    }
    return false;
  }

  progress() {
    return Math.min(this.caughtThisWave / this.quota(), 1);
  }
}
