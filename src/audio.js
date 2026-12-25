// Complete Web Audio API engine using all verified cue timestamps from game.js
// (suara-inti.mp3, suara-lain.mp3, suara-musik_menu.mp3, suara-musik_jalan.mp3).

const AUDIO_FILES = {
  inti: 'aset/suara-inti.mp3',
  lain: 'aset/suara-lain.mp3',
  besar: 'aset/suara-besar.mp3',
  surabaya: 'aset/suara-surabaya.mp3',
  medan: 'aset/suara-medan.mp3',
  musik_menu: 'aset/suara-musik_menu.mp3',
  musik_jalan: 'aset/suara-musik_jalan.mp3'
};

// Verified city-specific voice cues from game.js (`R9` Surabaya, `s6` Medan)
const CITY_VOICE_CUES = {
  surabaya: {
    fileKey: 'surabaya',
    s: {
      omel_trotoar: { f: 'surabaya', t: 0.3, d: 3.33628 },
      omel_astaga: { f: 'surabaya', t: 3.82628, d: 2.55653 },
      omel_pelan: { f: 'surabaya', t: 6.57281, d: 1.9412 },
      omel_buset: { f: 'surabaya', t: 8.70401, d: 1.47075 },
      omel_hati: { f: 'surabaya', t: 10.36476, d: 2.21007 },
      omel_sabar: { f: 'surabaya', t: 12.76483, d: 1.84474 },
      omel_klakson: { f: 'surabaya', t: 14.79957, d: 3.44143 },
      omel_yoopo: { f: 'surabaya', t: 18.431, d: 1.61905 },
      jual_tahu: { f: 'surabaya', t: 20.24005, d: 3.71286 },
      jual_minum: { f: 'surabaya', t: 24.1429, d: 3.57297 },
      jual_esteh: { f: 'surabaya', t: 27.90587, d: 3.30558 },
      jual_semanggi: { f: 'surabaya', t: 31.40145, d: 2.72755 },
      jual_koran: { f: 'surabaya', t: 34.319, d: 3.48086 },
      ogah_kiri: { f: 'surabaya', t: 37.98986, d: 3.1051 },
      ogah_lanjut: { f: 'surabaya', t: 41.28497, d: 2.13878 },
      ojol_duluan: { f: 'surabaya', t: 43.61374, d: 1.43063 },
      satpam_lewat: { f: 'surabaya', t: 45.23438, d: 2.63615 },
      umum_tiba: { f: 'surabaya', t: 48.06052, d: 5.7741 },
      umum_hijau: { f: 'surabaya', t: 54.02463, d: 3.47501 },
      umum_sepur: { f: 'surabaya', t: 57.68964, d: 4.72576 }
    }
  },
  medan: {
    fileKey: 'medan',
    s: {
      kernet_binjai: { f: 'medan', t: 0.3, d: 3.08367 },
      kernet_baris: { f: 'medan', t: 3.57367, d: 2.56669 },
      ogah_kiri: { f: 'medan', t: 6.33036, d: 2.27737 },
      ogah_lanjut: { f: 'medan', t: 8.79773, d: 1.33757 },
      omel_hati: { f: 'medan', t: 10.32531, d: 1.4607 },
      jual_tahu: { f: 'medan', t: 11.97601, d: 3.11748 },
      jual_minum: { f: 'medan', t: 15.28349, d: 2.33118 },
      jual_esteh: { f: 'medan', t: 17.80467, d: 2.5144 },
      jual_durian: { f: 'medan', t: 20.50907, d: 3.18145 },
      omel_pelan: { f: 'medan', t: 23.88052, d: 1.421 },
      omel_buset: { f: 'medan', t: 25.49152, d: 0.7888 },
      omel_sabar: { f: 'medan', t: 26.47032, d: 1.74556 },
      omel_klakson: { f: 'medan', t: 28.40587, d: 3.00549 },
      satpam_lewat: { f: 'medan', t: 31.60136, d: 2.44982 },
      omel_cemana: { f: 'medan', t: 34.24118, d: 1.48676 },
      omel_trotoar: { f: 'medan', t: 35.91794, d: 3.14692 },
      jual_rambutan: { f: 'medan', t: 39.25485, d: 2.92431 },
      omel_astaga: { f: 'medan', t: 42.36916, d: 2.95941 },
      umum_tiba: { f: 'medan', t: 45.51857, d: 5.70034 },
      umum_hijau: { f: 'medan', t: 51.40891, d: 3.46751 },
      ojol_duluan: { f: 'medan', t: 59.25909, d: 1.47948 }
    }
  }
};

