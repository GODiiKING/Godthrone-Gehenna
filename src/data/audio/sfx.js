// Sound-effect data. Edit this file to retune or re-assign sounds; the synthesis lives in game/audio/recipes.js.
// Design notes: docs/AUDIO.md. No logic here.
//
// A cue: { recipe, channel: 'effects' | 'ui', gain, cooldown (ms), vary (0..1 pitch/volume variation) }
//   recipe   : name in game/audio/recipes.js (RECIPES)
//   gain     : trim before the Master x channel volume. Calibrated by measurement against the voice (about -19 LUFS)
//              and the combat music (about -29 LUFS at default volume); see docs/AUDIO.md
//   cooldown : minimum ms between two starts of this cue (stops spam / duplicate triggers)
// Cues can be played with `params` (e.g. { enemy: 'reaper1' }), which the recipe uses to pick its variant.
export const SFX = {
  // ---- interface (channel 'ui'): dark, quiet, low triangle "embers" with a speck of static ----
  ui_hover:         { recipe: 'uiHover',   channel: 'ui', gain: 0.5,  cooldown: 70,  vary: 0.4 },
  ui_confirm:       { recipe: 'uiConfirm', channel: 'ui', gain: 0.45, cooldown: 60,  vary: 0.2 },
  ui_start:         { recipe: 'uiStart',   channel: 'ui', gain: 0.35, cooldown: 500 },
  ui_back:          { recipe: 'uiBack',    channel: 'ui', gain: 0.45, cooldown: 60 },
  ui_open:          { recipe: 'uiOpen',    channel: 'ui', gain: 0.45, cooldown: 100 },
  ui_close:         { recipe: 'uiClose',   channel: 'ui', gain: 0.45, cooldown: 100 },
  ui_tab:           { recipe: 'uiTab',     channel: 'ui', gain: 0.4,  cooldown: 60,  vary: 0.3 },
  ui_toggle_on:     { recipe: 'uiToggleOn',  channel: 'ui', gain: 0.45, cooldown: 80 },
  ui_toggle_off:    { recipe: 'uiToggleOff', channel: 'ui', gain: 0.45, cooldown: 80 },
  ui_rewind:        { recipe: 'uiRewind',  channel: 'ui', gain: 0.45, cooldown: 120 },
  ui_slider:        { recipe: 'uiConfirm', channel: 'ui', gain: 0.4,  cooldown: 120 },
  relic_receive:    { recipe: 'relicReceive', channel: 'ui', gain: 0.45, cooldown: 800 },
  ending:           { recipe: 'ending',    channel: 'ui', gain: 0.4,  cooldown: 3000 },

  // ---- combat (turn based: one cue per replayed event) ----
  player_attack:    { recipe: 'swing',     channel: 'effects', gain: 1,    cooldown: 150, vary: 0.3 },
  enemy_attack:     { recipe: 'swing',     channel: 'effects', gain: 1,    cooldown: 150, vary: 0.3 },
  hit_enemy:        { recipe: 'strike',    channel: 'effects', gain: 0.55, cooldown: 120, vary: 0.3 },
  hit_player:       { recipe: 'hurt',      channel: 'effects', gain: 0.4,  cooldown: 150, vary: 0.3 },
  deflect:          { recipe: 'deflect',   channel: 'effects', gain: 0.6,  cooldown: 150, vary: 0.3 },
  enemy_appears:    { recipe: 'appears',   channel: 'effects', gain: 0.55, cooldown: 800 },
  enemy_fall:       { recipe: 'fall',      channel: 'effects', gain: 0.6,  cooldown: 800 },
  item_use:         { recipe: 'itemUse',   channel: 'effects', gain: 1.3,  cooldown: 150, vary: 0.3 },
  item_heal:        { recipe: 'itemHeal',  channel: 'effects', gain: 0.4,  cooldown: 300 },
  item_harm:        { recipe: 'itemHarm',  channel: 'effects', gain: 0.5,  cooldown: 300 },
  item_illness:     { recipe: 'itemIllness', channel: 'effects', gain: 1,  cooldown: 300 },
  item_cure:        { recipe: 'itemCure',  channel: 'effects', gain: 0.7,  cooldown: 300 },
  item_analyze:     { recipe: 'itemAnalyze', channel: 'effects', gain: 0.8, cooldown: 300 },
  item_buff:        { recipe: 'itemBuff',  channel: 'effects', gain: 0.5,  cooldown: 300 },
  item_debuff:      { recipe: 'itemDebuff', channel: 'effects', gain: 0.65, cooldown: 300 },
  item_fail:        { recipe: 'itemFail',  channel: 'effects', gain: 1,    cooldown: 200 },
  illness_tick:     { recipe: 'illnessTick', channel: 'effects', gain: 0.7, cooldown: 300 },
  flee_try:         { recipe: 'fleeTry',   channel: 'effects', gain: 1.3,  cooldown: 400 },
  flee_ok:          { recipe: 'fleeOk',    channel: 'effects', gain: 1.2,  cooldown: 800 },
  flee_fail:        { recipe: 'fleeFail',  channel: 'effects', gain: 0.6,  cooldown: 400 },
  flee_denied:      { recipe: 'fleeDenied', channel: 'effects', gain: 0.5, cooldown: 400 },
  player_down:      { recipe: 'playerDown', channel: 'effects', gain: 0.45, cooldown: 800 },
  victory:          { recipe: 'victory',   channel: 'effects', gain: 0.45, cooldown: 1500 },
  level_up:         { recipe: 'levelUp',   channel: 'effects', gain: 0.5,  cooldown: 600 },
  defeat:           { recipe: 'defeat',    channel: 'effects', gain: 0.45, cooldown: 3000 },

  // ---- story / world ----
  static_bleed:     { recipe: 'staticBleed', channel: 'effects', gain: 0.3, cooldown: 3000 },   // line 4: "reality bleeding into static" (plays under a voice line)
  map_walk:         { recipe: 'mapWalk',   channel: 'effects', gain: 1.3,  cooldown: 300, vary: 0.5 },
  campfire_rest:    { recipe: 'campfireRest', channel: 'effects', gain: 0.35, cooldown: 3000 },
  tower_groan:      { recipe: 'towerGroan', channel: 'effects', gain: 0.3, cooldown: 20000, vary: 0.3 },
  static_flutter:   { recipe: 'staticFlutter', channel: 'effects', gain: 1.2, cooldown: 20000, vary: 0.3 },
};

