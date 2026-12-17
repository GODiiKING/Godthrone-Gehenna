// Stat progression. NEW (the RPG tracked `lvl`/`exp` but never levelled up). Tune freely; all numbers live here.
export const expToNext = (level) => 10 * level;
export const gainsForLevel = (newLevel) => ({ maxHealth: 3, attack: 1, defense: newLevel % 2 === 0 ? 1 : 0 });

// Returns a NEW stats object plus the list of levels gained. `exp` is exp within the current level.
export function applyExp(stats, amount) {
  const s = { ...stats, exp: stats.exp + amount };
  const levelsGained = [];
  while (s.exp >= expToNext(s.level)) {
    s.exp -= expToNext(s.level);
    s.level += 1;
    const g = gainsForLevel(s.level);
    s.maxHealth += g.maxHealth; s.health += g.maxHealth; s.attack += g.attack; s.defense += g.defense;
    levelsGained.push(s.level);
  }
  return { stats: s, levelsGained };
}

export const STARTING_PLAYER = Object.freeze({ name: 'Joker', stats: Object.freeze({ health: 10, maxHealth: 10, attack: 5, defense: 2, level: 1, exp: 0 }) });
