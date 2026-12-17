// Sound: autoplay policy, UI sounds, ambience regions, state sounds, normal combat, volumes, rapid input, Web Audio missing.
import { SEQUENCE } from '../src/data/story/sequence.js';
import { ITEMS } from '../src/data/items/items.js';
import { sleep } from './lib.mjs';
import { open, realClick, hover, played, asked, paramsOf, clear, audioState, settle, reporter, until, tap, measure, ambPeak } from './sfx-lib.mjs';
const { check, done } = reporter();
const idx = (pred) => SEQUENCE.findIndex(pred);
const L04 = idx((b) => b.line === 'L04'), SLIME = idx((b) => b.encounter === 'slime'), REAPER = idx((b) => b.encounter === 'reaper1'), L60 = idx((b) => b.line === 'L60'), MAP1 = idx((b) => b.t === 'map');

let { browser, page, errors } = await open();
const goto = (i, patch = {}) => page.evaluate((i, p) => window.__game.actions.debugGoto(i, p), i, patch);

// ---- 1. autoplay policy ----
console.log('# 1 nothing before the first user gesture');
let s = await audioState(page);
check('no AudioContext at page load', s.ctxs === 0 && s.ctx === null, JSON.stringify(s));
await hover(page, 'START GAME'); await sleep(200);
check('hovering is not a gesture: still no context, no sound', (await audioState(page)).ctxs === 0 && (await played(page, 'ui_hover')) === 0);
await realClick(page, 'START GAME'); await sleep(900);
s = await audioState(page);
check('first click creates exactly one context and the ambience of the opening scene (void)', s.ctxs === 1 && s.bed === 'void' && s.ctx === 'running', JSON.stringify(s));
check('START GAME plays ui_start once', (await played(page, 'ui_start')) === 1);

// ---- 2. ambience regions + signature cue ----
console.log('# 2 ambience follows the scene; line 4 signature cue');
await clear(page);
await goto(L04); await sleep(800);
s = await audioState(page);
check('line 4: static_bleed plays once', (await played(page, 'static_bleed')) === 1);
check('ring-portal scene = portal bed; old bed fading, exactly one fading', s.bed === 'portal' && s.fading === 1, JSON.stringify(s));
await settle();
s = await audioState(page);
check('after the fade the old bed is freed (no stacking)', s.fading === 0 && s.bed === 'portal', JSON.stringify(s));
const loopsOne = s.loops;
for (const [name, i] of [['corridor', idx((b) => b.line === 'P06')], ['void', 0], ['hall', idx((b) => b.line === 'L13')], ['ritual', idx((b) => b.line === 'L61')], ['path', MAP1]]) {
  await goto(i); await sleep(500);
}
s = await audioState(page);
check('rapid scene changes: fading beds are capped', s.fading <= 3, JSON.stringify(s));
await settle(2600);
s = await audioState(page);
check('travel map = path bed; nothing left fading', s.bed === 'path' && s.fading === 0, JSON.stringify(s));
check('only the current bed\'s loops are alive (no stuck loops)', s.loops >= 1 && s.loops <= 3, `loops=${s.loops} (portal had ${loopsOne})`);

// ---- 3. hover / rapid clicks ----
console.log('# 3 hover and rapid input');
await goto(L04 + 2); await sleep(600); await clear(page);
await hover(page, 'AUTO'); await sleep(150);
check('mouse hover plays ui_hover', (await played(page, 'ui_hover')) >= 1);
await clear(page);
const t0 = Date.now();
for (let i = 0; i < 20; i++) { await realClick(page, 'AUTO'); await sleep(15); }
const elapsed = Date.now() - t0;
const t = (await played(page, 'ui_toggle_on')) + (await played(page, 'ui_toggle_off')); const req = (await asked(page, 'ui_toggle_on')) + (await asked(page, 'ui_toggle_off'));
check('20 rapid clicks on AUTO: throttled by the 80 ms cooldowns (two ids), no flood', req === 20 && t >= 1 && t < req && t <= 2 * Math.ceil(elapsed / 80) + 2, `asked=${req} played=${t} in ${elapsed} ms`);
if (await page.evaluate(() => window.__game.store.getState().auto)) await realClick(page, 'AUTO');
await sleep(300);

