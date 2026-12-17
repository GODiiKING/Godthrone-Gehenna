import { ENEMY_SFX } from '../../data/audio/sfx.js';

// Procedural sound synthesis for Godthrone: Gehenna (Web Audio). Pure graph building: no playback policy, no settings.
// Palette (docs/AUDIO.md): digital static (sample-and-hold noise with dropouts), hollow low tones, stretched inharmonic partials.
//
// One-shot recipe : (ctx, out, t, p) -> duration in seconds
//   ctx : AudioContext (or OfflineAudioContext, so the recipes can be rendered and measured outside the browser)
//   out : GainNode the recipe connects into (the manager sets its level and disconnects it afterwards)
//   t   : start time;  p = { pitch, gain, ...cue params }  (pitch 1 = none; params such as { enemy: 'reaper1' })
// Bed : createBed(ctx, out, id) -> dispose()   (continuous ambience; the manager fades `out`)
// Every source has an explicit stop time and disconnects itself when it ends.

const rand = (a, b) => a + Math.random() * (b - a);
const family = (p) => ENEMY_SFX[p.enemy] ?? { family: 'generic' };

// ---------- noise ----------
const cache = new WeakMap();
function noise(ctx, kind) {
  let byKind = cache.get(ctx);
  if (!byKind) { byKind = {}; cache.set(ctx, byKind); }
  if (byKind[kind]) return byKind[kind];
  const len = Math.floor(ctx.sampleRate * 3);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  if (kind === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
  } else if (kind === 'static') {
    // "reality bleeding into static": white noise held for random short stretches (stepped, crunchy) with occasional dropouts
    let i = 0;
    while (i < len) {
      const hold = Math.floor(rand(6, 40)), v = Math.random() * 2 - 1;
      const drop = Math.random() < 0.06;
      for (let k = 0; k < hold && i < len; k++, i++) d[i] = drop ? 0 : v;
    }
  } else {   // 'crackle': sparse decaying spikes
    for (let i = 0; i < len; i++) if (Math.random() < 0.0007) { const a = (Math.random() < 0.5 ? -1 : 1) * rand(0.4, 1); for (let k = 0; k < 90 && i + k < len; k++) d[i + k] += a * Math.exp(-k / 18); }
  }
  byKind[kind] = buf;
  return buf;
}

// ---------- graph helpers ----------
const free = (src, nodes) => { src.onended = () => nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } }); };

/** Enveloped oscillator: attack then exponential decay; optional low-pass. */
function tone(ctx, out, t, o) {
  const osc = ctx.createOscillator(), g = ctx.createGain(), nodes = [osc, g];
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
  const att = o.attack === undefined ? 0.005 : o.attack;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.peak, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  osc.connect(g);
  let tail = g;
  if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); tail = f; nodes.push(f); }
  tail.connect(out);
  free(osc, nodes); osc.start(t); osc.stop(t + o.dur + 0.03);
}

/** Filtered noise burst (kind: 'pink' | 'static' | 'crackle'); `f1` sweeps the filter, `attack` shapes a swell. */
function burst(ctx, out, t, o) {
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise(ctx, o.kind || 'pink');
  f.type = o.type || 'bandpass'; f.Q.value = o.q || 0.8;
  f.frequency.setValueAtTime(o.freq, t);
  if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
  const att = o.attack === undefined ? 0.004 : o.attack;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.peak, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  src.connect(f); f.connect(g); g.connect(out);
  free(src, [src, f, g]); src.start(t, rand(0, 2.5)); src.stop(t + o.dur + 0.03);
}

/** A struck "hollow metal" sound: stretched inharmonic partials with individual decays (not a bright bell). */
function ring(ctx, out, t, o) {
  const ratios = o.ratios || [1, 2.76, 5.4];
  ratios.forEach((r, i) => tone(ctx, out, t, { f0: o.f * r * (o.pitch || 1), dur: o.dur / (1 + i * 0.7), peak: o.peak / (1 + i * 0.9), attack: o.attack || 0.003, lp: o.lp }));
}

/** A slow pad: tones that swell in and fade out (healing, resolution). */
function swell(ctx, out, t, o) {
  const g = ctx.createGain(), nodes = [g];
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.peak, t + o.attack); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  let tail = g;
  if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); tail = f; nodes.push(f); }
  tail.connect(out);
  o.freqs.forEach((fq, i) => {
    const osc = ctx.createOscillator(); osc.type = o.type || 'triangle'; osc.frequency.value = fq; osc.connect(g); nodes.push(osc);
    osc.start(t); osc.stop(t + o.dur + 0.03); if (i === 0) free(osc, nodes);
  });
}

