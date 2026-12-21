'use strict';
/* LocalStorage persistence. */
const SAVE_KEY = 'slimebound.save.v1';
const DEFAULT_BINDS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', attack: 'Mouse0', dash: 'Space', skill1: 'KeyQ', skill2: 'KeyE', skill3: 'KeyR', devour: 'KeyC', interact: 'KeyF', potion: 'Digit1', inventory: 'KeyI', evolve: 'KeyV', spit: 'Mouse2', map: 'KeyM', journal: 'KeyJ', choose: 'KeyU' };
const SAVE_VERSION = 2;
const Save = {
  ok: true,
  fresh: () => ({
    v: SAVE_VERSION, essence: 0, total: {}, quests: {}, memories: {}, items: {}, fusions: {}, trials: {}, seenIntro: false, name: '', ancestral: {}, forms: { baby: 1 }, bestiary: {}, ach: {}, chars: { baby: 1 }, lastChar: 'baby', areas: 1, corruption: 0, runs: 0, wins: 0,
    best: { level: 0, floor: 0, kills: 0, damage: 0, fastest: 0, waves: 0, rush: 0 },
    settings: { master: .7, music: .5, sfx: .8, shake: true, numbers: true, quality: 'high' }, binds: { ...DEFAULT_BINDS }, run: null,
  }),
  data: null,
  load() {
    let text = null; try { text = localStorage.getItem(SAVE_KEY); this.data = this.parse(text || '{}'); }
    catch (e) { console.warn('Save could not be read, starting fresh. The old text is kept under ' + SAVE_KEY + '.broken', e); try { if (text) localStorage.setItem(SAVE_KEY + '.broken', text); } catch (_) { /* storage blocked */ } this.data = this.fresh(); }
  },
  /* Turns save text into valid data: wrong types fall back to defaults, older versions are brought up to date. */
  parse(text) {
    const raw = JSON.parse(text), base = this.fresh(); if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not a save');
    for (const k in base) { const a = base[k], b = raw[k]; if (b === undefined || b === null || k === 'run' || k === 'v') continue; if (a && typeof a === 'object') { if (typeof b === 'object' && !Array.isArray(b)) base[k] = { ...a, ...b }; } else if (typeof a === typeof b && !(typeof b === 'number' && !isFinite(b))) base[k] = b; }
    for (const k of Object.keys(DEFAULT_BINDS)) if (raw.binds && raw.binds[k] === undefined) { const used = new Set(Object.values(raw.binds)); if (used.has(base.binds[k])) base.binds[k] = ['KeyX', 'KeyZ', 'KeyT', 'KeyG', 'KeyB', 'KeyN', 'KeyH', 'KeyY', 'KeyU', 'KeyO', 'KeyP'].find(c => !used.has(c) && !Object.values(base.binds).includes(c)) || base.binds[k]; }
    const r = raw.run; if (r && r.p && CHARACTERS[r.p.char] && EVOLUTIONS[r.p.form] && r.floor >= 1) base.run = r;
    if (!(raw.v >= 2)) { const up = f => f >= 5 ? f + 2 : f; if (base.run) base.run.floor = up(base.run.floor); base.areas = up(base.areas); base.best.floor = up(base.best.floor); } // version 2 added two floors before the old floor 5
    if (base.run && !FLOORS[base.run.floor - 1]) base.run = null; if (!CHARACTERS[base.lastChar]) base.lastChar = 'baby'; return base;
  },
  /* Lifetime records: rec counts something or marks it found, top keeps a best score. In a shared run these reach the save of whoever earned them (see coop.js). */
  rec(group, key, add) { const g = this.data[group]; g[key] = add ? (g[key] || 0) + add : 1; if (!add) this.write(); Progress.noticed(group); },
  top(key, v) { const b = this.data.best; b[key] = Math.max(b[key] || 0, v); this.write(); },
  exportText() { return btoa(unescape(encodeURIComponent(JSON.stringify(this.data)))); },
  importText(t) { const d = this.parse(decodeURIComponent(escape(atob(t.trim().replace(/\s+/g, ''))))); if (!Object.keys(d.bestiary).length && !d.runs) throw new Error('empty save'); try { localStorage.setItem(SAVE_KEY + '.previous', JSON.stringify(this.data)); } catch (_) { /* storage blocked */ } this.data = d; this.write(); },
  write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); this.ok = true; } catch (e) { this.ok = false; } },
  reset() { const s = this.data.settings, b = this.data.binds; this.data = this.fresh(); this.data.settings = s; this.data.binds = b; this.write(); },
};