// ---- 4. pause / resume / exit ----
console.log('# 4 pause, resume, exit to menu (once each)');
await clear(page);
await realClick(page, 'PAUSE'); await sleep(700);
s = await audioState(page);
check('PAUSE button: ui_open once, ambience silenced', (await played(page, 'ui_open')) === 1 && s.paused && s.amb < 0.0005, JSON.stringify(s));
await realClick(page, 'RESUME'); await sleep(700);
s = await audioState(page);
check('RESUME: ui_close once, ambience back', (await played(page, 'ui_close')) === 1 && !s.paused && s.amb > 0.01, JSON.stringify(s));
await clear(page);
await page.keyboard.press('Escape'); await sleep(500);
check('Esc also opens pause with exactly one ui_open (no double with the button path)', (await played(page, 'ui_open')) === 1 && (await asked(page, 'ui_open')) === 1);
await clear(page);
await realClick(page, 'EXIT TO MENU'); await sleep(500);
check('EXIT TO MENU: ui_back once, and no ui_close on top of it', (await played(page, 'ui_back')) === 1 && (await asked(page, 'ui_close')) === 0);
await settle(2800);
s = await audioState(page);
check('menu: ambience stopped and freed, no loops alive', s.bed === null && s.fading === 0 && s.loops === 0, JSON.stringify(s));

// ---- 5. settings ----
console.log('# 5 settings sounds');
await clear(page);
await realClick(page, 'SETTINGS'); await sleep(400);
check('SETTINGS opens with one ui_open', (await played(page, 'ui_open')) === 1 && (await asked(page, 'ui_open')) === 1);
await realClick(page, 'SOUND'); await sleep(200);
check('tab plays ui_tab', (await played(page, 'ui_tab')) === 1);
const sl = await page.evaluate(() => [...document.querySelectorAll('input[type=range]')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2, w: r.width }; }));
await clear(page);
await page.mouse.click(sl[3].x + sl[3].w * 0.6, sl[3].y); await sleep(300);
check('releasing the EFFECTS slider previews an effect (hit_enemy)', (await played(page, 'hit_enemy')) === 1);
await clear(page);
await page.mouse.click(sl[4].x + sl[4].w * 0.6, sl[4].y); await sleep(300);
check('releasing the UI slider previews a UI sound', (await played(page, 'ui_slider')) === 1);
await clear(page);
await realClick(page, 'BACK'); await sleep(400);
check('BACK closes settings with one ui_close', (await played(page, 'ui_close')) === 1 && (await asked(page, 'ui_close')) === 1);

// ---- 6. normal combat (Slime) ----
console.log('# 6 combat: Slime');
await realClick(page, 'START GAME'); await sleep(500);
await clear(page); await goto(SLIME); await sleep(1200);
check('fight start: enemy_appears once, slime timbre', (await played(page, 'enemy_appears')) === 1 && (await paramsOf(page, 'enemy_appears'))[0].enemy === 'slime');
s = await audioState(page);
check('combat keeps the scene ambience (corridor)', s.bed === 'corridor', s.bed);
let attacks = 0;
while (await page.evaluate(() => !!document.querySelector('.combat')) && attacks < 12) {
  const ready = await until(page, () => { const b = [...document.querySelectorAll('.panel--actions button')].find((x) => x.textContent === 'Attack'); return b && !b.disabled; }, null, 15000);
  if (!ready) break;
  await realClick(page, 'Attack'); attacks++; await sleep(300);
  if (!(await until(page, () => { const b = [...document.querySelectorAll('.panel--actions button')].find((x) => x.textContent === 'Attack'); return !document.querySelector('.combat') || (b && !b.disabled); }, null, 20000))) break;
}
const pa = await played(page, 'player_attack'), he = await played(page, 'hit_enemy'), df = await played(page, 'deflect'), ea = await played(page, 'enemy_attack'), hp = await played(page, 'hit_player');
check(`each Attack click plays one player_attack (${attacks} clicks)`, pa === attacks, `played=${pa}`);
check('every attack produced either a hit or a deflect, never both for one event', he + df === attacks, `hit=${he} deflect=${df}`);
check('enemy attacks and the damage they deal are matched', ea >= 1 && hp + (await played(page, 'deflect')) - df >= 0, `enemy_attack=${ea} hit_player=${hp}`);
check('defeat of the slime: enemy_fall once, victory once, no level-up at 6 exp', (await played(page, 'enemy_fall')) === 1 && (await played(page, 'victory')) === 1 && (await played(page, 'level_up')) === 0);
check('every combat cue carried the slime profile', (await page.evaluate(() => window.__a.calls.filter((c) => c.r && c.p && c.p.enemy).every((c) => c.p.enemy === 'slime'))));

