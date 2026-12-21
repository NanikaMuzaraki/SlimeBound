'use strict';
/* LocalStorage persistence. */
const SAVE_KEY = 'slimebound.save.v1';
const DEFAULT_BINDS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', attack: 'Mouse0', dash: 'Space', skill1: 'KeyQ', skill2: 'KeyE', skill3: 'KeyR', devour: 'KeyC', interact: 'KeyF', potion: 'Digit1', inventory: 'KeyI', evolve: 'KeyV' };
const Save = {
  ok: true,
  fresh: () => ({
    essence: 0, ancestral: {}, forms: { baby: 1 }, bestiary: {}, ach: {}, chars: { baby: 1 }, lastChar: 'baby', areas: 1, corruption: 0, runs: 0, wins: 0,
    best: { level: 0, floor: 0, kills: 0, damage: 0, fastest: 0 },
    settings: { master: .7, music: .5, sfx: .8, shake: true, numbers: true, quality: 'high' }, binds: { ...DEFAULT_BINDS }, run: null,
  }),
  data: null,
  load() {
    const base = this.fresh();
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      for (const k in base) if (raw[k] !== undefined) base[k] = base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? { ...base[k], ...raw[k] } : raw[k];
      if (raw.run) base.run = raw.run;
    } catch (e) { console.warn('Save could not be read, starting fresh.', e); }
    this.data = base;
  },
  write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); this.ok = true; } catch (e) { this.ok = false; } },
  reset() { const s = this.data.settings, b = this.data.binds; this.data = this.fresh(); this.data.settings = s; this.data.binds = b; this.write(); },
};
