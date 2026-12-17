import { launch, sleep, clickText, textbox } from './lib.mjs';
import { SEQUENCE } from '../src/data/story/sequence.js';
import { makeItem } from '../src/data/items/items.js';
const { browser, page, errors } = await launch(1280, 720);
await page.goto('http://localhost:4173/?e2e', { waitUntil: 'networkidle0' });
await page.evaluate(() => localStorage.setItem('godthrone-gehenna:settings', JSON.stringify({ textSpeed: 100 }))); await page.reload({ waitUntil: 'networkidle0' }); await sleep(1000);
const idx = SEQUENCE.findIndex((b) => b.t === 'combat' && b.encounter === 'moloch-1');
const inv = ['devils-brownies', 'one-above-all', 'kief-of-the-void', 'thousand-faced', 'abysmal-sight', 'azazeal', 'carnage-enigma'].map(makeItem);
const player = { name: 'Joker', stats: { health: 16, maxHealth: 16, attack: 7, defense: 3, level: 3, exp: 5 } };
await page.evaluate((i, p, inv) => window.__game.actions.debugGoto(i, { player: p, inventory: inv }), idx, player, inv);
await sleep(1200); await page.screenshot({ path: './out/m_combat1.png' });
const readLog = () => page.evaluate(() => [...document.querySelectorAll('.panel--log p')].map((p) => p.textContent));
const chips = () => page.evaluate(() => [...document.querySelectorAll('.panel--stats .chip')].map((c) => c.textContent).join(' | '));
async function fight(label) {
  const t0 = Date.now(); let turns = 0; let buffed = false; let skip = false;
  while (Date.now() - t0 < 100000) {
    if (!(await page.$('.combat'))) return label + ': fight over after ' + turns + ' turns';
    if (await page.$('.gameover')) return label + ': GAME OVER';
    const ready = await page.evaluate(() => { const b = document.querySelectorAll('.btn--action')[1]; return b && !b.disabled; });
    if (!ready) { await sleep(150); continue; }
    const hp = await page.evaluate(() => { const m = [...document.querySelectorAll('.panel--stats .chip')].map((c) => c.textContent).find((t, i) => i >= 3 && t.startsWith('Health'))?.match(/(\d+)\/(\d+)/); return m ? +m[1] : 99; });
    try {
    if (await page.$('.items')) {
      const r = await page.evaluate((hp, buffed) => { const it = [...document.querySelectorAll('.btn--item')]; const by = (n) => it.find((b) => b.textContent === n); const pick = (hp <= 4 && by("Devil's Brownies")) || (!buffed && by('Carnage Enigma')); if (pick) { pick.click(); return pick.textContent; } by('Back').click(); return null; }, hp, buffed);
      if (r === 'Carnage Enigma') buffed = true; if (r) turns++; else { skip = true; await sleep(250); }
    } else if (!skip && (hp <= 4 || !buffed)) { await clickText(page, 'Item'); await sleep(150); }
    else { await clickText(page, 'Attack'); turns++; skip = false; await sleep(200); }
    } catch (e) { await sleep(300); }
  }
  return label + ': TIMEOUT';
}
console.log(await fight('moloch-1'));
// after phase 1: dialogue 76-81 then phase 2
const lines = [];
for (let i = 0; i < 80 && !(await page.$('.combat')); i++) { const a = await textbox(page); await sleep(200); const b = await textbox(page); if (a === b && a) { if (!lines.length || lines.at(-1) !== a) lines.push(a); await page.keyboard.press('Space'); await sleep(350); } }
console.log('between phases:', lines.length, 'lines; first:', JSON.stringify(lines[0]?.slice(0, 40)), ' last:', JSON.stringify(lines.at(-1)?.slice(0, 40)));
await page.screenshot({ path: './out/m_combat2.png' });
console.log('phase-2 player chips:', await chips());
console.log(await fight('moloch-2'));
// epilogue
const epi = [];
for (let i = 0; i < 120; i++) {
  if (await page.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'PLAY AGAIN'))) break;
  const a = await textbox(page); await sleep(200); const b = await textbox(page);
  if (a === b && a) { if (epi.at(-1) !== a) epi.push(a); if (a.startsWith('It seems I have no other')) await page.screenshot({ path: './out/m_epilogue.png' }); await page.keyboard.press('Space'); await sleep(900); }
}
console.log('post-fight lines:', epi.length, 'first:', JSON.stringify(epi[0]?.slice(0, 50)), 'last:', JSON.stringify(epi.at(-1)?.slice(0, 50)));
await sleep(1500); await page.screenshot({ path: './out/m_end.png' });
console.log('ending screen:', await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent)));
console.log('ERRORS:', errors.length ? errors : 'none');
await browser.close();
