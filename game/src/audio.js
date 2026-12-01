// Prism Panic — synthesized sound effects (WebAudio, no audio files).
// Every sound is an oscillator or a filtered noise burst shaped here, so the
// game's sounds are its own. The context opens lazily on the first gesture,
// which is where browsers allow it; until then every call is a no-op.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.bassTimer = 0;
    this.bassStep = 0;
  }

  /** Opens the audio context; call from a click or key handler. */
  unlock() {
    if (this.context !== null) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass === undefined) return;
    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One oscillator blip: type, start/end frequency, length, volume. */
  blip(type, from, to, seconds, volume) {
    if (this.context === null || this.muted) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + seconds);
  }

  /** A short white-noise burst for explosions. */
  noiseBurst(seconds, volume, cutoff) {
    if (this.context === null || this.muted) return;
    const now = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(now);
  }

  shoot() {
    this.blip('square', 880, 320, 0.07, 0.10);
  }

  burst(big) {
    this.noiseBurst(big ? 0.35 : 0.18, big ? 0.5 : 0.3, big ? 900 : 1400);
    this.blip('triangle', big ? 220 : 330, 55, big ? 0.3 : 0.16, 0.25);
  }

  shard(chain) {
    const step = Math.min(chain, 12);
    this.blip('sine', 620 * Math.pow(1.059, step), 940 * Math.pow(1.059, step), 0.09, 0.16);
  }

  graze() {
    this.blip('sine', 1500, 1900, 0.05, 0.07);
  }

  hurt() {
    this.blip('sawtooth', 300, 40, 0.4, 0.4);
    this.noiseBurst(0.3, 0.4, 700);
  }

  waveStart() {
    if (this.context === null || this.muted) return;
    for (let i = 0; i < 3; i++) {
      setTimeout(() => this.blip('triangle', 392 * Math.pow(1.335, i), 392 * Math.pow(1.335, i), 0.14, 0.2), i * 85);
    }
  }

  gameOver() {
    if (this.context === null || this.muted) return;
    for (let i = 0; i < 4; i++) {
      setTimeout(() => this.blip('triangle', 523 / Math.pow(1.335, i), 523 / Math.pow(1.335, i), 0.22, 0.22), i * 150);
    }
  }

  /** A quiet two-note bass pulse under play, driven from the game loop. */
  updateBass(dt, playing) {
    if (this.context === null || this.muted || !playing) return;
    this.bassTimer -= dt;
    if (this.bassTimer > 0) return;
    this.bassTimer = 0.24;
    const roots = [55, 55, 65.4, 49];
    const root = roots[this.bassStep % roots.length];
    this.bassStep++;
    this.blip('sine', root, root, 0.22, 0.16);
  }
}
