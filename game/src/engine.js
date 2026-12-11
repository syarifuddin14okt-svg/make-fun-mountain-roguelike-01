// engine.js — pure game state and rules. No DOM here: the browser renders
// this, and the headless tests play it. Keyboard turns in, state out.
import { makeRng } from './rng.js';
import { W, H, REGIONS, GEAR, BEASTS, QUESTS, HAZARD_GLYPH, HAZARD_GEAR } from './data.js';

const key = (x, y) => x + ',' + y;
const DIRS = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0], nw: [-1, -1], ne: [1, -1], sw: [-1, 1], se: [1, 1] };

function buildRegion(rng, idx, quest) {
  const meta = REGIONS[idx];
  const grid = [];
  for (let y = 0; y < H; y++) { grid.push([]); for (let x = 0; x < W; x++) grid[y].push(x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : '.'); }
  // scattered crags, never sealing the pass: a winding path is carved after
  for (let i = 0; i < 26; i++) grid[rng.int(1, H - 2)][rng.int(1, W - 2)] = '#';
  let py = rng.int(3, H - 4); const pathY = [py];
  for (let x = 1; x < W - 1; x++) { if (rng.chance(0.3)) py = Math.max(2, Math.min(H - 3, py + rng.pick([-1, 1]))); grid[py][x] = '.'; grid[py - 1][x] = grid[py - 1][x] === '#' ? '.' : grid[py - 1][x]; pathY.push(py); }
  const westY = pathY[0], eastY = pathY[pathY.length - 1];
  grid[westY][0] = '<'; grid[eastY][W - 1] = '>';
  // hazard patch across the middle: the danger this region is known for
  const hazards = new Map();
  if (meta.hazard) {
    const hx = rng.int(9, 13), hw = rng.int(4, 6);
    for (let x = hx; x < hx + hw; x++) for (let y = 1; y < H - 1; y++)
      if (grid[y][x] !== '#' && rng.chance(0.85)) { hazards.set(key(x, y), meta.hazard); grid[y][x] = HAZARD_GLYPH[meta.hazard]; }
    if (meta.hazard === 'chasm') for (let y = 1; y < H - 1; y++) { hazards.set(key(hx + 2, y), 'chasm'); grid[y][hx + 2] = '='; }
  }
  const free = () => { for (let t = 0; t < 200; t++) { const x = rng.int(2, W - 3), y = rng.int(1, H - 2); if (grid[y][x] === '.') return { x, y }; } return { x: 2, y: westY }; };
  const items = [];
  for (const [id, g] of Object.entries(GEAR)) if (g.region === idx + 1) { const p = free(); items.push({ kind: 'gear', id, ...p }); grid[p.y][p.x] = g.glyph; }
  if (idx === 0) { const p = free(); items.push({ kind: 'stones', n: 3, ...p }); grid[p.y][p.x] = '*'; }
  if (idx === 3 || idx === 6) { const p = free(); items.push({ kind: 'tonic', ...p }); grid[p.y][p.x] = '+'; }
  if (rng.chance(0.8)) { const p = free(); items.push({ kind: 'stones', n: 2, ...p }); grid[p.y][p.x] = '*'; }
  // beasts: none at the trailhead, more and harder deeper in
  const beasts = [];
  const kinds = idx < 3 ? ['wolf', 'ram'] : idx < 6 ? ['ram', 'wolf', 'sentry'] : ['sentry', 'wraith', 'ram', 'wolf'];
  const count = idx === 0 ? 0 : Math.min(3, 1 + Math.floor(idx / 3) + (rng.chance(0.4) ? 1 : 0));
  for (let i = 0; i < count; i++) { const p = free(); if (p.x < 6) continue; const kind = rng.pick(kinds); beasts.push(makeBeast(kind, p.x, p.y)); }
  let target = null;
  if (quest.region === idx + 1) {
    const p = { x: W - 4, y: Math.max(2, Math.min(H - 3, eastY)) };
    grid[p.y][p.x] = QUESTS[quest.type].targetGlyph; target = p;
    beasts.push(makeBeast(QUESTS[quest.type].guardian, p.x - 3, p.y, true));
  }
  return { idx, name: meta.name, hazard: meta.hazard, blurb: meta.blurb, grid, hazards, items, beasts, westY, eastY, target, changed: false, seen: false };
}
function makeBeast(kind, x, y, guardian = false) {
  const b = BEASTS[kind];
  return { kind, x, y, hp: b.hp + (guardian ? 4 : 0), maxHp: b.hp + (guardian ? 4 : 0), dmg: b.dmg + (guardian ? 1 : 0), guardian, intent: 'stalk', intentText: 'watches you' };
}

