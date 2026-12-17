import { clearIllness, isIll, setIllness } from '../statusEffects/illness.js';

// Pure rules ported from GodthroneRPG/src/systems/effects.js. Each function mutates the combatant(s) it is given
// and reports narration through `say(text)`; no timing or rendering here.
// Combatant = { name, stats:{health,maxHealth,attack,defense}, illness:{type,recurringDamage} }.
// `say(text, extra)`: extra.cue / extra.item are sound metadata only (see systems/audio/combatCues.js); they never affect the rules.

export function reduceHealth(target, amount) {
  target.stats.health = Math.max(0, target.stats.health - amount);
}

export function attackEffect(attacker, target, say) {
  if (target.stats.defense < attacker.stats.attack) {
    const dmg = attacker.stats.attack - target.stats.defense;
    reduceHealth(target, dmg);
    say(`${target.name} received ${dmg} pts of damage!`, { damage: dmg, target: target.side });
    return dmg;
  }
  say(`${target.name} defense is too strong! Attack deflected!`, { cue: 'deflect' });
  return 0;
}

export function harmEffect(target, item, say) {
  if (target.stats.defense < item.value) {
    const dmg = item.value - target.stats.defense;
    reduceHealth(target, dmg);
    say(`${target.name} received ${dmg} pts of damage!`, { damage: dmg, target: target.side, cue: 'harm', item: item.id });
    return dmg;
  }
  say(`${target.name} defense is too strong! Attack deflected!`, { cue: 'deflect' });
  return 0;
}

export function healEffect(target, item, say) {
  const result = target.stats.health + item.value;
  if (result > target.stats.maxHealth) {
    target.stats.health = target.stats.maxHealth;
    say(`${target.name}'s health was maxed out!`, { cue: 'heal' });
    return;
  }
  target.stats.health = result;
  say(`${target.name}'s health increased by ${item.value}!`, { cue: 'heal' });
}

export function illnessEffect(target, item, rng, say) {
  if (rng() < item.rate) {
    setIllness(target, item.type, item.value);
    say(`${target.name}'s got an illness through contact with ${item.type}.`, { cue: 'illness_on' });
    return true;
  }
  say(`${item.name} was ineffective!`, { cue: 'item_fail' });
  return false;
}

export function illnessTick(target, say) {
  const dmg = target.illness.recurringDamage;
  reduceHealth(target, dmg);
  say(`${target.name} is hurt by ${target.illness.type}.`, { target: target.side, cue: 'illness_tick' });
  say(`${target.name}'s health was reduced by ${dmg}!`, { damage: dmg, target: target.side, cue: 'illness_dmg' });
}

export function cureEffect(target, item, say) {
  if (!isIll(target) || target.illness.type !== item.type) {
    say(`${item.name} had no effect!`, { cue: 'item_fail' });
    return false;
  }
  clearIllness(target);
  say(`${target.name} healed from ${item.type} illness!`, { cue: 'cure' });
  return true;
}

export function buffEffect(target, item, say) {
  target.stats[item.targetStat] += item.value;
  say(`${target.name}'s ${item.targetStat} was increased by ${item.value}.`, { cue: 'buff' });
}

export function debuffEffect(target, item, say) {
  target.stats[item.targetStat] = Math.max(0, target.stats[item.targetStat] - item.value);
  say(`${target.name}'s ${item.targetStat} was decreased by ${item.value}.`, { cue: 'debuff' });
}

export function analyzeEffect(user, target, item, say) {
  say(`${item.name} revealed ${target.name}'s stats.`, { cue: 'analyze' });
  say(`${target.name}'s health: ${target.stats.health}.`);
  say(`${target.name}'s attack: ${target.stats.attack}.`);
  say(`${target.name}'s defense: ${target.stats.defense}.`);
}
