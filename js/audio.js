// Background music. With a song file (useSong) that song plays, looped, faded in.
// Without one: an original music-box waltz, synthesized live with WebAudio.
// Soft piano chords + music-box melody + an occasional bell. One instance only.

const BPM = 74;
const BEAT = 60 / BPM;

// Melody in 3/4 (MIDI note, beats). Original tune, G major.
const MELODY = [
  [71, 1], [74, 1], [79, 1],
  [78, 1.5], [76, 0.5], [74, 1],
  [76, 1], [72, 1], [69, 1],
  [71, 3],
  [71, 1], [74, 1], [79, 1],
  [81, 1.5], [79, 0.5], [78, 1],
  [76, 1], [74, 1], [72, 1],
  [74, 3],
  [76, 1], [79, 1], [76, 1],
  [74, 1.5], [71, 0.5], [67, 1],
  [72, 1], [76, 1], [74, 1],
  [71, 2], [69, 1],
  [71, 1], [74, 1], [79, 1],
  [78, 1], [81, 1], [79, 1],
  [76, 1], [72, 1], [74, 1],
  [79, 3],
];

// One chord per bar: [root (bass), chord tones].
const CHORDS = [
  [43, [59, 62, 67]], [50, [57, 62, 66]], [45, [57, 60, 64]], [43, [59, 62, 67]],
  [43, [59, 62, 67]], [50, [57, 62, 66]], [48, [55, 60, 64]], [50, [57, 62, 66]],
  [48, [55, 60, 64]], [43, [59, 62, 67]], [45, [57, 60, 64]], [50, [57, 62, 66]],
  [43, [59, 62, 67]], [50, [57, 62, 66]], [48, [55, 60, 64]], [43, [59, 62, 67]],
];

