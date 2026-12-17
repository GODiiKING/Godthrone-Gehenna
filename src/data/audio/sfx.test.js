import test from 'node:test';
import assert from 'node:assert/strict';
import { SFX, ENEMY_SFX, REGIONS, REGION_OF_BG } from './sfx.js';
import { RECIPES, BED_IDS } from '../../game/audio/recipes.js';
import { cuesForEvent } from '../../systems/audio/combatCues.js';
import { createBattle } from '../../systems/combat/battle.js';
import { ENEMIES } from '../enemies/enemies.js';
import { ITEMS, makeItem } from '../items/items.js';
import { BACKGROUNDS } from '../characters/backgrounds.js';
import { SEQUENCE } from '../story/sequence.js';
import { ENCOUNTERS } from '../encounters/encounters.js';

test('every cue has a recipe, a channel, a gain and a cooldown', () => {
  Object.entries(SFX).forEach(([id, d]) => {
    assert.ok(RECIPES[d.recipe], `${id}: no recipe ${d.recipe}`);
    assert.ok(['effects', 'ui'].includes(d.channel), id);
    assert.ok(d.gain > 0 && d.gain <= 2, `${id} gain`);
    assert.ok(d.cooldown >= 0, `${id} cooldown`);
  });
});
test('every enemy has a sound profile; bosses are trimmed below clipping', () => {
  Object.values(ENEMIES).forEach((e) => assert.ok(ENEMY_SFX[e.id]?.family, `no ENEMY_SFX for ${e.id}`));
  Object.values(ENEMY_SFX).forEach((e) => assert.ok(!e.gain || e.gain <= 1));
});
test('every region has a bed and its rare event cue exists; every background maps to a region', () => {
  Object.entries(REGIONS).forEach(([id, r]) => {
    assert.ok(BED_IDS.includes(r.bed), `${id}: no bed ${r.bed}`);
    if (r.events) { assert.ok(SFX[r.events.cue], `${id}: ${r.events.cue}`); assert.ok(r.events.every[0] >= 30, `${id}: rare events must be rare`); }
  });
  Object.keys(BACKGROUNDS).forEach((bg) => assert.ok(REGIONS[REGION_OF_BG[bg]], `background ${bg} has no region`));
  assert.ok(REGIONS.path, 'the travel map has a region');
});
test('story beats only reference known cues', () => {
  SEQUENCE.filter((b) => b.sfx).forEach((b) => assert.ok(SFX[b.sfx], b.sfx));
  assert.equal(SEQUENCE.filter((b) => b.sfx).length, 1, 'only line 4 carries a story cue');
});

// ---- combat: simulate full fights and check the cue stream the UI would play ----
function fight(enemyId, actions, rng = () => 0.5) {
  const enc = Object.values(ENCOUNTERS).find((e) => e.enemy === enemyId);
  const def = ENEMIES[enc.enemy];
  const b = createBattle({ player: { name: 'Joker', stats: { health: 30, maxHealth: 30, attack: 6, defense: 2, level: 1, exp: 0 } }, enemy: { name: def.name, stats: def.stats, items: def.items.map(makeItem) },
    inventory: Object.keys(ITEMS).filter((k) => !['blood-vial', 'spear'].includes(k)).map(makeItem), fleeable: def.fleeable, rng });
  const events = [...b.start().events];
  actions.forEach((a) => { if (b.state === 'player-turn') events.push(...b.act(a).events); });
  return { events, cues: events.flatMap((ev) => cuesForEvent(ev, enemyId)) };
}
test('every combat event maps to at most one known cue (no double sounds per event)', () => {
  ['slime', 'ratwolf', 'reaper1', 'moloch1', 'moloch2'].forEach((e) => {
    const { events } = fight(e, [{ type: 'attack' }, { type: 'item', index: 0 }, { type: 'item', index: 0 }, { type: 'flee' }, { type: 'attack' }, { type: 'attack' }, { type: 'attack' }, { type: 'attack' }]);
    events.forEach((ev) => { const c = cuesForEvent(ev, e); assert.ok(c.length <= 1, `${e}: ${JSON.stringify(ev.text)} -> ${c.length} cues`); c.forEach((x) => assert.ok(SFX[x.id], x.id)); });
  });
});
test('a fight start, each attack, the fall and the victory each produce exactly one cue of their kind', () => {
  const { cues } = fight('slime', Array(10).fill({ type: 'attack' }));
  const n = (id) => cues.filter((c) => c.id === id).length;
  assert.equal(n('enemy_appears'), 1); assert.equal(n('enemy_fall'), 1); assert.equal(n('victory'), 1); assert.equal(n('level_up'), 0);
  assert.ok(n('player_attack') >= 1 && n('hit_enemy') + n('deflect') >= n('player_attack'));
  assert.ok(cues.every((c) => c.params.enemy === 'slime'));
});
test('Moloch phase 2 uses the spear: one harm cue (item spear) and no extra generic hit for the same event', () => {
  const { events, cues } = fight('moloch2', [{ type: 'attack' }]);
  const spear = events.filter((e) => e.cue === 'harm' && e.item === 'spear');
  assert.equal(spear.length, 1);
  const c = cuesForEvent(spear[0], 'moloch2');
  assert.deepEqual(c.map((x) => x.id), ['item_harm']); assert.equal(c[0].params.item, 'spear');
  assert.ok(cues.some((x) => x.id === 'item_use'));
});
test('deflect, heal, illness, cure, buff, debuff, analyze and fleeing are all audible and distinct ids', () => {
  const ids = new Set();
  ['deflect', 'heal', 'illness_on', 'illness_tick', 'cure', 'analyze', 'buff', 'debuff', 'item_fail', 'flee_try', 'flee_ok', 'flee_fail', 'flee_denied', 'player_down', 'victory', 'level_up']
    .forEach((cue) => { const c = cuesForEvent({ type: 'log', cue }, 'ratwolf'); assert.equal(c.length, 1, cue); ids.add(c[0].id); });
  assert.equal(ids.size, 16, 'each outcome has its own sound id');
  assert.deepEqual(cuesForEvent({ type: 'log', cue: 'illness_dmg', hit: 'player' }, 'slime'), [], 'the poison damage line is covered by the tick sound');
  assert.deepEqual(cuesForEvent({ type: 'end' }, 'slime'), []);
});
test('different enemy families get different recipes params (identity)', () => {
  const fams = new Set(Object.values(ENEMY_SFX).map((e) => e.family));
  assert.equal(fams.size, 4);
});
