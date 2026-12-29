// BugSaathi Intelligence — Web Audio API Game Sound Engine
// Synthesizes crisp, audible Sci-Fi HUD & 8-Bit Arcade UI sound effects live.

const STORAGE_KEY = "bugsaathi_audio_prefs_v2";

const DEFAULT_PREFS = {
  enabled: true,
  volume: 0.8,
  pack: "scifi", // "scifi" | "arcade"
  ambient: false
};

const PENTATONIC_COMBO = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

class SoundEngine {
  constructor() {
    this.prefs = this._loadPrefs();
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.noiseBuffer = null;
    this.ambientNodes = null;
    this.lastHoverAt = 0;
    this.lastNavigateAt = 0;
    this.lastClickAt = 0;
    this.listeners = new Set();
    this._bindUnlock();
  }

  _loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_PREFS };
      const parsed = JSON.parse(raw);
      return {
        enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : DEFAULT_PREFS.enabled,
        volume:
          typeof parsed.volume === "number" && parsed.volume >= 0 && parsed.volume <= 1
            ? parsed.volume
            : DEFAULT_PREFS.volume,
        pack: parsed.pack === "arcade" ? "arcade" : "scifi",
        ambient: Boolean(parsed.ambient)
      };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  }

  _savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.prefs));
    } catch {
      // ignore storage errors
    }
  }

  _bindUnlock() {
    const unlock = () => {
      if (!this.prefs.enabled) return;
      const ctx = this._ensureContext();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        ctx.resume()
          .then(() => {
            this._emitActivity("stateChange");
            if (this.prefs.enabled && this.prefs.ambient && !this.ambientNodes) {
              this._startAmbientNodes();
            }
          })
          .catch(() => {});
      } else {
        this._emitActivity("stateChange");
        if (this.prefs.enabled && this.prefs.ambient && !this.ambientNodes) {
          this._startAmbientNodes();
        }
      }
    };
    // Capture phase ensures AudioContext unlocks BEFORE button click handlers run!
    window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
    window.addEventListener("keydown", unlock, { capture: true, passive: true });
    window.addEventListener("touchstart", unlock, { capture: true, passive: true });
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.ctx.onstatechange = () => this._emitActivity("stateChange");

    // Gentle safety limiter so overlapping chords never clip while staying loud & crisp
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-6, this.ctx.currentTime);
    this.compressor.knee.setValueAtTime(12, this.ctx.currentTime);
    this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
    this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(
      this.prefs.enabled ? this.prefs.volume : 0,
      this.ctx.currentTime
    );

    this.masterGain.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);

    // Pre-generate crisp white noise buffer for mechanical clicks & HUD swooshes
    const length = Math.floor(this.ctx.sampleRate * 0.3);
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return this.ctx;
  }

  getAudioState() {
    if (!(window.AudioContext || window.webkitAudioContext)) return "unsupported";
    if (!this.ctx) return "idle";
    return this.ctx.state; // "running" | "suspended" | "closed"
  }

  onActivity(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emitActivity(soundName) {
    for (const fn of this.listeners) {
      try {
        fn(soundName, this.prefs);
      } catch {
        // ignore listener failure
      }
    }
  }

  isEnabled() {
    return this.prefs.enabled;
  }

  getPrefs() {
    return { ...this.prefs };
  }

  setEnabled(enabled) {
    this.prefs.enabled = Boolean(enabled);
    this._savePrefs();
    if (this.prefs.enabled) {
      const ctx = this._ensureContext();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.prefs.enabled ? this.prefs.volume : 0, now);
    }
    if (!this.prefs.enabled) {
      this._stopAmbientNodes();
    } else if (this.prefs.ambient) {
      this._startAmbientNodes();
    }
    this._emitActivity("stateChange");
  }

  setVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol) || 0));
    this.prefs.volume = clamped;
    this._savePrefs();
    if (this.masterGain && this.ctx && this.prefs.enabled) {
      this.masterGain.gain.setValueAtTime(clamped, this.ctx.currentTime);
    }
    this._emitActivity("stateChange");
  }

  setPack(pack) {
    this.prefs.pack = pack === "arcade" ? "arcade" : "scifi";
    this._savePrefs();
    this._emitActivity("stateChange");
  }

  setAmbient(on) {
    this.prefs.ambient = Boolean(on);
    this._savePrefs();
    if (this.prefs.ambient && this.prefs.enabled) {
      this._startAmbientNodes();
    } else {
      this._stopAmbientNodes();
    }
    this._emitActivity("stateChange");
  }

  _startAmbientNodes() {
    const ctx = this._ensureContext();
    if (!ctx || this.ambientNodes) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.085, now + 1.0);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(280, now);
    filter.Q.setValueAtTime(1.6, now);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.16, now);
    lfoGain.gain.setValueAtTime(110, now);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "sine";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(65.41, now); // C2
    osc2.frequency.setValueAtTime(98.0, now); // G2

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.4, now);

    osc1.connect(filter);
    osc2.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);

    this.ambientNodes = { osc1, osc2, lfo, gain };
  }

  _stopAmbientNodes() {
    if (!this.ambientNodes || !this.ctx) return;
    const { osc1, osc2, lfo, gain } = this.ambientNodes;
    const now = this.ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.1);
      setTimeout(() => {
        try {
          osc1.stop();
          osc2.stop();
          lfo.stop();
        } catch {
          // already stopped
        }
      }, 420);
    } catch {
      // ignore
    }
    this.ambientNodes = null;
  }

  // ---------- Low-level ADSR synth helpers ----------
  _tone({
    freq = 440,
    endFreq = null,
    type = "sine",
    start = 0,
    duration = 0.1,
    gain = 0.34,
    attack = 0.005,
    filterFreq = null
  }) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const t0 = ctx.currentTime + start;
    const peakAt = t0 + Math.min(attack, duration * 0.25);
    const holdUntil = t0 + Math.max(attack + 0.004, duration * 0.45);
    const t1 = t0 + duration;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t1);
    }

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, peakAt);
    g.gain.setValueAtTime(gain * 0.82, holdUntil);
    g.gain.exponentialRampToValueAtTime(0.0001, t1);

    if (filterFreq) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(filterFreq, t0);
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }

    g.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t1 + 0.03);
  }

  _noise({
    start = 0,
    duration = 0.07,
    gain = 0.14,
    filterType = "bandpass",
    freq = 1800,
    endFreq = null,
    q = 1.8
  }) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.masterGain) return;
    const t0 = ctx.currentTime + start;
    const t1 = t0 + duration;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, t0);
    filter.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), t1);
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.006, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t1);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);

    src.start(t0);
    src.stop(t1 + 0.02);
  }

  // ---------- Public Playback API ----------
  play(name, options = {}) {
    if (!this.prefs.enabled && !options.force) return;

    const nowMs = performance.now();

    // Never create or resume AudioContext during passive mouse hover before a user click
    if (name === "hover") {
      if (!this.ctx || this.ctx.state !== "running") return;
      if (nowMs - this.lastHoverAt < 65) return;
      this.lastHoverAt = nowMs;
    }

    // Dedupe rapid duplicate navigate or click sounds triggered within the same user tap
    if (name === "navigate") {
      if (nowMs - this.lastNavigateAt < 140) return;
      this.lastNavigateAt = nowMs;
    }
    if (name === "click") {
      if (nowMs - this.lastClickAt < 55) return;
      this.lastClickAt = nowMs;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;

    if (this.masterGain) {
      const targetVol = this.prefs.enabled || options.force ? Math.max(0.2, this.prefs.volume) : 0;
      if (this.masterGain.gain.value !== targetVol) {
        this.masterGain.gain.setValueAtTime(targetVol, ctx.currentTime);
      }
    }

    if (ctx.state === "suspended") {
      ctx.resume()
        .then(() => {
          if (ctx.state === "running") {
            this._dispatch(name, options);
            this._emitActivity("stateChange");
          }
        })
        .catch(() => {});
      return;
    }

    this._dispatch(name, options);
  }

  _dispatch(name, options) {
    const isArcade = this.prefs.pack === "arcade";
    const ok = isArcade ? this._arcadeSounds(name, options) : this._scifiSounds(name, options);
    if (ok !== false) {
      this._emitActivity(name);
    }
  }

  _scifiSounds(name, options) {
    switch (name) {
      case "hover":
        this._tone({ freq: 1180, endFreq: 1620, type: "sine", duration: 0.042, gain: 0.11, attack: 0.004 });
        break;

      case "click":
        this._tone({ freq: 540, endFreq: 860, type: "triangle", duration: 0.085, gain: 0.34, attack: 0.004 });
        this._tone({ freq: 1080, endFreq: 1240, type: "sine", duration: 0.06, gain: 0.16, start: 0.01 });
        this._noise({ duration: 0.032, gain: 0.12, freq: 2400, q: 2.0 });
        break;

      case "navigate":
        this._noise({ duration: 0.12, gain: 0.15, filterType: "bandpass", freq: 800, endFreq: 2600, q: 1.5 });
        this._tone({ freq: 440, endFreq: 554.37, type: "triangle", duration: 0.11, gain: 0.3, start: 0 });
        this._tone({ freq: 659.25, endFreq: 880, type: "sine", duration: 0.16, gain: 0.28, start: 0.055 });
        break;

      case "modalOpen":
        this._tone({ freq: 392, type: "triangle", duration: 0.13, gain: 0.28, start: 0 });
        this._tone({ freq: 587.33, type: "triangle", duration: 0.15, gain: 0.28, start: 0.05 });
        this._tone({ freq: 783.99, type: "sine", duration: 0.22, gain: 0.26, start: 0.1 });
        break;

      case "modalClose":
        this._tone({ freq: 640, endFreq: 310, type: "triangle", duration: 0.14, gain: 0.28 });
        this._noise({ duration: 0.085, gain: 0.11, freq: 1800, endFreq: 500 });
        break;

      case "toggle": {
        const on = options.on !== false;
        this._tone({
          freq: on ? 460 : 700,
          endFreq: on ? 820 : 390,
          type: "triangle",
          duration: 0.11,
          gain: 0.32
        });
        break;
      }

      case "filter":
        this._tone({ freq: 720, endFreq: 1020, type: "triangle", duration: 0.075, gain: 0.24 });
        break;

      case "copy":
        this._tone({ freq: 987.77, type: "triangle", duration: 0.095, gain: 0.28, start: 0 });
        this._tone({ freq: 1479.98, type: "sine", duration: 0.18, gain: 0.3, start: 0.065 });
        break;

      case "checkStep": {
        const idx = Math.min(PENTATONIC_COMBO.length - 1, Math.max(0, Number(options.combo) || 0));
        const base = PENTATONIC_COMBO[idx];
        this._tone({ freq: base, type: "triangle", duration: 0.12, gain: 0.32, start: 0 });
        this._tone({ freq: base * 1.5, type: "sine", duration: 0.16, gain: 0.24, start: 0.045 });
        break;
      }

      case "scanStart":
        this._tone({ freq: 240, endFreq: 960, type: "triangle", duration: 0.32, gain: 0.3, start: 0 });
        this._tone({ freq: 480, endFreq: 1440, type: "sine", duration: 0.26, gain: 0.22, start: 0.09 });
        this._noise({ duration: 0.22, gain: 0.11, freq: 700, endFreq: 3200, q: 2.5 });
        break;

      case "success":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this._tone({
            freq: f,
            type: i === 3 ? "sine" : "triangle",
            duration: i === 3 ? 0.28 : 0.16,
            gain: 0.3,
            start: i * 0.07
          });
        });
        break;

      case "bugSquashed":
        this._noise({ duration: 0.06, gain: 0.2, freq: 1400, endFreq: 360, q: 1.4 });
        [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
          this._tone({
            freq: f,
            type: i % 2 === 0 ? "triangle" : "sine",
            duration: i === 4 ? 0.38 : 0.15,
            gain: 0.34,
            start: 0.03 + i * 0.06
          });
        });
        break;

      case "alert":
      case "error":
        this._tone({ freq: 320, endFreq: 250, type: "sawtooth", duration: 0.13, gain: 0.26, start: 0, filterFreq: 1100 });
        this._tone({ freq: 250, endFreq: 185, type: "sawtooth", duration: 0.17, gain: 0.28, start: 0.14, filterFreq: 950 });
        break;

      case "delete":
        this._tone({ freq: 520, endFreq: 110, type: "sawtooth", duration: 0.24, gain: 0.28, filterFreq: 1200 });
        this._noise({ duration: 0.16, gain: 0.14, freq: 1200, endFreq: 240 });
        break;

      case "themeSwitch":
        this._noise({ duration: 0.16, gain: 0.14, freq: 600, endFreq: 3400, q: 2.2 });
        this._tone({ freq: 330, endFreq: 660, type: "triangle", duration: 0.15, gain: 0.28, start: 0 });
        this._tone({ freq: 660, endFreq: 990, type: "sine", duration: 0.2, gain: 0.26, start: 0.075 });
        break;

      case "achievement":
        [
          { f: 392.0, s: 0.0, d: 0.13 },
          { f: 523.25, s: 0.09, d: 0.13 },
          { f: 659.25, s: 0.18, d: 0.13 },
          { f: 783.99, s: 0.27, d: 0.18 },
          { f: 659.25, s: 0.4, d: 0.13 },
          { f: 1046.5, s: 0.5, d: 0.42 }
        ].forEach((n) => {
          this._tone({ freq: n.f, type: "triangle", duration: n.d, gain: 0.34, start: n.s });
          this._tone({ freq: n.f * 2, type: "sine", duration: n.d * 0.9, gain: 0.14, start: n.s + 0.01 });
        });
        break;

      case "overdrive":
        [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
          this._tone({ freq: f, type: "square", duration: 0.14, gain: 0.24, start: i * 0.06, filterFreq: 3400 });
          this._tone({ freq: f * 0.5, type: "triangle", duration: 0.16, gain: 0.26, start: i * 0.06 });
        });
        break;

      default:
        return false;
    }
    return true;
  }

  _arcadeSounds(name, options) {
    switch (name) {
      case "hover":
        this._tone({ freq: 920, endFreq: 1180, type: "square", duration: 0.036, gain: 0.08, attack: 0.002, filterFreq: 2400 });
        break;

      case "click":
        this._tone({ freq: 520, endFreq: 840, type: "square", duration: 0.075, gain: 0.24, attack: 0.002, filterFreq: 3000 });
        break;

      case "navigate":
        this._tone({ freq: 392, type: "square", duration: 0.06, gain: 0.22, start: 0, filterFreq: 2800 });
        this._tone({ freq: 523.25, type: "square", duration: 0.065, gain: 0.22, start: 0.048, filterFreq: 3000 });
        this._tone({ freq: 783.99, type: "triangle", duration: 0.13, gain: 0.3, start: 0.095 });
        break;

      case "modalOpen":
        [440, 659.25, 880].forEach((f, i) => {
          this._tone({ freq: f, type: "square", duration: 0.085, gain: 0.22, start: i * 0.048, filterFreq: 2800 });
        });
        break;

      case "modalClose":
        [784, 523.25, 349.23].forEach((f, i) => {
          this._tone({ freq: f, type: "square", duration: 0.075, gain: 0.2, start: i * 0.045, filterFreq: 2400 });
        });
        break;

      case "toggle": {
        const on = options.on !== false;
        this._tone({ freq: on ? 440 : 660, type: "square", duration: 0.06, gain: 0.22, start: 0, filterFreq: 2600 });
        this._tone({ freq: on ? 880 : 330, type: "square", duration: 0.085, gain: 0.22, start: 0.05, filterFreq: 2600 });
        break;
      }

      case "filter":
        this._tone({ freq: 700, endFreq: 980, type: "square", duration: 0.06, gain: 0.19, filterFreq: 2600 });
        break;

      case "copy":
        this._tone({ freq: 987.77, type: "square", duration: 0.08, gain: 0.23, start: 0, filterFreq: 3200 });
        this._tone({ freq: 1318.51, type: "square", duration: 0.22, gain: 0.23, start: 0.07, filterFreq: 3200 });
        break;

      case "checkStep": {
        const idx = Math.min(PENTATONIC_COMBO.length - 1, Math.max(0, Number(options.combo) || 0));
        const f = PENTATONIC_COMBO[idx];
        this._tone({ freq: f, type: "square", duration: 0.075, gain: 0.22, start: 0, filterFreq: 3200 });
        this._tone({ freq: f * 1.25, type: "square", duration: 0.12, gain: 0.22, start: 0.06, filterFreq: 3200 });
        break;
      }

      case "scanStart":
        [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => {
          this._tone({ freq: f, type: "square", duration: 0.07, gain: 0.22, start: i * 0.052, filterFreq: 2800 });
        });
        break;

      case "success":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this._tone({ freq: f, type: "square", duration: i === 3 ? 0.28 : 0.095, gain: 0.24, start: i * 0.07, filterFreq: 3200 });
        });
        break;

      case "bugSquashed":
        [329.63, 392.0, 659.25, 523.25, 587.33, 783.99].forEach((f, i) => {
          this._tone({ freq: f, type: "square", duration: 0.11, gain: 0.24, start: i * 0.07, filterFreq: 3200 });
        });
        break;

      case "alert":
      case "error":
        this._tone({ freq: 240, type: "square", duration: 0.12, gain: 0.24, start: 0, filterFreq: 1600 });
        this._tone({ freq: 160, type: "square", duration: 0.18, gain: 0.24, start: 0.13, filterFreq: 1400 });
        break;

      case "delete":
        [440, 349, 261, 174].forEach((f, i) => {
          this._tone({ freq: f, type: "square", duration: 0.065, gain: 0.23, start: i * 0.05, filterFreq: 2000 });
        });
        break;

      case "themeSwitch":
        [330, 494, 659, 988].forEach((f, i) => {
          this._tone({ freq: f, type: "square", duration: 0.075, gain: 0.22, start: i * 0.045, filterFreq: 3000 });
        });
        break;

      case "achievement":
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
          this._tone({
            freq: f,
            type: "square",
            duration: i === 5 ? 0.38 : 0.095,
            gain: 0.25,
            start: i * 0.085,
            filterFreq: 3400
          });
        });
        break;

      case "overdrive":
        [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
          this._tone({ freq: f, type: "square", duration: 0.12, gain: 0.26, start: i * 0.055, filterFreq: 3800 });
        });
        break;

      default:
        return false;
    }
    return true;
  }
}

export const sound = new SoundEngine();