export function createGame(seedText = 'MOUNTAIN-1') {
  const rng = makeRng(seedText);
  const type = rng.pick(Object.keys(QUESTS));
  const quest = { type, region: rng.pick([8, 9]), done: false };
  quest.title = QUESTS[type].title; quest.clue = QUESTS[type].clue(quest.region);
  const regions = REGIONS.map((_, i) => buildRegion(rng, i, quest));
  const g = {
    seed: String(seedText), rng, quest, regions, region: 0, phase: 'out', // out | return | won | dead
    player: { x: 2, y: regions[0].westY, hp: 14, maxHp: 14, stones: 2, tonics: 1, gear: [], braced: false, counter: false },
    turn: 0, kills: 0, log: [], visited: new Set([0]), outcome: null,
  };
  regions[0].seen = true;
  log(g, `The mountain calls. Seed ${g.seed}. Quest: ${quest.title}.`);
  log(g, quest.clue);
  decideIntents(g);
  return g;
}
export const cur = (g) => g.regions[g.region];
function log(g, msg) { g.log.push(msg); if (g.log.length > 40) g.log.shift(); }
const beastAt = (g, x, y) => cur(g).beasts.find((b) => b.hp > 0 && b.x === x && b.y === y);
const has = (g, id) => g.player.gear.includes(id);