/** A static stutter: sample-and-hold noise gated in steps (the "glitch" of a reality tear). */
function stutter(ctx, out, t, o) {
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise(ctx, 'static'); f.type = 'bandpass'; f.frequency.value = o.freq; f.Q.value = o.q || 0.7;
  g.gain.setValueAtTime(0.0001, t);
  const steps = o.steps || 6;
  for (let i = 0; i < steps; i++) {
    const a = t + (o.dur * i) / steps, on = Math.random() < 0.75;
    g.gain.setValueAtTime(on ? o.peak * (1 - i / (steps * 1.4)) : 0.0001, a);
  }
  g.gain.setValueAtTime(0.0001, t + o.dur);
  src.connect(f); f.connect(g); g.connect(out);
  free(src, [src, f, g]); src.start(t, rand(0, 2.5)); src.stop(t + o.dur + 0.03);
}

// Phrygian centre: D3 146.8 / Eb3 155.6 / A3 220 / D4 293.7
const D3 = 146.8, A3 = 220;

// ---------- one-shot recipes ----------
export const RECIPES = {
  // ===== interface: low triangle embers + a speck of static =====
  uiHover(ctx, out, t, p) { burst(ctx, out, t, { kind: 'static', type: 'lowpass', freq: 2500, dur: 0.025, peak: 0.12 }); tone(ctx, out, t, { type: 'triangle', f0: 392 * p.pitch, dur: 0.05, peak: 0.07, lp: 900 }); return 0.08; },
  uiConfirm(ctx, out, t, p) { burst(ctx, out, t, { kind: 'static', freq: 1800, q: 1.5, dur: 0.03, peak: 0.18 }); tone(ctx, out, t, { type: 'triangle', f0: D3 * p.pitch, dur: 0.12, peak: 0.32, lp: 900 }); tone(ctx, out, t + 0.07, { type: 'triangle', f0: A3 * p.pitch, dur: 0.2, peak: 0.28, lp: 900 }); return 0.3; },
  uiBack(ctx, out, t, p) { tone(ctx, out, t, { type: 'triangle', f0: A3 * p.pitch, dur: 0.1, peak: 0.28, lp: 900 }); tone(ctx, out, t + 0.07, { type: 'triangle', f0: D3 * p.pitch, dur: 0.2, peak: 0.3, lp: 800 }); return 0.3; },
  uiOpen(ctx, out, t) { burst(ctx, out, t, { kind: 'static', freq: 250, f1: 900, q: 1.2, dur: 0.2, peak: 0.16, attack: 0.1 }); tone(ctx, out, t, { type: 'triangle', f0: 110, f1: 165, dur: 0.2, peak: 0.3, lp: 700 }); return 0.25; },
  uiClose(ctx, out, t) { burst(ctx, out, t, { kind: 'static', freq: 900, f1: 250, q: 1.2, dur: 0.2, peak: 0.14, attack: 0.05 }); tone(ctx, out, t, { type: 'triangle', f0: 165, f1: 100, dur: 0.22, peak: 0.28, lp: 700 }); return 0.25; },
  uiTab(ctx, out, t, p) { burst(ctx, out, t, { kind: 'static', type: 'lowpass', freq: 2000, dur: 0.02, peak: 0.15 }); tone(ctx, out, t, { type: 'triangle', f0: 185 * p.pitch, f1: 160, dur: 0.07, peak: 0.28, lp: 700 }); return 0.1; },
  uiToggleOn(ctx, out, t) { tone(ctx, out, t, { type: 'triangle', f0: 196, dur: 0.08, peak: 0.28, lp: 900 }); tone(ctx, out, t + 0.06, { type: 'triangle', f0: 261.6, dur: 0.14, peak: 0.28, lp: 900 }); return 0.22; },
  uiToggleOff(ctx, out, t) { tone(ctx, out, t, { type: 'triangle', f0: 261.6, dur: 0.08, peak: 0.26, lp: 900 }); tone(ctx, out, t + 0.06, { type: 'triangle', f0: 196, dur: 0.14, peak: 0.26, lp: 800 }); return 0.22; },
  uiRewind(ctx, out, t) { burst(ctx, out, t, { kind: 'static', freq: 3000, f1: 400, q: 1, dur: 0.26, peak: 0.2, attack: 0.02 }); tone(ctx, out, t, { type: 'triangle', f0: 260, f1: 110, dur: 0.24, peak: 0.2, lp: 800 }); return 0.3; },
  // START GAME: sub hit, a tear of static, a hollow ring on D
  uiStart(ctx, out, t) {
    tone(ctx, out, t, { f0: 70, f1: 38, dur: 0.6, peak: 0.55 });
    stutter(ctx, out, t, { freq: 1400, dur: 0.45, peak: 0.22, steps: 8 });
    ring(ctx, out, t + 0.04, { f: D3, dur: 1.4, peak: 0.3, lp: 1500 });
    return 1.5;
  },
  // "Items received": a slow, hollow, low strike with settling dust - a relic, not a chime
  relicReceive(ctx, out, t) {
    ring(ctx, out, t, { f: 110, ratios: [1, 2.4, 3.9, 5.8], dur: 1.8, peak: 0.34, lp: 1800 });
    burst(ctx, out, t + 0.1, { kind: 'crackle', type: 'highpass', freq: 2500, dur: 1.2, peak: 0.12, attack: 0.05 });
    return 2;
  },
  ending(ctx, out, t) { swell(ctx, out, t, { freqs: [D3, D3 * 1.007, A3], dur: 3, peak: 0.16, attack: 1, lp: 600 }); burst(ctx, out, t, { kind: 'static', freq: 800, dur: 2.5, peak: 0.05, attack: 1 }); return 3.2; },

  // ===== combat =====
  // initiating an attack; each attacker has its own motion
  swing(ctx, out, t, p) {
    const f = family(p).family;
    if (f === 'slime') { burst(ctx, out, t, { type: 'lowpass', freq: 500, f1: 250, dur: 0.22, peak: 0.28, attack: 0.05 }); tone(ctx, out, t, { f0: 320 * p.pitch, f1: 110, dur: 0.18, peak: 0.28 }); return 0.3; }
    if (f === 'ratwolf') { [0, 0.07].forEach((d) => burst(ctx, out, t + d, { freq: 2600, f1: 1100, q: 1.4, dur: 0.07, peak: 0.3 })); tone(ctx, out, t, { f0: 130, f1: 80, dur: 0.12, peak: 0.2 }); return 0.2; }
    if (f === 'reaper') { burst(ctx, out, t, { freq: 500, f1: 3200, q: 1.5, dur: 0.34, peak: 0.3, attack: 0.12 }); burst(ctx, out, t, { kind: 'static', freq: 4500, dur: 0.3, peak: 0.07, attack: 0.1 }); tone(ctx, out, t + 0.1, { f0: 85, f1: 60, dur: 0.25, peak: 0.3 }); return 0.42; }
    if (f === 'moloch') { burst(ctx, out, t, { kind: 'static', freq: 900, dur: 0.4, peak: 0.28, attack: 0.25 }); tone(ctx, out, t, { f0: 130, f1: 50, dur: 0.45, peak: 0.4, attack: 0.15 }); ring(ctx, out, t + 0.2, { f: 233 * p.pitch, dur: 0.6, peak: 0.12, lp: 1400 }); return 0.7; }
    // the player (Joker): a quick, neutral strike
    burst(ctx, out, t, { freq: 900, f1: 2600, q: 1.1, dur: 0.14, peak: 0.28, attack: 0.03 }); tone(ctx, out, t + 0.04, { f0: 170, f1: 90, dur: 0.1, peak: 0.25 }); return 0.22;
  },
  // landing a blow on the enemy (by enemy family)
  strike(ctx, out, t, p) {
    const f = family(p).family;
    if (f === 'slime') { burst(ctx, out, t, { type: 'lowpass', freq: 800, f1: 180, dur: 0.16, peak: 0.45 }); tone(ctx, out, t, { f0: 230 * p.pitch, f1: 70, dur: 0.14, peak: 0.45 }); return 0.22; }
    if (f === 'ratwolf') { tone(ctx, out, t, { f0: 140 * p.pitch, f1: 58, dur: 0.14, peak: 0.6 }); burst(ctx, out, t, { type: 'lowpass', freq: 1000, f1: 300, dur: 0.1, peak: 0.4 }); return 0.2; }
    if (f === 'reaper') { burst(ctx, out, t, { freq: 1800, q: 3, dur: 0.06, peak: 0.4 }); tone(ctx, out, t, { f0: 190 * p.pitch, f1: 100, dur: 0.12, peak: 0.45 }); tone(ctx, out, t, { f0: 95, dur: 0.3, peak: 0.25, lp: 400 }); return 0.35; }
    if (f === 'moloch') { ring(ctx, out, t, { f: 180 * p.pitch, dur: 0.6, peak: 0.4, lp: 3000 }); burst(ctx, out, t, { kind: 'static', freq: 2000, q: 1, dur: 0.05, peak: 0.35 }); tone(ctx, out, t, { f0: 110, f1: 55, dur: 0.15, peak: 0.4 }); return 0.7; }
    tone(ctx, out, t, { f0: 140 * p.pitch, f1: 60, dur: 0.14, peak: 0.55 }); burst(ctx, out, t, { type: 'lowpass', freq: 1000, f1: 300, dur: 0.1, peak: 0.4 }); return 0.2;
  },
  // Joker is hit; the attacker flavours the thud
  hurt(ctx, out, t, p) {
    tone(ctx, out, t, { f0: 105 * p.pitch, f1: 42, dur: 0.28, peak: 0.7 });
    burst(ctx, out, t, { kind: 'static', type: 'lowpass', freq: 1500, f1: 400, dur: 0.16, peak: 0.3 });
    const f = family(p).family;
    if (f === 'reaper') burst(ctx, out, t + 0.05, { kind: 'static', freq: 3800, dur: 0.35, peak: 0.1, attack: 0.1 });         // drain
    else if (f === 'moloch') ring(ctx, out, t, { f: 156 * p.pitch, dur: 0.7, peak: 0.2, lp: 1400 });                            // curse
    else if (f === 'slime') burst(ctx, out, t, { type: 'lowpass', freq: 600, f1: 200, dur: 0.2, peak: 0.25 });                // wet
    return 0.5;
  },
  // Defense too strong: a dull, closed clank (stretched partials, low-passed, no shimmer)
  deflect(ctx, out, t, p) { ring(ctx, out, t, { f: 420 * p.pitch, ratios: [1, 2.3, 4.1], dur: 0.25, peak: 0.28, lp: 1800 }); burst(ctx, out, t, { freq: 2200, q: 2, dur: 0.02, peak: 0.25 }); return 0.3; },
  // an enemy steps into the fight
  appears(ctx, out, t, p) {
    const fam = family(p);
    if (fam.family === 'slime') { burst(ctx, out, t, { type: 'lowpass', freq: 400, f1: 200, dur: 0.4, peak: 0.3, attack: 0.15 }); [0, 0.15, 0.3].forEach((d) => tone(ctx, out, t + d, { f0: rand(160, 260), f1: 70, dur: 0.1, peak: 0.2 })); return 0.5; }
    if (fam.family === 'ratwolf') { [0, 0.09, 0.2, 0.28].forEach((d) => burst(ctx, out, t + d, { freq: 2400, f1: 1200, q: 1.4, dur: 0.06, peak: 0.25 })); tone(ctx, out, t, { f0: 95, f1: 70, dur: 0.35, peak: 0.2, attack: 0.05 }); return 0.5; }
    if (fam.family === 'reaper') { burst(ctx, out, t, { kind: 'static', freq: 2800, dur: 0.8, peak: 0.16, attack: 0.5 }); ring(ctx, out, t + 0.3, { f: 98, ratios: [1, 2.5, 4.2], dur: 1.2, peak: 0.25, lp: 1500 }); tone(ctx, out, t, { f0: 55, dur: 0.9, peak: 0.25, attack: 0.4 }); return 1.5; }
    if (fam.family === 'moloch') {
      // boss presence: a sub swell, a tear of static and a rising hollow ring; phase 2 is lower, more violent, with a second ring a tritone away
      const two = fam.phase === 2;
      tone(ctx, out, t, { f0: two ? 38 : 45, dur: 2.4, peak: 0.6, attack: 1.2 });
      burst(ctx, out, t, { kind: 'static', freq: 600, f1: 2200, q: 0.8, dur: 1.8, peak: 0.3, attack: 1.1 });
      stutter(ctx, out, t + 0.9, { freq: 1500, dur: two ? 1 : 0.6, peak: 0.3, steps: two ? 10 : 6 });
      ring(ctx, out, t + 1.2, { f: two ? 98 : 110, ratios: [1, 2.76, 5.4, 8.9], dur: 2.4, peak: 0.45, lp: 2200 });
      if (two) ring(ctx, out, t + 1.3, { f: 98 * 1.414, dur: 2, peak: 0.25, lp: 1800 });
      return 3.9;
    }
    tone(ctx, out, t, { f0: 80, dur: 0.5, peak: 0.3, attack: 0.2 }); return 0.6;
  },
  // an enemy is defeated (Moloch phase 1 is a reality tear / phase break, phase 2 the collapse)
  fall(ctx, out, t, p) {
    const fam = family(p);
    if (fam.family === 'slime') { burst(ctx, out, t, { type: 'lowpass', freq: 900, f1: 120, dur: 0.6, peak: 0.4, attack: 0.03 }); [0, 0.14, 0.31, 0.5].forEach((d) => tone(ctx, out, t + d, { f0: rand(150, 330), f1: 60, dur: 0.1, peak: 0.22 })); return 0.7; }
    if (fam.family === 'ratwolf') { tone(ctx, out, t, { f0: 120, f1: 45, dur: 0.3, peak: 0.6 }); burst(ctx, out, t + 0.05, { type: 'lowpass', freq: 500, f1: 150, dur: 0.5, peak: 0.3, attack: 0.1 }); return 0.7; }
    if (fam.family === 'reaper') { burst(ctx, out, t, { kind: 'static', freq: 3500, f1: 600, dur: 0.9, peak: 0.28, attack: 0.02 }); tone(ctx, out, t, { type: 'triangle', f0: 220, f1: 98, dur: 0.8, peak: 0.25, lp: 800 }); stutter(ctx, out, t + 0.1, { freq: 2200, dur: 0.6, peak: 0.12, steps: 6 }); return 1; }
    if (fam.family === 'moloch' && fam.phase === 1) {
      tone(ctx, out, t, { f0: 90, f1: 40, dur: 1, peak: 0.55 });
      stutter(ctx, out, t, { freq: 1800, dur: 1.1, peak: 0.34, steps: 10 });
      ring(ctx, out, t + 0.05, { f: 130, dur: 1.2, peak: 0.3, lp: 2200 });
      return 1.4;
    }
    if (fam.family === 'moloch') {
      tone(ctx, out, t, { f0: 70, f1: 28, dur: 2, peak: 0.65, attack: 0.02 });
      burst(ctx, out, t, { kind: 'static', freq: 2500, f1: 200, q: 0.7, dur: 2.2, peak: 0.34, attack: 0.02 });
      stutter(ctx, out, t + 0.2, { freq: 1700, dur: 1.4, peak: 0.28, steps: 12 });
      ring(ctx, out, t + 0.1, { f: 110, ratios: [1, 2.76, 5.4], dur: 2.8, peak: 0.35, lp: 2000 });
      return 3;
    }
    tone(ctx, out, t, { f0: 120, f1: 45, dur: 0.3, peak: 0.5 }); return 0.4;
  },

  // ----- items: one distinct sound per effect -----
  itemUse(ctx, out, t, p) { burst(ctx, out, t, { freq: 1500 * p.pitch, q: 1, dur: 0.07, peak: 0.22 }); tone(ctx, out, t, { type: 'triangle', f0: 200, dur: 0.06, peak: 0.15, lp: 800 }); return 0.1; },
  // Devil's Brownies / Blood Vial: a low warm swell with static settling (not a chime)
  itemHeal(ctx, out, t) { swell(ctx, out, t, { freqs: [D3, A3], dur: 1, peak: 0.28, attack: 0.35, lp: 650 }); burst(ctx, out, t + 0.1, { kind: 'crackle', type: 'highpass', freq: 3000, dur: 0.7, peak: 0.1, attack: 0.1 }); return 1.1; },
  // One Above All (void blast) / the spear (hurled)
  itemHarm(ctx, out, t, p) {
    if (p.item === 'spear') { burst(ctx, out, t, { freq: 3200, f1: 800, q: 1.3, dur: 0.16, peak: 0.34, attack: 0.02 }); tone(ctx, out, t + 0.12, { f0: 130, f1: 60, dur: 0.15, peak: 0.45 }); ring(ctx, out, t + 0.13, { f: 300, ratios: [1, 2.3, 4.1], dur: 0.4, peak: 0.25, lp: 2500 }); return 0.6; }
    tone(ctx, out, t, { f0: 95, f1: 38, dur: 0.45, peak: 0.6, attack: 0.03 });
    stutter(ctx, out, t, { freq: 1600, dur: 0.35, peak: 0.3, steps: 7 });
    ring(ctx, out, t + 0.05, { f: 146.8, dur: 0.9, peak: 0.3, lp: 2000 });
    return 1;
  },
  // Kief of the Void: a creeping smoke hiss
  itemIllness(ctx, out, t) { burst(ctx, out, t, { freq: 1400, f1: 500, q: 0.9, dur: 0.7, peak: 0.28, attack: 0.25 }); tone(ctx, out, t + 0.1, { f0: 180, f1: 70, dur: 0.6, peak: 0.22, lp: 600 }); return 0.8; },
  // Thousand-Faced: static clearing away to a settled low tone
  itemCure(ctx, out, t) { burst(ctx, out, t, { kind: 'static', freq: 3200, f1: 500, q: 0.8, dur: 0.5, peak: 0.22, attack: 0.02 }); swell(ctx, out, t + 0.3, { freqs: [196, 293.7], dur: 0.8, peak: 0.2, attack: 0.25, lp: 700 }); return 1.1; },
  // Abysmal Sight: a slow opening resonance rising out of the dark
  itemAnalyze(ctx, out, t) { burst(ctx, out, t, { freq: 300, f1: 2000, q: 4, dur: 0.6, peak: 0.2, attack: 0.4 }); tone(ctx, out, t, { type: 'sawtooth', f0: 110, f1: 165, dur: 0.9, peak: 0.18, attack: 0.5, lp: 500 }); ring(ctx, out, t + 0.4, { f: 220, ratios: [1, 1.5, 2.76], dur: 0.7, peak: 0.12, lp: 1500 }); return 1; },
  // Carnage Enigma: a rising surge
  itemBuff(ctx, out, t) { tone(ctx, out, t, { type: 'sawtooth', f0: 110, f1: 220, dur: 0.6, peak: 0.28, attack: 0.3, lp: 700 }); tone(ctx, out, t, { f0: 55, dur: 0.7, peak: 0.4, attack: 0.3 }); burst(ctx, out, t + 0.2, { kind: 'static', freq: 1200, dur: 0.4, peak: 0.15, attack: 0.2 }); return 0.8; },
  // Azazeal: a curse - a descending dissonant pair
  itemDebuff(ctx, out, t) { swell(ctx, out, t, { freqs: [220, 233], dur: 0.9, peak: 0.25, attack: 0.1, lp: 800, type: 'sawtooth' }); tone(ctx, out, t, { f0: 233, f1: 110, dur: 0.8, peak: 0.2, lp: 700 }); burst(ctx, out, t, { kind: 'static', freq: 1000, f1: 300, dur: 0.6, peak: 0.12 }); return 1; },
  itemFail(ctx, out, t) { burst(ctx, out, t, { type: 'lowpass', freq: 500, dur: 0.14, peak: 0.3 }); tone(ctx, out, t, { f0: 110, f1: 80, dur: 0.12, peak: 0.25 }); return 0.2; },
  illnessTick(ctx, out, t, p) { tone(ctx, out, t, { f0: 85 * p.pitch, f1: 55, dur: 0.22, peak: 0.45 }); burst(ctx, out, t, { type: 'lowpass', freq: 600, f1: 250, dur: 0.18, peak: 0.22 }); return 0.3; },

  // ----- fleeing -----
  fleeTry(ctx, out, t) { [0, 0.08, 0.16, 0.24].forEach((d, i) => { burst(ctx, out, t + d, { type: 'lowpass', freq: 900 - i * 40, dur: 0.06, peak: 0.28 }); tone(ctx, out, t + d, { f0: 100, f1: 70, dur: 0.05, peak: 0.2 }); }); return 0.35; },
  fleeOk(ctx, out, t) { burst(ctx, out, t, { freq: 2400, f1: 500, q: 0.8, dur: 0.8, peak: 0.22, attack: 0.05 }); tone(ctx, out, t, { f0: 140, f1: 70, dur: 0.6, peak: 0.2 }); return 0.9; },
  fleeFail(ctx, out, t) { tone(ctx, out, t, { f0: 110, f1: 55, dur: 0.22, peak: 0.5 }); burst(ctx, out, t, { type: 'lowpass', freq: 700, dur: 0.15, peak: 0.3 }); return 0.3; },
  fleeDenied(ctx, out, t) { tone(ctx, out, t, { f0: 90, f1: 64, dur: 0.35, peak: 0.5, lp: 400 }); ring(ctx, out, t, { f: 146.8, dur: 0.6, peak: 0.2, lp: 1200 }); return 0.7; },

  // ----- outcomes -----
  playerDown(ctx, out, t) { tone(ctx, out, t, { f0: 95, f1: 35, dur: 0.7, peak: 0.6 }); burst(ctx, out, t, { kind: 'static', freq: 1500, f1: 200, dur: 0.8, peak: 0.25 }); return 0.9; },
  // restrained: a low resolved chord with static drifting off (no fanfare)
  victory(ctx, out, t) { swell(ctx, out, t, { freqs: [D3, A3, 293.7], dur: 1.6, peak: 0.24, attack: 0.4, lp: 700 }); burst(ctx, out, t, { kind: 'static', freq: 2200, f1: 300, dur: 1.2, peak: 0.07, attack: 0.1 }); return 1.8; },
  // two rising hollow strikes with dust, never a sparkle
  levelUp(ctx, out, t) { ring(ctx, out, t, { f: 146.8, ratios: [1, 2.4, 3.9], dur: 0.9, peak: 0.32, lp: 1800 }); ring(ctx, out, t + 0.22, { f: 220, ratios: [1, 2.4, 3.9], dur: 1.1, peak: 0.3, lp: 1800 }); burst(ctx, out, t + 0.1, { kind: 'crackle', type: 'highpass', freq: 3000, dur: 1, peak: 0.1, attack: 0.05 }); return 1.4; },
  // game over: static swallows everything
  defeat(ctx, out, t) {
    tone(ctx, out, t, { f0: 65, f1: 28, dur: 2.2, peak: 0.55, attack: 0.05 });
    burst(ctx, out, t, { kind: 'static', freq: 2600, f1: 160, q: 0.7, dur: 2.6, peak: 0.3, attack: 0.3 });
    stutter(ctx, out, t + 0.3, { freq: 1800, dur: 1.6, peak: 0.2, steps: 12 });
    ring(ctx, out, t, { f: 98, dur: 2.6, peak: 0.25, lp: 1500 });
    return 3;
  },

  // ===== story / world =====
  // Line 4, "reality bleeding into static": the signature of the game. A sub drop, static that tears open in steps, a hollow ring.
  staticBleed(ctx, out, t) {
    tone(ctx, out, t, { f0: 60, f1: 36, dur: 1.8, peak: 0.45, attack: 0.5 });
    burst(ctx, out, t, { kind: 'static', freq: 500, f1: 3500, q: 0.8, dur: 1.7, peak: 0.24, attack: 1 });
    stutter(ctx, out, t + 0.7, { freq: 2200, dur: 1.1, peak: 0.22, steps: 9 });
    ring(ctx, out, t + 0.9, { f: 130.8, dur: 1.6, peak: 0.22, lp: 2000 });
    return 2.6;
  },
  // two soft steps on dust (stand-in for a footstep recording)
  mapWalk(ctx, out, t, p) {
    [0, 0.31].forEach((d, i) => {
      const s = t + d, pitch = p.pitch * (i ? 0.93 : 1);
      burst(ctx, out, s, { type: 'lowpass', freq: 800 * pitch, f1: 300, dur: 0.1, peak: 0.35 });
      tone(ctx, out, s, { f0: 92 * pitch, f1: 55, dur: 0.07, peak: 0.28 });
      burst(ctx, out, s + 0.01, { type: 'highpass', freq: 3500, dur: 0.05, peak: 0.06 });
    });
    return 0.5;
  },
  // Campfire: a handful of crackles and a low warm swell
  campfireRest(ctx, out, t) {
    swell(ctx, out, t, { freqs: [D3, A3, D3 * 2], dur: 2.4, peak: 0.2, attack: 0.9, lp: 520 });
    for (let i = 0; i < 14; i++) burst(ctx, out, t + rand(0, 1.9), { kind: 'crackle', type: 'bandpass', freq: rand(1800, 4200), q: 1.5, dur: rand(0.03, 0.08), peak: rand(0.15, 0.3) });
    return 2.6;
  },
  // the tower shifting somewhere above: a slow, low groan (rare)
  towerGroan(ctx, out, t, p) {
    tone(ctx, out, t, { type: 'sawtooth', f0: 62 * p.pitch, f1: 52 * p.pitch, dur: 2.6, peak: 0.3, attack: 1, lp: 180 });
    burst(ctx, out, t + 0.3, { freq: 220, f1: 150, q: 8, dur: 2, peak: 0.1, attack: 0.8 });
    return 2.8;
  },
  // a brief flicker of static (rare): reality fraying at the edges
  staticFlutter(ctx, out, t) { stutter(ctx, out, t, { freq: 2400, dur: 0.55, peak: 0.14, steps: 7 }); return 0.6; },
};

