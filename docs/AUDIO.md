# Audio design - Godthrone: Gehenna

Code: `src/data/audio/sfx.js` (cue / enemy / region data), `src/game/audio/recipes.js` (procedural synthesis),
`src/systems/audio/combatCues.js` (combat event -> cue, pure), `src/game/managers/AudioManager.js` (the one audio manager;
effects were added to it, not beside it). Voice and music are unchanged.

## Identity (taken from the story, not from a template)
The story is about reality **"bleeding into static"**, a repeating time loop in a shifting tower, forgotten memories and entropy
turning everything into **"a uniform static mass"**; the enemies are digesting slimes, a ratwolf, blood-starved Blackstar Reapers and
the lich Moloch, who "consumed all of your reality". So Gehenna sounds like **erosion**:
- every signature sound carries **digital static** (noise with sample-and-hold stepping and dropouts) instead of generic sparkle or reverb tails;
- tonal material is **hollow, low and inharmonic** (stretched partials, flat-second beating), centred on D / Eb / A (Phrygian). No major chimes, no bright arpeggios;
- impacts differ by enemy family; **Moloch** alone gets the occult / ritual layer (beating drones, ringing partials, a second boss signature for phase 2);
- the interface is dark and quiet: soft low triangle "embers" with a speck of static. No clicks, no beeps.

Relation to other games: the sound identity was derived from this game's own content. No sound, recipe or ambience from another project was copied
or available to this project. The only things shared by convention are the plain interface roles (confirm / back / open / close), which are
synthesized here with this game's own timbre.

## Levels (measured offline with the real recipes; before the player's volume sliders)
Voice is about -19 LUFS at 100%; music about -30 LUFS at the defaults (lower while a voice line plays).
- Ambience beds: -41 to -46 LUFS (they duck to 60% under voice and are silent while paused).
- Ordinary combat cues peak around -9 to -13 dBFS, interface cues around -17 to -19 dBFS, Moloch's boss intro (the loudest cue) -4 dBFS.
  The line-4 static cue is about -31 LUFS because it plays under a voice line.
- Every bus ends in a compressor, so stacked cues cannot clip.
Effects, story cues and ambience follow Master x Effects; interface sounds Master x UI. Dialogue volume is untouched.

## Cue inventory
| ID | Trigger (confirmed in the active code) | Method | Priority | Rules |
|---|---|---|---|---|
| ui_hover | mouse enters any enabled button | procedural | optional | very quiet, 70 ms cooldown, mouse only |
| ui_confirm | most buttons (Attack, Item, Flee, items, OK ...), Enter on the item pop-up | procedural | essential | 60 ms cooldown |
| ui_start | START GAME / PLAY AGAIN | procedural | useful | one-shot |
| ui_back | EXIT TO MENU (pause and Game Over), the item list's "Back" | procedural | essential | |
| ui_open / ui_close | pause opens / closes, settings opens / closes (driven by the state change, so Esc and the buttons both work, never twice) | procedural | essential | not fired at mount; not on EXIT TO MENU |
| ui_tab | Settings tabs | procedural | useful | |
| ui_toggle_on / off | AUTO, Settings toggles | procedural | useful | chosen from the state before the click |
| ui_rewind | REWIND | procedural | useful | |
| ui_slider | release of the MASTER / UI sliders; the EFFECTS slider previews `hit_enemy` | procedural | useful | on release only |
| relic_receive | the "Items received" pop-up (line 60) | procedural | useful | once per pop-up |
| player_attack | combat event "Joker attacks!" | procedural | essential | per action |
| enemy_attack | "<enemy> attacked!" (timbre per enemy family) | procedural | essential | |
| hit_enemy | damage event aimed at the enemy (timbre per family) | procedural | essential | |
| hit_player | damage event aimed at Joker (the attacker flavours it) | procedural | essential | |
| deflect | "defense is too strong! Attack deflected!" | procedural | essential | dull clank, no sparkle |
| enemy_appears | "<enemy> appears!"; Moloch phase 1 and phase 2 each have their own boss intro | procedural | essential | |
| enemy_fall | the enemy is defeated; Moloch phase 1 = static tear (phase break), phase 2 = collapse into static | procedural | essential | |
| item_use | "<name> used <item>!" | procedural | useful | |
| item_heal / item_harm / item_illness / item_cure / item_analyze / item_buff / item_debuff / item_fail | result of each item effect (one sound per effect; the spear and One Above All differ) | procedural | essential | one cue per event (Abysmal Sight's four lines play one) |
| illness_tick | "<name> is hurt by poison." | procedural | useful | per tick, no loop (the state is turn based) |
| flee_try / flee_ok / flee_fail / flee_denied | the four flee messages (denied = Moloch) | procedural | useful | |
| player_down | "Joker fainted!" | procedural | essential | |
| victory | "Joker won!" | procedural | useful | restrained, not a fanfare |
| level_up | "Joker reached level N!" | procedural | useful | one per level |
| defeat | Game Over screen appears | procedural | useful | once per defeat |
| static_bleed | story line 4 ("reality bleeding into static"), data-driven (`sfx` on the beat) | procedural | useful | signature cue; plays under the voice line |
| map_walk | the token starts each segment of the travel path | procedural stand-in for footsteps | useful | 2 soft steps per segment |
| campfire_rest | arriving at the Campfire node (the beat that restores HP) | procedural | useful | once per arrival, also after the 4.5 s safety timeout |
| ending | ending screen | procedural | optional | |
| tower_groan, static_flutter | rare background events (35-70 s) | procedural | optional | never over a voice line, a pause or a fight; 20 s cooldown |

## Ambience (one bed at a time, cross-faded 1.5 s)
`void` planet (first scene) / `portal` ring (second) / `corridor` (third) / `hall` long hall, also the Reapers, Marisyl's camp and the epilogue (fourth) /
`ritual` Moloch's hall / `path` the travel map. Fights keep their scene's bed. Menus, ending and game over: none. Pause: silent. Voice line: 60 %.

## Intentionally omitted
Door / chest / shrine / pickup sounds (none exist), movement of dialogue sprites, per-character text blips (the game is voice acted), a status loop for
illness (turn based: it is communicated by `illness_tick` per turn), critical / miss cues (those outcomes do not exist: only "deflected").

## Verification status
- **Measured / automated:** loudness and peak of every cue and bed (rendered offline), 9 unit tests on the data and the event-to-cue mapping, and two
  browser scripts that drive the real game (`e2e/sfx.mjs`, `e2e/sfx-boss.mjs`): autoplay policy, one sound per intended event, ambience start / switch /
  stop with no stacked loops, pause / voice ducking, volume settings measured at the speakers, no cues after leaving a fight, game over and retry,
  the game running without Web Audio.
- **Not verified:** how any of it sounds. Nobody has listened to the result yet.

## Recorded textures that would improve the result
The game plays without them; each is a code-made stand-in today.
- Footsteps on the travel path (soft stone / dust steps, 4 variations, 0.2-0.4 s) instead of `map_walk`.
- A real slime squelch / dissolve, a ratwolf snarl and claw swipe, and the Reapers' dry hunger rasp (creature vocals do not synthesize convincingly).
- Moloch's presence: a layered low ritual swell with a ringing metal texture (2-4 s) for each phase intro.
- Campfire: a short real fire-crackle loop for `campfire_rest`.
- Wind / tower air loops for `corridor`, `hall` and `path` (20-40 s, seamless).