const SONG_LEVEL = 0.5; // background level for a full, mastered song

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Music {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.started = false;
    this.starts = 0; // for tests: must never exceed 1
    this.timer = null;
    this.songUrl = null; // optional song file; the music box plays when there is none
    this.song = null;
    this.songFailed = false;
  }

  /** Plays this file (looped) in place of the music box. Call before start(). */
  useSong(url) {
    this.songUrl = url || null;
  }

  get songState() {
    if (!this.song) return this.songUrl ? (this.songFailed ? "failed" : "waiting") : "none";
    return this.song.paused ? "paused" : "playing";
  }

  _ensure() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      this.ctx = new AC();
    } catch {
      return false;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);

    // Gentle room reverb from a generated impulse.
    this.verb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.2);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    this.verb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    this.verb.connect(wet).connect(this.master);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.16;
    this.musicBus.connect(this.master);
    this.musicBus.connect(this.verb);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.32;
    this.sfxBus.connect(this.master);
    this.sfxBus.connect(this.verb);

    document.addEventListener("visibilitychange", () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.ctx.suspend();
        if (this.song) this.song.pause();
      } else if (!this.muted) {
        this.ctx.resume();
        this._playSong();
      }
    });
    return true;
  }

  /** Called on every deliberate interaction. Starts once; later calls only resume. */
  start() {
    if (this.started) {
      if (!this.muted && this.ctx && this.ctx.state === "suspended") this.ctx.resume();
      if (!this.muted) this._playSong(); // e.g. the phone blocked the first try
      return;
    }
    if (this.muted) return; // starts later, when she un-mutes
    if (!this._ensure()) return;
    this.started = true;
    this.starts++;
    this.ctx.resume();
    if (this.songUrl) this._startSong();
    else this._startBox();
  }

  _startBox() {
    if (this.timer) return;
    this.step = 0;
    this.bar = 0;
    this._beatInBar = undefined;
    this.next = this.ctx.currentTime + 0.15;
    this.timer = setInterval(() => this._schedule(), 120);
    this._schedule();
  }

  // ── The song ──
  _startSong() {
    const ctx = this.ctx;
    const a = new Audio();
    a.loop = true;
    a.preload = "auto";
    a.src = this.songUrl;
    this.song = a;
    // Through WebAudio so the fade and mute also work on iPhones (which ignore
    // .volume); straight to the speakers, not through the music-box compressor.
    try {
      this.songGain = ctx.createGain();
      this.songGain.gain.value = 0;
      ctx.createMediaElementSource(a).connect(this.songGain).connect(ctx.destination);
    } catch {
      this.songGain = null;
    }
    a.addEventListener("error", () => this._songError(), { once: true });
    this._playSong(); // inside the tap, so phones allow it
  }

  _playSong() {
    const a = this.song;
    if (!a || this.muted || document.hidden) return;
    if (a.paused) {
      const p = a.play();
      if (p && p.catch) {
        p.catch((e) => {
          // Not allowed yet, or paused mid-start: the next tap tries again.
          // A file the browser cannot play: back to the music box.
          if (e && e.name === "NotSupportedError") this._songError();
        });
      }
    }
    if (!this.songGain) a.volume = SONG_LEVEL;
    else if (this.songGain.gain.value < SONG_LEVEL * 0.98) this._fadeSong(true);
  }

  _fadeSong(up) {
    const g = this.songGain;
    if (!g) return;
    const t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(up ? SONG_LEVEL : 0, t + (up ? 2.5 : 0.35));
  }

  _songError() {
    if (this.songFailed) return;
    this.songFailed = true;
    if (this.song) {
      this.song.pause();
      this.song.removeAttribute("src");
      this.song = null;
    }
    if (this.ctx && this.started) this._startBox();
  }

  setMuted(m) {
    this.muted = m;
    if (!m) {
      if (!this.started) return this.start();
      this._ensure();
      this.ctx.resume();
      this._playSong();
    }
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(m ? 0 : 0.9, t + 0.35);
    if (m) {
      this._fadeSong(false);
      clearTimeout(this._suspendT);
      this._suspendT = setTimeout(() => {
        if (!this.muted) return;
        if (this.song) this.song.pause();
        this.ctx.suspend();
      }, 450);
    }
  }

  _schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    if (this.next < ctx.currentTime - 0.05) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.5) {
      const [note, beats] = MELODY[this.step];
      const t = this.next;
      // Bar bookkeeping: sum beats to know where bars begin.
      if (this._beatInBar === undefined || this._beatInBar >= 3) {
        this._beatInBar = 0;
        this._bar(t, CHORDS[this.bar % CHORDS.length], this.bar);
        this.bar++;
      }
      this._musicBox(t, hz(note + 12), 0.55);
      this._beatInBar += beats;
      this.next += beats * BEAT;
      this.step = (this.step + 1) % MELODY.length;
    }
  }

  _bar(t, [root, tones], index) {
    this._piano(t, hz(root), 0.36, BEAT * 2.6);
    tones.forEach((m) => this._piano(t + BEAT, hz(m), 0.14, BEAT * 0.9));
    tones.forEach((m) => this._piano(t + BEAT * 2, hz(m), 0.12, BEAT * 0.9));
    if (index % 8 === 0 || index % 16 === 11) this._bell(t + BEAT * 0.02, hz(tones[2] + 24), 0.1, this.musicBus);
  }

  _piano(t, f, vol, dur) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    o.type = "triangle";
    o2.type = "sine";
    o.frequency.value = f;
    o2.frequency.value = f * 2;
    lp.type = "lowpass";
    lp.frequency.value = 1400;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    const g2 = ctx.createGain();
    g2.gain.value = 0.18;
    o.connect(lp);
    o2.connect(g2).connect(lp);
    lp.connect(g).connect(this.musicBus);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.7);
    o2.stop(t + dur + 0.7);
  }

  _musicBox(t, f, vol) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    g.connect(this.musicBus);
    [
      [1, 1],
      [4.02, 0.16],
      [6.9, 0.05],
    ].forEach(([ratio, amp]) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f * ratio;
      og.gain.value = amp;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + 1.7);
    });
  }

  _bell(t, f, vol, bus) {
    const ctx = this.ctx;
    [
      [1, 1, 2.8],
      [2.4, 0.45, 1.8],
      [3.9, 0.25, 1.2],
      [5.4, 0.12, 0.8],
    ].forEach(([ratio, amp, dec]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f * ratio;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + dec + 0.05);
    });
  }

  // ── Sound effects (silent when muted) ──
  _sfxReady() {
    if (this.muted) return false;
    if (!this._ensure()) return false;
    if (this.ctx.state !== "running") this.ctx.resume();
    return true;
  }

  bell() {
    if (!this._sfxReady()) return;
    const t = this.ctx.currentTime + 0.02;
    this._bell(t, hz(91), 0.5, this.sfxBus);
    this._bell(t + 0.18, hz(98), 0.35, this.sfxBus);
  }

  chime() {
    if (!this._sfxReady()) return;
    this._musicBox(this.ctx.currentTime + 0.01, hz(88), 0.35);
  }

  pop() {
    if (!this._sfxReady()) return;
    const t = this.ctx.currentTime + 0.01;
    [86, 91, 95].forEach((m, i) => this._musicBox(t + i * 0.07, hz(m), 0.22));
  }

  shutter() {
    if (!this._sfxReady()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.01;
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    [0, 0.075].forEach((offset, i) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = i ? 2400 : 3600;
      bp.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.value = i ? 0.5 : 0.8;
      src.connect(bp).connect(g).connect(this.sfxBus);
      src.start(t + offset);
    });
  }
}
