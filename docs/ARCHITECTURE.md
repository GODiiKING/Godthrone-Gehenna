# Architecture

**Stack:** React 19 + Vite 8 + Phaser 3.90 (JavaScript ES modules). Extra dependencies: `@fontsource/poppins`, `@fontsource/lato` (self-hosted fonts; the screenshots use these faces, and bundling avoids a CDN). Nothing else.

## Division of labour
| Layer | Owns | Never does |
|---|---|---|
| `src/systems/*` (pure JS) | combat rules, status effects, inventory, progression, story-runner helpers | import React or Phaser, touch the DOM, use timers |
| `src/data/*` | enemies, items, encounters, dialogue lines, story sequence, map path, sprite/background placements | contain logic |
| `src/state/*` | one external store (`gameStore.js`) + settings persistence | render anything |
| `src/components/*` (React) | all HUD/menus: title, settings, dialogue box, combat panels, game over | decide rules; hold game objects |
| `src/game/*` (Phaser) | backgrounds, character/enemy sprites, fades, hit-shake, the travel map | decide rules; read React state |

## React <-> Phaser
`src/game/EventBus.js` is the only channel.
- React -> Phaser: `sendStage({view, bg, actors, enemy, node})` (what to draw) and `sendFx('enemy-shake'|'enemy-fall'|'flash')`.
- Phaser -> React: `scene-ready`, `map-arrived`.
`App.jsx` derives the stage state from the store (`stageFor`), so Phaser always mirrors game state and never owns it. The UI is authored in the 1920x1080 reference frame and uniformly scaled (`useStageScale`); Phaser uses `Scale.FIT` in the same 16:9 frame (letterboxed, never stretched).

## Combat engine (`systems/combat/battle.js`)
`createBattle({player, enemy, inventory, rng, fleeable})` -> `start()`, `act({type:'attack'|'item'|'flee', index})`. `act()` resolves the player action, the whole enemy turn and the next turn's illness tick **synchronously** and returns ordered `events` (each with a stats snapshot). The UI replays them with input locked. State: `idle -> player-turn -> resolving -> player-turn | ended`; `act()` outside `player-turn` is rejected, so overlapping/duplicate actions and double item consumption are impossible. RNG is injectable (seeded in tests).

## Story flow
`data/story/sequence.js` is an ordered list of beats: `say | map | combat | end`. `scene` patches (bg, show, hide) are folded by `sceneAt(index)`, so any beat's scene is derivable (this makes Rewind trivial). `effects` (grant items) and `rest` (campfire) run once per beat via `furthest`. To add content: add lines to `lines.js`, enemies to `enemies.js`, an encounter to `encounters.js`, and beats to `sequence.js`.

## Audio (`game/managers/AudioManager.js`, data in `data/audio/music.js`)
- Five channels as in the prototype's Sound settings (master, music, dialogue, effects, UI), live-updated from Settings.
- **Voice:** each line has a `voice` path in `lines.js`. `DialogueScreen` plays it when the line appears, stops it when you advance, replays on Rewind, holds it while paused, and preloads the next 3 lines. AUTO waits until the voice has finished, then adds the Auto-Forward time.
- **Music:** `App.jsx` picks a cue (menu / story / combat) from game state; changing track crossfades over 1.5 s. Music is ducked to 50% while a voice line plays.
- Browsers block audio before the first click; the manager retries on the first pointer/key event.
- **Effects, UI and ambience (procedural, Web Audio):** `audio.sfx(id, params)` plays a cue from `data/audio/sfx.js` (synthesis in `game/audio/recipes.js`); `audio.setAmbience(region)` cross-fades the looping bed. The context is created only after the first click / key press. Effects and ambience follow Master x Effects, UI sounds Master x UI; the ambience ducks to 60% under a voice line and is silent while paused. See `docs/AUDIO.md` for the design and the full cue list.
- **Combat sound:** the combat engine tags events with a `cue` (metadata only); `systems/audio/combatCues.js` maps each replayed event to cues and `CombatScreen` plays them in step with the visuals. One event = at most one cue.
- **State sounds:** `App.jsx` plays the pause / settings / pop-up / game-over / ending sounds from state changes (so Esc and the buttons cannot double-trigger); every `Button` plays hover + click (`sfx` prop, `false` = none).
- File-based sounds are still supported: `audio.play('effects'|'ui', url)`.

## Decisions
- Fixed-size HUD in a scaled 1920x1080 layer rather than responsive CSS: preserves the prototype's composition exactly.
- Combat panels live in React (text/buttons); only art and effects are Phaser.
- No save system (the prototype shows none; Pause has Resume/Settings/Exit only).
