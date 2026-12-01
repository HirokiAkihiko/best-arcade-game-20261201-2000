// Input — keyboard and mouse, unified. Arrow keys / A-D steer the keeper,
// Space or a mouse click dashes, Enter starts, P pauses, R restarts,
// M mutes. Mouse movement steers too: the keeper chases the pointer's x.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouseX = null;
    this.mouseActive = false;
    this.pressed = new Set();
    this.canvas = canvas;
    this.onFirstGesture = null;
    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
      this.wakeAudio();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
      this.mouseActive = true;
      this.wakeAudio();
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
      this.mouseActive = true;
      this.pressed.add('PointerDown');
      this.wakeAudio();
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  wakeAudio() {
    if (this.onFirstGesture) this.onFirstGesture();
  }

  // True once, on the frame the key/button went down.
  consume(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
  }

  steerDirection() {
    let dir = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dir -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dir += 1;
    return dir;
  }

  dashRequested() {
    return this.consume('Space') || this.consume('PointerDown');
  }
}
