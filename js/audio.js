export default class AudioManager {
  constructor() {
    this.storageKey = "neonDodgerMuted";
    this.muted = this.loadMuted();
    this.context = null;
    this.musicGain = null;
    this.musicNodes = [];
  }

  loadMuted() {
    try {
      return window.localStorage.getItem(this.storageKey) === "true";
    } catch (error) {
      console.warn("Neon Dodger could not load audio settings.", error);
      return false;
    }
  }

  ensureContext() {
    if (this.context) {
      if (this.context.state === "suspended") {
        this.context.resume();
      }
      return;
    }

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    this.context = new AudioContext();
  }

  startMusic() {
    this.ensureContext();
    if (!this.context || this.musicGain) return;

    this.musicGain = this.context.createGain();
    this.musicGain.gain.setValueAtTime(this.muted ? 0 : 0.018, this.context.currentTime);
    this.musicGain.connect(this.context.destination);

    [55, 82.41].forEach((frequency) => {
      const oscillator = this.context.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, this.context.currentTime);
      oscillator.connect(this.musicGain);
      oscillator.start();
      this.musicNodes.push(oscillator);
    });
  }

  stopMusic() {
    this.musicNodes.forEach((node) => {
      try {
        node.stop();
      } catch (error) {
        // The oscillator may already have stopped.
      }
    });
    this.musicNodes.length = 0;

    if (this.musicGain) {
      this.musicGain.disconnect();
      this.musicGain = null;
    }
  }

  playTone(frequency, duration = 0.08, volume = 0.06) {
    this.ensureContext();
    if (!this.context || this.muted) return;

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;

    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  playStart() {
    this.startMusic();
    this.playTone(440, 0.09, 0.05);
  }

  playCollision() {
    this.playTone(110, 0.28, 0.08);
  }

  toggleMute() {
    this.muted = !this.muted;

    if (this.musicGain && this.context) {
      this.musicGain.gain.setTargetAtTime(
        this.muted ? 0 : 0.018,
        this.context.currentTime,
        0.03
      );
    }

    try {
      window.localStorage.setItem(this.storageKey, String(this.muted));
    } catch (error) {
      console.warn("Neon Dodger could not save audio settings.", error);
    }
  }
}
