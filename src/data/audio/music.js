// Music tracks + which one plays where. Edit this file to re-assign music; no code changes needed.
// `gain` is a per-track trim: the supplied tracks measure about -10..-12 dB mean level vs about -22 dB for the voice
// recordings, so at 0.2 (-14 dB) the music sits under the dialogue. The Music slider scales on top of this.
// Titles are those of the supplied files (credits: docs/CREDITS.md).
export const TRACKS = {
  'azure-sanctum': { path: 'assets/audio/music/azure-sanctum.mp3', gain: 0.2, title: 'The Azure Sanctum' },
  'taranis-tower': { path: 'assets/audio/music/taranis-tower.mp3', gain: 0.2, title: 'The Taranis Tower' },
  'blood-moon': { path: 'assets/audio/music/blood-moon.mp3', gain: 0.2, title: 'Castle Of The Blood Moon' },
};
// ASSUMPTION (the owner did not assign tracks): menus/ending = dark orchestral, story + map = melancholic, combat = epic.
export const MUSIC_CUES = { menu: 'azure-sanctum', story: 'taranis-tower', combat: 'blood-moon' };
export const DUCK_LEVEL = 0.5;   // music is lowered to this fraction while a voice line plays
