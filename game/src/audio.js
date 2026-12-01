// SoundEngine — every sound in Emberfall Harvest is synthesized live with
// the Web Audio API. No audio files, no network: a catch blip whose pitch
// climbs with the combo, a low thud for a cinder hit, a little arpeggio
// when a wave clears, and a falling line for game over.
export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.context.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.32;
  }

  tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  catchBlip(combo) {
    const base = 520 * Math.pow(1.059, Math.min(combo, 16));
    this.tone(base, 0.14, 'sine', 0.5, base * 1.6);
    this.tone(base * 2, 0.09, 'triangle', 0.18, base * 2.4);
  }

  goldenChime() {
    [880, 1108, 1318, 1760].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.3, null, i * 0.05));
  }

  cinderHit() {
    this.tone(140, 0.3, 'sawtooth', 0.5, 55);
    this.tone(70, 0.35, 'square', 0.3, 40);
  }

  emberLost() {
    this.tone(320, 0.25, 'sine', 0.22, 140);
  }

  dashWhoosh() {
    this.tone(300, 0.18, 'sine', 0.25, 900);
  }

  powerUp() {
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.3, null, i * 0.06));
  }

  waveClear() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.32, null, i * 0.07));
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.5, 'sawtooth', 0.22, f * 0.94, i * 0.22));
  }

  startMusic() {
    if (!this.context || this.musicTimer) return;
    const bass = [110, 0, 130.8, 0, 98, 0, 146.8, 0];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.context) return;
      const note = bass[this.musicStep % bass.length];
      this.musicStep += 1;
      if (note) this.tone(note, 0.4, 'triangle', 0.12);
    }, 320);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
