# Progress

## Phase 1 - Audit: DONE (docs/AUDIT.md)
## Phase 2 - Architecture: DONE (docs/ARCHITECTURE.md)
## Phase 3 - Prototype reconstruction: DONE (visual parity checked by eye for title, dialogue, combat, map; see Remaining)
Title/pause/ending menus, 4-tab settings (persisted), dialogue box with REWIND/PAUSE/AUTO + typewriter, scene fades, travel map (pathway), sprite/background framing measured from the screenshots.
## Phase 4 - Combat: DONE (docs/GAMEPLAY.md)
Pure engine + React panels + Phaser effects. 30 unit tests incl. all item effects, double-action guard, flee, victory/defeat, exp/level-up, enemy AI, determinism, story balance simulation.
## Phase 5 - Story integration: DONE
All 88 lines + 7 prototype narration lines in screenshot order; 6 encounters; Moloch two-phase.
## Phase 6 - Testing: MOSTLY DONE

Tested in headless Chromium (no console errors in any run):
- Title -> START GAME -> first 75 lines in exact script order, 8 map screens, 4 fights.
- Moloch phase 1 -> lines 76-81 -> phase 2 (HP carried, buffs reset) -> 8 epilogue lines -> ending screen (via ?e2e jump).
- Space/click advance, REWIND (+disabled on first line), AUTO, PAUSE/RESUME/EXIT, Esc, Settings tabs + slider persistence, resize (800x600, 1000x500, 1920x1080, 600x900), item UI, flee, defeat -> RETRY -> EXIT TO MENU.
- Bug found and fixed: HUD buttons showed through Settings opened from Pause.

## Audio integration: DONE (voice + music)
Tested in headless Chromium: all 84 voice files load (incl. 6 WAV), story music starts and voice L01 plays after START GAME, music ducks under voice, menu->story->combat->menu crossfades, AUTO waits for the voice, Pause/Resume holds/continues the voice, Rewind replays the previous voice, volume sliders apply, silent lines leave no stuck ducking. Unit tests (35 total) check every voice/music path exists and exactly which lines are silent.

## Round 3 fixes (this update)
1. Missing Joker audio: 7 narration recordings imported (91/95 lines voiced; only the 4 bare "..." lines are silent). Tested: all 91 files load; P01/P03/P07 play.
2. AUTO now persists across combat, pause, exit-to-menu and new game (global state). Tested in browser: stays on after a fight and keeps advancing with no input.
3. Item gift popup ("Items received", with descriptions) when leaving line 60; blocks story progress, not dismissed by AUTO, no double grant on rewind. Tested in browser and with unit tests (39 total).

## Sound pass (latest)
All sound effects and ambience are procedural and documented in `docs/AUDIO.md`. Verified with unit tests, offline loudness measurement and browser scripts (`e2e/sfx*.mjs`); **not yet listened to** by a person.
- To check by ear: Moloch's two intros, the line-4 static cue under the voice, the ambience beds against each music track, the hit sounds per enemy, and the quiet interface sounds.
- Recordings that would improve it are listed at the end of `docs/AUDIO.md`.

## Remaining / known issues
- `e2e/rest.mjs` and `e2e/playthrough.mjs` fail with "detached Frame" (they fail the same way on the version before the sound pass).
- **Line 77: voice says "I just wanted", text says "Master just wanted"** (see STORY.md).
- Music licence/credits unverified; performer credits missing (docs/CREDITS.md).
- Voice is quiet (mean about -22 dB) and not normalised; Safari/Firefox playback of the 6 float-WAV files untested.
- Music-to-scene assignment is my assumption.
- Not compared pixel-for-pixel against the prototype (fonts, exact spacing of settings rows, button sizes are estimates from screenshots).
- Title button "fade/expand" animation is approximated (screens 1-3 show stages only).
- QUIT GAME calls window.close(), which browsers ignore for normal tabs.
- Never tested: real GPU/WebGL (headless used software rendering), touch devices, Safari/Firefox, fullscreen toggle, vibration.
- Placeholder balance (see GAMEPLAY.md); item names are the RPG's; Moloch hall image is low-res.
- No save system (none in prototype).
- Bundle is ~1.4 MB JS (Phaser); fine for now, could be code-split.
