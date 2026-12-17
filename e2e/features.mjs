import { launch, sleep, clickText, textbox } from './lib.mjs';
import { SEQUENCE } from '../src/data/story/sequence.js';
import { makeItem } from '../src/data/items/items.js';
const { browser, page, errors } = await launch(1280, 720);
const res = []; const check = (n, ok, x = '') => res.push(`${ok ? 'PASS' : 'FAIL'}  ${n} ${x}`);
await page.goto('http://localhost:4173/?e2e', { waitUntil: 'networkidle0' });
await page.evaluate(() => localStorage.setItem('godthrone-gehenna:settings', JSON.stringify({ textSpeed: 100, autoForward: 0.5 }))); await page.reload({ waitUntil: 'networkidle0' }); await sleep(1000);
const goto = (i, p) => page.evaluate((i, p) => window.__game.actions.debugGoto(i, p), i, p);
const idx = (id) => SEQUENCE.findIndex((b) => b.line === id);
const autoOn = () => page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'AUTO')?.classList.contains('is-active') ?? null);
const strong = { name: 'Joker', stats: { health: 10, maxHealth: 10, attack: 99, defense: 2, level: 1, exp: 0 } };

// --- A. AUTO survives a fight and keeps going --------------------------------------------------------
await clickText(page, 'START GAME'); await sleep(600);
await goto(idx('L07'), { player: strong }); await sleep(800);
await clickText(page, 'AUTO'); check('AUTO turns on', (await autoOn()) === true);
let inCombat = false; for (let i = 0; i < 80 && !inCombat; i++) { await sleep(250); inCombat = Boolean(await page.$('.combat')); }
check('AUTO advanced into the slime fight by itself', inCombat);
for (let i = 0; i < 60; i++) { const r = await page.evaluate(() => { const b = document.querySelectorAll('.btn--action')[0]; return b && !b.disabled; }); if (r) break; await sleep(250); }
await clickText(page, 'Attack');
let out = false; for (let i = 0; i < 80 && !out; i++) { await sleep(250); out = !(await page.$('.combat')); }
check('fight won and combat closed', out);
await sleep(600);
const t1 = await textbox(page);
check('AUTO is still ON after the fight', (await autoOn()) === true);
let moved = false; const t0 = Date.now(); while (Date.now() - t0 < 15000) { await sleep(300); const t = await textbox(page); if (t && t !== t1) { moved = true; break; } }
check('story keeps advancing after the fight with no input (AUTO)', moved, JSON.stringify(t1?.slice(0, 30)) + ' -> ' + JSON.stringify((await textbox(page))?.slice(0, 30)));
await clickText(page, 'PAUSE'); await sleep(700); await clickText(page, 'RESUME'); await sleep(500);
check('AUTO still ON after Pause/Resume', (await autoOn()) === true);
await page.evaluate(() => window.__game.actions.toMenu()); await sleep(400); await clickText(page, 'START GAME'); await sleep(900);
check('AUTO still ON after Exit to Menu + new game', (await autoOn()) === true);
await clickText(page, 'AUTO'); check('AUTO can be turned off', (await autoOn()) === false);

// --- B. item popup ----------------------------------------------------------------------------------
await goto(idx('L60'), {}); await sleep(1500);
const popup = () => page.evaluate(() => { const n = document.querySelector('.notice'); return n ? { title: n.querySelector('.notice__title').textContent, rows: [...n.querySelectorAll('.notice__row')].map((r) => r.textContent) } : null; });
check('no popup while line 60 is being shown', (await popup()) === null);
await page.keyboard.press('Space'); await sleep(400); // finish typing if needed
if (!(await popup())) { await page.keyboard.press('Space'); await sleep(500); }
let p = await popup(); check('popup appears when leaving line 60', p && p.title === 'Items received', JSON.stringify(p?.title));
check('popup lists all 7 items with descriptions', p && p.rows.length === 7 && p.rows[0].includes("Devil's Brownies") && p.rows[0].includes('Restores 2 health'), p?.rows?.[0]);
console.log('   rows:', JSON.stringify(p?.rows));
check('story did NOT advance behind the popup', (await textbox(page))?.startsWith('We weren'), (await textbox(page))?.slice(0, 30));
check('inventory has 7 items', (await page.evaluate(() => window.__game.store.getState().inventory.length)) === 7);
await page.screenshot({ path: './out/f_popup.png' });
// AUTO must not dismiss it
await clickText(page, 'OK').catch(() => {}); // (this click would dismiss) -> redo the scenario below with auto on
await sleep(500);
await goto(idx('L60'), { inventory: [] }); await sleep(800);
await page.evaluate(() => { const a = window.__game.store.getState(); if (!a.auto) window.__game.actions.toggleAuto(); });
await page.evaluate(() => { const s = window.__game.store.getState(); window.__game.store.getState(); });
// reset "applied" so the grant triggers again: start a fresh game and jump
await page.evaluate(() => { window.__game.actions.newGame(); });
await goto(idx('L60'), {}); await sleep(600);
await page.evaluate(() => { if (!window.__game.store.getState().auto) window.__game.actions.toggleAuto(); });
let shown = false; for (let i = 0; i < 80 && !shown; i++) { await sleep(250); shown = Boolean(await popup()); }
check('with AUTO on the popup still appears', shown);
await sleep(5000); check('AUTO does not dismiss the popup (still open after 5 s)', Boolean(await popup()));
await page.keyboard.press('Enter'); await sleep(700);
check('Enter dismisses it and the story moves on to the map', (await popup()) === null && (await page.evaluate(() => window.__game.store.getState().beatIndex)) === idx('L60') + 1);
await page.screenshot({ path: './out/f_after_popup.png' });

// --- C. narration voices --------------------------------------------------------------------------------
await page.evaluate(() => window.__game.actions.toggleAuto());
for (const id of ['P01', 'P03', 'P07']) {
  await goto(idx(id), {}); await sleep(900);
  const v = await page.evaluate(() => { const x = window.__game.audio.voice; return x ? { url: x.url, paused: x.el.paused, ct: x.el.currentTime, err: x.el.error?.message ?? null } : null; });
  check(`narration ${id} is voiced and playing`, v && v.url.includes(id) && !v.paused && v.ct > 0 && !v.err, JSON.stringify(v));
}
console.log(res.join('\n')); console.log('ERRORS:', errors.length ? errors : 'none'); await browser.close();
