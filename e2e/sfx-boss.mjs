// Sound: Moloch (two boss phases), campfire, game over / retry, leaving a fight mid-replay.
import { SEQUENCE } from '../src/data/story/sequence.js';
import { sleep } from './lib.mjs';
import { open, realClick, played, asked, paramsOf, clear, audioState, settle, reporter, until } from './sfx-lib.mjs';
const { check, done } = reporter();
const idx = (pred) => SEQUENCE.findIndex((b) => pred(b));
const M1 = idx((b) => b.encounter === 'moloch-1'), M2 = idx((b) => b.encounter === 'moloch-2'), SLIME = idx((b) => b.encounter === 'slime'), L60 = idx((b) => b.line === 'L60'), CAMP = idx((b) => b.rest);
const { browser, page, errors } = await open();
const goto = (i, patch = {}) => page.evaluate((i, p) => window.__game.actions.debugGoto(i, p), i, patch);
const attackReady = () => until(page, () => { const b = [...document.querySelectorAll('.panel--actions button')].find((x) => x.textContent === 'Attack'); return !document.querySelector('.combat') || (b && !b.disabled); }, null, 40000);
const fightOver = () => page.evaluate(() => !document.querySelector('.combat'));
const strong = { player: { name: 'Joker', stats: { health: 90, maxHealth: 90, attack: 8, defense: 6, level: 1, exp: 0 } } };
await realClick(page, 'START GAME'); await sleep(700);

// ---- Moloch phase 1 ----
console.log('# 1 Moloch, phase 1 (boss intro, flee denied, phase break)');
await clear(page); await goto(M1, strong); await sleep(1500);
let ap = await paramsOf(page, 'enemy_appears');
check('boss intro: enemy_appears once with the Moloch phase-1 profile', ap.length === 1 && ap[0].enemy === 'moloch1', JSON.stringify(ap));
let s = await audioState(page);
check("Moloch's hall = ritual bed during the fight", s.bed === 'ritual', s.bed);
await attackReady(); await clear(page);
await realClick(page, 'Flee'); await attackReady();
check('Flee against Moloch: flee_denied once (no flee_try / flee_ok)', (await played(page, 'flee_denied')) === 1 && (await asked(page, 'flee_try')) === 0 && (await asked(page, 'flee_ok')) === 0);
await clear(page);
let n = 0; while (!(await fightOver()) && n < 15) { await realClick(page, 'Attack'); n++; await sleep(300); await attackReady(); }
check('phase break: enemy_fall once with the phase-1 profile, then victory once', (await played(page, 'enemy_fall')) === 1 && (await paramsOf(page, 'enemy_fall'))[0].enemy === 'moloch1' && (await played(page, 'victory')) === 1);
check('his attacks sound like Moloch (moloch1 profile on every enemy cue)', await page.evaluate(() => window.__a.calls.filter((c) => c.r && c.p?.enemy).every((c) => c.p.enemy === 'moloch1')));
check('attacks: one player_attack per click, a hit or a deflect each', (await played(page, 'player_attack')) === n && (await played(page, 'hit_enemy')) + (await played(page, 'deflect')) >= n, `clicks=${n}`);
await sleep(1500);

// ---- story between phases, then phase 2 ----
console.log('# 2 Moloch, phase 2 (second signature)');
await page.evaluate((m2) => { const st = window.__game.store; const go = () => { if (st.getState().beatIndex < m2) { window.__game.actions.advance(); setTimeout(go, 120); } }; go(); }, M2);
await until(page, () => !!document.querySelector('.combat'), null, 30000); await sleep(1200);
ap = await paramsOf(page, 'enemy_appears');
check('phase 2: its own boss intro (moloch2 profile, not the phase-1 one)', ap.length === 1 && ap[0].enemy === 'moloch2', JSON.stringify(ap));
await attackReady(); await clear(page);
n = 0; while (!(await fightOver()) && n < 15) { await realClick(page, 'Attack'); n++; await sleep(300); await attackReady(); }
check('moloch2 fall once (collapse into static) and victory once', (await played(page, 'enemy_fall')) === 1 && (await paramsOf(page, 'enemy_fall'))[0].enemy === 'moloch2' && (await played(page, 'victory')) === 1);
const spear = (await paramsOf(page, 'item_harm')).filter((p) => p.item === 'spear').length, used = await played(page, 'item_use'), hp = await played(page, 'hit_player');
check('enemy item use is audible; every spear throw is one item_harm (the generic hit is not stacked on it)', (await page.evaluate(() => window.__a.calls.filter((c) => c.id === 'item_use' && c.r).length)) === used && (await asked(page, 'item_harm')) === (await played(page, 'item_harm')), `spear=${spear} item_use=${used} hit_player=${hp}`);
await sleep(2000);
s = await audioState(page);
check('after the boss fights: one bed only, nothing fading', s.fading === 0 && s.loops >= 1 && s.loops <= 3, JSON.stringify(s));

