// render.js — draws the engine state as coloured ASCII plus the panel the
// player (and any screenshot) reads: seed, region, quest, true clue, gear,
// and the nearest beast's telegraphed intent with the choices it offers.
import { cur, nearestBeast, GEAR, BEASTS } from './engine.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const CLS = { '#': 'rock', '.': 'floor', '@': 'you', '<': 'gate', '>': 'gate', '^': 'scree', '~': 'ice', '%': 'dark', '=': 'chasm', '*': 'item', '+': 'item', '!': 'quest', '&': 'quest', B: 'quest' };
for (const g of Object.values(GEAR)) CLS[g.glyph] = 'gear';
for (const b of Object.values(BEASTS)) CLS[b.glyph] = 'beast';

export function render(g, els) {
  const r = cur(g), p = g.player;
  const dark = r.hazard === 'dark' && !p.gear.includes('lantern');
  let html = '';
  for (let y = 0; y < r.grid.length; y++) {
    for (let x = 0; x < r.grid[y].length; x++) {
      let ch = r.grid[y][x];
      const b = r.beasts.find((bb) => bb.hp > 0 && bb.x === x && bb.y === y);
      if (b) ch = BEASTS[b.kind].glyph;
      if (x === p.x && y === p.y) ch = '@';
      const far = Math.abs(x - p.x) + Math.abs(y - p.y) > 4;
      if (dark && far && ch !== '@') ch = ' ';
      html += `<span class="${CLS[ch] || 'floor'}">${esc(ch)}</span>`;
    }
    html += '\n';
  }
  els.map.innerHTML = html;
  const hearts = '█'.repeat(p.hp) + '░'.repeat(Math.max(0, p.maxHp - p.hp));
  const gearList = Object.entries(GEAR).map(([id, gg]) =>
    `<div class="${p.gear.includes(id) ? 'have' : 'lack'}">${p.gear.includes(id) ? '✓' : '·'} ${gg.glyph} ${gg.name} <small>${gg.note}</small></div>`).join('');
  const nb = nearestBeast(g);
  const encounter = nb ? `<div class="enc"><b>ENCOUNTER — ${BEASTS[nb.kind].name}</b> HP ${nb.hp}/${nb.maxHp}<br>
    Intent next turn: <b class="intent">${esc(nb.intentText)}</b><br>
    Your choices: <b>step aside</b> (move) · <b>B</b> brace = blunt + counter · <b>T</b> throw stone (${p.stones}) · <b>bump</b> to strike first</div>`
    : '<div class="enc calm">No beast near. The pass is quiet — for now.</div>';
  const phase = g.phase === 'return' ? '<span class="warn">RETURN — pass changed, get west to Region 1</span>' : g.phase === 'won' ? '<span class="good">RUN WON</span>' : g.phase === 'dead' ? '<span class="warn">RUN ENDED — DEATH</span>' : 'OUTBOUND — east, deeper in';
  els.panel.innerHTML = `
    <div class="seed">Seed <b>${esc(g.seed)}</b> · Turn ${g.turn}</div>
    <h2>Region ${g.region + 1} / 9 — ${esc(r.name)}${r.changed ? ' <span class="warn">(CHANGED)</span>' : ''}</h2>
    <div class="blurb">${esc(r.blurb)}</div>
    <div class="pass">${g.regions.map((rr, i) => `<span class="${i === g.region ? 'here' : rr.seen ? 'seen' : ''}">${i + 1}</span>`).join('—')}</div>
    <div class="hp">HP <span class="hearts">${hearts}</span> ${p.hp}/${p.maxHp} · stones * ${p.stones} · tonics + ${p.tonics}</div>
    <div class="quest"><b>QUEST:</b> ${esc(g.quest.title)} ${g.quest.done ? '<span class="good">✓ DONE</span>' : ''}<br><i>${esc(g.quest.clue)}</i><br>${phase}</div>
    ${encounter}
    <div class="gear"><b>GEAR (gates danger)</b>${gearList}</div>`;
  els.log.innerHTML = g.log.slice(-4).map((m) => `<div>${esc(m)}</div>`).join('');
  if (g.outcome) {
    els.end.hidden = false;
    els.end.innerHTML = `<div class="endcard"><h1>${esc(g.outcome.title)}</h1>${g.outcome.lines.map((l) => `<p>${esc(l)}</p>`).join('')}<p><b>Press R</b> for a new seed · <b>Enter</b> to replay seed ${esc(g.seed)}</p></div>`;
  } else els.end.hidden = true;
}
