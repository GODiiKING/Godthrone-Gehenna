# Browser tests (optional)
Headless-Chromium scripts used during development. Not part of the game build.

    npm run build && npx vite preview --port 4173 &      # from the project root
    cd e2e && npm i && mkdir -p out
    node smoke.mjs        # title -> first line, console errors
    node playthrough.mjs  # START GAME through the first fights, checks line order (takes minutes; real-time combat)
    node moloch.mjs       # jumps to Moloch (uses the ?e2e test hook), both phases, epilogue, ending
    node audio.mjs        # voice decode/playback, music crossfade, ducking, AUTO/pause/rewind with voice
    node features.mjs     # AUTO persistence across fights, item popup, narration voices
    node rest.mjs         # rewind/auto/pause/settings/resize/items/flee/defeat+retry
    node sfx.mjs          # sound: autoplay policy, UI sounds, ambience regions, items, flee, volumes measured at the speakers, no Web Audio
    node sfx-boss.mjs     # sound: Moloch phase 1/2, campfire, game over + retry, leaving a fight mid-replay

The sound scripts use real mouse input (a synthetic click is not a user gesture) and observe the cues the game asks for plus the Web Audio sources
that are alive. They verify WHEN things play, not how they sound.

`?e2e` in the URL exposes `window.__game` (store + actions incl. `debugGoto`). It is inert otherwise.
Scripts use a locally bundled Chromium (`@sparticuz/chromium`); any Chrome works if you change `lib.mjs`.
