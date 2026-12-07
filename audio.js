/**
 * Procedural Web Audio API sound engine for Cryo Anemometer.
 * Synthesizes crisp cryo-UI, thruster, wind, crystal, and impact audio with zero external assets.
 */

const STORAGE_KEY = 'cryo_anemometer_muted';
const VOLUME_KEY = 'cryo_anemometer_volume';
const MUSIC_MUTE_KEY = 'cryo_anemometer_music_muted';
const SFX_MUTE_KEY = 'cryo_anemometer_sfx_muted';
const MUSIC_VOL_KEY = 'cryo_anemometer_music_vol';
const SFX_VOL_KEY = 'cryo_anemometer_sfx_vol';

class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.windSource = null;

    this.muted = this._loadBool(STORAGE_KEY, false);
    this.musicMuted = this._loadBool(MUSIC_MUTE_KEY, false);
    this.sfxMuted = this._loadBool(SFX_MUTE_KEY, false);
    this.volume = this._loadFloat(VOLUME_KEY, 0.65);
    this.musicVolume = this._loadFloat(MUSIC_VOL_KEY, 0.55);
    this.sfxVolume = this._loadFloat(SFX_VOL_KEY, 0.75);

    this._initialized = false;
    this._musicInterval = null;
    this._musicStep = 0;
    this._musicActive = true;
    this._lastRotorAt = 0;
    this._lastValveAt = 0;
  }

  _loadFloat(key, fallback) {
    try {
      const raw = parseFloat(localStorage.getItem(key));
      return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : fallback;
    } catch {
      return fallback;
    }
  }

  _saveVal(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  _loadBool(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v === 'true';
    } catch {
      return fallback;
    }
  }

  _syncGainNodes() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.75, now, 0.03);
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.musicMuted ? 0 : this.musicVolume * 0.42, now, 0.04);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxMuted ? 0 : this.sfxVolume, now, 0.03);
    }
  }

  /**
   * Lazily initializes or resumes the AudioContext on a user gesture.
   */
  unlock() {
    try {
      if (!this._initialized) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this._syncGainNodes();

        this._setupAmbientWind();
        this._startMusicLoop();
        this._initialized = true;
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore Web Audio initialization errors so gameplay continues cleanly
    }
  }

  _setupAmbientWind() {
    if (!this.ctx || !this.sfxGain) return;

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
    this.windGain.connect(this.sfxGain);
    this.windSource.start();
  }

  _startMusicLoop() {
    if (this._musicInterval) return;
    // Ambient futuristic cryo-synth progression (C minor 9 -> Abmaj7 -> Fmin9 -> G7sus4)
    const arps = [
      261.63, 311.13, 392.0, 587.33,
      207.65, 261.63, 311.13, 493.88,
      174.61, 261.63, 349.23, 466.16,
      196.0, 293.66, 392.0, 523.25,
    ];
    const basses = [65.41, 51.91, 43.65, 49.0];

    this._musicInterval = setInterval(() => {
      if (!this._musicActive || !this.ctx || this.ctx.state !== 'running') return;
      if (this.muted || this.musicMuted || this.musicVolume <= 0.01) return;

      const step = this._musicStep % arps.length;
      this._playTone({
        type: 'sine',
        startFreq: arps[step],
        endFreq: arps[step],
        duration: 0.42,
        gain: 0.12,
        bus: 'music',
      });

      if (step % 4 === 0) {
        const bassFreq = basses[Math.floor(step / 4) % basses.length];
        this._playTone({
          type: 'triangle',
          startFreq: bassFreq,
          endFreq: bassFreq,
          duration: 1.65,
          gain: 0.14,
          bus: 'music',
        });
      }

      this._musicStep += 1;
    }, 450);
  }

  setMusicActive(active) {
    this._musicActive = Boolean(active);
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
    this._saveVal(VOLUME_KEY, this.volume);
    this._syncGainNodes();
    return this.volume;
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, val));
    this._saveVal(MUSIC_VOL_KEY, this.musicVolume);
    this._syncGainNodes();
    return this.musicVolume;
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, val));
    this._saveVal(SFX_VOL_KEY, this.sfxVolume);
    this._syncGainNodes();
    return this.sfxVolume;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._saveVal(STORAGE_KEY, this.muted);
    this._syncGainNodes();
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  setMusicMuted(muted) {
    this.musicMuted = Boolean(muted);
    this._saveVal(MUSIC_MUTE_KEY, this.musicMuted);
    this._syncGainNodes();
    return this.musicMuted;
  }

  toggleMusicMute() {
    return this.setMusicMuted(!this.musicMuted);
  }

  setSfxMuted(muted) {
    this.sfxMuted = Boolean(muted);
    this._saveVal(SFX_MUTE_KEY, this.sfxMuted);
    this._syncGainNodes();
    return this.sfxMuted;
  }

  toggleSfxMute() {
    return this.setSfxMuted(!this.sfxMuted);
  }

  _playTone({ type = 'sine', startFreq, endFreq, duration = 0.15, gain = 0.25, delay = 0, bus = 'sfx' }) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (bus === 'music' ? this.musicMuted : this.sfxMuted) return;

    const targetBus = bus === 'music' ? this.musicGain : this.sfxGain;
    if (!targetBus) return;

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
    env.connect(targetBus);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playNoiseBurst({ duration = 0.14, freq = 900, gain = 0.2, filterType = 'bandpass', delay = 0, bus = 'sfx' }) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (bus === 'music' ? this.musicMuted : this.sfxMuted) return;

    const targetBus = bus === 'music' ? this.musicGain : this.sfxGain;
    if (!targetBus) return;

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
    const now = this.ctx.currentTime + delay;
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(targetBus);
    src.start(now);
  }

  playClick() {
    this.unlock();
    this._playTone({ type: 'triangle', startFreq: 680, endFreq: 920, duration: 0.06, gain: 0.15 });
  }

  playRotorRotate() {
    this.unlock();
    const nowMs = performance.now();
    if (nowMs - this._lastRotorAt < 80) return;
    this._lastRotorAt = nowMs;
    this._playTone({ type: 'triangle', startFreq: 310, endFreq: 430, duration: 0.06, gain: 0.11 });
  }

  playValve(openness = 0.5) {
    this.unlock();
    const nowMs = performance.now();
    if (nowMs - this._lastValveAt < 90) return;
    this._lastValveAt = nowMs;
    const freq = 560 + openness * 620;
    this._playNoiseBurst({ duration: 0.08, freq, gain: 0.11, filterType: 'bandpass' });
    this._playTone({ type: 'sine', startFreq: 260 + openness * 160, endFreq: 320 + openness * 180, duration: 0.06, gain: 0.09 });
  }

  playIceCrack(shatter = false) {
    this.unlock();
    if (shatter) {
      this._playNoiseBurst({ duration: 0.18, freq: 2400, gain: 0.24, filterType: 'highpass' });
      this._playTone({ type: 'triangle', startFreq: 1120, endFreq: 240, duration: 0.15, gain: 0.18 });
      this._playTone({ type: 'sine', startFreq: 780, endFreq: 180, duration: 0.16, gain: 0.14, delay: 0.04 });
    } else {
      this._playNoiseBurst({ duration: 0.07, freq: 2900, gain: 0.14, filterType: 'highpass' });
      this._playTone({ type: 'triangle', startFreq: 940, endFreq: 520, duration: 0.07, gain: 0.11 });
    }
  }

  playError() {
    this.unlock();
    this._playTone({ type: 'square', startFreq: 205, endFreq: 145, duration: 0.1, gain: 0.14 });
    this._playTone({ type: 'sawtooth', startFreq: 160, endFreq: 110, duration: 0.11, gain: 0.12, delay: 0.07 });
  }

  playLocked() {
    this.playError();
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

  playVictoryFanfare() {
    this.unlock();
    const fanfare = [
      [523.25, 0.0, 0.22],
      [659.25, 0.12, 0.22],
      [783.99, 0.24, 0.24],
      [1046.5, 0.38, 0.42],
      [987.77, 0.62, 0.2],
      [1046.5, 0.8, 0.72],
      [523.25, 0.8, 0.75],
      [659.25, 0.8, 0.75],
    ];
    for (const [freq, delay, duration] of fanfare) {
      this._playTone({
        type: 'triangle',
        startFreq: freq,
        endFreq: freq,
        duration,
        gain: 0.2,
        delay,
        bus: 'music',
      });
    }
  }
}
