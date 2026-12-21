'use strict';
/* HTML fragments shared by the bag, shop and evolution screens. */
const statLine = (k, v) => { const [n, pct, sign] = STAT_INFO[k]; const x = v * (sign || 1); return `<li class="${v < 0 ? 'neg' : ''}"><b>${x > 0 ? '+' : ''}${pct ? Math.round(x * 100) + '%' : Math.round(x * 10) / 10}</b> ${n}</li>`; };
const statList = mods => `<ul class="mods">${Object.keys(mods).map(k => statLine(k, mods[k])).join('')}</ul>`;
const portraitURL = {};
function slimeImg(form, pal, cls = '', shade) {
  const e = EVOLUTIONS[form], key = [form, pal, shade].join(); if (!portraitURL[key]) { const p = e.el === 'none' ? pal || 'none' : e.el, up = p === 'royal' ? 6 : [0, 2, 2, 11, 14, 15][e.stage] - (e.stage < 3 ? 1 : 0), [w, h] = SLIME_SIZE[e.stage], c = makeCanvas(w + 8, h + up + 2), g = c.getContext('2d'); drawSlime(g, c.width / 2, c.height - 1, { el: e.el, pal: p, stage: e.stage, t: .13 }); portraitURL[key] = { u: (shade ? silhouette(c, '#3a3158') : c).toDataURL(), w: c.width, h: c.height }; }
  const o = portraitURL[key], k = { big: Math.min(6, Math.floor(130 / o.h)), hud: clamp(Math.floor(76 / o.h), 2, 3) }[cls] || 2; return `<img class="px ${cls}" src="${o.u}" style="width:${o.w * k}px;height:${o.h * k}px" alt="${e.name}">`;
}
function foeImg(id, known) { const k = 'foe' + id + known; if (!portraitURL[k]) { const s = SPR[(ENEMIES[id] || BOSSES[id]).art][0]; portraitURL[k] = (known ? s : silhouette(s, '#3a3158')).toDataURL(); } return `<img class="px foe" src="${portraitURL[k]}" alt="">`; }
const Inv = {
  sel: null, tab: 'gear',
  slotHTML(it, act, label, sel) { if (!it) return `<button class="slot empty" ${act ? '' : 'disabled'}><span>${label || ''}</span></button>`; const d = EQUIPMENT[it.id]; return `<button class="slot ${sel ? 'sel' : ''}" style="--rc:${RARITY[it.r].color}" data-a="${act}" aria-label="${d.name}, ${RARITY[it.r].name}">${iconHTML(d.icon, d.color)}</button>`; },
  detail(it, equipped) {
    if (!it) return '<p class="dim">Select an item to see what it does.</p>'; const d = EQUIPMENT[it.id], cur = G.p.equip[d.slot], m = Items.mods(it);
    let cmp = ''; if (!equipped && cur) { const c = Items.mods(cur), ks = new Set([...Object.keys(m), ...Object.keys(c)]), diff = {}; for (const k of ks) { const v = (m[k] || 0) - (c[k] || 0); if (Math.abs(v) > .0005) diff[k] = v; } cmp = `<p class="dim">Compared with ${EQUIPMENT[cur.id].name}</p>${statList(diff)}`; }
    return `<h3 style="color:${RARITY[it.r].color}">${d.name}</h3><p class="dim">${RARITY[it.r].name} ${EQUIP_SLOTS[d.slot]}</p>${statList(m)}${cmp}`;
  },
  render() {
    const p = G.p, tabs = [['gear', 'Gear'], ['skills', 'Skills'], ['body', 'Body']], nav = `<div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${this.tab === k ? 'on' : ''}" data-a="invtab:${k}">${n}</button>`).join('')}</div>`;
    return `<div class="panel wide"><header><h2>Inventory</h2>${nav}<button class="x" data-a="close" aria-label="Close">X</button></header>${this[this.tab](p)}</div>`;
  },
  stats(p) { const R = [['Health', `${Math.ceil(p.hp)} / ${p.maxHp}`], ['Attack', p.atk.toFixed(1)], ['Defense', p.def.toFixed(1)], ['Move speed', p.speed.toFixed(2)], ['Attack speed', p.atkSpd.toFixed(2)], ['Crit chance', fmtPct(p.crit)], ['Crit damage', fmtPct(p.critDmg)], ['Evasion', fmtPct(p.evade)], ['Cooldowns', '-' + fmtPct(p.cdr)], ['Lifesteal', fmtPct(p.lifesteal)]]; return `<dl class="stats">${R.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`; },
  gear(p) {
    const s = this.sel, eq = s && s.slot, it = s ? (eq ? p.equip[s.slot] : p.bag[s.i]) : null;
    return `<div class="cols3"><section class="me">${slimeImg(p.form, CHARACTERS[p.char].pal, 'big')}<h3>${p.evo.name}</h3>${this.stats(p)}</section>
    <section><h3>Equipped</h3><div class="slots">${Object.keys(EQUIP_SLOTS).map(k => `<div class="eq">${this.slotHTML(p.equip[k], 'selslot:' + k, '', eq && s.slot === k)}<small>${EQUIP_SLOTS[k]}</small></div>`).join('')}</div><h3>Bag ${p.bag.length}/12</h3><div class="slots bag">${Array.from({ length: 12 }, (_, i) => this.slotHTML(p.bag[i], 'selbag:' + i, '', s && !eq && s.i === i)).join('')}</div></section>
    <section class="det">${this.detail(it, eq)}${it ? eq ? '<button class="btn" data-a="unequip">Unequip</button>' : `<button class="btn go" data-a="equip">Equip</button><button class="btn" data-a="sell">Sell for ${Items.sell(it)}</button>` : ''}</section></div>`;
  },
  skills(p) {
    const keys = ['skill1', 'skill2', 'skill3'];
    return `<p class="dim">Pick a slot, then a skill to put in it. New evolutions bring new skills.</p><div class="slots pick">${[0, 1, 2].map(i => { const a = ABILITIES[p.slots[i]]; return `<button class="sk ${this.slot === i ? 'on' : ''}" data-a="skslot:${i}"><kbd>${Input.label(keys[i])}</kbd>${a ? iconHTML(a.icon, a.color) + `<span>${a.name}</span>` : '<span>Empty</span>'}</button>`; }).join('')}</div>
    <div class="grid2">${Object.keys(p.skills).map(id => { const a = ABILITIES[id]; return `<button class="row ${p.slots.includes(id) ? 'on' : ''}" data-a="skset:${id}">${iconHTML(a.icon, a.color)}<span><b>${a.name}</b> <em>Lv ${p.skills[id]}</em><small>${a.desc}</small><small class="dim">${Math.round(Abilities.dmg(id) * 100)}% attack, ${Abilities.cooldown(id, p).toFixed(1)}s cooldown</small></span></button>`; }).join('')}</div>`;
  },
  body(p) {
    const F = Object.keys(p.fusions), hint = Object.keys(FUSIONS).filter(k => !p.fusions[k] && FUSIONS[k].of.some(q => p.mutations[q]));
    const m = Object.keys(p.mutations), u = Object.keys(p.upgrades);
    const next = Object.keys(MUTATIONS).filter(k => MUTATIONS[k].src && (p.mutations[k] || 0) < 3).map(k => ({ k, n: p.absorbed[MUTATIONS[k].src] || 0, need: mutSteps(k)[p.mutations[k] || 0] })).filter(o => o.n).sort((a, b) => b.n / b.need - a.n / a.need);
    return `<div class="cols2"><section>${F.length ? `<h3>Combinations</h3>${F.map(k => { const d = FUSIONS[k]; return `<div class="row on">${iconHTML(d.icon, d.color)}<span><b>${d.name}</b>${statList(d.mods)}</span></div>`; }).join('')}` : ''}<h3>Mutations</h3>${m.length ? m.map(k => { const d = MUTATIONS[k], s = d.syn === p.el; return `<div class="row on">${iconHTML(d.icon, d.color)}<span><b>${d.name} ${'I'.repeat(p.mutations[k])}</b>${s ? '<em>Synergy: doubled</em>' : ''}${statList(Object.fromEntries(Object.entries(d.mods).map(([a, v]) => [a, v * p.mutations[k] * (s ? 2 : 1)])))}</span></div>`; }).join('') : '<p class="dim">Absorb ${MUTATION_STEPS[0]} of the same monster, or consume an elite, to mutate.</p>'}
    ${hint.length ? `<h3>Possible combinations</h3>${hint.map(k => `<p class="dim">${FUSIONS[k].of.map(q => p.mutations[q] ? `<b>${MUTATIONS[q].name}</b>` : MUTATIONS[q].name).join(' + ')}</p>`).join('')}` : ''}${next.length ? `<h3>Digesting</h3>${next.map(o => `<div class="dig">${foeImg(MUTATIONS[o.k].src, true)}<span>${MUTATIONS[o.k].name}<i class="bar"><i style="width:${o.n / o.need * 100}%"></i></i></span><em>${o.n}/${o.need}</em></div>`).join('')}` : ''}</section>
    <section><h3>Upgrades</h3>${u.length ? u.map(k => { const d = UPGRADES.find(x => x.id === k); return `<div class="row" style="--rc:${RARITY[d.r].color}">${iconHTML(d.icon, RARITY[d.r].color)}<span><b>${d.name}</b> <em>${p.upgrades[k]}/${d.max}</em>${d.desc ? `<small>${d.desc}</small>` : ''}</span></div>`; }).join('') : '<p class="dim">Level up to choose upgrades.</p>'}</section></div>`;
  },
};
