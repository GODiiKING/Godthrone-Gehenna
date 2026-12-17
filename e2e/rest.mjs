import { launch, sleep, clickText, textbox } from './lib.mjs';
import { SEQUENCE } from '../src/data/story/sequence.js';
import { makeItem } from '../src/data/items/items.js';
const { browser, page, errors } = await launch(1280, 720);
const res = []; const check = (name, ok, extra = '') => { res.push(`${ok ? 'PASS' : 'FAIL'}  ${name} ${extra}`); };
await page.goto('http://localhost:4173/?e2e', { waitUntil: 'networkidle0' });
await page.evaluate(() => localStorage.setItem('godthrone-gehenna:settings', JSON.stringify({ textSpeed: 100 }))); await page.reload({ waitUntil: 'networkidle0' }); await sleep(1000);
const stableText = async () => { let a = await textbox(page); for (let i = 0; i < 20; i++) { await sleep(150); const b = await textbox(page); if (a === b) return b; a = b; } return a; };
const btns = () => page.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent));
const goto = (i, patch) => page.evaluate((i, p) => window.__game.actions.debugGoto(i, p), i, patch);
const beatOf = (enc) => SEQUENCE.findIndex((b) => b.t === 'combat' && b.encounter === enc);
const lineIdx = (id) => SEQUENCE.findIndex((b) => b.line === id);

// --- 1. rewind / auto / pause / settings -------------------------------------------------------
await clickText(page, 'START GAME'); await sleep(500);
const l1 = await stableText(); await page.keyboard.press('Space'); await sleep(300); const l2 = await stableText();
check('advance with Space', l1 !== l2, `(${l2?.slice(0, 25)})`);
await clickText(page, 'REWIND'); await sleep(300); check('REWIND returns to previous line', (await stableText()) === l1);
check('REWIND disabled on first line', await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'REWIND').disabled));
await page.mouse.click(640, 300); await sleep(300); check('click advances', (await stableText()) === l2);
await clickText(page, 'AUTO'); const before = await stableText(); await sleep(3500); check('AUTO advances on its own', (await textbox(page)) !== before);
await clickText(page, 'AUTO');
await clickText(page, 'PAUSE'); await sleep(900);
const pb = await btns(); check('PAUSE opens menu', ['RESUME', 'SETTINGS', 'EXIT TO MENU'].every((b) => pb.includes(b)));
await clickText(page, 'SETTINGS'); await sleep(300); await clickText(page, 'SOUND'); await sleep(200);
const soundVals = await page.evaluate(() => [...document.querySelectorAll('.srow__value')].map((e) => e.textContent));
check('Sound tab shows prototype defaults', soundVals.join() === '100%,100%,100%,100%,100%' || soundVals.join() === '100%,50%,100%,100%,100%', soundVals.join());
await page.evaluate(() => { const r = document.querySelectorAll('.slider')[1]; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(r, 20); r.dispatchEvent(new Event('input', { bubbles: true })); });
await sleep(200);
check('slider updates value + persists', (await page.evaluate(() => JSON.parse(localStorage.getItem('godthrone-gehenna:settings')).musicVolume)) === 20);
await clickText(page, 'GAMEPLAY'); await sleep(150);
check('Gameplay tab rows', (await page.evaluate(() => [...document.querySelectorAll('.srow__label')].map((e) => e.textContent))).join() === 'LANGUAGE,TEXT SPEED,AUTO-FORWARD TIME');
await clickText(page, 'VIDEO'); await clickText(page, 'CONTROL'); await sleep(100);
check('Control tab has vibration', (await page.evaluate(() => document.querySelector('.srow__label')?.textContent)) === 'VIBRATION FUNCTION');
await page.screenshot({ path: './out/r_settings.png' });
await clickText(page, 'BACK'); await sleep(300); await clickText(page, 'RESUME'); await sleep(300);
check('RESUME returns to the same line', (await stableText()) === l2);
await page.keyboard.press('Escape'); await sleep(500); check('Escape pauses', (await btns()).includes('RESUME')); await clickText(page, 'EXIT TO MENU'); await sleep(500);
check('EXIT TO MENU -> title', (await btns()).includes('START GAME'));

// --- 2. resize -----------------------------------------------------------------------------------
await goto(lineIdx('L07'), {}); await sleep(1200);
for (const [w, h] of [[800, 600], [1920, 1080], [600, 900]]) {
  await page.setViewport({ width: w, height: h }); await sleep(500);
  const m = await page.evaluate(() => { const f = document.querySelector('.stage__frame').getBoundingClientRect(); const c = document.querySelector('canvas').getBoundingClientRect(); const t = document.querySelector('.textbox').getBoundingClientRect(); return { fw: f.width, fh: f.height, cw: c.width, ch: c.height, tbRight: t.right, tbBottom: t.bottom, vw: innerWidth, vh: innerHeight }; });
  check(`resize ${w}x${h}: 16:9 frame, canvas fills it, UI inside`, Math.abs(m.fw / m.fh - 16 / 9) < 0.02 && Math.abs(m.cw - m.fw) < 2 && Math.abs(m.ch - m.fh) < 2 && m.tbRight <= m.vw + 1 && m.tbBottom <= m.vh + 1, JSON.stringify(m));
  if (w === 800) await page.screenshot({ path: './out/r_resize_800.png' });
}
await page.setViewport({ width: 1280, height: 720 }); await sleep(400);

