// data.js — the pass itself: nine regions, the gear that gates their
// dangers, the beasts that telegraph their intent, and the three quests.
export const W = 27, H = 13;
export const REGIONS = [
  { name: 'Trailhead Pines',   hazard: null,     blurb: 'Pines, prayer flags, the last warm ground.' },
  { name: 'Scree Steps',       hazard: 'scree',  blurb: 'Loose stone shifts under every boot.' },
  { name: 'The Glass Ice',     hazard: 'ice',    blurb: 'A frozen fall. Crampons or a long slide.' },
  { name: 'The Hollow Dark',   hazard: 'dark',   blurb: 'No sky here. A lantern is eyes.' },
  { name: 'The Broken Span',   hazard: 'chasm',  blurb: 'The bridge is gone. Rope makes one.' },
  { name: 'Gale Ridge',        hazard: 'gale',   blurb: 'Wind shoves you toward the edge.' },
  { name: 'Shrine of Bells',   hazard: 'scree',  blurb: 'Old bells, older warnings.' },
  { name: 'The White Stair',   hazard: 'ice',    blurb: 'Steps cut for giants, glazed hard.' },
  { name: 'Far Cairn',         hazard: 'gale',   blurb: 'The end of the pass. Something waits.' },
];
// Gear is always found BEFORE the danger it gates — that ordering is the game.
export const GEAR = {
  crampons:  { glyph: 'c', name: 'Crampons',   gates: 'ice',   region: 2, note: 'ice no longer slides you' },
  lantern:   { glyph: 'l', name: 'Storm Lantern', gates: 'dark', region: 3, note: 'dark lifts; wraiths keep back' },
  rope:      { glyph: 'r', name: 'Climbing Rope', gates: 'chasm', region: 4, note: 'chasm tiles become crossable' },
  windcloak: { glyph: 'w', name: 'Windcloak',  gates: 'gale',  region: 5, note: 'gale cannot shove you' },
  pick:      { glyph: 'p', name: 'Iron Pick',  gates: null,    region: 6, note: 'strikes deal +1, counter +2' },
};
export const HAZARD_GLYPH = { scree: '^', ice: '~', dark: '%', chasm: '=', gale: ')' };
export const HAZARD_GEAR = { ice: 'crampons', dark: 'lantern', chasm: 'rope', gale: 'windcloak' };
// Every beast shows its NEXT move. The tactical choice is reading it.
export const BEASTS = {
  ram:    { glyph: 'R', name: 'Crag Ram',    hp: 6,  dmg: 3, move: 'charge', tell: 'paws the stone, head low' },
  wolf:   { glyph: 'W', name: 'Pass Wolf',   hp: 5,  dmg: 2, move: 'lunge',  tell: 'crouches, ready to spring' },
  wraith: { glyph: 'g', name: 'Hollow Wraith', hp: 5, dmg: 2, move: 'drain', tell: 'reaches with cold hands' },
  sentry: { glyph: 'S', name: 'Stone Sentry', hp: 8, dmg: 2, move: 'hurl',  tell: 'lifts a head-sized stone' },
};
export const QUESTS = {
  relic: { title: 'Recover the Sun Bell', verb: 'take', targetGlyph: '!', guardian: 'sentry',
    clue: (r) => `True clue: the Sun Bell hangs in Region ${r} (Far side), past ice and gale. Its Stone Sentry hurls down its row — never stand in line.` },
  curse: { title: 'Break the Hollow Curse', verb: 'break', targetGlyph: '&', guardian: 'wraith',
    clue: (r) => `True clue: the curse-stone stands in Region ${r}. Its Hollow Wraith drains the adjacent — a lit lantern keeps it at arm's length.` },
  beast: { title: 'Drive Out the White Beast', verb: 'drive out', targetGlyph: 'B', guardian: 'ram',
    clue: (r) => `True clue: the White Beast dens in Region ${r}. It charges in a straight line — step aside, or brace and counter.` },
};