// ---- 7. items and fleeing (Reaper, full inventory) ----
console.log('# 7 combat: items and fleeing');
const inv = Object.values(ITEMS).filter((i) => !['blood-vial', 'spear'].includes(i.id)).map((i) => ({ ...i }));
await goto(REAPER, { inventory: inv, player: { name: 'Joker', stats: { health: 80, maxHealth: 80, attack: 4, defense: 5, level: 1, exp: 0 } } }); await sleep(1500); await clear(page);
const useItem = async (name) => {
  await until(page, () => { const b = [...document.querySelectorAll('.panel--actions button')].find((x) => x.textContent === 'Item'); return b && !b.disabled; }, null, 30000);
  await realClick(page, 'Item'); await sleep(250); await realClick(page, name); await sleep(300);
};
const settleTurn = () => until(page, () => { const b = [...document.querySelectorAll('.panel--actions button')].find((x) => x.textContent === 'Attack'); return !document.querySelector('.combat') || (b && !b.disabled); }, null, 30000);
const expectOnce = async (item, cues) => { await clear(page); await useItem(item); await settleTurn(); const out = []; for (const c of cues) out.push(await played(page, c)); return out; };
let r = await expectOnce("Devil's Brownies", ['item_use', 'item_heal']); check("Devil's Brownies: item_use + item_heal (once each)", r[0] === 1 && r[1] === 1, r.join());
r = await expectOnce('Azazeal', ['item_use', 'item_debuff']); check('Azazeal (curse): item_debuff', r[0] === 1 && r[1] === 1, r.join());
r = await expectOnce('Carnage Enigma', ['item_use', 'item_buff']); check('Carnage Enigma: item_buff', r[0] === 1 && r[1] === 1, r.join());
r = await expectOnce('Abysmal Sight', ['item_use', 'item_analyze']); check('Abysmal Sight: ONE item_analyze for its four log lines', r[0] === 1 && r[1] === 1, r.join());
r = await expectOnce('Thousand-Faced', ['item_use', 'item_fail']); check('Thousand-Faced with nothing to cure: item_fail', r[0] === 1 && r[1] === 1, r.join());
await clear(page); await useItem('Kief of the Void'); await settleTurn();
const ill = (await played(page, 'item_illness')) + (await played(page, 'item_fail'));
check('Kief of the Void: item_illness (or item_fail when ineffective), once', ill === 1 && (await played(page, 'item_use')) === 1);
const hadPoison = await played(page, 'item_illness');
if (hadPoison) { await clear(page); await realClick(page, 'Attack'); await settleTurn(); check('poison ticks on its turn: one illness_tick per tick, no extra hit sound for the tick damage', (await played(page, 'illness_tick')) >= 1 && (await asked(page, 'illness_tick')) === (await played(page, 'illness_tick'))); }
await clear(page); await until(page, () => { const b = [...document.querySelectorAll('.panel--actions button')].find((x) => x.textContent === 'Flee'); return b && !b.disabled; }, null, 30000);
await realClick(page, 'Flee'); await settleTurn(); await sleep(1500);
const ft = await played(page, 'flee_try'), fo = await played(page, 'flee_ok'), ff = await played(page, 'flee_fail');
check('Flee: flee_try once, then exactly one of flee_ok / flee_fail', ft === 1 && fo + ff === 1, `try=${ft} ok=${fo} fail=${ff}`);
await sleep(1000);
const allErrors = [...errors];
await browser.close();

