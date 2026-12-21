'use strict';
/* Quests pay out on their own the moment they are finished. */
const Quests = {
  check() {
    const s = Save.data; let n = 0; for (const q of QUESTS) if (!s.quests[q.id] && q.val() >= q.goal) { s.quests[q.id] = 1; s.essence += q.reward; n++; if (n <= 2) UI.toast(`Quest complete: ${q.name} (+${q.reward} ancestral essence)`, 'star', '#7ef0e0', 4200); }
    if (n) { Save.write(); Snd.play('chest'); }
  },
  story() { return QUESTS.find(q => q.cat === 'Story' && !Save.data.quests[q.id]); },
};