const CUES = {
  ui_klik: { f: 'inti', t: 0.3, d: 0.09408 },
  hitung: { f: 'inti', t: 0.58408, d: 0.22814 },
  gas: { f: 'inti', t: 1.00222, d: 1.62 },
  nyelip: { f: 'inti', t: 2.81222, d: 0.44134 },
  kombo: { f: 'inti', t: 3.44356, d: 0.75 },
  temuan: { f: 'inti', t: 4.38356, d: 1.05 },
  poin_minus: { f: 'inti', t: 5.62356, d: 0.49968 },
  klakson_matic: { f: 'inti', t: 6.31324, d: 0.32336 },
  klakson_keras: { f: 'inti', t: 6.8266, d: 0.72 },
  klakson_mobil1: { f: 'inti', t: 7.7366, d: 0.95327 },
  klakson_mobil2: { f: 'inti', t: 8.87986, d: 1.05828 },
  klakson_truk: { f: 'inti', t: 10.12814, d: 1.34542 },
  rem_decit: { f: 'inti', t: 11.66356, d: 0.81204 },
  gesek: { f: 'inti', t: 12.6656, d: 1.0 },
  senggol: { f: 'inti', t: 13.8556, d: 0.45 },
  tabrak: { f: 'inti', t: 14.4956, d: 1.65293 },
  jatuh: { f: 'inti', t: 16.33853, d: 1.75 },
  trotoar_naik: { f: 'inti', t: 18.27853, d: 0.45447 },
  lubang: { f: 'inti', t: 18.92299, d: 0.52624 },
  cipratan: { f: 'inti', t: 19.63923, d: 1.35 },
  mesin_matic: { f: 'inti', t: 21.22923, d: 4.0, loop: true },
  mesin_bebek: { f: 'inti', t: 25.51923, d: 4.2, loop: true },
  mesin_2tak: { f: 'inti', t: 30.00923, d: 3.8, loop: true },
  mesin_250: { f: 'inti', t: 34.09923, d: 5.0, loop: true },
  mesin_v4: { f: 'inti', t: 39.38923, d: 5.0, loop: true },
  mesin_trail: { f: 'inti', t: 44.67923, d: 4.0, loop: true },
  mesin_diesel: { f: 'besar', t: 0.35, d: 4.62068, loop: true },
  mesin_alat: { f: 'besar', t: 5.26068, d: 4.8, loop: true },
  dorong: { f: 'besar', t: 10.30068, d: 0.67 },
  ayun: { f: 'besar', t: 11.16068, d: 0.95 },
  klakson_kokok: { f: 'besar', t: 12.30068, d: 1.062 },
  klakson_kotak: { f: 'besar', t: 13.55268, d: 0.80499 },
  klakson_insyn: { f: 'besar', t: 14.54766, d: 0.74399 },
  latar_macet: { f: 'inti', t: 48.96923, d: 20.0, loop: true },
  angin: { f: 'inti', t: 69.25923, d: 8.0, loop: true },
  latar_gang: { f: 'lain', t: 0.35, d: 14.0, loop: true },
  latar_kolong: { f: 'lain', t: 14.64, d: 12.0, loop: true },
  telolet: { f: 'lain', t: 26.88, d: 2.95215 },
  peluit: { f: 'lain', t: 30.02215, d: 0.69986 },
  palang_kereta: { f: 'lain', t: 30.96202, d: 3.6 },
  krl_lewat: { f: 'lain', t: 34.80202, d: 4.81517 },
  mrt_lewat: { f: 'lain', t: 39.80719, d: 4.6 },
  kucing: { f: 'lain', t: 44.59719, d: 0.78676 },
  ayam: { f: 'lain', t: 45.57395, d: 2.00229 },
  kresek: { f: 'lain', t: 47.76624, d: 0.72887 },
  tahu_bulat_musik: { f: 'lain', t: 48.6851, d: 5.93499 },
  kamera: { f: 'lain', t: 54.81009, d: 0.35977 },
  menang: { f: 'lain', t: 55.35986, d: 4.9 },
  struk: { f: 'lain', t: 60.44986, d: 1.36 },
  omel_trotoar: { f: 'lain', t: 61.99986, d: 2.62778 },
  omel_astaga: { f: 'lain', t: 64.81764, d: 2.80383 },
  omel_pelan: { f: 'lain', t: 67.81147, d: 1.48544 },
  omel_buset: { f: 'lain', t: 69.48692, d: 1.39676 },
  omel_hati: { f: 'lain', t: 71.07367, d: 1.37587 },
  omel_sabar: { f: 'lain', t: 72.63955, d: 1.78991 },
  omel_klakson: { f: 'lain', t: 74.61946, d: 3.14707 },
  jual_tahu: { f: 'lain', t: 77.95653, d: 3.75351 },
  jual_minum: { f: 'lain', t: 81.90005, d: 2.4883 },
  jual_esteh: { f: 'lain', t: 84.57834, d: 2.72188 },
  ogah_kiri: { f: 'lain', t: 87.49023, d: 3.59823 },
  ogah_lanjut: { f: 'lain', t: 91.27846, d: 1.87449 },
  ojol_duluan: { f: 'lain', t: 93.34295, d: 1.13583 },
  satpam_lewat: { f: 'lain', t: 94.66878, d: 2.96356 },
  umum_tiba: { f: 'lain', t: 97.82234, d: 4.35274 },
  umum_hijau: { f: 'lain', t: 102.36508, d: 3.04562 },
  kena_waduh: { f: 'lain', t: 105.6007, d: 2.38612 },
  kena_gas: { f: 'lain', t: 108.17683, d: 2.00844 }
};