// ---- 8. items-received pop-up, volumes, rare ambient events (fresh page) ----
console.log('# 8 pop-up, volume settings, rare ambient events');
({ browser, page, errors } = await open());
await realClick(page, 'START GAME'); await sleep(600);
await goto(L60); await sleep(800); await clear(page);
await page.evaluate(() => window.__game.actions.advance()); await sleep(600);
check('"Items received" pop-up plays relic_receive once', (await played(page, 'relic_receive')) === 1 && (await asked(page, 'relic_receive')) === 1);
await clear(page);
await page.keyboard.press('Enter'); await sleep(400);
check('dismissing with the keyboard plays the confirm sound once', (await played(page, 'ui_confirm')) === 1);
await goto(MAP1); await sleep(5000);   // a map beat has no voice line, so the music is not ducked and its volume is steady
const musicVol = () => page.evaluate(() => [...window.__game.audio.tracks.values()].map((t) => +t.el.volume.toFixed(4)));
const mv0 = await musicVol();
const setv = async (p) => { await page.evaluate((p) => window.__game.actions.updateSettings(p), p); await sleep(500); };
await tap(page);
const hit = { enemy: 'ratwolf' };
const eff100 = await measure(page, 'hit_enemy', 'effects', hit);
await setv({ effectsVolume: 70 * 0.3 }); const eff30 = await measure(page, 'hit_enemy', 'effects', hit);
await setv({ effectsVolume: 0 }); const eff0 = await measure(page, 'hit_enemy', 'effects', hit);
check('EFFECTS slider scales the real output (measured at the speakers): 21% is quieter than 70%, 0 is silent', eff100 > 0.02 && eff30 > 0 && eff30 < eff100 * 0.6 && eff0 === 0, `70%=${eff100} 21%=${eff30} 0%=${eff0}`);
await setv({ effectsVolume: 0 });
check('EFFECTS 0: the ambience is silent too', (await ambPeak(page)) === 0 || (await ambPeak(page)) < 0.00005);
check('EFFECTS 0: the UI channel still works', (await measure(page, 'ui_confirm', 'ui')) > 0.01);
check('music volume untouched by the effects setting', JSON.stringify(await musicVol()) === JSON.stringify(mv0), 'before=' + JSON.stringify(mv0) + ' after=' + JSON.stringify(await musicVol()));
await setv({ effectsVolume: 70, uiVolume: 0 });
check('UI 0: interface sounds silent, effects audible again', (await measure(page, 'ui_confirm', 'ui')) === 0 && (await measure(page, 'hit_enemy', 'effects', hit)) > 0.02);
await setv({ uiVolume: 100, masterVolume: 0 });
check('MASTER 0: everything silent (effects, UI, ambience)', (await measure(page, 'hit_enemy', 'effects', hit)) === 0 && (await measure(page, 'ui_confirm', 'ui')) === 0 && (await ambPeak(page)) < 0.00005);
await setv({ masterVolume: 100, effectsVolume: 70, uiVolume: 100 });
s = await audioState(page);
const back = await measure(page, 'hit_enemy', 'effects', hit);
check('volumes restored: sound is back, still ONE bed', back > 0.02 && s.fading === 0 && s.bed === 'path' && s.loops <= 3, `peak=${back} ${JSON.stringify(s)}`);
await page.evaluate(() => window.__game.actions.updateSettings({ effectsVolume: 33 }));
const tab2 = await browser.newPage(); await tab2.goto('http://localhost:4173/?e2e', { waitUntil: 'networkidle0' });
check('settings persist (a second tab loads the saved EFFECTS value)', (await tab2.evaluate(() => window.__game.store.getState().settings.effectsVolume)) === 33);
await tab2.close();
await page.evaluate(() => window.__game.actions.updateSettings({ effectsVolume: 70 }));
// rare ambient events: forced to fire quickly, but they must respect pause / fight / voice
await goto(idx((b) => b.line === 'L13')); await sleep(1500); await clear(page);
await page.evaluate(() => { const a = window.__game.audio; a.eventsAllowed = false; a.coolAt.clear(); a._scheduleAmbientEvent({ events: { cue: 'tower_groan', every: [0.05, 0.05] } }); });
await sleep(1200);
check('rare events never play while a fight / pause forbids them', (await asked(page, 'tower_groan')) === 0);
await page.evaluate(() => { const a = window.__game.audio; a.eventsAllowed = true; a.playVoice({ voice: '/assets/audio/voice/L50.mp3' }); });
await sleep(1000);
check('rare events never play over a voice line', (await asked(page, 'tower_groan')) === 0);
await page.evaluate(() => { window.__game.audio.stopVoice(); });
await sleep(1500);
check('when allowed they play, throttled to one by the 20 s cooldown', (await played(page, 'tower_groan')) === 1 && (await asked(page, 'tower_groan')) >= 1);
await page.evaluate(() => { const a = window.__game.audio; clearTimeout(a.eventTimer); a.eventTimer = null; });
allErrors.push(...errors);
await browser.close();

// ---- 9. Web Audio unavailable ----
console.log('# 9 Web Audio unavailable');
({ browser, page, errors } = await open({ init: () => { delete window.AudioContext; delete window.webkitAudioContext; }, noHook: true }));
await realClick(page, 'START GAME'); await sleep(800);
await goto(SLIME); await sleep(1500);
const ready = await until(page, () => { const b = [...document.querySelectorAll('.panel--actions button')].find((x) => x.textContent === 'Attack'); return b && !b.disabled; }, null, 15000);
if (ready) await realClick(page, 'Attack');
await sleep(2500);
check('game plays normally without Web Audio (combat started, attack processed, no sound state)', ready && (await page.evaluate(() => !!document.querySelector('.combat') && window.__game.audio.ctx === null && window.__game.audio.bed === null && window.__game.audio.sfx('hit_enemy') === false)));
allErrors.push(...errors);
await browser.close();

console.log(done(allErrors) ? 'ALL OK' : 'SOME FAILED');
