// Minimal 1-frame silent WAV data URI to wake iOS Safari / mobile audio hardware channel
const SILENT_WAV_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

// 7 distinct procedural BGM arrangements: 2 UI themes (menu, podium) + 5 track themes
export const BGM_THEMES = {
  menu: {
    title: '大獎賽大廳 Lounge',
    bpm: 118,
    leadType: 'triangle',
    bassType: 'sine',
    arpType: 'sine',
    leadVol: 0.16,
    bassVol: 0.30,
    arpVol: 0.10,
    kickVol: 0.24,
    snareVol: 0.08,
    hatVol: 0.04,
    // Cmaj7 -> Fmaj7 -> Dm7 -> G7 upbeat lobby groove
    bass: [130.81, 0, 196.0, 130.81, 174.61, 0, 220.0, 174.61, 146.83, 0, 220.0, 146.83, 196.0, 0, 246.94, 196.0],
    lead: [523.25, 0, 659.25, 783.99, 698.46, 0, 659.25, 587.33, 587.33, 0, 698.46, 880.0, 783.99, 0, 659.25, 587.33],
    arp: [261.63, 329.63, 392.0, 493.88, 349.23, 440.0, 523.25, 659.25, 293.66, 349.23, 440.0, 523.25, 392.0, 493.88, 587.33, 698.46],
    kicks: [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0],
    snares: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1]
  },
  'sunset-coast': {
    title: '夕陽海濱 Synthwave',
    bpm: 134,
    leadType: 'sawtooth',
    bassType: 'triangle',
    arpType: 'triangle',
    leadVol: 0.14,
    bassVol: 0.34,
    arpVol: 0.10,
    kickVol: 0.38,
    snareVol: 0.16,
    hatVol: 0.06,
    // Am -> F -> C -> G retro coastal outrun drive
    bass: [110.0, 110.0, 110.0, 110.0, 87.31, 87.31, 87.31, 87.31, 130.81, 130.81, 130.81, 130.81, 98.0, 98.0, 123.47, 146.83],
    lead: [440.0, 0, 523.25, 659.25, 587.33, 0, 523.25, 440.0, 523.25, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 392.0],
    arp: [220.0, 261.63, 329.63, 440.0, 174.61, 220.0, 261.63, 349.23, 261.63, 329.63, 392.0, 523.25, 196.0, 246.94, 293.66, 392.0],
    kicks: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snares: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
  },
  'candy-sprint': {
    title: '彩虹海濱 Tropical Pop',
    bpm: 148,
    leadType: 'square',
    bassType: 'triangle',
    arpType: 'sine',
    leadVol: 0.16,
    bassVol: 0.34,
    arpVol: 0.12,
    kickVol: 0.36,
    snareVol: 0.14,
    hatVol: 0.08,
    // Bright G major bouncy kart theme
    bass: [196.0, 0, 293.66, 196.0, 164.81, 0, 246.94, 164.81, 130.81, 0, 196.0, 130.81, 146.83, 185.0, 220.0, 293.66],
    lead: [783.99, 880.0, 987.77, 783.99, 659.25, 783.99, 880.0, 0, 523.25, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33],
    arp: [392.0, 493.88, 587.33, 783.99, 329.63, 392.0, 493.88, 659.25, 261.63, 329.63, 392.0, 523.25, 293.66, 369.99, 440.0, 587.33],
    kicks: [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0],
    snares: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0]
  },
  'neon-alley': {
    title: '霓虹貓街 Eurobeat',
    bpm: 156,
    leadType: 'sawtooth',
    bassType: 'sawtooth',
    arpType: 'square',
    leadVol: 0.16,
    bassVol: 0.28,
    arpVol: 0.10,
    kickVol: 0.42,
    snareVol: 0.18,
    hatVol: 0.10,
    // Fast octave-jumping Dm Eurobeat drift anthem
    bass: [73.42, 146.83, 73.42, 146.83, 116.54, 233.08, 116.54, 233.08, 130.81, 261.63, 130.81, 261.63, 110.0, 220.0, 138.59, 277.18],
    lead: [587.33, 659.25, 698.46, 880.0, 932.33, 880.0, 698.46, 587.33, 523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 554.37],
    arp: [293.66, 440.0, 587.33, 440.0, 233.08, 349.23, 466.16, 349.23, 261.63, 392.0, 523.25, 392.0, 220.0, 329.63, 440.0, 554.37],
    kicks: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
    snares: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0]
  },
  'aurora-glacier': {
    title: '極光冰川 Crystal Trance',
    bpm: 138,
    leadType: 'sine',
    bassType: 'triangle',
    arpType: 'triangle',
    leadVol: 0.22,
    bassVol: 0.34,
    arpVol: 0.14,
    kickVol: 0.38,
    snareVol: 0.10,
    hatVol: 0.08,
    // Crystalline Em -> C -> D -> Bm trance arpeggios
    bass: [82.41, 164.81, 82.41, 164.81, 65.41, 130.81, 65.41, 130.81, 73.42, 146.83, 73.42, 146.83, 61.74, 123.47, 73.42, 146.83],
    lead: [659.25, 0, 987.77, 783.99, 1046.5, 0, 987.77, 783.99, 880.0, 0, 739.99, 587.33, 783.99, 0, 659.25, 587.33],
    arp: [329.63, 392.0, 493.88, 659.25, 261.63, 329.63, 392.0, 523.25, 293.66, 369.99, 440.0, 587.33, 246.94, 329.63, 493.88, 659.25],
    kicks: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snares: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0]
  },
  'volcano-canyon': {
    title: '火山峽谷 Boss Rock',
    bpm: 150,
    leadType: 'sawtooth',
    bassType: 'sawtooth',
    arpType: 'sawtooth',
    leadVol: 0.16,
    bassVol: 0.30,
    arpVol: 0.08,
    kickVol: 0.44,
    snareVol: 0.20,
    hatVol: 0.09,
    // Driving E Phrygian heavy boss rock riff
    bass: [82.41, 82.41, 87.31, 82.41, 98.0, 82.41, 110.0, 98.0, 82.41, 82.41, 87.31, 82.41, 116.54, 110.0, 98.0, 87.31],
    lead: [329.63, 349.23, 440.0, 493.88, 523.25, 493.88, 440.0, 349.23, 659.25, 0, 698.46, 659.25, 587.33, 523.25, 493.88, 440.0],
    arp: [164.81, 246.94, 329.63, 246.94, 174.61, 261.63, 349.23, 261.63, 196.0, 293.66, 392.0, 293.66, 174.61, 220.0, 329.63, 261.63],
    kicks: [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1],
    snares: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0]
  },
  podium: {
    title: '冠軍頒獎進行曲',
    bpm: 126,
    leadType: 'triangle',
    bassType: 'triangle',
    arpType: 'sine',
    leadVol: 0.22,
    bassVol: 0.30,
    arpVol: 0.14,
    kickVol: 0.30,
    snareVol: 0.14,
    hatVol: 0.06,
    // Triumphant C -> G -> Am -> F/G victory march
    bass: [130.81, 0, 196.0, 0, 98.0, 0, 146.83, 0, 110.0, 0, 164.81, 0, 174.61, 196.0, 261.63, 196.0],
    lead: [523.25, 659.25, 783.99, 1046.5, 783.99, 0, 880.0, 987.77, 1046.5, 0, 880.0, 783.99, 698.46, 783.99, 1046.5, 0],
    arp: [261.63, 329.63, 392.0, 523.25, 392.0, 493.88, 587.33, 783.99, 440.0, 523.25, 659.25, 880.0, 349.23, 440.0, 523.25, 783.99],
    kicks: [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0],
    snares: [0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1]
  }
};

