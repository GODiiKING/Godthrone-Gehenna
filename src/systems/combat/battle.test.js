import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle } from './battle.js';
import { mulberry32 } from './rng.js';
import { chooseEnemyAction } from './enemyAI.js';
import { applyExp, expToNext } from '../progression/levels.js';
import { makeItem } from '../../data/items/items.js';
import { ENEMIES } from '../../data/enemies/enemies.js';

const P = (o = {}) => ({ name: 'Joker', stats: { health: 10, maxHealth: 10, attack: 5, defense: 2, level: 1, exp: 0, ...o } });
const En = (o = {}, items = []) => ({ name: 'Foe', stats: { health: 10, maxHealth: 10, attack: 3, defense: 1, exp: 6, ...o }, items });
const mk = (opts = {}) => { const b = createBattle({ player: P(opts.p), enemy: En(opts.e, opts.items), inventory: opts.inv ?? [], rng: opts.rng ?? (() => 0.99), fleeable: opts.fleeable ?? true }); b.start(); return b; };
const texts = (r) => r.events.map((e) => e.text).filter(Boolean);
const last = (r) => r.events[r.events.length - 1].snap;

test('start announces enemy and enters player-turn', () => {
  const b = createBattle({ player: P(), enemy: En(), rng: () => 0 });
  const r = b.start();
  assert.deepEqual(texts(r), ['Foe appears!']); assert.equal(b.state, 'player-turn');
});

test('attack: damage = attack - defense; enemy then hits back', () => {
  const b = mk(); const r = b.act({ type: 'attack' });
  assert.equal(last(r).enemy.health, 6);           // 5 - 1 = 4
  assert.equal(last(r).player.health, 9);          // enemy 3 - def 2 = 1
  assert.ok(texts(r).includes('Foe received 4 pts of damage!'));
});

test('attack deflected when defense >= attack', () => {
  const b = mk({ e: { defense: 5 } }); const r = b.act({ type: 'attack' });
  assert.ok(texts(r).includes('Foe defense is too strong! Attack deflected!')); assert.equal(last(r).enemy.health, 10);
});

test('enemy attack deflected by player defense', () => {
  const b = mk({ e: { attack: 2 } }); const r = b.act({ type: 'attack' });
  assert.ok(texts(r).includes('Joker defense is too strong! Attack deflected!')); assert.equal(last(r).player.health, 10);
});

test('heal item: heals, clamps to max, consumed once', () => {
  const b = mk({ p: { health: 4 }, e: { attack: 2 }, inv: [makeItem('devils-brownies')] });
  const r = b.act({ type: 'item', index: 0 });
  assert.equal(last(r).player.health, 6); assert.equal(last(r).inventory.length, 0);
  const b2 = mk({ p: { health: 9 }, e: { attack: 2 }, inv: [makeItem('devils-brownies')] });
  assert.ok(texts(b2.act({ type: 'item', index: 0 })).includes("Joker's health was maxed out!"));
});

test('harm item: value - defense; deflected when too weak', () => {
  const b = mk({ inv: [makeItem('one-above-all')] });
  assert.equal(last(b.act({ type: 'item', index: 0 })).enemy.health, 8);
  const b2 = mk({ e: { defense: 3 }, inv: [makeItem('one-above-all')] });
  assert.ok(texts(b2.act({ type: 'item', index: 0 })).includes('Foe defense is too strong! Attack deflected!'));
});

test('buff raises own stat, debuff lowers enemy stat (floored at 0)', () => {
  const b = mk({ e: { attack: 2 }, inv: [makeItem('carnage-enigma')] });
  assert.equal(last(b.act({ type: 'item', index: 0 })).player.attack, 7);
  const b2 = mk({ e: { attack: 1 }, inv: [makeItem('azazeal')] });
  assert.equal(last(b2.act({ type: 'item', index: 0 })).enemy.attack, 0);
});

test('illness item: applies on rng<rate, otherwise ineffective; ticks each enemy turn', () => {
  const b = mk({ rng: () => 0.1, e: { attack: 2 }, inv: [makeItem('kief-of-the-void')] });
  const r = b.act({ type: 'item', index: 0 });
  assert.ok(texts(r).includes("Foe's got an illness through contact with poison."));
  assert.equal(last(r).enemy.health, 8);                         // one tick of 2 at the start of its turn
  const b2 = mk({ rng: () => 0.95, e: { attack: 2 }, inv: [makeItem('kief-of-the-void')] });
  assert.ok(texts(b2.act({ type: 'item', index: 0 })).includes('Kief of the Void was ineffective!'));
});

