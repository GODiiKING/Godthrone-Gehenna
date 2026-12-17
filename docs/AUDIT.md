# Godthrone: Gehenna — Phase 1 Project Audit

Source archives are preserved untouched in `/mnt/user-data/uploads/`. Working extractions live outside the new project.

## 1. Archive summary

| Archive | Contents | Role |
|---|---|---|
| `Godthrone_Gehenna-prototype.zip` (139 MB) | 120 numbered 1920×1080 screenshots + `sprites-gehenna/` (13 PNGs). **No source code.** | Visual / presentation source of truth |
| `Godthrone-Gehenna.zip` (287 KB) | `Story.pdf` (88 numbered lines), 5 speaker `.docx` scripts, `README.docx` | Canonical narrative |
| `GodthroneRPG.zip` (9 MB) | Kaplay + Vite JS game, nested at `GodthroneRPG/GodthroneRPG/`, with `.git` history | Gameplay mechanics reference |

Key consequence: the prototype is *screenshots only*. Its screens, flow and layout must be reconstructed by measuring images, not by reading code.

## 2. Prototype — reconstructed functionality (from screenshots 1–120)

| Screens | Content |
|---|---|
| 1–4 | Title: Godthrone art left, "GODTHRONE / Gehenna" right. Buttons fade in: START GAME → (START GAME / SETTINGS / QUIT GAME). #4 is the in-game pause menu (RESUME / SETTINGS / EXIT TO MENU) |
| 5–8 | Settings, 4 tabs. **Gameplay**: Language (English), Text Speed slider (50), Auto-Forward Time slider (1.0). **Video**: Fullscreen toggle. **Sound**: Master/Music/Dialogue/Effects/UI volume sliders (100/50/100/100/100) + "Play sound in background". **Control**: Vibration toggle |
| 9–20 | Intro cutscene: planet (firstscene) → skull crater* → ring portal (secondscene) with Joker + a figure falling in the ring → corridor (thirdscene) |
| 21, 27, 32, 37, 54, 67, 86–87, 112 | **Map screen**: white triangle map, player token moves between nodes, caption "Continue your journey"; a "Campfire" node appears from #86 |
| 22–26, 28–31, 33–36 | Dialogue in corridors (thirdscene, then fourthscene) |
| 24, 29, 50, 64, 103, 110 | **Combat screens**: enemy stat panel top-left (name, Health, Attack, Defense), Attack/Item/Flee menu below it, log box bottom, enemy art over the scene background |
| 68–85, 113–118 | Marisyl camp scenes |
| 88–111 | Moloch scene in a near-black hall |
| 119 | End screen: title art, PLAY AGAIN, SETTINGS |
| 120 | **Not prototype** — it is the RPG's pink-square playground |

Persistent dialogue HUD: bottom text box (full width, rounded outline, centred text, no speaker name shown), top-right REWIND / PAUSE / AUTO buttons.

Encounter sequence implied by screenshots: Slime (24), Human-Ratwolf (29), Blackstar Reaper 1 (50), Blackstar Reaper 2 (64), Moloch (103) and Moloch again (110, after mid-fight dialogue 104–109).
Prototype combat placeholder stats shown: Slime 10 HP / 1 ATK / 1 DEF.

## 3. RPG — reusable systems (verified in source, not README)

Reusable logic: `battleSystem.js` (state machine), `effects.js` (heal, harm, buff, debuff, illness, cure, analyze, attack), `gameStateManager.js` (inventory), `playerStatsManager.js`, enemy item-AI inside `enemy-turn`, flee rule, exp award.
Presentation (`ui/*`, shaders, enemy pixel sprites, title, playground) is **not** to be imported.

Rules as implemented:
- Damage = `attack − defense` (no minimum); if `defense ≥ attack` the hit is deflected (0).
- Harm item: `value − defense`, same deflect rule.
- Heal clamps to max HP. Buff adds to stat; debuff subtracts, floored at 0.
- Illness item: chance `rate`, sets `{type, recurringDamage}`; damage ticks at the start of the afflicted side's turn, never expires except by matching cure.
- Cure only works if item type matches current illness.
- Analyze reveals enemy health / attack / defense.
- Flee succeeds if enemy HP < max/3, otherwise 50%.
- Enemy AI: iterates its item list in order; uses first applicable of cure(if matching ill) / heal(if < 50% HP) / harm / illness / buff / debuff, else attacks. One item per turn.
- Victory adds enemy `exp`; buffs/debuffs reset after battle (attack/defense only).
- Base player: HP 10, ATK 5, DEF 2 (prototype shows ATK/DEF 1 on enemies — different scale).
- Starter inventory: Devil's Brownies (heal 2), One Above All (harm 3), Kief of the Void (poison 2, 80%), Thousand-Faced (cure poison), Abysmal Sight (analyze), Azazeal (−2 ATK enemy), Carnage Enigma (+2 ATK self).

