import { launch, sleep, clickText, textbox } from './lib.mjs';
import { SEQUENCE } from '../src/data/story/sequence.js';
import { LINES } from '../src/data/story/lines.js';
const { browser, page, errors } = await launch(1280, 720);
const res = []; const check = (n, ok, x = '') => res.push(`${ok ? 'PASS' : 'FAIL'}  ${n} ${x}`);
await page.goto('http://localhost:4173/?e2e', { waitUntil: 'networkidle0' });
await page.evaluate(() => localStorage.setItem('godthrone-gehenna:settings', JSON.stringify({ textSpeed: 100, autoForward: 0.5 }))); await page.reload({ waitUntil: 'networkidle0' }); await sleep(1200);

// 1. decode every voice file
const voices = LINES.filter((l) => l.voice).map((l) => [l.id, l.voice]);
const dec = await page.evaluate(async (list) => {
  const out = [];
  await Promise.all(list.map(([id, url]) => new Promise((ok) => { const a = new Audio(); a.preload = 'auto'; a.onloadedmetadata = () => ok(out.push([id, a.duration, null])); a.onerror = () => ok(out.push([id, 0, a.error?.message || 'error'])); a.src = url; setTimeout(() => ok(out.push([id, 0, 'timeout'])), 20000); })));
  return out;
}, voices);
const bad = dec.filter(([, d, e]) => !(d > 0.5) || e); check(`all ${voices.length} voice files load in Chromium (incl. 2 WAV)`, bad.length === 0, JSON.stringify(bad));
const total = dec.reduce((s, [, d]) => s + d, 0); console.log('   decoded total duration: %.1f s', total);

// 2. title music wants azure-sanctum; story music + voice start after START GAME
const wanted = await page.evaluate(() => window.__game.audio.wantedTrack); check('title requests menu music', wanted === 'azure-sanctum', wanted);
await clickText(page, 'START GAME'); await sleep(2500);
const st = await page.evaluate(() => { const a = window.__game.audio; const t = [...a.tracks.values()].map((t) => ({ id: t.id, paused: t.el.paused, ct: +t.el.currentTime.toFixed(2), level: +t.level.toFixed(2), vol: +t.el.volume.toFixed(3) })); return { tracks: t, voice: a.voice ? { paused: a.voice.el.paused, ct: +a.voice.el.currentTime.toFixed(2), url: a.voice.url, vol: a.voice.el.volume } : null, duck: +a.duck.toFixed(2) }; });
console.log('   state 2.5s after START:', JSON.stringify(st));
check('story music (taranis-tower) is playing', st.tracks.some((t) => t.id === 'taranis-tower' && !t.paused && t.ct > 0));
check('voice L01 is playing', st.voice && !st.voice.paused && st.voice.ct > 0 && st.voice.url.includes('L01'));
check('music ducked while voice plays', st.duck < 0.7, `duck=${st.duck}`);
check('menu track faded out and removed', !st.tracks.some((t) => t.id === 'azure-sanctum'));

// 3. AUTO waits for the voice: L01 lasts ~ (see ffprobe); measure time until the line changes
const L01 = dec.find(([id]) => id === 'L01')[1];
const t0 = Date.now(); const first = await textbox(page);
await clickText(page, 'AUTO');
while ((await textbox(page)) === first && Date.now() - t0 < 30000) await sleep(100);
const waited = (Date.now() - t0) / 1000; check('AUTO waits for voice end (+0.5s)', waited >= L01 - 3.0, `waited ${waited.toFixed(1)}s, L01 voice ${L01.toFixed(1)}s (already ~3s in when clicked)`);
await clickText(page, 'AUTO');

// 4. pause holds voice, resume continues
await sleep(300); await clickText(page, 'PAUSE'); await sleep(600);
const pv = await page.evaluate(() => { const v = window.__game.audio.voice; return v ? v.el.paused : 'none'; });
await clickText(page, 'RESUME'); await sleep(600);
const rv = await page.evaluate(() => { const v = window.__game.audio.voice; return v ? !v.el.paused : 'none'; });
check('PAUSE holds the voice, RESUME continues', (pv === true || pv === 'none') && (rv === true || rv === 'none'), `paused=${pv} resumed=${rv}`);

// 5. a replaced Reaper line plays (L33) and rewind replays voice
const idx33 = SEQUENCE.findIndex((b) => b.line === 'L33'); await page.evaluate((i) => window.__game.actions.debugGoto(i, {}), idx33); await sleep(2000);
const w = await page.evaluate(() => { const v = window.__game.audio.voice; return v ? { url: v.url, paused: v.el.paused, ct: v.el.currentTime, err: v.el.error?.message ?? null } : null; });
check('Reaper voice (L33) plays', w && w.url.endsWith('L33.mp3') && !w.paused && w.ct > 0 && !w.err, JSON.stringify(w));
await clickText(page, 'REWIND'); await sleep(350);
const rw = await page.evaluate(() => window.__game.audio.voice?.url); check('REWIND replays the previous line\'s voice', rw && rw.includes('L32'), rw);

// 6. silent lines don't break: narration (P03) has no voice; line 15 "..." has none
const idxP = SEQUENCE.findIndex((b) => b.line === 'L15'); await page.evaluate((i) => window.__game.actions.debugGoto(i, {}), idxP); await sleep(1200);
check('silent "..." line (L15): no voice, no duck stuck', await page.evaluate(() => !window.__game.audio.voice && window.__game.audio.duckTarget === 1));

// 7. combat music crossfade
const idxC = SEQUENCE.findIndex((b) => b.t === 'combat'); await page.evaluate((i) => window.__game.actions.debugGoto(i, {}), idxC); await sleep(3200);
const cm = await page.evaluate(() => [...window.__game.audio.tracks.values()].map((t) => `${t.id}:${t.level.toFixed(2)}:${t.el.paused ? 'paused' : 'playing'}`));
check('combat crossfades to blood-moon only', cm.length === 1 && cm[0].startsWith('blood-moon:1.00:playing'), JSON.stringify(cm));

// 8. volume settings apply
await page.evaluate(() => window.__game.actions.updateSettings({ musicVolume: 0, masterVolume: 50 })); await sleep(300);
const vols = await page.evaluate(() => [...window.__game.audio.tracks.values()].map((t) => t.el.volume)); check('Music slider 0 mutes music', vols.every((v) => v === 0), JSON.stringify(vols));
await page.evaluate(() => window.__game.actions.updateSettings({ musicVolume: 50, masterVolume: 100 })); await sleep(300);
const v2 = await page.evaluate(() => window.__game.audio.tracks.values().next().value.el.volume); check('music at default 50% = 0.5 x 0.2 trim = 0.10', Math.abs(v2 - 0.1) < 0.011, String(v2));

// 9. return to title -> menu music
await page.evaluate(() => window.__game.actions.toMenu()); await sleep(3200);
const tm = await page.evaluate(() => [...window.__game.audio.tracks.keys()]); check('title returns to menu music', tm.length === 1 && tm[0] === 'azure-sanctum', JSON.stringify(tm));
console.log(res.join('\n')); console.log('ERRORS:', errors.length ? errors : 'none'); await browser.close();