// ---------- ambience beds ----------
// A bed is built from looping layers; its gain structure is fixed here, the manager scales/fades the whole bed.
// Layers: { noise: 'pink'|'static'|'crackle', filters:[{type,freq,q}], gain, lfo?:{rate,depth,freq?} } and tones { f, gain }.
const BEDS = {
  // planet seen from above: a sub drone and a thread of static
  void: { tones: [{ f: 41.2, gain: 0.5 }, { f: 43, gain: 0.5 }], layers: [{ noise: 'static', filters: [{ type: 'highpass', freq: 5200 }], gain: 0.012, lfo: { rate: 0.09, depth: 0.7 } }] },
  // the ring: a ringing pair that beats slowly, with crackle
  portal: { tones: [{ f: 220, gain: 0.12 }, { f: 221.6, gain: 0.12 }, { f: 55, gain: 0.5 }], layers: [{ noise: 'crackle', filters: [{ type: 'bandpass', freq: 3500, q: 0.6 }], gain: 0.16, lfo: { rate: 0.13, depth: 0.5 } }, { noise: 'pink', filters: [{ type: 'lowpass', freq: 400 }], gain: 0.2 }] },
  // first corridor: cold hollow air
  corridor: { tones: [{ f: 55, gain: 0.45 }], layers: [{ noise: 'pink', filters: [{ type: 'lowpass', freq: 380 }], gain: 0.5 }, { noise: 'pink', filters: [{ type: 'bandpass', freq: 640, q: 1.2 }], gain: 0.12, lfo: { rate: 0.07, depth: 0.6 } }] },
  // long hall: bigger and lower, wind moving through
  hall: { tones: [{ f: 49, gain: 0.5 }, { f: 49.6, gain: 0.5 }], layers: [{ noise: 'pink', filters: [{ type: 'lowpass', freq: 240 }], gain: 0.6 }, { noise: 'pink', filters: [{ type: 'bandpass', freq: 500, q: 0.8 }], gain: 0.14, lfo: { rate: 0.06, depth: 0.7, freq: 160 } }] },
  // Moloch's hall: a restless occult drone (D / Eb beating a minor second) with a faint pulse of static
  ritual: { tones: [{ f: 73.4, gain: 0.5 }, { f: 77.8, gain: 0.4 }, { f: 110, gain: 0.25 }], layers: [{ noise: 'pink', filters: [{ type: 'lowpass', freq: 190 }], gain: 0.5 }, { noise: 'static', filters: [{ type: 'bandpass', freq: 1500, q: 0.7 }], gain: 0.02, lfo: { rate: 0.25, depth: 0.9 } }] },
  // the travel path: a void with a thin wind and sparse crackle
  path: { tones: [{ f: 46, gain: 0.35 }], layers: [{ noise: 'pink', filters: [{ type: 'bandpass', freq: 380, q: 0.7 }], gain: 0.3, lfo: { rate: 0.05, depth: 0.7, freq: 140 } }, { noise: 'crackle', filters: [{ type: 'bandpass', freq: 3000, q: 0.5 }], gain: 0.07 }] },
};