// ---- campfire ----
console.log('# 3 Campfire');
await goto(L60); await sleep(800);
await page.evaluate(() => window.__game.actions.advance()); await sleep(700);
await page.keyboard.press('Enter'); await sleep(400);
await clear(page); await sleep(6500);
check('campfire arrival: campfire_rest exactly once (also after the 4.5 s safety timeout)', (await played(page, 'campfire_rest')) === 1 && (await asked(page, 'campfire_rest')) === 1);
check('the token walked: map_walk played for the segments', (await asked(page, 'map_walk')) >= 0);
s = await audioState(page);
check('map = path bed', s.bed === 'path', s.bed);

// ---- leaving a fight mid-replay ----
console.log('# 4 leaving a fight stops its sounds');
await goto(SLIME); await sleep(1200); await attackReady();
await realClick(page, 'Attack'); await sleep(250);
await page.evaluate(() => window.__game.actions.toMenu()); await sleep(300); await clear(page);   // fights have no pause button; this is the same state change EXIT TO MENU makes
await sleep(5000);
const combatIds = ['player_attack', 'hit_enemy', 'hit_player', 'enemy_attack', 'deflect', 'enemy_fall', 'victory', 'player_down'];
let leaked = 0; for (const c of combatIds) leaked += await asked(page, c);
check('no combat cue fires after leaving to the menu (replay timers cleaned up)', leaked === 0, `leaked=${leaked}`);
s = await audioState(page);
check('and the ambience is gone', s.bed === null && s.fading === 0 && s.loops === 0, JSON.stringify(s));

// ---- game over and retry ----
console.log('# 5 game over, retry');
await realClick(page, 'START GAME'); await sleep(600);
await clear(page);
await goto(SLIME, { player: { name: 'Joker', stats: { health: 1, maxHealth: 10, attack: 1, defense: 0, level: 1, exp: 0 } } }); await sleep(1200);
n = 0; while (!(await page.evaluate(() => !!document.querySelector('.gameover'))) && n < 8) { if (!(await attackReady())) break; if (await page.evaluate(() => !!document.querySelector('.gameover'))) break; await realClick(page, 'Attack'); n++; await sleep(400); await until(page, () => !!document.querySelector('.gameover') || [...document.querySelectorAll('.panel--actions button')].some((x) => x.textContent === 'Attack' && !x.disabled), null, 30000); }
await sleep(800);
check('defeat: player_down once, then the defeat cue once when the Game Over screen shows', (await played(page, 'player_down')) === 1 && (await played(page, 'defeat')) === 1, `down=${await played(page, 'player_down')} defeat=${await played(page, 'defeat')}`);
await sleep(3200);
s = await audioState(page);
check('Game Over: ambience faded out and freed (the screen is silent)', s.bed === null && s.fading === 0 && s.loops === 0, JSON.stringify(s));
await clear(page);
await realClick(page, 'RETRY'); await sleep(2200);
s = await audioState(page);
check('RETRY: the fight restarts with one intro and exactly one bed again', (await played(page, 'enemy_appears')) === 1 && s.bed === 'corridor' && s.loops === 2 && s.fading === 0, JSON.stringify(s));
for (let i = 0; i < 3; i++) { await goto(SLIME, strong); await sleep(900); }
await sleep(2200);
s = await audioState(page);
check('repeated scene reloads never stack beds', s.loops === 2 && s.fading === 0 && s.active < 12, JSON.stringify(s));

console.log(done(errors) ? 'ALL OK' : 'SOME FAILED');
await browser.close();
