'use strict';
/* Boot and frame loop. */
(function () {
  Save.load(); bakeEnemies(); bakeBosses(); bakeRaids(); bakeObjects(); bakeBeasts(); bakeApex(); G.init($('#game')); UI.init(); Input.init($('#game')); UI.show('menu'); Snd.music('menu');
  for (const [k, i, c] of [['gold', 'coin', '#ffd35a'], ['ess', 'drop', '#b6ffa0'], ['cry', 'crystal', '#7ef0e0']]) $('#i-' + k).src = iconCanvas(i, c).toDataURL();
  addEventListener('keydown', () => Snd.unlock());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'play' && !G.coop && !UI.open && !G.over && !G.evo) UI.show('pause'); if (Snd.ctx) Snd.ctx.suspend(); } else if (Snd.ctx) Snd.ctx.resume(); });
  let last = performance.now();
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, .033); last = now;
    try {
      if (G.state === 'play') { G.tick(dt); if (G.state === 'play') { G.draw(UI.open && !G.coop ? 0 : dt); UI.update(); } } else G.drawMenu(dt);
    } catch (e) { if (!frame.err) { frame.err = e; console.error(e); } }
    Input.endFrame(); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame); Lobby.boot();
})();
