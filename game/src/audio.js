// Synthesized locally after a user gesture; no sound files or network.
export class ShipAudio {
  constructor() { this.context = null; this.enabled = false; }
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled && !this.context) this.context = new AudioContext();
    if (this.context?.state === 'suspended') this.context.resume();
    this.tone(220, .12, 'sine', .06);
    return this.enabled;
  }
  tone(frequency, length, shape = 'sine', volume = .1) {
    if (!this.enabled || !this.context) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(frequency, this.context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * .3), this.context.currentTime + length);
    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, this.context.currentTime + length);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start();
    oscillator.stop(this.context.currentTime + length);
  }
  cannon() { this.tone(100, .55, 'sawtooth', .13); this.tone(55, .75, 'triangle', .2); }
  coin() { this.tone(840, .25, 'sine', .09); }
}
