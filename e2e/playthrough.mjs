import { launch, sleep, clickText, textbox } from './lib.mjs';
import { SEQUENCE } from '../src/data/story/sequence.js';
import { LINE_BY_ID } from '../src/data/story/lines.js';
const SHOT = (n) => `./out/pt_${n}.png`;
const { browser, page, errors } = await launch(1280, 720);
await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });
await page.evaluate(() => localStorage.setItem('godthrone-gehenna:settings', JSON.stringify({ textSpeed: 100 })));
await page.reload({ waitUntil: 'networkidle0' }); await sleep(1500);
await clickText(page, 'START GAME'); await sleep(800);

const state = { noItems: false, buff: false, fight: 0 }; const seen = []; const fights = []; let maps = 0; const t0 = Date.now(); let lastText = null; let shots = new Set();
const expected = SEQUENCE.filter((b) => b.t === 'say').map((b) => LINE_BY_ID[b.line].text);
async function stable(ms = 160) { let a = await textbox(page); await sleep(ms); let b = await textbox(page); return a === b ? b : null; }

while (Date.now() - t0 < 540000) {
  const st = await page.evaluate(() => ({
    combat: !!document.querySelector('.combat'), ending: [...document.querySelectorAll('button')].some((b) => b.textContent === 'PLAY AGAIN'),
    gameover: !!document.querySelector('.gameover'), text: document.querySelector('.textbox p')?.textContent ?? null,
  }));
  if (st.ending) break;
  if (st.gameover) { console.log('GAME OVER reached'); break; }
  if (st.combat) {
    state.inFight = true; if (state.fight < 4) state.noItems = true;
    const name = await page.evaluate(() => document.querySelector('.panel__name')?.textContent);
    if (!shots.has('c' + name + fights.length)) { await sleep(900); await page.screenshot({ path: SHOT('combat_' + fights.length) }); shots.add('c' + name + fights.length); }
    // wait for the action menu to unlock
    const ready = await page.evaluate(() => { const b = [...document.querySelectorAll('.btn--action')]; return b.length && !b[0].disabled; });
    if (!ready) { await sleep(120); continue; }
    const hp = await page.evaluate(() => { const c = [...document.querySelectorAll('.panel--stats .chip')].map((x) => x.textContent); const h = c.find((t, i) => i >= 3 && t.startsWith('Health')); const m = h?.match(/(\d+)\/(\d+)/); return m ? +m[1] : 99; });
    const inItems = await page.evaluate(() => !!document.querySelector('.items'));
    if (inItems) {
      const picked = await page.evaluate((hp, usedBuff) => {
        const items = [...document.querySelectorAll('.btn--item')].filter((b) => b.textContent !== 'Back');
        const by = (n) => items.find((b) => b.textContent === n);
        const pick = (hp <= 4 && by("Devil's Brownies")) || (!usedBuff && by('Carnage Enigma')) || null;
        if (pick) { pick.click(); return pick.textContent; }
        [...document.querySelectorAll('.btn--item')].find((b) => b.textContent === 'Back').click(); return null;
      }, hp, state.buff);
      if (picked === 'Carnage Enigma') state.buff = true;
      if (picked === null) { state.noItems = true; await sleep(250); }
    } else {
      if (!state.noItems && (hp <= 4 || (!state.buff && state.fight >= 4))) { await clickText(page, 'Item'); await sleep(120); continue; }
      await clickText(page, 'Attack');
    }
    await sleep(150);
    continue;
  }
  if (state.inFight) { state.inFight = false; state.fight++; state.noItems = state.fight < 4 ? true : false; state.buff = false; fights.push('done'); }
  // detect combat having just ended
  if (st.text !== null) {
    const full = await stable();
    if (full === null) continue;
    if (full !== lastText) { seen.push(full); lastText = full; }
    if (full === 'Continue your journey') { maps++; if (!shots.has('m' + maps)) { await sleep(2200); await page.screenshot({ path: SHOT('map_' + maps) }); shots.add('m' + maps); } }
    for (const [key, n] of [['Where am I?', 'ring_to_third'], ['A living slime', 'slime_dlg'], ['Back off, human', 'reaper1_dlg'], ['I can’t believe it', 'marisyl_dlg'], ['How is it', 'moloch_dlg'], ['It seems I have no other option', 'epilogue']]) if (full.startsWith(key) && !shots.has(n)) { await sleep(500); await page.screenshot({ path: SHOT(n) }); shots.add(n); }
    await page.keyboard.press('Space'); await sleep(450);
  } else await sleep(200);
}
await page.screenshot({ path: SHOT('end') });
const onlyLines = seen.filter((t) => t !== 'Continue your journey');
console.log('elapsed s:', Math.round((Date.now() - t0) / 1000), ' maps seen:', maps, ' lines seen:', onlyLines.length, 'of', expected.length);
let mismatch = 0; expected.forEach((t, i) => { if (onlyLines[i] !== t) { if (mismatch++ < 5) console.log('MISMATCH at', i, JSON.stringify(onlyLines[i]), 'vs', JSON.stringify(t)); } });
console.log('line-order mismatches:', mismatch);
console.log('ending screen reached:', await page.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'PLAY AGAIN')));
console.log('ERRORS:', errors.length ? errors : 'none');
await browser.close();