const STREET_CHATTER = [
  'ogah_kiri', 'ogah_lanjut', 'ojol_duluan',
  'jual_tahu', 'jual_minum', 'jual_esteh',
  'umum_tiba', 'umum_hijau'
];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.buffers = new Map();
    this.loading = new Map();
    this.enabled = true;
    this.musicEnabled = true;

    this.engineNode = null;
    this.engineGain = null;
    this.windNode = null;
    this.windGain = null;
    this.ambienceNode = null;
    this.ambienceGain = null;
    this.ambienceZone = 'macet';

    this.menuMusic = new Audio(AUDIO_FILES.musik_menu);
    this.menuMusic.loop = true;
    this.menuMusic.volume = 0.34;

    this.roadMusic = new Audio(AUDIO_FILES.musik_jalan);
    this.roadMusic.loop = true;
    this.roadMusic.volume = 0.38;

    this.currentMusic = null;
    this.activeBikeId = 'bebek';
    this.cityId = 'simatupang';
    this.lastVoiceAt = 0;
  }

  setCity(cityId) {
    this.cityId = cityId || 'simatupang';
    const pack = CITY_VOICE_CUES[this.cityId];
    if (pack && this.ctx) {
      this._loadBuffer(pack.fileKey);
    }
  }

  _resolveCue(name) {
    const pack = CITY_VOICE_CUES[this.cityId];
    if (pack && pack.s[name]) return pack.s[name];
    return CUES[name];
  }

  init() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.88;
      this.master.connect(this.ctx.destination);
      this._loadBuffer('inti');
      this._loadBuffer('lain');
      this._loadBuffer('besar');
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  async _loadBuffer(key) {
    if (this.buffers.has(key)) return this.buffers.get(key);
    if (this.loading.has(key)) return this.loading.get(key);
    const promise = fetch(AUDIO_FILES[key])
      .then((r) => r.arrayBuffer())
      .then((ab) => this.ctx.decodeAudioData(ab))
      .then((buf) => {
        this.buffers.set(key, buf);
        if (key === 'inti' && this.currentMusic === 'road') {
          this._startLoops(this.activeBikeId);
        }
        return buf;
      })
      .catch(() => null);
    this.loading.set(key, promise);
    return promise;
  }

  setMusicEnabled(flag) {
    this.musicEnabled = Boolean(flag);
    if (!this.musicEnabled || !this.enabled) {
      this.menuMusic.pause();
      this.roadMusic.pause();
    } else if (this.currentMusic === 'menu') {
      this.menuMusic.play().catch(() => {});
    } else if (this.currentMusic === 'road') {
      this.roadMusic.play().catch(() => {});
    }
  }

  setMusic(mode, engineCue = 'mesin_bebek') {
    this.currentMusic = mode;
    this.activeEngineCue = engineCue;
    if (!this.enabled) {
      this.menuMusic.pause();
      this.roadMusic.pause();
      this._stopLoops();
      return;
    }
    this.init();

    if (mode === 'menu') {
      this.roadMusic.pause();
      this.roadMusic.currentTime = 0;
      this._stopLoops();
      if (this.musicEnabled) this.menuMusic.play().catch(() => {});
      else this.menuMusic.pause();
    } else if (mode === 'road') {
      this.menuMusic.pause();
      this.menuMusic.currentTime = 0;
      if (this.musicEnabled) this.roadMusic.play().catch(() => {});
      else this.roadMusic.pause();
      this._startLoops(engineCue);
    } else {
      this.menuMusic.pause();
      this.roadMusic.pause();
      this._stopLoops();
    }
  }

  _startLoops(engineCue = 'mesin_bebek') {
    if (!this.ctx || !this.buffers.has('inti')) return;
    this._stopLoops();

    const bufInti = this.buffers.get('inti');
    const eCue = CUES[engineCue] || CUES.mesin_bebek;
    const eBuf = this.buffers.get(eCue.f) || bufInti;

    this.engineNode = this.ctx.createBufferSource();
    this.engineNode.buffer = eBuf;
    this.engineNode.loop = true;
    this.engineNode.loopStart = eCue.t;
    this.engineNode.loopEnd = eCue.t + eCue.d;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.22;
    this.engineNode.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineNode.start(0, eCue.t);

    const wCue = CUES.angin;
    this.windNode = this.ctx.createBufferSource();
    this.windNode.buffer = bufInti;
    this.windNode.loop = true;
    this.windNode.loopStart = wCue.t;
    this.windNode.loopEnd = wCue.t + wCue.d;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.0;
    this.windNode.connect(this.windGain);
    this.windGain.connect(this.master);
    this.windNode.start(0, wCue.t);

    this._startAmbienceLoop('macet');
  }

  _startAmbienceLoop(zone) {
    if (!this.ctx) return;
    this.ambienceZone = zone;
    if (this.ambienceNode) {
      try { this.ambienceNode.stop(); } catch {}
      this.ambienceNode.disconnect();
      this.ambienceNode = null;
    }
    const cueKey = zone === 'gang' ? 'latar_gang' : zone === 'kolong' ? 'latar_kolong' : 'latar_macet';
    const cue = CUES[cueKey];
    const buf = this.buffers.get(cue.f);
    if (!buf) return;

    this.ambienceNode = this.ctx.createBufferSource();
    this.ambienceNode.buffer = buf;
    this.ambienceNode.loop = true;
    this.ambienceNode.loopStart = cue.t;
    this.ambienceNode.loopEnd = cue.t + cue.d;
    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = zone === 'macet' ? 0.34 : 0.42;
    this.ambienceNode.connect(this.ambienceGain);
    this.ambienceGain.connect(this.master);
    this.ambienceNode.start(0, cue.t);
  }

  setAmbienceZone(zone) {
    if (zone !== this.ambienceZone && this.currentMusic === 'road') {
      this._startAmbienceLoop(zone);
      if (zone === 'gang') this._playVoice('satpam_lewat', 0.85, 4000, -0.4);
    }
  }

  _stopLoops() {
    for (const n of [this.engineNode, this.windNode, this.ambienceNode]) {
      if (n) {
        try { n.stop(); } catch {}
        n.disconnect();
      }
    }
    this.engineNode = null;
    this.windNode = null;
    this.ambienceNode = null;
  }

  playCue(name, volume = 0.8, { pan = 0, rate = 1 } = {}) {
    if (!this.enabled) return;
    this.init();
    const cue = this._resolveCue(name);
    if (!cue || !this.ctx) return;
    const buf = this.buffers.get(cue.f);
    if (!buf) {
      this._loadBuffer(cue.f);
      return;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = volume;

    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.02) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      src.connect(g);
      g.connect(p);
      p.connect(this.master);
    } else {
      src.connect(g);
      g.connect(this.master);
    }
    src.start(0, cue.t, cue.d);
  }

  _playVoice(cueNames, volume = 0.85, cooldownMs = 2600, pan = (Math.random() - 0.5) * 1.4) {
    const now = performance.now();
    if (now - this.lastVoiceAt < cooldownMs) return;
    this.lastVoiceAt = now;
    const list = Array.isArray(cueNames) ? cueNames : [cueNames];
    const pick = list[(Math.random() * list.length) | 0];
    this.playCue(pick, volume, { pan });
  }

  updateEngine(rpmNorm, running, speedFrac = 0) {
    if (!this.ctx || !this.engineNode || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const clampedRpm = Math.min(1.15, Math.max(0, rpmNorm));
    const rate = 0.72 + clampedRpm * 1.05;
    const vol = running ? 0.16 + clampedRpm * 0.28 : 0.0;
    this.engineNode.playbackRate.setTargetAtTime(rate, now, 0.05);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.06);
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(running ? Math.max(0, speedFrac - 0.3) * 0.28 : 0, now, 0.12);
    }
    if (this.ambienceGain) {
      const baseAmb = this.ambienceZone === 'macet' ? 0.34 : 0.42;
      this.ambienceGain.gain.setTargetAtTime(running ? baseAmb : 0.0, now, 0.12);
    }
  }

  playShiftKick() {
    if (!this.ctx || !this.engineNode) return;
    this.engineNode.playbackRate.setValueAtTime(0.88, this.ctx.currentTime);
  }

  playClick() { this.playCue('ui_klik', 0.65); }
  playStartGas() { this.playCue('gas', 0.75); }
  playHorn(hornCue = 'klakson_matic') {
    this.playCue(hornCue || 'klakson_matic', 0.85);
    if (Math.random() < 0.55) {
      setTimeout(() => {
        if (Math.random() < 0.55) this._playVoice(['omel_klakson', 'omel_sabar'], 0.85, 2800);
        else this.playCue(Math.random() < 0.5 ? 'klakson_mobil1' : 'klakson_mobil2', 0.52, { pan: (Math.random() - 0.5) * 1.6 });
      }, 340);
    }
  }
  playNearMiss(combo, vehicleKind = '') {
    this.playCue(combo >= 3 ? 'kombo' : 'nyelip', 0.85);
    if (vehicleKind === 'bus') this._playVoice('telolet', 0.78, 4500);
    else if (vehicleKind === 'tahubulat') this._playVoice('tahu_bulat_musik', 0.74, 6000);
    else if (Math.random() < 0.38) this._playVoice(['omel_buset', 'omel_pelan', 'omel_hati', 'ojol_duluan'], 0.82, 3200);
  }
  playCrash() {
    this.playCue('tabrak', 0.92);
    setTimeout(() => this.playCue('jatuh', 0.78), 150);
    setTimeout(() => this._playVoice(['omel_astaga', 'omel_buset', 'omel_hati', 'kena_waduh', 'kena_gas'], 0.9, 2000), 220);
  }
  playBrakeScreech() { this.playCue('rem_decit', 0.55); }
  playConeHit() { this.playCue('kresek', 0.75); }
  playSidewalkClimb(down = false) {
    this.playCue('trotoar_naik', down ? 0.5 : 0.75, { rate: down ? 1.2 : 1.0 });
  }
  playSidewalk() {
    this.playCue('poin_minus', 0.6);
    this._playVoice(['omel_trotoar', 'omel_astaga', 'omel_hati'], 0.88, 2500, -0.7);
  }
  playRedLight() {
    this.playCue('kamera', 0.9);
    setTimeout(() => this.playCue('peluit', 0.85), 260);
    this.playCue('poin_minus', 0.75);
    setTimeout(() => this._playVoice(['omel_sabar', 'omel_astaga'], 0.82, 2400), 380);
  }
  playTrainBell() { this.playCue('palang_kereta', 0.75); }
  playTrainPass() { this.playCue('krl_lewat', 0.88); }
  playCollectible(colId = '') {
    this.playCue('temuan', 0.9);
    if (colId === 'kucing') setTimeout(() => this.playCue('kucing', 0.85), 200);
    else if (colId === 'ayam') setTimeout(() => this.playCue('ayam', 0.85), 200);
    else if (colId === 'tahubulat') setTimeout(() => this.playCue('tahu_bulat_musik', 0.78), 220);
  }
  playPothole(size = 1) {
    this.playCue('lubang', 0.85, { rate: Math.max(0.72, 1.08 - (size - 1) * 0.25) });
    if (Math.random() < 0.4) this.playCue('cipratan', 0.5);
  }
  playRumbleStrip() { this.playCue('lubang', 0.25, { rate: 1.7 }); }
  playAnimal(kind) { this.playCue(kind === 'ayam' ? 'ayam' : 'kucing', 0.85); }
  playScrape() {
    this.playCue('gesek', 0.85);
    this._playVoice(['omel_hati', 'omel_buset'], 0.8, 2200);
  }
  playHitPedestrian() {
    this.playCue('senggol', 0.9);
    this._playVoice(['omel_astaga', 'omel_trotoar', 'omel_hati'], 0.92, 1800);
  }
  playTollFine() {
    this.playCue('peluit', 0.9);
    this.playCue('poin_minus', 0.85);
    this._playVoice(['omel_sabar', 'omel_astaga'], 0.85, 2200);
  }
  playPushCar() { this.playCue('dorong', 0.9); }
  playExcavatorSwing() { this.playCue('ayun', 0.88); }

  // Random stereo-panned traffic horns matching game.js (every 3-7s)
  playRandomTrafficHorn(inAlley = false) {
    const r = Math.random();
    const cue = r < 0.06 ? 'telolet' : r < 0.2 ? 'klakson_truk' : r < 0.52 ? 'klakson_mobil1' : r < 0.82 ? 'klakson_mobil2' : 'klakson_matic';
    if (inAlley && r < 0.65) return;
    const vol = (0.16 + Math.random() * 0.22) * (cue === 'telolet' ? 1.8 : 1);
    const pan = (Math.random() - 0.5) * 1.8;
    const rate = 0.92 + Math.random() * 0.16;
    this.playCue(cue, vol, { pan, rate });
  }

  // Random Jakarta street chatter ("Kiri! Kiri!", "Lanjut!", "Duluan bang!", "Tahu bulat!", "Es teh!", MRT, ayam/kucing)
  playRandomStreetChatter(inAlley = false, nearStart = false) {
    if (inAlley) {
      this._playVoice(['ayam', 'kucing', 'jual_tahu', 'satpam_lewat', 'ojol_duluan'], 0.68, 4500);
      return;
    }
    if (nearStart && Math.random() < 0.25) {
      this.playCue('mrt_lewat', 0.45, { pan: -0.3 });
      return;
    }
    this._playVoice(STREET_CHATTER, 0.72, 4800, (Math.random() - 0.5) * 1.5);
  }

  playFinish() { this.playCue('menang', 0.9); setTimeout(() => this.playCue('struk', 0.7), 900); }
}
