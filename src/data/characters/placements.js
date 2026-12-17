// Sprite placements measured from the prototype screenshots by template-matching the supplied sprite
// files against the 1920x1080 frames (match scores 0.96-0.996). x/y = top-left of the full sprite in the
// 1920x1080 reference frame; scale multiplies the source PNG's pixel size. Sprites may extend under the
// dialogue box (as in the original).
export const FRAME = { width: 1920, height: 1080 };

export const ACTOR_TEXTURES = {
  joker: 'assets/characters/joker.png',
  marisyl: 'assets/characters/marisyl.png',
  moloch: 'assets/enemies/moloch.png',
  slime: 'assets/enemies/slime-enemy.png',
  ratwolf: 'assets/enemies/human-ratwolf.png',
  reaper1: 'assets/enemies/blackstar-reaper1.png',
  reaper2: 'assets/enemies/blackstar-reaper2.png',
};

const DIALOGUE = {
  joker: { x: 4, y: 444, scale: 0.4 },
  slime: { x: 1380, y: 420, scale: 0.58 },
  ratwolf: { x: 1424, y: 420, scale: 0.32 },
  reaper1: { x: 1412, y: 444, scale: 0.32 },
  reaper2: { x: 1384, y: 332, scale: 0.58 },
  marisyl: { x: 1380, y: 368, scale: 0.66 },
  moloch: { x: 1280, y: 292, scale: 0.64 },
};
// Joker is smaller in the ring-portal scene (screenshot 14-17).
const DIALOGUE_OVERRIDES = { 'joker@second': { x: 316, y: 492, scale: 0.28 } };

// Enemy art in combat screens (screenshots 24, 29, 50, 64, 103).
const COMBAT = {
  slime: { x: 724, y: 12, scale: 1.12 },
  ratwolf: { x: 652, y: -68, scale: 0.7 },
  reaper1: { x: 740, y: 4, scale: 0.62 },
  reaper2: { x: 768, y: -32, scale: 1.0 },
  moloch: { x: 620, y: -72, scale: 1.06 },
};

export const dialoguePlacement = (actor, bg) => DIALOGUE_OVERRIDES[`${actor}@${bg}`] ?? DIALOGUE[actor];
export const combatPlacement = (actor) => COMBAT[actor];