// How each enemy sounds. `family` picks the timbre, `phase` separates Moloch's two boss fights,
// `gain` (optional) trims every cue played for that enemy.
export const ENEMY_SFX = {
  slime:   { family: 'slime' },
  ratwolf: { family: 'ratwolf' },
  reaper1: { family: 'reaper' },
  reaper2: { family: 'reaper' },
  moloch1: { family: 'moloch', phase: 1, gain: 0.8 },
  moloch2: { family: 'moloch', phase: 2, gain: 0.8 },
};

// Ambience per region (continuous bed, cross-faded). `bed` = name in recipes.js (BEDS); `level` trims it; `events` are the
// rare background one-shots allowed in that region (`every`: [min, max] seconds between them).
export const REGIONS = {
  void:     { bed: 'void',     level: 1,   events: null },
  portal:   { bed: 'portal',   level: 1,   events: { cue: 'static_flutter', every: [35, 70] } },
  corridor: { bed: 'corridor', level: 1,   events: { cue: 'tower_groan', every: [35, 70] } },
  hall:     { bed: 'hall',     level: 1,   events: { cue: 'tower_groan', every: [35, 70] } },
  ritual:   { bed: 'ritual',   level: 1,   events: null },
  path:     { bed: 'path',     level: 1.6, events: { cue: 'static_flutter', every: [35, 70] } },
};
// Which region a background belongs to (the travel map is `path`; see App.jsx). Menus, ending and game over have none.
export const REGION_OF_BG = { first: 'void', second: 'portal', third: 'corridor', fourth: 'hall', molochhall: 'ritual' };

export const AMBIENCE_DUCK_UNDER_VOICE = 0.6;   // ambience level while a voice line plays (music uses DUCK_LEVEL)
export const AMBIENCE_FADE = 1.5;               // seconds
export const MAX_CONCURRENT = 10;               // hard cap on one-shots sounding at once
