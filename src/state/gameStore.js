// Centralised game state: a tiny external store (React reads it with useSyncExternalStore).
// All story/combat progression decisions live here + in src/systems; components only dispatch actions.
import { SEQUENCE } from '../data/story/sequence.js';
import { ENCOUNTERS } from '../data/encounters/encounters.js';
import { ENEMIES } from '../data/enemies/enemies.js';
import { canRewind } from '../systems/dialogue/storyRunner.js';
import { grantItems } from '../systems/inventory/inventory.js';
import { makeItem } from '../data/items/items.js';
import { STARTING_PLAYER } from '../systems/progression/levels.js';
import { loadSettings, saveSettings } from './settings.js';

const freshPlayer = () => ({ name: STARTING_PLAYER.name, stats: { ...STARTING_PLAYER.stats } });

const initial = () => ({
  screen: 'title',            // 'title' | 'game' | 'ending'
  beatIndex: 0,
  furthest: -1,               // highest beat index whose one-time effects have been applied
  player: freshPlayer(),
  inventory: [],
  combat: null,               // { encounterId, key, checkpoint:{player,inventory} } while a fight is active
  gameOver: false,
  paused: false,
  settingsOpen: false,
  settings: loadSettings(),
  hasGame: false,             // enables RESUME in the pause menu
  auto: false,                // AUTO mode: stays on across combat, pause, map and menus until the player turns it off
  notice: null,               // { title, items:[item] } pop-up that must be acknowledged (e.g. items received)
  applied: [],                // beat indexes whose one-time `after` effects already ran
});

let state = initial();
const listeners = new Set();
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };

export const store = {
  subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  getState: () => state,
};

// ---- beat entry: apply one-time effects ----------------------------------------------------------------
function enter(index) {
  const beat = SEQUENCE[index];
  const patch = { beatIndex: index };
  if (index > state.furthest) {
    patch.furthest = index;
    let inventory = state.inventory; let player = state.player;
    beat.effects?.forEach((e) => { if (e.type === 'grantItems') inventory = grantItems(inventory, e.items); });
    if (beat.t === 'map' && beat.rest) player = { ...player, stats: { ...player.stats, health: player.stats.maxHealth } }; // Campfire rest (assumption, see docs)
    patch.inventory = inventory; patch.player = player;
  }
  if (beat.t === 'combat') {
    const encounterId = beat.encounter;
    patch.combat = { encounterId, key: 1, checkpoint: { player: patch.player ?? state.player, inventory: patch.inventory ?? state.inventory } };
  }
  if (beat.t === 'end') patch.screen = 'ending';
  set(patch);
}

export const actions = {
  newGame() { state = { ...initial(), settings: state.settings, auto: state.auto }; set({ screen: 'game', hasGame: true }); enter(0); },
  advance() {
    if (state.screen !== 'game' || state.combat || state.gameOver || state.notice) return;
    const beat = SEQUENCE[state.beatIndex];
    // One-time effects when leaving a beat. Item grants show a pop-up first; the story moves on once it is dismissed.
    if (beat.after && !state.applied.includes(state.beatIndex)) {
      const grant = beat.after.find((e) => e.type === 'grantItems');
      set({ applied: [...state.applied, state.beatIndex], ...(grant && { inventory: grantItems(state.inventory, grant.items), notice: { title: 'Items received', items: grant.items.map(makeItem) } }) });
      if (grant) return;
    }
    if (state.beatIndex < SEQUENCE.length - 1) enter(state.beatIndex + 1);
  },
  dismissNotice() {
    if (!state.notice) return;
    set({ notice: null });
    if (state.beatIndex < SEQUENCE.length - 1) enter(state.beatIndex + 1);
  },
  toggleAuto() { set({ auto: !state.auto }); },
  rewind() { if (!state.combat && canRewind(state.beatIndex)) set({ beatIndex: state.beatIndex - 1 }); },
  finishCombat(result) {
    if (!state.combat) return;
    if (result.outcome === 'defeat') { set({ gameOver: true }); return; }
    set({ player: result.player, inventory: result.inventory, combat: null });
    enter(state.beatIndex + 1);
  },
  retryCombat() { // restart the fight from its checkpoint (player + items as they were when it began)
    if (!state.combat) return;
    const { checkpoint, encounterId, key } = state.combat;
    set({ player: checkpoint.player, inventory: checkpoint.inventory, gameOver: false, combat: { encounterId, key: key + 1, checkpoint } });
  },
  // TEST-ONLY (reachable from window.__game when the page is opened with ?e2e): jump to a beat with a given loadout.
  debugGoto(index, patch = {}) { set({ screen: 'game', hasGame: true, furthest: index - 1, combat: null, gameOver: false, paused: false, ...patch }); enter(index); },
  pause() { if (state.screen === 'game') set({ paused: true }); },
  resume() { set({ paused: false }); },
  openSettings() { set({ settingsOpen: true }); },
  closeSettings() { set({ settingsOpen: false }); },
  toMenu() { set({ screen: 'title', paused: false, gameOver: false, settingsOpen: false }); },
  resumeFromMenu() { if (state.hasGame) set({ screen: 'game', paused: false }); },
  updateSettings(patch) { const settings = { ...state.settings, ...patch }; saveSettings(settings); set({ settings }); },
};

// Derived helpers
export const currentBeat = (s = state) => SEQUENCE[s.beatIndex];
export const currentEncounter = (s = state) => (s.combat ? ENCOUNTERS[s.combat.encounterId] : null);
export const currentEnemyDef = (s = state) => { const e = currentEncounter(s); return e ? ENEMIES[e.enemy] : null; };
