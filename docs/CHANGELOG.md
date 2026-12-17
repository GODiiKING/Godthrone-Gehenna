# Changelog
## 0.5.1 - Reaper voice update
- Blackstar Reaper 2 lines L32, L33, L34 and L37 replaced with new MP3 recordings (Axel Kane voice); the old float-WAV files were removed. Only L43 and L47 remain WAV.
## 0.5.0 - Sound pass
- Procedural effects and ambience (Gehenna palette: digital static, hollow inharmonic tones): interface, combat per enemy family, items, Moloch's two boss signatures, flee / victory / defeat, the travel path, the Campfire, six ambience regions. Documented in `docs/AUDIO.md`.
- `AudioManager`: gesture-gated Web Audio context, one-shot cues with cooldowns and a voice cap, cross-faded ambience that follows pause / voice ducking / volume settings.
- Combat events carry sound metadata (`cue`); no rule changed. 9 new unit tests (48 total) and two new browser scripts (`e2e/sfx.mjs`, `e2e/sfx-boss.mjs`).
## 0.4.0
- Joker narration voices (7) added; AUTO persists globally; "Items received" popup.
## 0.3.0
- Voice acting (84 lines) + 3 music tracks integrated: crossfade, ducking, AUTO waits for voice, pause/rewind aware; audio tests.
## 0.2.0
- Prototype screens, dialogue system, combat engine + UI, story sequence, map pathway, settings, audio hooks, tests, docs.
## 0.1.0
- Audit; Vite + React + Phaser 3 scaffold; asset import.
