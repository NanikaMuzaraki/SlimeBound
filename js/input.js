'use strict';
/* Keyboard and mouse. Actions are looked up through the saved bindings; arrow keys always move. */
const ARROWS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const Input = {
  down: {}, hit: {}, mx: 0, my: 0, capture: null,
  init(canvas) {
    const press = (code, e) => {
      if (this.capture) { e.preventDefault(); const f = this.capture; this.capture = null; f(code); return; }
      if (!this.down[code]) this.hit[code] = true;
      this.down[code] = true;
    };
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey) return;
      if (this.capture) return press(e.code, e);
      if (UI.key(e)) { e.preventDefault(); return; }
      if (UI.open) return;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) press(e.code, e);
    });
    addEventListener('keyup', e => { this.down[e.code] = false; });
    addEventListener('mousemove', e => { this.mx = e.clientX; this.my = e.clientY; });
    addEventListener('mousedown', e => { Snd.unlock(); if (this.capture) return press('Mouse' + e.button, e); if (e.target === canvas) press('Mouse' + e.button, e); });
    addEventListener('mouseup', e => { this.down['Mouse' + e.button] = false; });
    addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });
    addEventListener('blur', () => { this.clear(); });
  },
  clear() { this.down = {}; this.hit = {}; },
  held(a) { return !!(this.down[Save.data.binds[a]] || (ARROWS[a] && this.down[ARROWS[a]])); },
  pressed(a) { return !!this.hit[Save.data.binds[a]]; },
  endFrame() { this.hit = {}; },
  label(a) { const c = Save.data.binds[a]; const M = { Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB', Space: 'SPC', Escape: 'ESC', ShiftLeft: 'SHF', ShiftRight: 'SHF', ControlLeft: 'CTL', Tab: 'TAB' }; return M[c] || c.replace(/^Key|^Digit/, '').replace('Arrow', '').toUpperCase().slice(0, 5); },
};
