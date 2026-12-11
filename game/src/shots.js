// shots.js — screenshot scenarios (?shot=cover|encounter|return|end).
// Each drives the real engine to a real moment; nothing is drawn by hand.
import { act } from './engine.js';

export function applyShot(g, name) {
  const p = g.player;
  const give = (...ids) => ids.forEach((id) => { if (!p.gear.includes(id)) p.gear.push(id); });
  if (name === 'cover') {           // Region 3 ice, gear panel telling the story
    give('crampons'); g.region = 2; g.visited = new Set([0, 1, 2]);
    g.regions.forEach((r, i) => { r.seen = i <= 2; });
    p.x = 8; p.y = g.regions[2].westY; p.stones = 4;
    g.log.push('GEAR: Crampons — ice no longer slides you.', 'Region 3/9 — The Glass Ice. A frozen fall. Crampons or a long slide.');
  } else if (name === 'encounter') { // a ram telegraphs its charge: real choice
    give('crampons', 'lantern'); g.region = 5; g.visited = new Set([0, 1, 2, 3, 4, 5]);
    g.regions.forEach((r, i) => { r.seen = i <= 5; });
    const r = g.regions[5]; p.x = 9; p.y = r.westY; p.hp = 11; p.stones = 3;
    r.beasts = [{ kind: 'ram', x: 14, y: p.y, hp: 6, maxHp: 6, dmg: 3, guardian: false, intent: 'stalk', intentText: '' },
                { kind: 'wolf', x: 12, y: Math.min(11, p.y + 3), hp: 5, maxHp: 5, dmg: 2, guardian: false, intent: 'stalk', intentText: '' }];
    act(g, 'wait'); // engine itself sets the telegraphed intents
    g.log.push('Crag Ram paws the stone — it will charge this row. Step aside, brace, throw, or strike first?');
  } else if (name === 'return') {    // quest done: the changed pass on the way back
    give('crampons', 'lantern', 'rope', 'windcloak', 'pick');
    g.quest.done = true; g.phase = 'return';
    g.regions.forEach((r) => { r.seen = true; r.changed = true; r.blurb = 'CHANGED: storm-rockfall, fresh wardens, gale reversed. ' + r.blurb; });
    g.region = 4; p.x = 15; p.y = g.regions[4].eastY; p.hp = 9;
    g.log.push('QUEST DONE. THE PASS CHANGES — storm, rockfall, wardens. Get back to Region 1 and out the west gate (<).');
    act(g, 'wait');
  } else if (name === 'end') {       // a death outcome report
    give('crampons', 'lantern'); g.region = 6; g.visited = new Set([0, 1, 2, 3, 4, 5, 6]);
    g.regions.forEach((r, i) => { r.seen = i <= 6; });
    p.x = 12; p.y = g.regions[6].westY; p.hp = 2; g.turn = 87; g.kills = 4;
    const r = g.regions[6];
    r.beasts = [{ kind: 'sentry', x: 16, y: p.y, hp: 8, maxHp: 8, dmg: 3, guardian: false, intent: 'hurl', intentText: 'HURL a stone down the row for 3', dx: -1, dy: 0 }];
    act(g, 'wait'); // the hurled stone lands; death ends the run for real
  }
  return g;
}
