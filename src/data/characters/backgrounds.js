// Backgrounds with the exact framing measured from the prototype screenshots (template-matched, scores 0.95-0.99):
// the image is drawn at `scale` with its top-left at (x, y) in the 1920x1080 frame.
export const BACKGROUNDS = {
  first: { path: 'assets/backgrounds/firstscene.png', scale: 1.6, x: 0, y: -700 },        // planet
  second: { path: 'assets/backgrounds/secondscene.png', scale: 1.72, x: -24, y: -484 },   // ring portal
  third: { path: 'assets/backgrounds/thirdscene.png', scale: 2.24, x: -4, y: -896 },      // first corridor
  fourth: { path: 'assets/backgrounds/fourthscene.png', scale: 1.8, x: -120, y: 0 },      // long hall
  molochhall: { path: 'assets/backgrounds/molochhall.png', scale: 2.74, x: 0, y: -296 },  // Moloch hall (owner-supplied; 736x415 source -> soft when upscaled)
};
