/**
 * Upgraded Documentary Audio Engine for V2:
 * - Reuses all 10 studio-normalized ChristopherNeural narration MP3s (assets/audio/ch01..ch10.mp3)
 * - Automatic real-time speech ducking via AnalyserNode so ambient, fife & drum, and battle SFX
 *   stay rich and cinematic without ever competing with the narrator's voice
 * - Chapter-matched soundscapes: harbor waves, crisp meadow wind, winter sleet gale,
 *   18th-century fife & drum cadence, musket volleys, distant rolling cannon thunder,
 *   and warm triumphant finale chords & bells
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.narratorGain = null;
    this.narratorAnalyser = null;
    this.analyserBuf = null;
    this.bedBus = null;      // ducked bus carrying ambience, music & battle SFX
    this.sfxGain = null;
    this.musicGain = null;
    this.ambGain = null;

    this.volumes = { master: 1.0, narrator: 0.96, sfx: 0.58, music: 0.34 };
    this.muted = false;
    this.channelMutes = { narrator: false, sfx: false, music: false };

    this.el = document.createElement("audio");
    this.el.preload = "auto";
    this.el.crossOrigin = "anonymous";
    this.elSource = null;

    this.noiseBuffer = null;
    this.windGain = null;
    this.windFilter = null;
    this.surfGain = null;
    this.ambientStarted = false;

    this.currentChapterId = -1;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicMood = "march_tense";
    this.isPlaying = false;
    this.playbackRate = 1.0;

    this.lastCannon = 0;
    this.lastMusket = 0;
    this.duckFactor = 1.0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volumes.master;
      this.master.connect(this.ctx.destination);

      this.narratorGain = this.ctx.createGain();
      this.narratorAnalyser = this.ctx.createAnalyser();
      this.narratorAnalyser.fftSize = 256;
      this.analyserBuf = new Uint8Array(this.narratorAnalyser.frequencyBinCount);

      this.narratorGain.connect(this.narratorAnalyser);
      this.narratorAnalyser.connect(this.master);

      // Ducked background bus (ambience + score + SFX)
      this.bedBus = this.ctx.createGain();
      this.bedBus.gain.value = 1.0;
      this.bedBus.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ambGain = this.ctx.createGain();
      this.sfxGain.connect(this.bedBus);
      this.musicGain.connect(this.bedBus);
      this.ambGain.connect(this.bedBus);

      this._applyGains();

      try {
        this.elSource = this.ctx.createMediaElementSource(this.el);
        this.elSource.connect(this.narratorGain);
      } catch {
        // Fallback if already attached
      }

      // Reusable 3-second white noise buffer
      const sr = this.ctx.sampleRate;
      const len = sr * 3;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      this._startAmbience();
      this._startMusicSequencer();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  _applyGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, now, 0.04);
    this.narratorGain.gain.setTargetAtTime(this.channelMutes.narrator ? 0 : this.volumes.narrator, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.channelMutes.sfx ? 0 : this.volumes.sfx, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.channelMutes.music ? 0 : this.volumes.music, now, 0.04);
    this.ambGain.gain.setTargetAtTime(this.channelMutes.sfx ? 0 : 0.72, now, 0.04);
    this.el.muted = this.muted || this.channelMutes.narrator;
  }

  setMasterMuted(muted) {
    this.muted = !!muted;
    this.el.muted = this.muted || this.channelMutes.narrator;
    this._applyGains();
  }

  setVolume(channel, value) {
    this.volumes[channel] = Math.max(0, Math.min(1, value));
    this._applyGains();
  }

  setMuted(channel, muted) {
    this.channelMutes[channel] = !!muted;
    this._applyGains();
  }

  setPlaybackRate(rate) {
    this.playbackRate = rate;
    this.el.playbackRate = rate;
  }

  _startAmbience() {
    if (this.ambientStarted || !this.ctx || !this.noiseBuffer) return;
    this.ambientStarted = true;

    // Wind bed (swells higher in winter blizzards)
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = "bandpass";
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 2.0;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.01;
    windSrc.connect(this.windFilter).connect(this.windGain).connect(this.ambGain);
    windSrc.start();

    // Coastal harbor wave surf bed
    const surfSrc = this.ctx.createBufferSource();
    surfSrc.buffer = this.noiseBuffer;
    surfSrc.loop = true;
    const surfFilter = this.ctx.createBiquadFilter();
    surfFilter.type = "lowpass";
    surfFilter.frequency.value = 240;
    this.surfGain = this.ctx.createGain();
    this.surfGain.gain.value = 0.015;
    surfSrc.connect(surfFilter).connect(this.surfGain).connect(this.ambGain);
    surfSrc.start();
  }

  /** Smoothly ducks ambient/music/SFX while narrator speaks + modulates surf/wind beds. */
  updateAmbience(windLevel = 0.2, oceanLevel = 0.25, isWinter = false) {
    if (!this.ctx || !this.windGain || !this.surfGain) return;
    const now = this.ctx.currentTime;

    // Measure live narrator voice energy for silky broadcast ducking
    let voiceActive = 0;
    if (this.isPlaying && !this.el.paused && this.narratorAnalyser && this.analyserBuf) {
      this.narratorAnalyser.getByteTimeDomainData(this.analyserBuf);
      let sum = 0;
      for (let i = 0; i < this.analyserBuf.length; i++) {
        const v = (this.analyserBuf[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / this.analyserBuf.length);
      voiceActive = rms > 0.018 ? 1 : 0;
    }
    const targetDuck = voiceActive ? 0.54 : 0.92;
    this.duckFactor += (targetDuck - this.duckFactor) * 0.12;
    this.bedBus.gain.setTargetAtTime(this.duckFactor, now, 0.08);

    const wave = 0.68 + Math.sin(now * 0.38) * 0.32;
    const gust = 0.78 + Math.sin(now * 0.65) * 0.22;
    this.windFilter.frequency.setTargetAtTime(isWinter ? 480 + gust * 140 : 280 + gust * 60, now, 0.3);
    this.windGain.gain.setTargetAtTime(this.isPlaying ? windLevel * 0.13 * gust : 0.008, now, 0.25);
    this.surfGain.gain.setTargetAtTime(this.isPlaying ? oceanLevel * 0.14 * wave : 0.01, now, 0.25);
  }

  loadChapter(chapterMeta, chapterDef) {
    this.musicMood = chapterDef.musicMood || "march_tense";
    if (this.currentChapterId === chapterDef.id) return;
    this.currentChapterId = chapterDef.id;
    const file = chapterMeta?.file || `assets/audio/ch${String(chapterDef.id).padStart(2, "0")}.mp3`;
    this.el.src = file;
    this.el.playbackRate = this.playbackRate;
    this.el.currentTime = 0;
  }

  play(seekTime = null) {
    this.unlock();
    this.isPlaying = true;
    if (seekTime !== null && Number.isFinite(seekTime)) {
      try {
        this.el.currentTime = Math.max(0, seekTime);
      } catch {}
    }
    this.el.playbackRate = this.playbackRate;
    this.el.muted = this.muted || this.channelMutes.narrator;
    this.el.play().catch(() => {});
  }

  pause() {
    this.isPlaying = false;
    this.el.pause();
  }

  seek(timeSec) {
    try {
      this.el.currentTime = Math.max(0, Math.min(this.el.duration || 999, timeSec));
    } catch {}
  }

  getCurrentTime() {
    return this.el.currentTime || 0;
  }

  getDuration(fallback = 34) {
    return Number.isFinite(this.el.duration) && this.el.duration > 1 ? this.el.duration : fallback;
  }

  triggerCannon(panVal = 0, distanceScale = 1.0) {
    if (!this.ctx || this.muted || this.channelMutes.sfx || this.volumes.sfx < 0.01) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCannon < 0.52) return;
    this.lastCannon = now;

    const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = Math.max(-0.85, Math.min(0.85, panVal));
      pan.connect(this.sfxGain);
    }
    const out = pan || this.sfxGain;
    const amp = 0.36 * distanceScale;

    // Deep sub-bass thump
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.6);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(amp, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    osc.connect(og).connect(out);
    osc.start(now);
    osc.stop(now + 0.82);

    // Distant rolling thunder tail
    const nsrc = this.ctx.createBufferSource();
    nsrc.buffer = this.noiseBuffer;
    const nf = this.ctx.createBiquadFilter();
    nf.type = "lowpass";
    nf.frequency.setValueAtTime(560, now);
    nf.frequency.exponentialRampToValueAtTime(95, now + 1.45);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.88, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
    nsrc.connect(nf).connect(ng).connect(out);
    nsrc.start(now);
    nsrc.stop(now + 1.6);
  }

  triggerMusket(panVal = 0) {
    if (!this.ctx || this.muted || this.channelMutes.sfx || this.volumes.sfx < 0.01) return;
    const now = this.ctx.currentTime;
    if (now - this.lastMusket < 0.34) return;
    this.lastMusket = now;

    const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = Math.max(-0.85, Math.min(0.85, panVal));
      pan.connect(this.sfxGain);
    }
    const out = pan || this.sfxGain;

    // Staggered black-powder volley ripple
    [0, 0.04, 0.085, 0.14].forEach((offset, i) => {
      const t = now + offset + Math.random() * 0.03;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1320 + i * 280 + Math.random() * 240;
      bp.Q.value = 1.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14 - i * 0.022, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      src.connect(bp).connect(g).connect(out);
      src.start(t);
      src.stop(t + 0.15);
    });
  }

  _playSnare(accent = 0.7) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.value = 1650;
    hp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.095 * accent, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(hp).connect(g).connect(this.musicGain);
    src.start(now);
    src.stop(now + 0.12);
  }

  _playFifeNote(freq, dur = 0.28, amp = 0.065) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    const filt = this.ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.value = 2400;

    const vib = this.ctx.createOscillator();
    const vibG = this.ctx.createGain();
    vib.frequency.value = 5.4;
    vibG.gain.value = freq * 0.007;
    vib.connect(vibG).connect(osc.frequency);
    vib.start(now);
    vib.stop(now + dur + 0.04);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.035);
    g.gain.setTargetAtTime(0.001, now + dur * 0.72, 0.085);
    osc.connect(filt).connect(g).connect(this.musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.12);
  }

  _playStringsPad(freqs, dur = 2.2, amp = 0.032) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g).connect(this.musicGain);
      osc.start(now);
      osc.stop(now + dur + 0.08);
    }
  }

  _playBell(freq = 587.33) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [1, 2.0, 2.756].forEach((mult, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * mult;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.042 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.3 / (i + 0.8));
      osc.connect(g).connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.4);
    });
  }

  _startMusicSequencer() {
    const MOTIFS = {
      march_tense:    [587, 0, 587, 659, 698, 0, 659, 587, 523, 0, 587, 0, 440, 0, 523, 0],
      march_solemn:   [440, 0, 523, 587, 659, 0, 587, 0, 523, 0, 494, 440, 392, 0, 440, 0],
      ominous:        [294, 0, 0, 311, 294, 0, 262, 0, 294, 0, 0, 349, 330, 0, 294, 0],
      resolve:        [587, 0, 659, 0, 740, 0, 880, 0, 784, 740, 659, 0, 587, 0, 0, 0],
      march_bright:   [587, 740, 880, 740, 784, 880, 988, 0, 880, 740, 659, 587, 659, 740, 587, 0],
      french_fanfare: [523, 0, 659, 784, 1046, 0, 988, 880, 784, 0, 659, 784, 880, 0, 784, 0],
      siege_epic:     [294, 0, 440, 0, 587, 0, 523, 440, 392, 0, 440, 0, 587, 0, 0, 0],
      finale:         [587, 740, 880, 1175, 0, 988, 880, 740, 784, 880, 988, 1175, 1175, 0, 0, 0],
    };
    const DRUMS = {
      march_tense:    [1, 0, 0.5, 0.5, 0.9, 0, 0.4, 0, 1, 0, 0.5, 0.5, 0.8, 0, 0.6, 0.4],
      march_solemn:   [0.9, 0, 0, 0.35, 0.7, 0, 0, 0.3, 0.9, 0, 0, 0.35, 0.7, 0, 0.3, 0],
      ominous:        [0.8, 0, 0, 0, 0.4, 0, 0.35, 0, 0.8, 0, 0, 0, 0.5, 0, 0, 0],
      resolve:        [0.9, 0, 0.5, 0, 0.8, 0.4, 0.5, 0, 0.9, 0, 0.5, 0, 0.8, 0, 0.6, 0],
      march_bright:   [1, 0.4, 0.7, 0.4, 0.9, 0, 0.7, 0.4, 1, 0.4, 0.7, 0.4, 0.9, 0.5, 0.6, 0],
      french_fanfare: [1, 0, 0.5, 0.5, 0.9, 0, 0.6, 0, 1, 0, 0.5, 0.5, 0.9, 0, 0.7, 0],
      siege_epic:     [1.1, 0, 0.4, 0.4, 1.0, 0, 0.4, 0.4, 1.1, 0, 0.5, 0.4, 1.0, 0.6, 0.5, 0.4],
      finale:         [0.6, 0, 0.3, 0, 0.5, 0, 0.3, 0, 0.6, 0, 0.3, 0, 0.7, 0, 0, 0],
    };

    this.musicTimer = setInterval(() => {
      if (!this.isPlaying || !this.ctx || this.ctx.state !== "running") return;
      if (this.muted || this.channelMutes.music || this.volumes.music < 0.01) return;
      const step = this.musicStep++ % 16;
      const motif = MOTIFS[this.musicMood] || MOTIFS.march_tense;
      const drum = DRUMS[this.musicMood] || DRUMS.march_tense;

      if (drum[step] > 0) this._playSnare(drum[step]);
      if (motif[step] > 0) {
        this._playFifeNote(motif[step], this.musicMood === "finale" ? 0.42 : 0.27, 0.055);
      }
      if (step === 0 || step === 8) {
        if (this.musicMood === "finale") {
          this._playStringsPad(step === 0 ? [146.8, 220.0, 293.7, 370.0] : [196.0, 246.9, 293.7, 392.0], 2.5, 0.036);
        } else if (this.musicMood === "ominous" || this.musicMood === "siege_epic") {
          this._playStringsPad([110.0, 146.8, 174.6], 2.2, 0.034);
        } else {
          this._playStringsPad([146.8, 220.0], 2.0, 0.028);
        }
      }
      if (this.musicMood === "finale" && (step === 0 || step === 12)) {
        this._playBell(step === 0 ? 587.33 : 440.0);
      }
    }, 320);
  }
}
