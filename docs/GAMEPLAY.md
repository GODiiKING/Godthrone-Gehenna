# Gameplay rules

## Ported from GodthroneRPG (verified in source, not README)
- Attack: `damage = attack - defense`; if `defense >= attack` the hit is deflected (0).
- Harm item: `value - defense`, same deflect rule. Heal: clamps to max HP. Buff: `+value` to a stat (self). Debuff: `-value`, floored at 0 (enemy).
- Illness item: applies if `rng() < rate`; deals `value` at the start of the afflicted side's turn until cured. Cure only works if it matches the illness type. Analyze reveals health/attack/defense.
- Flee: succeeds if enemy HP < 1/3 max, else 50%. A failed attempt costs the turn.
- Enemy AI: walks its items in order: cure (if matching illness) -> heal (only below 50% HP) -> harm/illness/buff/debuff (always) -> else attack. One item per turn.
- Buffs/debuffs last for the battle only.
- Starting player: HP 10, ATK 5, DEF 2. Item set and numbers from the RPG.

## Bugs found in the RPG and fixed
Double confirm used an item twice; shared mutable state (illness/inventory) leaked between fights; illness ticked on dead targets; illness persisted after battle (now cleared); `lvl`/`exp` never used.

## New (not in the RPG or prototype) - tunable in `src/data` and `systems/progression/levels.js`
- Level-up: `expToNext = 10 x level`; each level +3 max HP (and +3 HP now), +1 attack, +1 defense on even levels.
- Campfire map node (visits at lines 60->61 and 82->83) restores full HP. **Assumption** - the prototype only shows the label.
- Marisyl (line 60) grants the RPG's 7 starter items. **Assumption.**
- Enemy stats (prototype only shows Slime 10/1/1, which cannot damage DEF 2). Current placeholders: Slime 8/3/1, Ratwolf 10/4/1, Reaper x2 12/4/2 (Reaper 1 has a heal vial), Moloch phase 1 14/5/3, phase 2 16/5/3 + spear. `battle.test.js` simulates the whole story (200 seeds) with a simple bot; keep it passing when tuning.
- Moloch cannot be fled from (flee costs no turn). Phase 1 -> lines 76-81 -> phase 2; Joker's HP carries over, buffs reset.
- Game over: black screen, RETRY (restarts the fight from its start state) / EXIT TO MENU.

## Flee outcome
Fleeing ends the fight with no exp and the story continues as if it were over (the RPG had no story to branch). Change in `gameStore.finishCombat` if you want a different consequence.

## AUTO mode
AUTO is global game state (`gameStore.auto`): once on it stays on through fights, map screens, pause, exit-to-menu and new games until the player turns it off. It only advances story lines/map captions (fights still need the player) and waits for the voice line + the Auto-Forward time. It is not saved between page reloads.
