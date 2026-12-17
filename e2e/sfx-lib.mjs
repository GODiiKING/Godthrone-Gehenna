// Shared helpers for the sound tests (sfx.mjs, sfx-boss.mjs). They observe what the page really does: which cues the AudioManager
// was asked to play (and whether they started) and how many Web Audio sources are alive. They cannot judge how anything SOUNDS.
import { launch, sleep } from './lib.mjs';

export const INSTRUMENT = () => {
  const w = (window.__a = { ctxs: 0, alive: 0, loops: 0, starts: 0, calls: [] });
  const AC = window.AudioContext;
  if (AC) { window.AudioContext = function (...a) { const c = new AC(...a); w.ctxs++; return c; }; window.AudioContext.prototype = AC.prototype; }
  const wrap = (P) => { const st = P.start; P.start = function (...a) {
    const loop = this.loop === true; w.alive++; w.starts++; if (loop) w.loops++;
    this.addEventListener('ended', () => { w.alive--; if (loop) w.loops--; });
    return st.apply(this, a); }; };
  if (window.OscillatorNode) wrap(OscillatorNode.prototype);
  if (window.AudioBufferSourceNode) wrap(AudioBufferSourceNode.prototype);
};
// after the page is loaded: log every audio.sfx() request with its result
export const HOOK = () => {
  const a = window.__game.audio, o = a.sfx.bind(a);
  a.sfx = (id, p) => { const r = o(id, p); window.__a.calls.push({ id, p: p || null, r }); return r; };
};

export async function open(opts = {}) {
  const { browser, page, errors } = await launch(1280, 720);
  await page.evaluateOnNewDocument(opts.init ?? INSTRUMENT);
  await page.goto('http://localhost:4173/?e2e', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.setItem('godthrone-gehenna:settings', JSON.stringify({ textSpeed: 100, autoForward: 0.5 })));
  await page.reload({ waitUntil: 'networkidle0' });
  if (!opts.noHook) await page.evaluate(HOOK);
  await sleep(500);
  return { browser, page, errors };
}
// real mouse click on a button by its text (a synthetic .click() would not count as a user gesture)
export async function realClick(page, text) {
  const pt = await page.evaluate((t) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim().toLowerCase() === t.toLowerCase() && !x.disabled); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, text);
  if (!pt) throw new Error('button not found: ' + text);
  await page.mouse.click(pt.x, pt.y);
}
export const hover = async (page, text) => {
  const pt = await page.evaluate((t) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim().toLowerCase() === t.toLowerCase() && !x.disabled); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, text);
  await page.mouse.move(pt.x - 30, pt.y - 30); await page.mouse.move(pt.x, pt.y);
};
export const played = (page, id) => page.evaluate((i) => window.__a.calls.filter((c) => c.id === i && c.r).length, id);
export const asked = (page, id) => page.evaluate((i) => window.__a.calls.filter((c) => c.id === i).length, id);
export const paramsOf = (page, id) => page.evaluate((i) => window.__a.calls.filter((c) => c.id === i && c.r).map((c) => c.p), id);
export const clear = (page) => page.evaluate(() => { window.__a.calls.length = 0; });
export const audioState = (page) => page.evaluate(() => { const a = window.__game.audio; return { bed: a.bed?.id ?? null, fading: a.fading.size, paused: a.ambPaused, ctx: a.ctx?.state ?? null, amb: a.buses ? +a.buses.amb.gain.value.toFixed(4) : null, effects: a.buses ? +a.buses.effects.gain.value.toFixed(4) : null, ui: a.buses ? +a.buses.ui.gain.value.toFixed(4) : null, loops: window.__a.loops, ctxs: window.__a.ctxs, active: a.sfxActive }; });
export const settle = (ms = 2300) => sleep(ms);

export function reporter() {
  const res = []; let fails = 0;
  const check = (n, ok, x = '') => { res.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? '   [' + x + ']' : ''}`); if (!ok) fails++; };
  const done = (errors) => { console.log(res.join('\n')); console.log(`\n==== ${res.length - fails} passed, ${fails} failed ====`); console.log('ERRORS:', errors.length ? errors : 'none'); return fails === 0 && errors.length === 0; };
  return { check, done };
}
// wait until a condition holds (polls the page)
export async function until(page, fn, arg, ms = 60000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(150); } return false; }

// Output metering: an analyser tapped on a bus measures what is REALLY sent to the speakers (post volume), which is a stronger
// check than reading gain values (an idle gain node's .value goes stale in Chrome because it is not processed).
export const tap = (page) => page.evaluate(() => {
  const a = window.__game.audio; window.__an = {};
  // The analyser stops processing (and keeps its last buffer) when its input is silent, so each bus also gets an inaudible (-100 dB) tone
  // that keeps the analyser refreshing. It is far below every real sound and only exists in the test page.
  ['effects', 'ui', 'amb'].forEach((b) => { const an = a.ctx.createAnalyser(); an.fftSize = 32768; a.buses[b].connect(an); window.__an[b] = an;
    const o = a.ctx.createOscillator(), g = a.ctx.createGain(); g.gain.value = 1e-5; o.connect(g); g.connect(a.buses[b]); o.start(); });   // 0.74 s window
  window.__peak = (bus) => { const an = window.__an[bus], buf = new Float32Array(an.fftSize); an.getFloatTimeDomainData(buf); let m = 0; for (const x of buf) m = Math.max(m, Math.abs(x)); return m; };
});
// trigger a cue, wait for it to finish, and read the peak that reached the speakers on its bus (the window still holds the whole cue)
export const measure = async (page, cue, bus, params = {}) => { await page.evaluate((cue, params) => { const a = window.__game.audio; a.coolAt.clear(); a.sfx(cue, params); }, cue, params); await sleep(500); return +(await page.evaluate((bus) => window.__peak(bus), bus)).toFixed(5); };
export const ambPeak = async (page) => { await sleep(900); return page.evaluate(() => window.__peak('amb')); };   // after a settings change the old signal has left the window