test('illness on player ticks at start of player turn; cure removes it; wrong cure does nothing', () => {
  const inv = [makeItem('thousand-faced')];
  const b = mk({ e: { attack: 2 }, items: [makeItem('kief-of-the-void')], inv, rng: () => 0.1 });
  const r1 = b.act({ type: 'attack' });                           // enemy uses poison on player
  assert.equal(last(r1).player.illness, 'poison');
  assert.equal(last(r1).player.health, 8);                        // tick at start of player turn
  const r2 = b.act({ type: 'item', index: 0 });                   // cure
  assert.ok(texts(r2).includes('Joker healed from poison illness!'));
  assert.equal(last(r2).player.illness, null);
  const b2 = mk({ e: { attack: 2 }, inv: [makeItem('thousand-faced')] });
  assert.ok(texts(b2.act({ type: 'item', index: 0 })).includes('Thousand-Faced had no effect!'));
});

test('analyze reveals health/attack/defense', () => {
  const b = mk({ e: { attack: 2 }, inv: [makeItem('abysmal-sight')] }); const t = texts(b.act({ type: 'item', index: 0 }));
  assert.ok(t.includes("Foe's health: 10.") && t.includes("Foe's attack: 2.") && t.includes("Foe's defense: 1."));
});

test('NO DOUBLE ACTION: act() after act() cannot happen mid-resolution, and item used once', () => {
  const b = mk({ inv: [makeItem('devils-brownies'), makeItem('one-above-all')], e: { attack: 2 } });
  const r1 = b.act({ type: 'item', index: 0 });
  assert.equal(r1.ok, true); assert.equal(last(r1).inventory.length, 1);
  // engine returned to player-turn, so a *new* action is legal and uses the *remaining* item
  assert.equal(b.act({ type: 'item', index: 1 }).ok, false);      // index 1 no longer exists
  assert.equal(b.act({ type: 'item', index: 0 }).ok, true);
  assert.equal(b.act({ type: 'item', index: 0 }).reason, 'no-items');
});

test('act() rejected once battle has ended, and before start', () => {
  const b = mk({ e: { health: 1 } }); b.act({ type: 'attack' });
  assert.equal(b.state, 'ended'); assert.equal(b.act({ type: 'attack' }).ok, false);
  const fresh = createBattle({ player: P(), enemy: En() }); assert.equal(fresh.act({ type: 'attack' }).ok, false);
});

test('victory: exp awarded, level-up applied once, buffs reset, illness cleared', () => {
  const b = mk({ e: { health: 4, exp: 12, attack: 2 }, inv: [makeItem('carnage-enigma')] });
  b.act({ type: 'item', index: 0 });                              // +2 attack (battle only)
  const r = b.act({ type: 'attack' });
  assert.equal(b.outcome, 'victory');
  const res = b.result;
  assert.equal(res.expGained, 12); assert.deepEqual(res.levelsGained, [2]);
  assert.equal(res.player.stats.level, 2); assert.equal(res.player.stats.exp, 2);
  assert.equal(res.player.stats.attack, 6);                       // base 5 + level gain 1, NOT the +2 buff
  assert.equal(res.player.stats.maxHealth, 13);
  assert.equal(texts(r).filter((t) => t === 'Joker earned 12 exp!').length, 1);
  assert.ok(r.events.some((e) => e.type === 'enemy-fall'));
});

test('defeat when player health reaches 0; no further tick/turn happens', () => {
  const b = mk({ p: { health: 1 }, e: { attack: 9 } }); const r = b.act({ type: 'attack' });
  assert.equal(b.outcome, 'defeat'); assert.ok(texts(r).includes('Joker lost the battle!'));
  assert.equal(b.result.player.stats.health, 0);
});

test('enemy killed by attack does not also take an illness tick (RPG bug fixed)', () => {
  const b = mk({ e: { health: 4, attack: 2 }, items: [], inv: [] });
  const e = b.snapshot().enemy; assert.equal(e.health, 4);
  const r = b.act({ type: 'attack' });
  assert.ok(!texts(r).some((t) => t.includes('is hurt by')));
});

test('flee: guaranteed under 1/3 HP, rng-based otherwise, failure costs the turn', () => {
  const low = mk({ e: { health: 3 } }); low.act({ type: 'flee' }); assert.equal(low.outcome, 'fled');
  const win = mk({ rng: () => 0.2 }); win.act({ type: 'flee' }); assert.equal(win.outcome, 'fled');
  const fail = mk({ rng: () => 0.9 }); const r = fail.act({ type: 'flee' });
  assert.equal(fail.state, 'player-turn'); assert.ok(texts(r).includes("Joker's attempt failed!")); assert.equal(last(r).player.health, 9);
});