/**
 * Procedural Web Audio synthesizer: mobile-friendly unlocking (iOS/Android),
 * 7 themed BGM arrangements, speed-reactive engine, drift screech, and arcade SFX.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.analyser = null;
    this._analyserBuf = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.muted = false;

    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;

    this.driftGain = null;
    this.noiseBuf = null;

    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmPlaying = false;
    this.desiredTheme = 'menu';
    this.activeTheme = null;
    this.fastMode = false;
    this._hwWoken = false;
    this.onThemeChange = null;
  }

  needsUnlock() {
    return !this.ctx || this.ctx.state !== 'running';
  }

  unlock() {
    if ('audioSession' in navigator) {
      try {
        navigator.audioSession.type = 'playback';
      } catch {}
    }

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.95;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this._analyserBuf = new Uint8Array(this.analyser.fftSize);

      this.master.connect(this.compressor);
      this.compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.92;
      this.sfxGain.connect(this.master);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.52;
      this.bgmGain.connect(this.master);

      this._initContinuousLoops();
    }

    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }

    if (!this._hwWoken) {
      this._hwWoken = true;
      try {
        const buf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
      } catch {}

      try {
        const el = new Audio(SILENT_WAV_URI);
        el.playsInline = true;
        el.volume = 0.01;
        el.play().catch(() => {});
      } catch {}
    }

    if (this.desiredTheme && !this.bgmPlaying) {
      this._startBgmLoop();
    }
  }

  getOutputLevel() {
    if (!this.analyser || !this._analyserBuf || !this.ctx || this.ctx.state !== 'running') {
      return 0;
    }
    this.analyser.getByteTimeDomainData(this._analyserBuf);
    let peak = 0;
    for (let i = 0; i < this._analyserBuf.length; i++) {
      const dev = Math.abs(this._analyserBuf[i] - 128) / 128;
      if (dev > peak) peak = dev;
    }
    return Number(peak.toFixed(4));
  }

  getStatus() {
    const cfg = BGM_THEMES[this.desiredTheme] || BGM_THEMES.menu;
    return {
      state: this.ctx ? this.ctx.state : 'uninitialized',
      muted: this.muted,
      bgmPlaying: this.bgmPlaying,
      bgmTheme: this.desiredTheme,
      bgmTitle: cfg.title,
      fastMode: this.fastMode,
      level: this.getOutputLevel()
    };
  }

  _initContinuousLoops() {
    if (!this.ctx) return;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'square';
    this.engineOsc1.frequency.value = 78;
    this.engineOsc2.frequency.value = 156;

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 460;
    this.engineFilter.Q.value = 2.0;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);

    this.engineOsc1.start();
    this.engineOsc2.start();

    const bufSize = this.ctx.sampleRate;
    const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = noiseBuf;

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;

    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1500;
    band.Q.value = 3.2;

    this.driftGain = this.ctx.createGain();
    this.driftGain.gain.value = 0;

    noise.connect(band);
    band.connect(this.driftGain);
    this.driftGain.connect(this.sfxGain);
    noise.start();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.95, this.ctx.currentTime, 0.03);
    }
  }

  toggleMute() {
    this.unlock();
    const nextMuted = !this.muted;
    this.setMuted(nextMuted);
    if (!nextMuted) {
      this.playUiClick();
    }
    return this.muted;
  }

  updateVehicle(speed, maxSpeed, drifting, boosting, active) {
    if (!this.ctx || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (!active || this.ctx.state !== 'running') {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.driftGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }
    const ratio = Math.min(1.4, Math.max(0, Math.abs(speed) / Math.max(1, maxSpeed)));
    const baseFreq = 78 + ratio * 150 + (boosting ? 42 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.045);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.045);
    this.engineFilter.frequency.setTargetAtTime(420 + ratio * 1450 + (boosting ? 650 : 0), now, 0.05);
    this.engineGain.gain.setTargetAtTime(0.20 + ratio * 0.14, now, 0.05);

    const driftVol = drifting && speed > 28 ? 0.26 : 0;
    this.driftGain.gain.setTargetAtTime(driftVol, now, 0.04);
  }

  setBgmTheme(themeKey, { fast = false } = {}) {
    const resolved = BGM_THEMES[themeKey] ? themeKey : 'sunset-coast';
    const changed = this.desiredTheme !== resolved || this.fastMode !== fast;
    this.desiredTheme = resolved;
    this.fastMode = fast;
    this.onThemeChange?.(BGM_THEMES[resolved], fast);

    if (!this.ctx) return;
    if (changed || !this.bgmPlaying) {
      this._startBgmLoop();
    }
  }

  startBgm(themeKey = this.desiredTheme) {
    this.setBgmTheme(themeKey, { fast: false });
    this.unlock();
  }

  _startBgmLoop() {
    this.stopBgm();
    if (!this.ctx) return;
    const theme = BGM_THEMES[this.desiredTheme] || BGM_THEMES.menu;
    this.activeTheme = this.desiredTheme;
    this.bgmPlaying = true;
    this.bgmStep = 0;

    // 16th/8th step interval based on theme BPM (10% faster during Final Lap)
    const bpm = theme.bpm * (this.fastMode ? 1.1 : 1.0);
    const stepMs = Math.round((60 / bpm / 2) * 1000);

    this.bgmTimer = window.setInterval(() => {
      if (!this.ctx || !this.bgmPlaying || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.bgmStep % 16;

      const bassF = theme.bass[idx];
      if (bassF > 0) {
        this._playTone(bassF, theme.bassType, now, stepMs / 1150, theme.bassVol, this.bgmGain);
      }

      const leadF = theme.lead[idx];
      if (leadF > 0) {
        this._playTone(leadF, theme.leadType, now, stepMs / 1050, theme.leadVol, this.bgmGain);
      }

      const arpF = theme.arp[idx];
      if (arpF > 0) {
        this._playTone(arpF, theme.arpType, now, stepMs / 1300, theme.arpVol, this.bgmGain);
      }

      if (theme.kicks[idx]) {
        this._playKick(now, this.bgmGain, theme.kickVol);
      }
      if (theme.snares[idx]) {
        this._playSnare(now, this.bgmGain, theme.snareVol);
      } else if (idx % 2 === 1 && theme.hatVol > 0) {
        this._playHiHat(now, this.bgmGain, theme.hatVol);
      }

      this.bgmStep += 1;
    }, stepMs);
  }

  stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  _ensureRunning(fn) {
    this.unlock();
    if (!this.ctx) return;
    if (this.ctx.state === 'running') {
      fn();
    } else {
      this.ctx.resume().then(() => {
        if (this.ctx?.state === 'running') fn();
      }).catch(() => {});
    }
  }

  _playTone(freq, type, startTime, dur, vol, dest) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.max(0.03, dur));
    osc.connect(g);
    g.connect(dest || this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + Math.max(0.03, dur) + 0.01);
  }

  _playKick(startTime, dest, vol = 0.36) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, startTime);
    osc.frequency.exponentialRampToValueAtTime(44, startTime + 0.09);
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1);
    osc.connect(g);
    g.connect(dest || this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + 0.11);
  }

  _playSnare(startTime, dest, vol = 0.16) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.09);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest || this.sfxGain);
    src.start(startTime);
    src.stop(startTime + 0.1);
  }

  _playHiHat(startTime, dest, vol = 0.06) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.035);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest || this.sfxGain);
    src.start(startTime);
    src.stop(startTime + 0.04);
  }

  playUiClick() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      this._playTone(660, 'triangle', now, 0.06, 0.34);
      this._playTone(990, 'sine', now + 0.03, 0.08, 0.28);
    });
  }

  playCountdown(isGo) {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      this._playTone(isGo ? 880 : 440, 'square', now, isGo ? 0.34 : 0.18, 0.44);
      if (isGo) {
        this._playTone(1318.5, 'triangle', now + 0.04, 0.38, 0.44);
      }
    });
  }

  playNitroStart() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.22);
      g.gain.setValueAtTime(0.36, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }

  playPickup() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._playTone(f, 'triangle', now + i * 0.05, 0.1, 0.42);
      });
    });
  }

  playBoostPad() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.26);
      g.gain.setValueAtTime(0.45, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  playShieldOn() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      this._playTone(480, 'sine', now, 0.24, 0.44);
      this._playTone(720, 'sine', now + 0.07, 0.28, 0.44);
    });
  }

  playShieldBreak() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      this._playTone(620, 'triangle', now, 0.15, 0.48);
      this._playTone(320, 'triangle', now + 0.08, 0.22, 0.44);
    });
  }

  playYarnThrow() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      this._playTone(380, 'sine', now, 0.13, 0.4);
      this._playTone(240, 'sine', now + 0.06, 0.15, 0.36);
    });
  }

  playHit() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.36);
      g.gain.setValueAtTime(0.55, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  playBash() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      this._playKick(now, this.sfxGain, 0.48);
      this._playTone(580, 'square', now, 0.16, 0.36);
    });
  }

  playCarBump(heavy = false) {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      this._playKick(now, this.sfxGain, heavy ? 0.62 : 0.45);
      this._playTone(heavy ? 185 : 240, 'triangle', now, 0.09, heavy ? 0.38 : 0.28);
      this._playSnare(now, this.sfxGain, heavy ? 0.26 : 0.16);
    });
  }

  playUltimate() {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._playTone(f, 'sawtooth', now + i * 0.055, 0.2, 0.38);
      });
    });
  }

  playLap(isFinal) {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      const notes = isFinal ? [587.33, 739.99, 880, 1174.66] : [523.25, 659.25, 783.99];
      notes.forEach((f, i) => this._playTone(f, 'triangle', now + i * 0.08, 0.18, 0.44));
    });
  }

  playFinish(won) {
    this._ensureRunning(() => {
      const now = this.ctx.currentTime;
      const fanfare = won
        ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5]
        : [440, 523.25, 659.25, 587.33];
      fanfare.forEach((f, i) => {
        this._playTone(f, 'triangle', now + i * 0.12, 0.24, 0.48);
      });
    });
  }
}
