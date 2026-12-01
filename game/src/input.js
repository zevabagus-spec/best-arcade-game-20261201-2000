// Prism Panic — keyboard and mouse state.
// One Input instance listens on the window and the canvas; the game loop reads
// it fresh each frame, so a press answers in the same frame it lands.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.mouseSeen = false;
    // One-frame edge triggers, consumed by the loop that reads them.
    this.pressed = new Set();

    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouseSeen = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button === 0) {
        this.mouseDown = true;
        this.pressed.add('mouse');
      }
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** Whether a movement direction is held: 'left', 'right', 'up' or 'down'. */
  axis(name) {
    const held = (key) => this.keys.has(key);
    if (name === 'left') return held('a') || held('arrowleft');
    if (name === 'right') return held('d') || held('arrowright');
    if (name === 'up') return held('w') || held('arrowup');
    if (name === 'down') return held('s') || held('arrowdown');
    return false;
  }

  /** Whether the fire control is held: mouse button or Space. */
  firing() {
    return this.mouseDown || this.keys.has(' ');
  }

  /** Whether key went down this frame (and clears the edge). */
  tapped(key) {
    const hit = this.pressed.has(key);
    if (hit) this.pressed.delete(key);
    return hit;
  }

  /** Drops any unconsumed edge triggers at the end of a frame. */
  endFrame() {
    this.pressed.clear();
  }
}
