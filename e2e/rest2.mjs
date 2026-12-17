import { launch, sleep, clickText, textbox } from './lib.mjs';
import { SEQUENCE } from '../src/data/story/sequence.js';
const { browser, page, errors } = await launch(1280, 720);
await page.goto('http://localhost:4173/?e2e', { waitUntil: 'networkidle0' });
await page.evaluate(() => localStorage.setItem('godthrone-gehenna:settings', JSON.stringify({ textSpeed: 100 }))); await page.reload({ waitUntil: 'networkidle0' }); await sleep(1000);
await clickText(page, 'START GAME'); await sleep(500);
await page.keyboard.press('Space'); await sleep(600); await page.keyboard.press('Space'); await sleep(600);
const stable = async () => { let a = await textbox(page); for (let i = 0; i < 20; i++) { await sleep(150); const b = await textbox(page); if (a === b) return b; a = b; } return a; };
const before = await stable();
await clickText(page, 'PAUSE'); await sleep(800); await clickText(page, 'SETTINGS'); await sleep(300); await clickText(page, 'BACK'); await sleep(300); await clickText(page, 'RESUME'); await sleep(400);
console.log('RESUME same line:', (await stable()) === before, JSON.stringify(before?.slice(0, 40)));
const i = SEQUENCE.findIndex((b) => b.line === 'L07'); await page.evaluate((i) => window.__game.actions.debugGoto(i, {}), i); await sleep(1200);
for (const [w, h, wait] of [[800, 600, 300], [800, 600, 1500], [1000, 500, 1500]]) {
  await page.setViewport({ width: w, height: h }); await sleep(wait);
  const m = await page.evaluate(() => { const f = document.querySelector('.stage__frame').getBoundingClientRect(); const t = document.querySelector('.textbox').getBoundingClientRect(); return { frame: [Math.round(f.left), Math.round(f.top), Math.round(f.right), Math.round(f.bottom)], textbox: [Math.round(t.left), Math.round(t.top), Math.round(t.right), Math.round(t.bottom)] }; });
  console.log(`${w}x${h} after ${wait}ms:`, JSON.stringify(m), 'textbox inside frame:', m.textbox[2] <= m.frame[2] + 1 && m.textbox[3] <= m.frame[3] + 1);
  if (wait === 1500 && w === 800) await page.screenshot({ path: './out/r_resize_800.png' });
}
console.log('ERRORS:', errors.length ? errors : 'none'); await browser.close();
