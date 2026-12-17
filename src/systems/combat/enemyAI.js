import { isIll } from '../statusEffects/illness.js';

// Port of the RPG's enemy item logic (battleSystem.js "enemy-turn"). Walks the enemy's items in order and uses the
// first applicable one: cure (if it matches the current illness) -> heal (only below 50% HP) -> harm / illness / buff /
// debuff (always) ; otherwise attacks. At most one item per turn. Returns { type:'item', index } | { type:'attack' }.
export function chooseEnemyAction(enemy) {
  for (let i = 0; i < enemy.items.length; i++) {
    const it = enemy.items[i];
    if (it.effect === 'cure' && isIll(enemy) && enemy.illness.type === it.type) return { type: 'item', index: i };
    if (it.effect === 'heal' && enemy.stats.health < enemy.stats.maxHealth / 2) return { type: 'item', index: i };
    if (['harm', 'illness', 'buff', 'debuff'].includes(it.effect)) return { type: 'item', index: i };
  }
  return { type: 'attack' };
}
