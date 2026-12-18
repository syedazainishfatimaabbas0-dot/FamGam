/**
 * Zero-dependency Web Audio Synthesizer + Voice TTS Engine
 * Works offline on Android Chrome & Capacitor WebView!
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicEnabled = false;
  private musicTimer: number | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setSfxEnabled(val: boolean) {
    this.sfxEnabled = val;
  }

  isSfxEnabled() {
    return this.sfxEnabled;
  }

  isMusicEnabled() {
    return this.musicEnabled;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0,
    endFreq?: number
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPop() {
    this.playTone(520, 0.08, 'triangle', 0.12, 0, 740);
  }

  playShuffle() {
    const notes = [330, 440, 554, 659, 880];
    notes.forEach((n, idx) => this.playTone(n, 0.08, 'triangle', 0.1, idx * 0.045));
  }

  playCorrect() {
    this.playTone(523.25, 0.12, 'triangle', 0.16, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.16, 0.09);
    this.playTone(783.99, 0.22, 'triangle', 0.18, 0.18);
  }

  playWrong() {
    this.playTone(280, 0.16, 'sawtooth', 0.08, 0, 200);
    this.playTone(210, 0.2, 'sawtooth', 0.08, 0.14, 150);
  }

  playVictory() {
    const melody = [523, 659, 784, 1046, 784, 1046];
    const times = [0, 0.11, 0.22, 0.34, 0.5, 0.62];
    melody.forEach((f, i) => this.playTone(f, 0.22, 'triangle', 0.18, times[i]));
  }

  playTimerTick() {
    this.playTone(880, 0.05, 'sine', 0.09);
  }

  /** Synthesized playful sounds for Funny Town "Guess the Sound"! */
  playFunnySound(soundId: string) {
    switch (soundId) {
      case 'dog':
        this.playTone(300, 0.12, 'sawtooth', 0.14, 0, 140);
        this.playTone(340, 0.14, 'sawtooth', 0.14, 0.18, 130);
        break;
      case 'cat':
        this.playTone(620, 0.22, 'triangle', 0.15, 0, 920);
        this.playTone(920, 0.3, 'triangle', 0.15, 0.22, 480);
        break;
      case 'duck':
        this.playTone(420, 0.1, 'square', 0.09, 0, 320);
        this.playTone(440, 0.1, 'square', 0.09, 0.14, 300);
        this.playTone(410, 0.12, 'square', 0.09, 0.28, 280);
        break;
      case 'rocket':
        this.playTone(120, 0.65, 'sawtooth', 0.12, 0, 1200);
        this.playTone(220, 0.5, 'triangle', 0.1, 0.15, 1600);
        break;
      case 'boing':
        this.playTone(180, 0.15, 'sine', 0.18, 0, 620);
        this.playTone(620, 0.15, 'sine', 0.16, 0.14, 240);
        this.playTone(240, 0.18, 'sine', 0.14, 0.28, 520);
        break;
      case 'bell':
        this.playTone(1046, 0.5, 'sine', 0.18, 0);
        this.playTone(2093, 0.45, 'sine', 0.08, 0.02);
        this.playTone(1046, 0.5, 'sine', 0.16, 0.28);
        break;
      case 'train':
        this.playTone(587, 0.28, 'triangle', 0.16, 0);
        this.playTone(440, 0.28, 'triangle', 0.14, 0);
        this.playTone(587, 0.36, 'triangle', 0.16, 0.36);
        this.playTone(440, 0.36, 'triangle', 0.14, 0.36);
        break;
      case 'laser':
        this.playTone(1400, 0.2, 'sawtooth', 0.1, 0, 180);
        this.playTone(1200, 0.2, 'sawtooth', 0.1, 0.22, 160);
        break;
      default:
        this.playPop();
    }
  }

  toggleBackgroundMusic(force?: boolean) {
    const next = force !== undefined ? force : !this.musicEnabled;
    this.musicEnabled = next;
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (next) {
      const notes = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392.0];
      let step = 0;
      this.musicTimer = window.setInterval(() => {
        if (!this.musicEnabled) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const f = notes[step % notes.length];
        step++;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.032, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
      }, 460);
    }
    return this.musicEnabled;
  }

  /** Friendly voice narrator for Mahnoor's picture/audio games */
  speak(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.94;
      utter.pitch = 1.15;
      utter.lang = 'en-US';
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore if speech synthesis unavailable
    }
  }
}

export const soundEngine = new SoundEngine();
