'use strict';
/* Synthesised sound effects and a small step sequencer for music. No audio files. */
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const noteHz = n => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * Math.pow(2, (NOTE[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
const seq = s => s.trim().split(/\s+/).map(n => n === '.' ? 0 : noteHz(n));
/* Each step is a sixteenth note. Drums: k kick, s snare, h hat. */
const TRACKS = {
  menu: { bpm: 84, bass: seq('A2 . . . . . E3 . F2 . . . . . C3 . C3 . . . . . G3 . G2 . . . . . D3 .'), lead: seq('E5 . . C5 . . A4 . . . C5 . . . . . G4 . . C5 . . E5 . D5 . . B4 . . . .'), arp: seq('A3 C4 E4 C4 A3 C4 E4 C4 F3 A3 C4 A3 F3 A3 C4 A3 C4 E4 G4 E4 C4 E4 G4 E4 G3 B3 D4 B3 G3 B3 D4 B3'), drum: '' },
  dungeon: { bpm: 104, bass: seq('D2 . . D2 . . D3 . D2 . . D2 . . C3 . A#1 . . A#1 . . A#2 . C2 . . C2 . . C3 .'), lead: seq('. . . . A4 . . F4 . . D4 . . . . . . . . . D5 . . A#4 . . G4 . E4 . . .'), arp: seq('D4 . F4 . A4 . F4 . D4 . F4 . A4 . F4 . A#3 . D4 . F4 . D4 . C4 . E4 . G4 . E4 .'), drum: 'k...h...s...h...k..kh...s...h.h.' },
  forest: { bpm: 100, bass: seq('G2 . . . D3 . . . G2 . . . B2 . . . C3 . . . G2 . . . D3 . . . A2 . . .'), lead: seq('. . B4 . D5 . . B4 . . A4 . . . G4 . . . E5 . . D5 . C5 . . A4 . F#4 . . .'), arp: seq('G3 B3 D4 B3 G4 D4 B3 D4 G3 B3 D4 B3 G4 D4 B3 D4 C4 E4 G4 E4 C5 G4 E4 G4 D4 F#4 A4 F#4 D5 A4 F#4 A4'), drum: 'k..h..s.h..h..s.k..h..s.h.k...sh' },
  nest: { bpm: 92, bass: seq('C2 . . . . . C#3 . C2 . . . . . D#2 . C2 . . . . . F#2 . F2 . . . C#2 . . .'), lead: seq('. . . . C5 . C#5 . . . . . G4 . . . . . . . F#4 . G4 . . . . . D#4 . C#4 .'), arp: seq('C4 . D#4 . G4 . . . C4 . D#4 . F#4 . . . C4 . D#4 . G4 . . . C#4 . F4 . G#4 . . .'), drum: 'k.....h.....h...k.....hh....s...' },
  volcanic: { bpm: 118, bass: seq('E2 . E2 . . E2 . G2 E2 . E2 . . A2 . A#2 E2 . E2 . . E2 . G2 D2 . D2 . F2 . F#2 .'), lead: seq('. . . . B4 . . . A#4 . B4 . E5 . . . . . . . D5 . . . B4 . A4 . F4 . . .'), arp: seq('E3 . B3 E3 . B3 E3 . E3 . A#3 E3 . A#3 E3 . E3 . B3 E3 . B3 E3 . D3 . A3 D3 . F3 F#3 .'), drum: 'k..kh.s.k.k.h.s.k..kh.s.k.kkh.ss' },
  frozen: { bpm: 88, bass: seq('B1 . . . . . F#2 . G2 . . . . . D3 . E2 . . . . . B2 . F#2 . . . . . C#3 .'), lead: seq('F#5 . . . . . D5 . . . B4 . . . . . E5 . . . . . B4 . . . C#5 . A#4 . . .'), arp: seq('B4 D5 F#5 D5 B4 D5 F#5 D5 G4 B4 D5 B4 G4 B4 D5 B4 E4 G4 B4 G4 E4 G4 B4 G4 F#4 A#4 C#5 A#4 F#4 A#4 C#5 A#4'), drum: 'h...h...h...h...h...h...h...h.h.' },
  waste: { bpm: 110, bass: seq('C#2 . C#2 . . . C#2 D2 C#2 . C#2 . . . G2 . C#2 . C#2 . . . C#2 D2 A2 . G#2 . . . E2 .'), lead: seq('. . . . G#4 . A4 . . . . . E4 . . . . . . . C#5 . D5 . . . G#4 . A4 . . .'), arp: seq('C#4 . E4 . G4 . E4 . C#4 . E4 . G#4 . E4 . C#4 . E4 . G4 . E4 . A3 . C#4 . D4 . G#3 .'), drum: 'k...s..kk...s.h.k...s..kk.k.s.hh' },
  final: { bpm: 152, bass: seq('D2 D2 . D2 D2 . D2 . F2 F2 . F2 G2 . G#2 . D2 D2 . D2 D2 . D2 . A#2 A#2 . A#2 A2 . A2 .'), lead: seq('D5 . . A5 . . G#5 . A5 . . F5 . . D5 . D5 . . A5 . . A#5 . A5 . G5 . F5 . E5 .'), arp: seq('D4 A4 F4 A4 D4 A4 F4 A4 F4 C5 A4 C5 G4 D5 G#4 D5 D4 A4 F4 A4 D4 A4 F4 A4 A#3 F4 D4 F4 A3 E4 C#4 E4'), drum: 'k.hks.h.k.hks.hhk.hks.h.k.kks.ss' },
  elite: { bpm: 126, bass: seq('E2 . E2 . E2 E2 . E2 E2 . E2 . G2 . F2 . E2 . E2 . E2 E2 . E2 A#2 . A2 . G2 . F2 .'), lead: seq('E4 . . F4 . . E4 . B4 . . A#4 . . . . E4 . . F4 . . G4 . F4 . . D#4 . . . .'), arp: seq('E3 B3 E4 B3 E3 B3 E4 B3 E3 B3 E4 B3 G3 B3 F3 B3 E3 B3 E4 B3 E3 B3 E4 B3 A#3 E4 A3 E4 G3 D4 F3 C4'), drum: 'k.h.s.h.k.k.s.h.k.h.s.h.k.k.s.ss' },
  boss: { bpm: 144, bass: seq('C2 C2 . C2 C2 . C2 . D#2 D#2 . D#2 F2 . F#2 . C2 C2 . C2 C2 . C2 . G#2 G#2 . G#2 G2 . G2 .'), lead: seq('C5 . . . D#5 . D5 . C5 . . G4 . . . . C5 . . . D#5 . F5 . F#5 . F5 . D#5 . D5 .'), arp: seq('C4 G4 D#4 G4 C4 G4 D#4 G4 D#4 A#4 G4 A#4 F4 C5 F#4 C5 C4 G4 D#4 G4 C4 G4 D#4 G4 G#3 D#4 C4 D#4 G3 D4 B3 D4'), drum: 'k.h.s.h.k.khs.h.k.h.s.hkk.khs.ss' },
  treasure: { bpm: 96, bass: seq('F2 . . . C3 . . . G2 . . . D3 . . . E2 . . . B2 . . . A2 . . . E3 . . .'), lead: seq('A5 . C6 . A5 . E5 . B5 . . . G5 . . . G5 . B5 . G5 . D5 . E5 . . . C5 . . .'), arp: seq('F4 A4 C5 E5 F4 A4 C5 E5 G4 B4 D5 F5 G4 B4 D5 F5 E4 G4 B4 D5 E4 G4 B4 D5 A4 C5 E5 G5 A4 C5 E5 G5'), drum: '' },
  victory: { bpm: 120, bass: seq('C3 . . G2 . . C3 . F2 . . C3 . . F2 . G2 . . D3 . . G2 . C3 . . G2 . . C3 .'), lead: seq('C5 . E5 . G5 . C6 . A5 . . G5 . . F5 . G5 . B5 . D6 . B5 . C6 . . . . . . .'), arp: seq('C4 E4 G4 E4 C4 E4 G4 E4 F4 A4 C5 A4 F4 A4 C5 A4 G4 B4 D5 B4 G4 B4 D5 B4 C4 E4 G4 E4 C4 E4 G4 E4'), drum: 'k...s...k.k.s...k...s...k.k.s.s.' },
  gameover: { bpm: 64, bass: seq('A2 . . . . . . . F2 . . . . . . . D2 . . . . . . . E2 . . . . . . .'), lead: seq('E5 . . . C5 . . . A4 . . . . . . . F4 . . . A4 . . . G#4 . . . . . . .'), arp: null, drum: '' },
};
const Snd = {
  ctx: null, track: null, step: 0, nextT: 0, last: {},
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.musicG = c.createGain(); this.sfxG = c.createGain();
    const comp = c.createDynamicsCompressor(); this.musicG.connect(this.master); this.sfxG.connect(this.master); this.master.connect(comp); comp.connect(c.destination);
    const n = c.sampleRate, b = this.noiseBuf = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.volumes(); this.nextT = c.currentTime + .1; setInterval(() => this.tick(), 40);
  },
  volumes() { if (!this.ctx) return; const s = Save.data.settings; this.master.gain.value = s.master; this.musicG.gain.value = s.music * .5; this.sfxG.gain.value = s.sfx; },
  tone(f1, f2, dur, type = 'square', vol = .15, delay = 0, out = this.sfxG, at) {
    const c = this.ctx, t = (at || c.currentTime) + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur, freq, vol = .15, delay = 0, type = 'lowpass', out = this.sfxG, at) {
    const c = this.ctx, t = (at || c.currentTime) + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); if (type === 'lowpass') f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * .2), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  },
  play(name) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime; if (now - (this.last[name] || 0) < .045) return; this.last[name] = now;
    const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a), r = rand(.92, 1.08);
    switch (name) {
      case 'move': T(170 * r, 110, .07, 'sine', .05); break;
      case 'attack': T(300 * r, 120, .1, 'triangle', .16); N(.07, 1800, .06); break;
      case 'attackfire': T(240 * r, 90, .12, 'sawtooth', .09); N(.14, 2600, .12); break;
      case 'attackice': T(1200 * r, 700, .1, 'triangle', .12); N(.06, 5000, .05, 0, 'highpass'); break;
      case 'attackpoison': T(200 * r, 330, .1, 'sine', .18); T(140, 90, .1, 'triangle', .1, .04); break;
      case 'attackthunder': T(900 * r, 200, .07, 'sawtooth', .09); N(.05, 6000, .08, 0, 'highpass'); break;
      case 'hit': T(210 * r, 90, .08, 'square', .1); N(.06, 1400, .12); break;
      case 'crit': T(520 * r, 130, .14, 'square', .13); N(.1, 3000, .16); break;
      case 'enemyatk': T(160 * r, 240, .1, 'sawtooth', .07); break;
      case 'shoot': T(620 * r, 260, .1, 'square', .06); break;
      case 'cast': T(300 * r, 780, .18, 'triangle', .1); break;
      case 'die': T(260 * r, 60, .2, 'square', .1); N(.18, 900, .14); break;
      case 'hurt': T(190, 70, .22, 'sawtooth', .2); N(.12, 900, .2); break;
      case 'gold': T(980, 980, .05, 'square', .06); T(1470, 1470, .09, 'square', .06, .05); break;
      case 'essence': T(520 * r, 860 * r, .08, 'sine', .08); break;
      case 'pickup': T(520, 520, .07, 'square', .08); T(780, 780, .07, 'square', .08, .07); T(1040, 1040, .12, 'square', .08, .14); break;
      case 'potion': T(340, 700, .25, 'sine', .18); T(500, 1000, .25, 'sine', .1, .08); break;
      case 'level': [523, 659, 784, 1047].forEach((f, i) => T(f, f, .16, 'square', .1, i * .08)); break;
      case 'evolve': [262, 330, 392, 523, 659, 784, 1047, 1319].forEach((f, i) => T(f, f, .3, 'triangle', .14, i * .11)); N(1.2, 3000, .06, .2); T(110, 880, 1.4, 'sawtooth', .05); break;
      case 'bossintro': T(70, 45, 1.2, 'sawtooth', .22); T(74, 48, 1.2, 'square', .1, .05); N(1, 500, .2); break;
      case 'bossdie': T(300, 30, 1.6, 'sawtooth', .2); N(1.6, 1600, .3); [523, 659, 784, 1047].forEach((f, i) => T(f, f, .4, 'square', .1, 1 + i * .12)); break;
      case 'click': T(660, 880, .05, 'square', .07); break;
      case 'hover': T(440, 440, .025, 'square', .025); break;
      case 'deny': T(180, 130, .15, 'square', .09); break;
      case 'dash': T(260 * r, 640, .13, 'sine', .15); N(.1, 1600, .05); break;
      case 'slam': T(130, 38, .3, 'sine', .4); N(.25, 800, .28); break;
      case 'splash': T(420, 100, .2, 'sine', .2); N(.22, 1500, .16); break;
      case 'explode': T(110, 35, .35, 'sine', .3); N(.4, 1500, .3); break;
      case 'freeze': T(1500, 2400, .18, 'triangle', .1); T(2100, 1100, .25, 'sine', .08, .05); break;
      case 'zap': T(1600 * r, 200, .09, 'sawtooth', .1); N(.09, 5000, .1, 0, 'highpass'); break;
      case 'devour': T(500, 110, .22, 'sine', .25); T(150, 260, .1, 'square', .1, .2); break;
      case 'door': T(90, 60, .3, 'square', .12); N(.2, 500, .18); break;
      case 'clear': [392, 523, 659].forEach((f, i) => T(f, f, .14, 'square', .08, i * .09)); break;
      case 'chest': [330, 440, 554, 659, 880].forEach((f, i) => T(f, f, .12, 'triangle', .14, i * .06)); break;
      case 'secret': [784, 740, 622, 440, 415, 659, 831, 1047].forEach((f, i) => T(f, f, .13, 'square', .07, i * .09)); break;
      case 'event': [220, 277, 330, 415].forEach((f, i) => T(f, f, .22, 'triangle', .13, i * .1)); N(.5, 700, .08, .1); break;
      case 'portal': T(200, 900, .8, 'sine', .14); T(302, 1350, .8, 'triangle', .06); break;
    }
  },
  music(name) { if (this.track !== name) { this.track = name; this.step = 0; if (this.ctx) this.nextT = this.ctx.currentTime + .06; } },
  tick() {
    const c = this.ctx, t = TRACKS[this.track]; if (!t || c.state !== 'running') return;
    if (this.nextT < c.currentTime - .3) this.nextT = c.currentTime + .05;
    const sp = 60 / t.bpm / 4;
    while (this.nextT < c.currentTime + .15) {
      const i = this.step % 32, at = this.nextT, m = this.musicG, bar = Math.floor(this.step / 32) % 4;
      if (t.bass[i]) this.tone(t.bass[i], t.bass[i], sp * 2.6, 'triangle', .34, 0, m, at);
      if (t.lead[i] && bar !== 1) this.tone(t.lead[i], t.lead[i], sp * 3, 'square', .07, 0, m, at);
      if (t.arp && t.arp[i] && bar > 0) this.tone(t.arp[i], t.arp[i], sp * 1.3, bar === 3 ? 'square' : 'triangle', bar === 3 ? .035 : .08, 0, m, at);
      const d = t.drum[i];
      if (d === 'k') this.tone(130, 40, .14, 'sine', .45, 0, m, at); else if (d === 's') this.noise(.11, 2600, .2, 0, 'lowpass', m, at); else if (d === 'h') this.noise(.03, 7000, .08, 0, 'highpass', m, at);
      this.nextT += sp; this.step++;
    }
  },
};