export const BED_IDS = Object.keys(BEDS);
export const BED_LEVEL = 0.025;   // overall trim of every bed (tuned by measurement)

export function createBed(ctx, out, id) {
  const def = BEDS[id];
  if (!def) return () => {};
  const nodes = [];
  const keep = (n) => { nodes.push(n); return n; };
  const bus = keep(ctx.createGain()); bus.gain.value = BED_LEVEL; bus.connect(out);
  def.tones.forEach((tn) => {
    const o = keep(ctx.createOscillator()), g = keep(ctx.createGain());
    o.type = 'sine'; o.frequency.value = tn.f; g.gain.value = tn.gain; o.connect(g); g.connect(bus); o.start();
  });
  def.layers.forEach((ly) => {
    const src = keep(ctx.createBufferSource()), g = keep(ctx.createGain());
    src.buffer = noise(ctx, ly.noise); src.loop = true; g.gain.value = ly.gain;
    let tail = src, first = null;
    ly.filters.forEach((fd) => { const f = keep(ctx.createBiquadFilter()); f.type = fd.type; f.frequency.value = fd.freq; f.Q.value = fd.q || 0.7; tail.connect(f); tail = f; first = first || f; });
    tail.connect(g); g.connect(bus); src.start(0, rand(0, 2));
    if (ly.lfo) {
      const l = keep(ctx.createOscillator()), d = keep(ctx.createGain());
      l.frequency.value = ly.lfo.rate * rand(0.9, 1.1); d.gain.value = ly.gain * ly.lfo.depth; l.connect(d); d.connect(g.gain); l.start();
      if (ly.lfo.freq && first) { const s = keep(ctx.createGain()); s.gain.value = ly.lfo.freq; l.connect(s); s.connect(first.frequency); }
    }
  });
  return () => nodes.forEach((n) => {
    try { if (n.stop) n.stop(); } catch (e) { /* not started / already stopped */ }
    try { n.disconnect(); } catch (e) { /* gone */ }
  });
}