// --- 3. item UI (ratwolf, full inventory) --------------------------------------------------------
const inv = ['devils-brownies', 'one-above-all', 'kief-of-the-void', 'thousand-faced', 'abysmal-sight', 'azazeal', 'carnage-enigma'].map(makeItem);
await goto(beatOf('ratwolf'), { player: { name: 'Joker', stats: { health: 10, maxHealth: 10, attack: 5, defense: 2, level: 1, exp: 0 } }, inventory: inv }); await sleep(1500);
const ready = async () => { for (let i = 0; i < 80; i++) { if (await page.evaluate(() => { const b = document.querySelectorAll('.btn--action')[1]; return b && !b.disabled; })) return true; await sleep(250); } return false; };
const useItem = async (name) => { await ready(); await clickText(page, 'Item'); await sleep(150); await page.evaluate((n) => [...document.querySelectorAll('.btn--item')].find((b) => b.textContent === n).click(), name); };
const logTxt = () => page.evaluate(() => [...document.querySelectorAll('.panel--log p')].map((p) => p.textContent).join(' / '));
const chip = (i) => page.evaluate((i) => [...document.querySelectorAll('.panel--stats .chip')].map((c) => c.textContent)[i], i);
check('Item list shows 7 items + Back', await (async () => { await ready(); await clickText(page, 'Item'); await sleep(150); const n = await page.evaluate(() => document.querySelectorAll('.btn--item').length); await page.evaluate(() => [...document.querySelectorAll('.btn--item')].find((b) => b.textContent === 'Back').click()); await sleep(150); return n === 8; })());
await useItem('Abysmal Sight'); await sleep(7000); check('Analyze reveals stats', (await logTxt()).includes('defense') || (await logTxt()).includes('attack'), await logTxt());
await useItem('Azazeal'); await sleep(6500); check('Debuff lowers enemy attack', (await chip(1)) === 'Attack: 2' || (await chip(1)) === 'Attack: 3', 'enemy ' + (await chip(1)));
await useItem('Carnage Enigma'); await sleep(6500); const plAtk = await page.evaluate(() => [...document.querySelectorAll('.panel--stats .chip')].map((c) => c.textContent).find((t) => t === 'Attack: 7')); check('Buff raises player attack to 7', Boolean(plAtk));
await useItem('Kief of the Void'); await sleep(7500); const eIll = await page.evaluate(() => [...document.querySelectorAll('.chip--warn')].map((c) => c.textContent)); console.log('   poison chips:', eIll, '| log:', await logTxt());
check('Inventory shrinks as items are used', await (async () => { await ready(); await clickText(page, 'Item'); await sleep(150); const n = await page.evaluate(() => document.querySelectorAll('.btn--item').length); await page.evaluate(() => [...document.querySelectorAll('.btn--item')].find((b) => b.textContent === 'Back').click()); return n === 4; })());
await page.screenshot({ path: './out/r_items.png' });

// --- 4. flee ------------------------------------------------------------------------------------
await goto(beatOf('slime'), {}); await sleep(1200);
let fled = false; for (let i = 0; i < 12 && !fled; i++) { await ready(); await clickText(page, 'Flee'); for (let k = 0; k < 40; k++) { await sleep(300); if (!(await page.$('.combat'))) { fled = true; break; } if (await page.evaluate(() => { const b = document.querySelectorAll('.btn--action')[1]; return b && !b.disabled; })) break; } }
check('Flee eventually succeeds and story continues', fled && (await stableText()) !== null, (await textbox(page))?.slice(0, 30));

// --- 5. defeat / retry --------------------------------------------------------------------------
await goto(beatOf('slime'), { player: { name: 'Joker', stats: { health: 1, maxHealth: 10, attack: 5, defense: 2, level: 1, exp: 0 } } }); await sleep(1200);
let dead = false; for (let i = 0; i < 10 && !dead; i++) { if (!(await ready())) break; if (await page.$('.gameover')) { dead = true; break; } await clickText(page, 'Flee').catch(() => {}); await sleep(5000); dead = Boolean(await page.$('.gameover')); }
await sleep(2500); dead = Boolean(await page.$('.gameover')); check('Defeat shows game-over screen', dead, (await btns()).join());
if (dead) {
  await page.screenshot({ path: './out/r_gameover.png' });
  await clickText(page, 'RETRY'); await sleep(1200);
  check('RETRY restarts fight from checkpoint (HP 1/10, full enemy)', (await chip(0)) === 'Health: 8' && (await page.evaluate(() => [...document.querySelectorAll('.panel--stats .chip')].map((c) => c.textContent).includes('Health: 1/10'))));
  const attackBefore = await page.$('.combat'); check('combat UI is back after retry', Boolean(attackBefore));
}
await goto(beatOf('slime'), { player: { name: 'Joker', stats: { health: 1, maxHealth: 10, attack: 5, defense: 2, level: 1, exp: 0 } } }); await sleep(1000);
for (let i = 0; i < 8; i++) { if (await page.$('.gameover')) break; if (await ready()) { await clickText(page, 'Flee').catch(() => {}); } await sleep(4500); }
if (await page.$('.gameover')) { await clickText(page, 'EXIT TO MENU'); await sleep(500); check('Game over -> EXIT TO MENU', (await btns()).includes('START GAME')); }

console.log(res.join('\n')); console.log('ERRORS:', errors.length ? errors : 'none');
await browser.close();
