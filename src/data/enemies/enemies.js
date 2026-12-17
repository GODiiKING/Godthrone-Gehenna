// Enemy definitions. Names/art from the prototype. STATS ARE TUNABLE PLACEHOLDERS: the prototype screenshots only
// show the slime at Health 10 / Attack 1 / Defense 1, which cannot hurt a player with the RPG's DEF 2.
// See docs/GAMEPLAY.md for the balance notes. `fleeable:false` on Moloch is an assumption (see docs).
export const ENEMIES = {
  slime: { id: 'slime', name: 'Slime Enemy', actor: 'slime', stats: { health: 8, maxHealth: 8, attack: 3, defense: 1, exp: 6 }, items: [], fleeable: true },
  ratwolf: { id: 'ratwolf', name: 'Human Ratwolf', actor: 'ratwolf', stats: { health: 10, maxHealth: 10, attack: 4, defense: 1, exp: 8 }, items: [], fleeable: true },
  reaper1: { id: 'reaper1', name: 'Blackstar Reaper', actor: 'reaper1', stats: { health: 12, maxHealth: 12, attack: 4, defense: 2, exp: 14 }, items: ['blood-vial'], fleeable: true },
  reaper2: { id: 'reaper2', name: 'Blackstar Reaper', actor: 'reaper2', stats: { health: 12, maxHealth: 12, attack: 4, defense: 2, exp: 14 }, items: [], fleeable: true },
  moloch1: { id: 'moloch1', name: 'Moloch', actor: 'moloch', stats: { health: 14, maxHealth: 14, attack: 5, defense: 3, exp: 0 }, items: [], fleeable: false },
  moloch2: { id: 'moloch2', name: 'Moloch', actor: 'moloch', stats: { health: 16, maxHealth: 16, attack: 5, defense: 3, exp: 30 }, items: ['spear'], fleeable: false },
};
