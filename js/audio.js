/**
 * Web Audio API synthesizer for Retro Sound Effects.
 * This file handles sound generation procedurally, removing any dependency on external sound files.
 */

class AudioSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Initialized on first user interaction due to browser autoplay policies
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  createOscillator(type, frequency, duration, gainStart = 0.1) {
    if (this.muted) return null;
    this.init();
    if (!this.ctx) return null;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);

    gainNode.gain.setValueAtTime(gainStart, this.ctx.currentTime);
    // Exponential ramp to zero for smooth decay
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);

    return { osc, gainNode };
  }

  playMove() {
    // A quick, low frequency blip
    const synth = this.createOscillator('triangle', 120, 0.08, 0.15);
    if (synth) {
      synth.osc.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.08);
    }
  }

  playRotate() {
    // A quick upward swish
    const synth = this.createOscillator('sine', 200, 0.12, 0.15);
    if (synth) {
      synth.osc.frequency.exponentialRampToValueAtTime(450, this.ctx.currentTime + 0.12);
    }
  }

  playDrop() {
    // A quick descending thud
    const synth = this.createOscillator('sine', 90, 0.1, 0.2);
    if (synth) {
      synth.osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.1);
    }
  }

  playLineClear() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5 (arpeggio)
    const duration = 0.12;

    notes.forEach((freq, idx) => {
      const startTime = this.ctx.currentTime + idx * 0.08;
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);

      // Vibrato effect
      osc.frequency.linearRampToValueAtTime(freq + 15, startTime + duration);

      gainNode.gain.setValueAtTime(0.08, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    });
  }

  playLevelUp() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const baseNotes = [349.23, 440.00, 523.25, 659.25, 880.00]; // F4, A4, C5, E5, A5
    const duration = 0.15;

    baseNotes.forEach((freq, idx) => {
      const startTime = this.ctx.currentTime + idx * 0.1;
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, startTime);

      gainNode.gain.setValueAtTime(0.05, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    });
  }

  playGameOver() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    // A sad descending slide with lower pitch square wave
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(55, this.ctx.currentTime + 0.8);

    gainNode.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.8);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.8);
  }
}

// Export a single instance to be shared across JS files
const audio = new AudioSynth();
