# Story integration

Canonical source: `Story.pdf` + five per-speaker `.docx` (identical text; verified programmatically). 88 lines: Joker 50, Marisyl 12, Moloch 12, Reaper 1 = 9, Reaper 2 = 5. `src/data/story/lines.js` is generated from them; do not edit text without approval. Each line has `speaker`, `source`, and a reserved `voice` field.

## Owner decisions applied
- Line 77 = "Master just wanted to see..." (prototype wording). The PDF wording is kept in `storyPdfText`.
- Moloch is a two-phase boss.
- Prototype screenshot #11 (skull crater) is not needed: line 3 stays on the planet image.
- Map is a pathway (not the prototype's triangle).

## Prototype-only narration (not in Story.pdf, kept: ids P01-P07)
"And even if there is absolutely no chance of bringing it all back..." / "There will always be someone who is willing to do the impossible." / "In a place without space." / "Without time." / "Without memories." / "Where am I? I can't see anything except this path." / "Just standing here won't do me any good, I guess..." Now confirmed as **Joker** (the owner supplied their recordings in the Joker pack); flagged `narration: true` in `lines.js`.

## Flow (from screenshots)
Planet (1-3) -> ring (4, narration, Joker appears) -> corridor (P06, 5, P07) -> map -> 6, 7 -> **Slime** -> 8, 9 -> map -> 10 -> **Ratwolf** -> 11, 12 -> map -> long hall 13-16 -> map -> Reaper 1 (17-28) -> **fight** -> 29-31 -> map -> Reaper 2 (32-40) -> **fight** -> 41-42 -> map -> Marisyl (43-60, gift) -> map (Campfire) -> map -> Moloch hall 61-75 -> **Moloch 1** -> 76-81 -> **Moloch 2** -> 82 -> map (Campfire) -> 83-88 -> end screen.

## Open questions / not established by the material
- What Marisyl gives (line 60 says "the few things that survived") and what the Campfire does.
- Who narrates the 7 prototype-only lines; the falling figure in the ring (#15-17) is omitted (no sprite supplied).
- What triggers Moloch's phase break (modelled as phase 1 HP reaching 0).
- Prototype minor punctuation differences vs the script (e.g. line 4 ends "static" without a period on screen) - script text used.

## Voice (supplied)
91 of 95 lines are voiced. Silent: only the four bare "..." lines (L15, L21, L39, L69), assumed intentional.

**Open conflict - line 77 (Moloch):** the recording is named after the Story.pdf wording ("**I** just wanted to see how our crusade...") but the displayed text is "**Master** just wanted..." (your decision). I attached the recording anyway so the line is not silent; players will hear "I" while reading "Master". I could not confirm what the audio actually says (no speech recognition here, only the file name). Fix by re-recording that line or reverting the text to the PDF wording (and Joker's "Who is 'Master'?" would then lose its setup).

## Items received (line 60)
The gift is granted when the player **leaves** line 60 (after "Take it." has been read/heard). A modal "Items received" popup lists each item with a one-line rules description (generated from item data) and must be acknowledged with OK / Space / Enter; the story does not advance behind it and AUTO never dismisses it. Defined in `sequence.js` as an `after` effect, so any future grant gets the same popup for free.
