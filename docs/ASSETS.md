# Assets

All copied byte-identical from the prototype (verified with `cmp`); none altered or regenerated.
| File | Use |
|---|---|
| `backgrounds/firstscene.png` (1200x1019) | planet; drawn 1.6x at (0,-700) |
| `backgrounds/secondscene.png` (1147x757) | ring portal; 1.72x at (-24,-484) |
| `backgrounds/thirdscene.png` (861x927) | first corridor; 2.24x at (-4,-896) |
| `backgrounds/fourthscene.png` (1199x672) | long hall; 1.8x at (-120,0) |
| `backgrounds/molochhall.png` (736x415) | owner-supplied; letterbox bars cropped (original rows 23-437, lossless); 2.74x at (0,-296) - **low resolution, looks soft** |
| `ui/title.png` (1925x1080) | owner-supplied title art; shown cover-fit, left-aligned |
| `characters/joker.png`, `marisyl.png`; `enemies/moloch|slime-enemy|human-ratwolf|blackstar-reaper1|2.png` | sprites; placements in `src/data/characters/placements.js` (measured from screenshots by template matching) |
| `ui/grindofmapexample.png` | prototype's triangle map glyph - **unused** (map redrawn as a pathway) |

Framing numbers were fitted against the prototype frames (scores 0.95-0.99); dialogue sprites sit under the text box like the original.

## Audio (owner-supplied, copied byte-identical; renamed to line IDs)
- `audio/voice/<LINE_ID>.mp3|wav` - 91 recordings (84 first batch + the 7 Joker narration lines P01-P07 from `jokermissingvoice.zip`, all real MP3, levels -22..-24 dB like the rest). 6 supplied files (L32, L33, L34, L37, L43, L47) were float32 **WAV data inside `.mp3` files**; they are kept bit-exact but with the correct `.wav` extension (Chromium plays them; other browsers not tested). Matching to lines was done by comparing the file name text to the script text (83 exact matches + line 77, see STORY.md).
- `audio/music/azure-sanctum|taranis-tower|blood-moon.mp3` - 3 tracks, see CREDITS.md. Cues: menu/ending = Azure Sanctum, story + map = Taranis Tower, combat = Castle of the Blood Moon (my assumption; edit `src/data/audio/music.js`).
- Levels measured with ffmpeg: voice mean about -22 dB (peaks to -1 dB, consistent within about 1 dB between speakers except one louder Joker line at -15.7 dB), music mean about -10..-12 dB with 0 dB peaks. Music is therefore trimmed -14 dB and ducked to 50% under voice. The voice is fairly quiet and has no headroom to boost without clipping; normalising it would need your approval.

## Not supplied / not used
Falling figure in ring scene (#15-17); skull crater (#11, dropped by owner); sound effects (combat hits, UI clicks); voice for the 4 bare "..." lines (assumed intentionally silent); UI fonts (Poppins/Lato inferred from screenshots - verify). RPG assets (pixel enemies, its title collage, shaders) deliberately **not** used. Screenshot #120 is the RPG playground, not the prototype.
- Update 2026-12-16: L32, L33, L34 and L37 were replaced by new real MP3 recordings (`L32.mp3`, `L33.mp3`, `L34.mp3`, `L37.mp3`); only L43 and L47 are still float WAV.
