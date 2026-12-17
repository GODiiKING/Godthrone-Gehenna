import { applyExp } from '../progression/levels.js';
import { noIllness, isIll, clearIllness } from '../statusEffects/illness.js';
import { analyzeEffect, attackEffect, buffEffect, cureEffect, debuffEffect, harmEffect, healEffect, illnessEffect, illnessTick } from './effects.js';
import { chooseEnemyAction } from './enemyAI.js';

/**
 * Turn-based battle state machine (UI independent).
 *
 *   idle --start()--> player-turn --act()--> resolving --(atomic)--> player-turn | ended
 *
 * `act()` resolves the player's action, the enemy's whole turn and the start of the next player turn
 * synchronously and returns the ordered list of events for the UI to play back. While events play the
 * UI keeps input locked, but the engine itself also refuses any act() outside `player-turn`, so duplicate
 * or overlapping actions are impossible (this fixes the RPG bug where a second confirm re-used an item).
 *
 * Event = { type:'log', text, hit?:'player'|'enemy', cue?, item?, actor?, snap } | { type:'enemy-fall', snap } ; snap = stats snapshot AFTER the event.
 * `cue` (what happened, e.g. 'deflect', 'heal', 'flee_ok'; see systems/audio/combatCues.js) is metadata for sound; it never affects the rules.
 */
export function createBattle({ player, enemy, inventory = [], rng = Math.random, fleeable = true }) {
  const P = { side: 'player', name: player.name, stats: { ...player.stats }, illness: noIllness() };
  const E = { side: 'enemy', name: enemy.name, stats: { ...enemy.stats }, illness: noIllness(), items: enemy.items.map((i) => ({ ...i })) };
  const base = { attack: P.stats.attack, defense: P.stats.defense }; // buffs/debuffs are battle-only
  const inv = inventory.map((i) => ({ ...i }));
  let state = 'idle';
  let outcome = null;
  let result = null;
  let events = [];

  const snapshot = () => ({
    player: { ...P.stats, illness: P.illness.type },
    enemy: { ...E.stats, illness: E.illness.type },
    inventory: inv.map((i) => ({ ...i })),
  });
  const push = (e) => events.push({ ...e, snap: snapshot() });
  const say = (text, extra = {}) => push({ type: 'log', text, ...(extra.damage ? { hit: extra.target } : {}), ...(extra.cue ? { cue: extra.cue } : {}), ...(extra.item ? { item: extra.item } : {}), ...(extra.actor ? { actor: extra.actor } : {}) });

  function end(kind) {
    state = 'ended'; outcome = kind;
    const finalStats = { ...P.stats, attack: base.attack, defense: base.defense };
    let expGained = 0; let levelsGained = [];
    let playerStats = finalStats;
    if (kind === 'victory') {
      expGained = E.stats.exp ?? 0;
      say(`${P.name} won!`, { cue: 'victory' });
      say(`${P.name} earned ${expGained} exp!`);
      const r = applyExp(finalStats, expGained);
      playerStats = r.stats; levelsGained = r.levelsGained;
      levelsGained.forEach((lv) => say(`${P.name} reached level ${lv}!`, { cue: 'level_up' }));
    }
    clearIllness(P);
    result = { outcome: kind, expGained, levelsGained, player: { name: P.name, stats: playerStats }, inventory: inv.map((i) => ({ ...i })) };
    events.push({ type: 'end', outcome: kind, snap: snapshot() });
  }

  function win() { push({ type: 'enemy-fall' }); say(`${E.name} fainted!`); end('victory'); }
  function lose() { say(`${P.name} fainted!`, { cue: 'player_down' }); say(`${P.name} lost the battle!`); end('defeat'); }

  function startPlayerTurn() {
    if (isIll(P)) {
      illnessTick(P, say);
      if (P.stats.health === 0) return lose();
    }
    state = 'player-turn';
  }

  function enemyTurn() {
    if (isIll(E)) {
      illnessTick(E, say);
      if (E.stats.health === 0) return win();
    }
    const action = chooseEnemyAction(E);
    if (action.type === 'item') {
      const item = E.items.splice(action.index, 1)[0]; // consumed exactly once
      say(`${E.name} used ${item.name}!`, { cue: 'item_use', actor: 'enemy', item: item.id });
      applyItem(item, E, P);
    } else {
      say(`${E.name} attacked!`, { cue: 'attack', actor: 'enemy' });
      attackEffect(E, P, say);
    }
    if (P.stats.health === 0) return lose();
    if (E.stats.health === 0) return win();
    startPlayerTurn();
  }

  // user/opponent decided by who uses it; effect decides who is affected (same routing as the RPG).
  function applyItem(item, user, opponent) {
    switch (item.effect) {
      case 'heal': return healEffect(user, item, say);
      case 'harm': return harmEffect(opponent, item, say);
      case 'analyze': return analyzeEffect(user, opponent, item, say);
      case 'debuff': return debuffEffect(opponent, item, say);
      case 'buff': return buffEffect(user, item, say);
      case 'illness': return illnessEffect(opponent, item, rng, say);
      case 'cure': return cureEffect(user, item, say);
      default: throw new Error(`Unknown item effect: ${item.effect}`);
    }
  }

  const flush = () => { const out = events; events = []; return out; };

  return {
    get state() { return state; },
    get outcome() { return outcome; },
    get result() { return result; },
    get fleeable() { return fleeable; },
    snapshot,

    start() {
      if (state !== 'idle') return { ok: false, reason: 'already-started', events: [] };
      say(`${E.name} appears!`, { cue: 'appears' });
      startPlayerTurn();
      return { ok: true, events: flush() };
    },

    act(action) {
      if (state !== 'player-turn') return { ok: false, reason: `not-player-turn(${state})`, events: [] };
      if (action.type === 'item' && !inv[action.index]) {
        return { ok: false, reason: inv.length === 0 ? 'no-items' : 'bad-index', events: [] };
      }
      if (action.type === 'flee' && !fleeable) {
        say(`${P.name} can't escape!`, { cue: 'flee_denied' });
        return { ok: true, events: flush() }; // no turn consumed
      }
      state = 'resolving';
      if (action.type === 'attack') {
        say(`${P.name} attacks!`, { cue: 'attack', actor: 'player' });
        attackEffect(P, E, say);
      } else if (action.type === 'item') {
        const item = inv.splice(action.index, 1)[0]; // consumed exactly once
        say(`${P.name} used ${item.name}!`, { cue: 'item_use', actor: 'player', item: item.id });
        applyItem(item, P, E);
      } else if (action.type === 'flee') {
        say(`${P.name} attempted to flee!`, { cue: 'flee_try' });
        const can = E.stats.health < E.stats.maxHealth / 3 || rng() < 0.5;
        if (can) { say(`${P.name} fled successfully!`, { cue: 'flee_ok' }); end('fled'); return { ok: true, events: flush() }; }
        say(`${P.name}'s attempt failed!`, { cue: 'flee_fail' });
      } else {
        state = 'player-turn';
        return { ok: false, reason: 'unknown-action', events: [] };
      }
      if (E.stats.health === 0) win();
      else if (P.stats.health === 0) lose();
      else enemyTurn();
      return { ok: true, events: flush() };
    },
  };
}