## 4. RPG defects found (to fix during port)

1. **Duplicate item use**: the items-menu `onStateUpdate` runs every frame and stays in `items-action` during async effect text, so a second confirm press splices another item.
2. **Shared mutable state**: `current()` returns shallow copies, so the `illness` object and inventory array are shared with the singleton; player illness is never reset on victory or flee.
3. **No level-up**: `lvl` exists, `exp` accumulates, nothing ever uses either. (README claims levelling.)
4. **README features that do not exist in code**: mana, luck, quests, save system. ("mana" matches only "Manager".)
5. Illness ticks on dead targets (enemy killed by attack still takes poison tick before victory; player at 0 HP takes a tick before defeat).
6. Illness never expires; re-applying overwrites silently.
7. Enemy always uses a harm/illness/buff/debuff item whenever it has one (no randomness), so it burns its inventory first turn(s).
8. `vancuba.png` is loaded but **missing** from `public/enemies/` (Kaplay load error); `gantus.png` ships but is never loaded.
9. Defeat checked only on next `player-turn` entry; flee/escape does not restore exp/buffs consistently.
10. Debug mode is on by default; combat timing is hard-coded `k.wait(1)` calls.
11. Licence note in `readme.txt` forbids redistribution "as is or with very little modification" — our port is a substantial rewrite of logic only, but worth being aware of.

## 5. Story and dialogue inventory

`Story.pdf` = 88 lines: Joker 50, Marisyl 12, Moloch 12, Blackstar Reaper 1 = 9, Reaper 2 = 5 (matches README.docx). Per-speaker docx files keep original line numbers, so the merged script is `1..88`.

Findings from diffing the prototype screenshots (OCR) against the script:
- All 88 lines appear on screen in the same order.
- **7 prototype-only narration lines** (not in Story.pdf), shown as full-screen narration, presumably Joker's inner voice:
  "And even if there is absolutely no chance of bringing it all back..." · "There will always be someone who is willing to do the impossible." · "In a place without space." · "Without time." · "Without memories." · "Where am I? I can't see anything except this path." · "Just standing here won't do me any good, I guess..."
- **Variance at line 77**: Story.pdf "I just wanted to see how our crusade…"; prototype screenshot 105 "**Master** just wanted to see how our crusade…". The prototype version explains line 78 ("Who is 'Master'?").
- Minor punctuation differences (line 4 ends "static" without a period in the prototype).
- Non-dialogue strings: "Continue your journey", "Campfire".

Nothing has been rewritten. Both texts will be stored (see questions).

## 6. Asset inventory

| Asset | Size | Used for |
|---|---|---|
| firstscene.png | 1200×1019 | planet cutscene |
| secondscene.png | 1147×757 RGBA | ring portal |
| thirdscene.png | 861×927 | first corridor |
| fourthscene.png | 1199×672 | long hall (Reaper/Marisyl scenes) |
| joker.png | 1193×1318 | player / protagonist |
| slime-enemy.png | 749×947 | Slime |
| human-ratwolf.png | 1200×1886 | Human-Ratwolf |
| blackstar-reaper1.png | 1200×1697 | Reaper 1 |
| blackstar-reaper2.png | 735×1071 | Reaper 2 |
| marisyl.png | 736×1077 | Marisyl |
| moloch.png | 800×1133 | Moloch |
| grindofmapexample.png | 375×234 | map glyph (low-res, Triforce-like shape) |

**Referenced in screenshots but NOT supplied as files:** title-screen Godthrone art (#1–4, #119); skull-crater image (#11); the dark Moloch hall background (#88–111); the falling figure in the ring (#15–17, likely a small sprite); UI fonts. The RPG archive contains a title collage (`backgrounds/Godthrone-bg-png`, actually a JPEG) which is the *RPG's* look and is not used.

Audio: none supplied (to come later). Sound settings in the prototype already define Master/Music/Dialogue/Effects/UI channels, so the audio manager will be built with those channels.

## 7. Missing / incomplete systems

Everything in the prototype beyond screenshots (code, state, save), plus: level-up/stat progression rules, enemy stats for the five real enemies, a map data model, campfire function, Marisyl's gifted items ("the few things that survived"), defeat/game-over screen (none in prototype), player stat display in combat, rewind/auto/pause behaviour, language system.

## 8. Technical risks / questions

See the end of the chat reply and `PROGRESS.md`.
