// Maps one replayed combat event (see systems/combat/battle.js) to the sound cues to play. Pure: no audio, React or Phaser here.
//
//   event.type 'log'        : { text, hit?:'player'|'enemy', cue?, item?, actor?, snap }
//   event.type 'enemy-fall' : { snap }
// `cue` names come from the engine (what happened); the sound ids come from data/audio/sfx.js (how it sounds).
// Returns [{ id, params }]. `enemyId` is the encounter's enemy id (ENEMIES key), used to pick the enemy's timbre.
const BY_CUE = {
  appears: () => ['enemy_appears'],
  attack: (ev) => [ev.actor === 'player' ? 'player_attack' : 'enemy_attack'],
  item_use: () => ['item_use'],
  deflect: () => ['deflect'],
  heal: () => ['item_heal'],
  harm: () => ['item_harm'],              // the item's own impact replaces the generic hit sound
  illness_on: () => ['item_illness'],
  illness_tick: () => ['illness_tick'],
  illness_dmg: () => [],                  // the tick sound already covers it (the screen shake still happens in the UI)
  cure: () => ['item_cure'],
  analyze: () => ['item_analyze'],
  buff: () => ['item_buff'],
  debuff: () => ['item_debuff'],
  item_fail: () => ['item_fail'],
  flee_try: () => ['flee_try'],
  flee_ok: () => ['flee_ok'],
  flee_fail: () => ['flee_fail'],
  flee_denied: () => ['flee_denied'],
  player_down: () => ['player_down'],
  victory: () => ['victory'],
  level_up: () => ['level_up'],
};

export function cuesForEvent(ev, enemyId) {
  const params = { enemy: enemyId, ...(ev.item ? { item: ev.item } : {}) };
  if (ev.type === 'enemy-fall') return [{ id: 'enemy_fall', params }];
  if (ev.type !== 'log') return [];
  if (ev.cue) return (BY_CUE[ev.cue]?.(ev) ?? []).map((id) => ({ id, params }));
  if (ev.hit === 'enemy') return [{ id: 'hit_enemy', params }];
  if (ev.hit === 'player') return [{ id: 'hit_player', params }];   // the attacker (enemyId) flavours it
  return [];
}
