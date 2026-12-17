// The full game flow, reconstructed from prototype screenshots 9-118 and the supplied dialogue (lines 1-88).
// Beat types: say (dialogue line) | map (travel screen, token moves to node) | combat (encounter) | end.
// `scene` patches are folded in order, so any beat's scene can be derived (this makes REWIND trivial).
//   scene: { bg, show: [actor...], hide: [actor...] }
// `effects`: one-time state changes applied the first time the beat is reached.
// `after`: one-time effects applied when the player leaves the beat; item grants show a popup (see gameStore.advance).
// A beat may carry `sfx: <cue id>`: played once when the beat is shown (data/audio/sfx.js).
// Shown-in-screenshot references are in comments. UNKNOWN (documented in docs/STORY.md): campfire function,
// what Marisyl gives (line 60), moloch phase-break trigger.
const id = (n) => (typeof n === 'number' ? `L${String(n).padStart(2, '0')}` : n);
const say = (n, scene, effects, after) => ({ t: 'say', line: id(n), ...(scene && { scene }), ...(effects && { effects }), ...(after && { after }) });
const map = (node, extra) => ({ t: 'map', node, ...extra });
const fight = (encounter, scene) => ({ t: 'combat', encounter, ...(scene && { scene }) });
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const SEQUENCE = [
  // --- Intro cutscene (screens 9-20) ---
  say(1, { bg: 'first' }), say(2), say(3), // #11 (skull crater) dropped per owner; line 3 stays on the planet image
  { ...say(4, { bg: 'second' }), sfx: 'static_bleed' }, // "reality bleeding into static": the game's signature sound (data/audio/sfx.js)
  say('P01'),
  say('P02', { show: ['joker'] }), say('P03'), say('P04'), say('P05'),
  say('P06', { bg: 'third' }), say(5), say('P07'),
  map(1), // screen 21
  // --- Slime (22-27) ---
  say(6), say(7, { show: ['slime'] }),
  fight('slime'),
  say(8, { hide: ['slime'] }), say(9),
  map(2), // 27
  // --- Ratwolf (28-32) ---
  say(10, { show: ['ratwolf'] }),
  fight('ratwolf'),
  say(11, { hide: ['ratwolf'] }), say(12),
  map(3), // 32
  // --- Long hall (33-37) ---
  say(13, { bg: 'fourth' }), say(14), say(15), say(16),
  map(4), // 37
  // --- Blackstar Reaper 1 (38-54) ---
  say(17, { show: ['reaper1'] }), ...range(18, 28).map((n) => say(n)),
  fight('reaper1'),
  say(29, { hide: ['reaper1'] }), say(30), say(31),
  map(5), // 54
  // --- Blackstar Reaper 2 (55-67) ---
  say(32, { show: ['reaper2'] }), ...range(33, 40).map((n) => say(n)),
  fight('reaper2'),
  say(41, { hide: ['reaper2'] }), say(42),
  map(6), // 67
  // --- Marisyl's camp (68-87) ---
  say(43, { show: ['marisyl'] }), ...range(44, 59).map((n) => say(n)),
  say(60, null, null, [{ type: 'grantItems', items: ['devils-brownies', 'one-above-all', 'kief-of-the-void', 'thousand-faced', 'abysmal-sight', 'azazeal', 'carnage-enigma'] }]),
  map(7, { rest: true }), // 86 (Campfire node)
  map(8), // 87
  // --- Moloch (88-111) ---
  say(61, { bg: 'molochhall', hide: ['marisyl'], show: ['moloch'] }), ...range(62, 75).map((n) => say(n)),
  fight('moloch-1'), // 103
  ...range(76, 81).map((n) => say(n)), // 104-109
  fight('moloch-2'), // 110
  say(82, { hide: ['moloch'] }), // 111
  map(7, { rest: true }), // 112 (Campfire node)
  // --- Epilogue (113-118) ---
  say(83, { bg: 'fourth' }), say(84, { show: ['marisyl'] }), ...range(85, 88).map((n) => say(n)),
  { t: 'end' }, // 119 end screen
];