function decideIntents(g) {
  const p = g.player;
  for (const b of cur(g).beasts) {
    if (b.hp <= 0) continue;
    const dx = Math.sign(p.x - b.x), dy = Math.sign(p.y - b.y), dist = Math.abs(p.x - b.x) + Math.abs(p.y - b.y);
    const meta = BEASTS[b.kind];
    if (b.kind === 'ram' && p.y === b.y && Math.abs(p.x - b.x) <= 6) { b.intent = 'charge'; b.dir = dx; b.intentText = `CHARGE ${dx < 0 ? 'west' : 'east'} along this row for ${b.dmg}`; }
    else if (b.kind === 'sentry' && (p.y === b.y || p.x === b.x) && dist <= 7) { b.intent = 'hurl'; b.intentText = `HURL a stone down the ${p.y === b.y ? 'row' : 'column'} for ${b.dmg}`; }
    else if (b.kind === 'wolf' && dist <= 3 && dist > 1) { b.intent = 'lunge'; b.intentText = `LUNGE onto you for ${b.dmg}`; }
    else if (dist <= 1) { b.intent = b.kind === 'wraith' ? 'drain' : 'bite'; b.intentText = `${b.kind === 'wraith' ? 'DRAIN' : 'BITE'} for ${b.dmg}${has(g, 'lantern') && b.kind === 'wraith' ? ' (lantern halves it)' : ''}`; }
    else { b.intent = 'stalk'; b.intentText = meta.tell + ' — closing in'; }
    b.dx = dx; b.dy = dy;
  }
}
function hurt(g, dmg, why) {
  const p = g.player;
  if (p.braced) { dmg = Math.max(0, dmg - 2); p.counter = true; log(g, `Braced! ${why} blunted to ${dmg}. Counter ready (+2).`); }
  else log(g, `${why} — you take ${dmg}.`);
  p.hp -= dmg;
  if (p.hp <= 0) { p.hp = 0; g.phase = 'dead'; g.outcome = outcome(g, false, why); }
}
function outcome(g, won, why = '') {
  const p = g.player;
  return { won, title: won ? 'YOU CAME BACK DOWN' : 'THE MOUNTAIN KEEPS YOU',
    lines: [won ? `Quest complete: ${g.quest.title}. You crossed back through the changed pass and reached the trailhead.` : `You died in Region ${g.region + 1} (${cur(g).name}). ${why}`,
      `Seed ${g.seed} · Quest: ${g.quest.title} (${g.quest.done ? 'done' : 'unfinished'})`,
      `Turns ${g.turn} · Beasts driven off ${g.kills} · Regions seen ${g.visited.size}/9 · HP ${p.hp}/${p.maxHp}`,
      `Gear carried: ${p.gear.map((id) => GEAR[id].name).join(', ') || 'none'}`] };
}
function beastTurn(g) {
  const p = g.player, r = cur(g);
  for (const b of r.beasts) {
    if (b.hp <= 0 || g.phase === 'dead') continue;
    const dist = Math.abs(p.x - b.x) + Math.abs(p.y - b.y);
    if (b.intent === 'charge') {
      let x = b.x; while (x !== p.x && Math.abs(x - b.x) < 6 && r.grid[b.y][x + b.dir] !== '#') { x += b.dir; if (x === p.x && b.y === p.y) break; }
      if (b.y === p.y && x === p.x) { hurt(g, b.dmg, `${BEASTS[b.kind].name} charges into you`); b.x = p.x - b.dir; }
      else { b.x = x; log(g, `${BEASTS[b.kind].name} charges past — the row was empty. Good read.`); }
    } else if (b.intent === 'hurl') {
      if (p.y === b.y || p.x === b.x) hurt(g, b.dmg, `${BEASTS[b.kind].name} hurls a stone`);
      else log(g, `${BEASTS[b.kind].name}'s stone smashes where you stood.`);
    } else if (b.intent === 'lunge') {
      if (dist <= 3) { hurt(g, b.dmg, `${BEASTS[b.kind].name} lunges`); b.x = p.x - Math.sign(p.x - b.x); b.y = p.y - Math.sign(p.y - b.y); }
    } else if (b.intent === 'bite' || b.intent === 'drain') {
      if (dist <= 1) hurt(g, b.kind === 'wraith' && has(g, 'lantern') ? 1 : b.dmg, `${BEASTS[b.kind].name} ${b.intent === 'drain' ? 'drains you' : 'bites'}`);
    } else { // stalk: one step closer, never through rock or onto you
      const nx = b.x + b.dx, ny = b.y + (Math.abs(p.x - b.x) >= Math.abs(p.y - b.y) ? 0 : b.dy);
      const tx = Math.abs(p.x - b.x) >= Math.abs(p.y - b.y) ? nx : b.x;
      if (r.grid[ny]?.[tx] && r.grid[ny][tx] !== '#' && !(tx === p.x && ny === p.y) && !beastAt(g, tx, ny)) { b.x = tx; b.y = ny; }
    }
  }
  decideIntents(g);
}
function hazardStep(g) {
  const p = g.player, r = cur(g), hz = r.hazards.get(key(p.x, p.y));
  if (!hz) return;
  const gear = HAZARD_GEAR[hz];
  if (gear && has(g, gear)) { log(g, `${GEAR[gear].name}: the ${hz} cannot touch you.`); return; }
  if (hz === 'scree') { if (g.rng.chance(0.5)) hurt(g, 1, 'Scree slips under you'); }
  else if (hz === 'ice') { const nx = p.x + (p.lastDx || 1); if (r.grid[p.y][nx] !== '#' && !beastAt(g, nx, p.y)) { p.x = nx; log(g, 'No crampons — the ice slides you onward!'); } }
  else if (hz === 'gale') { const dir = g.phase === 'return' ? -1 : 1; const nx = p.x + dir; if (r.grid[p.y][nx] !== '#') { p.x = nx; log(g, `No windcloak — the gale shoves you ${dir > 0 ? 'east' : 'west'}!`); } }
  else if (hz === 'dark') log(g, 'Dark presses close. A lantern would open this up.');
}
function pickup(g) {
  const p = g.player, r = cur(g);
  const i = r.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (i >= 0) { const it = r.items.splice(i, 1)[0]; r.grid[it.y][it.x] = '.';
    if (it.kind === 'gear') { p.gear.push(it.id); log(g, `GEAR: ${GEAR[it.id].name} — ${GEAR[it.id].note}.`); }
    else if (it.kind === 'stones') { p.stones += it.n; log(g, `+${it.n} throwing stones (now ${p.stones}).`); }
    else { p.tonics++; log(g, `+1 heart tonic (now ${p.tonics}). Press H to drink.`); } }
}
function changePass(g) {
  // The return journey: storm, rockfall, reversed gale, fresh wardens.
  for (const r of g.regions) {
    r.changed = true;
    const rng = g.rng;
    for (let i = 0; i < 7; i++) { const x = rng.int(3, W - 4), y = rng.int(1, H - 2); if (r.grid[y][x] === '.') r.grid[y][x] = '#'; }
    if (r.idx > 0 && r.idx < 8) { const kind = rng.pick(['wolf', 'ram', 'wraith']); r.beasts.push(makeBeast(kind, W - 5, Math.max(2, Math.min(H - 3, r.eastY)))); }
    r.blurb = 'CHANGED: storm-rockfall, fresh wardens, gale reversed. ' + r.blurb;
  }
  log(g, 'THE PASS CHANGES. Storm rises, rock falls, wardens wake. Get back to Region 1 and out the west gate (<).');
}
export function act(g, action) {
  if (g.phase === 'won' || g.phase === 'dead') return g;
  const p = g.player, r = cur(g);
  p.braced = false;
  if (DIRS[action]) {
    const [dx, dy] = DIRS[action]; p.lastDx = dx || p.lastDx;
    const nx = p.x + dx, ny = p.y + dy;
    const b = beastAt(g, nx, ny);
    if (b) { const dmg = 2 + (has(g, 'pick') ? 1 : 0) + (p.counter ? 2 : 0); p.counter = false; b.hp -= dmg;
      log(g, `You strike ${BEASTS[b.kind].name} for ${dmg} (HP ${Math.max(0, b.hp)}/${b.maxHp}).`);
      if (b.hp <= 0) { g.kills++; log(g, `${BEASTS[b.kind].name} driven off!`); if (b.guardian) log(g, 'The guardian falls. The quest target is open — step on it.'); } }
    else if (r.grid[ny]?.[nx] === '#') { log(g, 'Rock. The pass goes another way.'); return g; }
    else if (r.hazards.get(key(nx, ny)) === 'chasm' && !has(g, 'rope')) { log(g, 'A chasm (=). Without a Climbing Rope there is no crossing — find one west of here.'); return g; }
    else if (nx === 0 && g.region === 0) {
      if (g.phase === 'return') { g.phase = 'won'; g.outcome = outcome(g, true); log(g, 'Out. Alive. The mountain lets you go — this time.'); return g; }
      log(g, 'The west gate. Your quest lies east — the mountain is calling.'); return g;
    } else if (nx === 0) { g.region--; enterRegion(g, W - 2, cur(g).eastY); }
    else if (nx === W - 1) { if (g.region === 8) { log(g, 'Far Cairn. East is only sky.'); return g; } g.region++; enterRegion(g, 1, cur(g).westY); }
    else { p.x = nx; p.y = ny; }
  } else if (action === 'brace') { p.braced = true; log(g, 'You brace behind your pack. Next hit blunted, counter armed.'); }
  else if (action === 'wait') log(g, 'You wait, reading the mountain.');
  else if (action === 'throw') {
    if (!p.stones) { log(g, 'No stones. Look for * on the ground.'); return g; }
    const targets = cur(g).beasts.filter((b) => b.hp > 0 && Math.abs(b.x - p.x) + Math.abs(b.y - p.y) <= 5).sort((a, b2) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b2.x - p.x) + Math.abs(b2.y - p.y)));
    if (!targets.length) { log(g, 'No beast within stone range (5).'); return g; }
    p.stones--; const b = targets[0]; b.hp -= 2; log(g, `Stone thrown: ${BEASTS[b.kind].name} takes 2 (HP ${Math.max(0, b.hp)}/${b.maxHp}). Stones left ${p.stones}.`);
    if (b.hp <= 0) { g.kills++; log(g, `${BEASTS[b.kind].name} driven off!`); }
  } else if (action === 'tonic') {
    if (!p.tonics) { log(g, 'No tonics left.'); return g; }
    if (p.hp >= p.maxHp) { log(g, 'Already at full health.'); return g; }
    p.tonics--; p.hp = Math.min(p.maxHp, p.hp + 5); log(g, `Tonic: +5 HP (now ${p.hp}/${p.maxHp}).`);
  } else return g;
  g.turn++;
  pickup(g); hazardStep(g);
  // quest target
  const rr = cur(g);
  if (rr.target && p.x === rr.target.x && p.y === rr.target.y && !g.quest.done) {
    const guardianAlive = rr.beasts.some((b) => b.guardian && b.hp > 0);
    if (guardianAlive) log(g, 'The guardian still holds it — drive it off first!');
    else { g.quest.done = true; g.phase = 'return'; rr.grid[rr.target.y][rr.target.x] = '.'; log(g, `QUEST DONE: ${g.quest.title}. Now the hard part — back west, alive.`); changePass(g); }
  }
  if (g.phase !== 'won' && g.phase !== 'dead') beastTurn(g);
  return g;
}
function enterRegion(g, x, y) {
  const r = cur(g); g.player.x = x; g.player.y = y; r.seen = true; g.visited.add(g.region);
  log(g, `Region ${g.region + 1}/9 — ${r.name}. ${r.blurb}`);
  decideIntents(g);
}
export function nearestBeast(g) {
  const p = g.player;
  return cur(g).beasts.filter((b) => b.hp > 0).sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)))[0] || null;
}
export { GEAR, BEASTS, QUESTS, REGIONS, W, H };