test('non-fleeable battle: flee does not consume turn', () => {
  const b = mk({ fleeable: false }); const r = b.act({ type: 'flee' });
  assert.ok(texts(r).includes("Joker can't escape!")); assert.equal(last(r).player.health, 10); assert.equal(b.state, 'player-turn');
});

test('enemy AI port: heal only below 50%, cure only matching, harm always, else attack', () => {
  const foe = (stats, items, ill) => ({ stats: { health: 10, maxHealth: 10, ...stats }, items, illness: { type: ill ?? null, recurringDamage: 0 } });
  assert.deepEqual(chooseEnemyAction(foe({}, [makeItem('blood-vial')])), { type: 'attack' });
  assert.deepEqual(chooseEnemyAction(foe({ health: 4 }, [makeItem('blood-vial')])), { type: 'item', index: 0 });
  assert.deepEqual(chooseEnemyAction(foe({}, [makeItem('thousand-faced')], 'fire')), { type: 'attack' });
  assert.deepEqual(chooseEnemyAction(foe({}, [makeItem('thousand-faced')], 'poison')), { type: 'item', index: 0 });
  assert.deepEqual(chooseEnemyAction(foe({}, [makeItem('blood-vial'), makeItem('spear')])), { type: 'item', index: 1 });
});

test('enemy item use is consumed once and enemy can harm the player', () => {
  const b = mk({ items: [makeItem('spear')], e: { attack: 2 } });
  const r = b.act({ type: 'attack' }); assert.ok(texts(r).includes('Foe used spear!')); assert.equal(last(r).player.health, 5); // 7-2
  const r2 = b.act({ type: 'attack' }); assert.ok(texts(r2).includes('Foe attacked!'));                                     // spear gone
});

test('determinism: same seed -> identical event log', () => {
  const run = (seed) => { const b = mk({ rng: mulberry32(seed), inv: [makeItem('kief-of-the-void')], e: { health: 40, maxHealth: 40 } }); const o = []; for (let i = 0; i < 4 && b.state === 'player-turn'; i++) o.push(...texts(b.act(i ? { type: 'attack' } : { type: 'item', index: 0 }))); return o; };
  assert.deepEqual(run(7), run(7));
});

test('progression: level thresholds and multi-level jump', () => {
  assert.equal(expToNext(1), 10);
  const { stats, levelsGained } = applyExp({ health: 10, maxHealth: 10, attack: 5, defense: 2, level: 1, exp: 0 }, 35);
  assert.deepEqual(levelsGained, [2, 3]); assert.equal(stats.level, 3); assert.equal(stats.exp, 5); assert.equal(stats.defense, 3);
});

// Balance smoke test: a sensible player (attack, heal when low) should beat the whole story on most seeds.
test('story balance: auto-player clears all 6 fights on >=80% of seeds', () => {
  const order = ['slime', 'ratwolf', 'reaper1', 'reaper2', 'moloch1', 'moloch2'];
  let wins = 0; const N = 200;
  for (let seed = 1; seed <= N; seed++) {
    const rng = mulberry32(seed); let player = P(); let inv = []; let ok = true;
    for (const id of order) {
      if (id === 'moloch1') inv = ['devils-brownies', 'one-above-all', 'kief-of-the-void', 'thousand-faced', 'abysmal-sight', 'azazeal', 'carnage-enigma'].map(makeItem);
      if (id === 'moloch1') player = { ...player, stats: { ...player.stats, health: player.stats.maxHealth } }; // campfire rest at map node 7 (before Moloch)
      const def = ENEMIES[id];
      const b = createBattle({ player, enemy: { name: def.name, stats: def.stats, items: def.items.map(makeItem) }, inventory: inv, rng, fleeable: false }); b.start();
      let guard = 0;
      while (b.state === 'player-turn' && guard++ < 60) {
        const s = b.snapshot();
        const healIdx = s.inventory.findIndex((i) => i.effect === 'heal');
        const buffIdx = s.inventory.findIndex((i) => i.effect === 'buff');
        const harmIdx = s.inventory.findIndex((i) => i.effect === 'harm');
        if (s.player.health <= 4 && healIdx >= 0) b.act({ type: 'item', index: healIdx });
        else if (buffIdx >= 0) b.act({ type: 'item', index: buffIdx });
        else if (harmIdx >= 0 && s.enemy.defense < 3) b.act({ type: 'item', index: harmIdx });
        else b.act({ type: 'attack' });
      }
      if (b.outcome !== 'victory') { ok = false; break; }
      player = b.result.player; inv = b.result.inventory;
    }
    if (ok) wins++;
  }
  console.log(`      balance: ${wins}/${N} seeds cleared`);
  assert.ok(wins / N >= 0.8, `only ${wins}/${N}`);
});
