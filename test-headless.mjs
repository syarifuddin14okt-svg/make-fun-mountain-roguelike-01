// test-headless.mjs — plays the pure engine: determinism, movement, gear
// gates, telegraphed encounters, quest -> changed return -> win, and death.
import { createGame, act, cur } from './game/src/engine.js';
import assert from 'node:assert';

// determinism: same seed, same pass and quest
const a = createGame('MOUNTAIN-1'), b = createGame('MOUNTAIN-1');
assert.equal(a.quest.type, b.quest.type);
assert.equal(a.regions.map(r => r.grid.map(row => row.join('')).join('/')).join('|'),
             b.regions.map(r => r.grid.map(row => row.join('')).join('/')).join('|'));
assert.equal(a.regions.length, 9);
console.log('seed MOUNTAIN-1 quest:', a.quest.title, 'region', a.quest.region);

// gear always sits before its gate
for (const seed of ['A', 'B', 'C', 'MOUNTAIN-7', 'XYZ-99']) {
  const g = createGame(seed);
  const gearRegion = {};
  g.regions.forEach((r, i) => r.items.forEach(it => { if (it.kind === 'gear') gearRegion[it.id] = i + 1; }));
  assert.ok(gearRegion.crampons < 3 && gearRegion.lantern < 4 && gearRegion.rope < 5 && gearRegion.windcloak < 6, seed);
  assert.ok([8, 9].includes(g.quest.region));
}
console.log('gear-before-gate ok for 5 seeds');

// movement + turns advance
const g = createGame('MOUNTAIN-1');
const x0 = g.player.x; act(g, 'e'); act(g, 'wait');
assert.ok(g.turn >= 1 && g.player.x >= x0);

// telegraph: a ram in line announces CHARGE; stepping aside avoids it
const e = createGame('MOUNTAIN-1');
e.region = 5; const r5 = cur(e); e.player.x = 9; e.player.y = r5.westY;
r5.beasts = [{ kind: 'ram', x: 14, y: e.player.y, hp: 6, maxHp: 6, dmg: 3, guardian: false, intent: 'stalk', intentText: '', dx: -1, dy: 0 }];
act(e, 'wait');
assert.match(r5.beasts[0].intentText, /CHARGE/);
const hpBefore = e.player.hp;
act(e, 'n'); // step out of the row
assert.equal(e.player.hp, hpBefore, 'stepping aside dodges the charge');
console.log('telegraphed charge + dodge ok');

// brace blunts and arms counter
const br = createGame('MOUNTAIN-1'); br.region = 5; const rb = cur(br);
br.player.x = 9; br.player.y = rb.westY;
rb.beasts = [{ kind: 'ram', x: 13, y: br.player.y, hp: 6, maxHp: 6, dmg: 3, guardian: false, intent: 'charge', intentText: 'CHARGE', dir: -1, dx: -1, dy: 0 }];
act(br, 'brace');
assert.equal(br.player.hp, br.player.maxHp - 1, 'brace blunts 3 -> 1');
assert.ok(br.player.counter);
console.log('brace/counter ok');

// chasm gate: no rope, no crossing
const c = createGame('MOUNTAIN-1'); c.region = 4; const rc = cur(c);
const chasm = [...rc.hazards.entries()].find(([, v]) => v === 'chasm')[0].split(',').map(Number);
c.player.x = chasm[0] - 1; c.player.y = chasm[1]; rc.grid[c.player.y][c.player.x] = '.';
act(c, 'e'); assert.equal(c.player.x, chasm[0] - 1, 'chasm blocks without rope');
c.player.gear.push('rope'); act(c, 'e'); assert.equal(c.player.x, chasm[0], 'rope crosses');
console.log('rope/chasm gate ok');

// full quest path: kill guardian, take target, pass changes, walk home, win
const q = createGame('MOUNTAIN-1');
q.player.gear.push('crampons', 'lantern', 'rope', 'windcloak', 'pick');
q.region = q.quest.region - 1; const rq = cur(q);
rq.beasts.forEach(bb => { bb.hp = 0; });
q.player.x = rq.target.x - 1; q.player.y = rq.target.y;
act(q, 'e');
assert.ok(q.quest.done && q.phase === 'return');
assert.ok(q.regions.every(rr => rr.changed), 'whole pass changed on return');
q.region = 0; q.player.x = 1; q.player.y = cur(q).westY; cur(q).beasts = [];
act(q, 'w');
assert.equal(q.phase, 'won'); assert.match(q.outcome.title, /CAME BACK/);
console.log('quest -> changed return -> win ok');

// death ends the run with a report
const d = createGame('MOUNTAIN-1'); d.player.hp = 2; d.region = 6; const rd = cur(d);
d.player.x = 12; d.player.y = rd.westY;
rd.beasts = [{ kind: 'sentry', x: 16, y: d.player.y, hp: 8, maxHp: 8, dmg: 3, guardian: false, intent: 'hurl', intentText: 'HURL', dx: -1, dy: 0 }];
act(d, 'wait');
assert.equal(d.phase, 'dead'); assert.match(d.outcome.lines.join(' '), /died in Region 7/);
console.log('death + outcome report ok');
console.log('ALL TESTS PASS');
