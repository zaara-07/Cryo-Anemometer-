/**
 * Procedural Web Audio API sound engine for Cryo Anemometer.
 * Synthesizes crisp cryo-UI, thruster, wind, crystal, and impact audio with zero external assets.
 */

const STORAGE_KEY = 'cryo_anemometer_muted';
const VOLUME_KEY = 'cryo_anemometer_volume';

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.windSource = null;
    this.muted = this._loadMutedState();
    this.volume = this._loadVolume();
    this._initialized = false;
  }

  _loadVolume() {
    try {
      const raw = parseFloat(localStorage.getItem(VOLUME_KEY));
      return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0.65;
    } catch {
      return 0.65;
    }
  }

  _saveVolume() {
    try {
      localStorage.setItem(VOLUME_KEY, String(this.volume));
    } catch {
      // Ignore storage errors
    }
  }

  _loadMutedState() {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  _saveMutedState() {
    try {
      localStorage.setItem(STORAGE_KEY, String(this.muted));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  /**
   * Lazily initializes or resumes the AudioContext on a user gesture.
   */
  unlock() {
    if (!this._initialized) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.7;
      this.masterGain.connect(this.ctx.destination);

      this._setupAmbientWind();
      this._initialized = true;
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _setupAmbientWind() {
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.5;
    }

    this.windSource = this.ctx.createBufferSource();
    this.windSource.buffer = buffer;
    this.windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 1.8;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.015;

    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    this.windSource.start();
  }

  /**
   * Modulates ambient wind sound based on local anemometer wind speed.
   * @param {number} speedRatio Normalized intensity in [0, 1]
   * @param {boolean} active Whether gameplay is currently active
   */
  updateWindIntensity(speedRatio, active = true) {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedRatio));
    const targetGain = active ? 0.015 + clamped * 0.11 : 0.01;
    const targetFreq = 260 + clamped * 680;
    this.windGain.gain.setTargetAtTime(targetGain, now, 0.12);
    this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.12);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    this._saveVolume();
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume * 0.7,
        this.ctx.currentTime,
        0.03
      );
    }
    return this.volume;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._saveMutedState();
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume * 0.7,
        this.ctx.currentTime,
        0.03
      );
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  _playTone({ type = 'sine', startFreq, endFreq, duration = 0.15, gain = 0.25, delay = 0 }) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq && endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playNoiseBurst({ duration = 0.14, freq = 900, gain = 0.2, filterType = 'bandpass' }) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = 1.2;

    const env = this.ctx.createGain();
    const now = this.ctx.currentTime;
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now);
  }

  playClick() {
    this.unlock();
    this._playTone({ type: 'triangle', startFreq: 680, endFreq: 920, duration: 0.06, gain: 0.15 });
  }

  playJump(isDouble = false) {
    this.unlock();
    if (isDouble) {
      this._playTone({ type: 'sine', startFreq: 420, endFreq: 780, duration: 0.14, gain: 0.2 });
      this._playNoiseBurst({ duration: 0.08, freq: 1400, gain: 0.12, filterType: 'highpass' });
    } else {
      this._playTone({ type: 'triangle', startFreq: 280, endFreq: 540, duration: 0.12, gain: 0.22 });
    }
  }

  playDash() {
    this.unlock();
    this._playNoiseBurst({ duration: 0.16, freq: 1100, gain: 0.26, filterType: 'bandpass' });
    this._playTone({ type: 'sawtooth', startFreq: 520, endFreq: 190, duration: 0.15, gain: 0.14 });
  }

  playCollect() {
    this.unlock();
    this._playTone({ type: 'sine', startFreq: 740, endFreq: 980, duration: 0.11, gain: 0.22 });
    this._playTone({ type: 'triangle', startFreq: 1110, endFreq: 1480, duration: 0.14, gain: 0.18, delay: 0.05 });
  }

  playHit() {
    this.unlock();
    this._playTone({ type: 'sawtooth', startFreq: 170, endFreq: 55, duration: 0.24, gain: 0.3 });
    this._playNoiseBurst({ duration: 0.2, freq: 450, gain: 0.28, filterType: 'lowpass' });
  }

  playLocked() {
    this.unlock();
    this._playTone({ type: 'square', startFreq: 210, endFreq: 150, duration: 0.1, gain: 0.15 });
  }

  playEmpWarning() {
    this.unlock();
    this._playTone({ type: 'sine', startFreq: 880, endFreq: 640, duration: 0.12, gain: 0.18 });
    this._playTone({ type: 'sine', startFreq: 880, endFreq: 640, duration: 0.12, gain: 0.18, delay: 0.16 });
  }

  playEmpDischarge() {
    this.unlock();
    this._playTone({ type: 'sawtooth', startFreq: 340, endFreq: 75, duration: 0.28, gain: 0.24 });
    this._playNoiseBurst({ duration: 0.22, freq: 1350, gain: 0.22, filterType: 'bandpass' });
  }

  playCoreActivation() {
    this.unlock();
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      this._playTone({
        type: 'sine',
        startFreq: freq * 0.96,
        endFreq: freq,
        duration: 0.55,
        gain: 0.16,
        delay: idx * 0.14,
      });
    });
  }

  playLevelComplete() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this._playTone({
        type: 'triangle',
        startFreq: freq,
        endFreq: freq * 1.01,
        duration: 0.22,
        gain: 0.2,
        delay: idx * 0.08,
      });
    });
  }
}
