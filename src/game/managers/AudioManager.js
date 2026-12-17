import { DUCK_LEVEL, TRACKS } from '../../data/audio/music.js';
import { AMBIENCE_DUCK_UNDER_VOICE, AMBIENCE_FADE, ENEMY_SFX, MAX_CONCURRENT, REGIONS, SFX } from '../../data/audio/sfx.js';
import { RECIPES, createBed } from '../audio/recipes.js';

// Central audio: music (crossfaded, ducked under voice), voice lines, procedural effects + ambience (Web Audio), and file-based effects/ui sounds.
// Five channels as in the prototype's Sound settings: master, music, dialogue, effects, ui.
// Effects and ambience follow Master x Effects, interface sounds Master x UI. Nothing is created before the first click / key press.
const FADE_MS = 1500;
const TICK_MS = 50;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const secondsBetween = (lo, hi) => lo + Math.random() * (hi - lo);   // delay until the next rare background event

class AudioManager {
  constructor() {
    this.settings = null;
    this.tracks = new Map();      // trackId -> { id, el, level (0..1 fade), target }
    this.voice = null;            // { el, url, onEnd }
    this.voiceCache = new Map();  // url -> HTMLAudioElement (preloaded)
    this.duck = 1; this.duckTarget = 1;
    this.effects = new Set();
    this.wantedTrack = null;
    this.hiddenPaused = false;
    this.allowBackground = false;
    this.timer = null;
    this._unlock = null;
    // procedural effects + ambience (Web Audio); the context is created lazily after the first user gesture
    this.gestureSeen = false;
    this.ctx = null; this.buses = null;
    this.sfxActive = 0; this.coolAt = new Map(); this.warned = new Set();
    this.wantedAmbience = null; this.bed = null; this.fading = new Set(); this.ambPaused = false; this.eventsAllowed = true; this.eventTimer = null;
    this._watchGesture();
  }

  // ---- settings -------------------------------------------------------------------------------------------
  configure(settings) { this.settings = settings; this._apply(); }
  _master() { return this.settings ? this.settings.masterVolume / 100 : 1; }
  _channel(k) { return this.settings ? this.settings[k] / 100 : 1; }
  _apply() {
    this.tracks.forEach((t) => { t.el.volume = clamp01(this._master() * this._channel('musicVolume') * TRACKS[t.id].gain * t.level * this.duck); });
    if (this.voice) this.voice.el.volume = clamp01(this._master() * this._channel('dialogueVolume'));
    this.effects.forEach((a) => { a.volume = clamp01(this._master() * this._channel(a.dataset.channel === 'ui' ? 'uiVolume' : 'effectsVolume')); });
    this._applyBuses();
  }
  _ensureTimer() {
    if (this.timer) return;
    this.timer = setInterval(() => this._tick(), TICK_MS);
  }
  _tick() {
    const step = TICK_MS / FADE_MS;
    this.tracks.forEach((t, id) => {
      t.level += Math.sign(t.target - t.level) * Math.min(step, Math.abs(t.target - t.level));
      if (t.target === 0 && t.level <= 0.001) { t.el.pause(); this.tracks.delete(id); }
    });
    this.duck += Math.sign(this.duckTarget - this.duck) * Math.min(TICK_MS / 300, Math.abs(this.duckTarget - this.duck));
    this._apply();
    if (!this.tracks.size && this.duck === this.duckTarget && this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  // ---- music ----------------------------------------------------------------------------------------------
  playMusic(trackId) {
    this.wantedTrack = trackId;
    if (!trackId) { this.stopMusic(); return; }
    const cur = this.tracks.get(trackId);
    if (cur && cur.target === 1) return;                         // already playing this track
    this.tracks.forEach((t, id) => { if (id !== trackId) t.target = 0; });   // fade out the others
    const def = TRACKS[trackId];
    const el = cur?.el ?? new Audio(def.path);
    el.loop = true;
    const entry = cur ?? { id: trackId, el, level: 0, target: 1 };
    entry.target = 1; this.tracks.set(trackId, entry);
    el.volume = 0;
    el.play().then(() => this._ensureTimer()).catch(() => this._waitForGesture());
    this._ensureTimer();
  }
  stopMusic() { this.tracks.forEach((t) => { t.target = 0; }); this._ensureTimer(); }
  // Browsers block audio until the user interacts; retry on the first click/key.
  _waitForGesture() {
    if (this._unlock) return;
    this._unlock = () => {
      window.removeEventListener('pointerdown', this._unlock, true); window.removeEventListener('keydown', this._unlock, true); this._unlock = null;
      if (this.wantedTrack) { const id = this.wantedTrack; this.tracks.get(id)?.el.pause(); this.tracks.delete(id); this.playMusic(id); }
    };
    window.addEventListener('pointerdown', this._unlock, true); window.addEventListener('keydown', this._unlock, true);
  }

  // ---- voice ----------------------------------------------------------------------------------------------
  preloadVoice(lines) {
    lines.forEach((l) => {
      if (!l?.voice || this.voiceCache.has(l.voice)) return;
      const a = new Audio(); a.preload = 'auto'; a.src = l.voice; this.voiceCache.set(l.voice, a);
    });
  }
  // Plays a line's recording. `onEnd` fires when it finishes (or fails) so AUTO can wait for it. Returns true if a voice exists.
  playVoice(line, onEnd) {
    this.stopVoice();
    const url = line?.voice ?? null;
    if (!url) return false;
    const el = this.voiceCache.get(url) ?? new Audio(url);
    this.voiceCache.delete(url);
    el.currentTime = 0;
    const done = () => { if (this.voice?.el !== el) return; this.voice = null; this.duckTarget = 1; this._ensureTimer(); onEnd?.(); };
    el.onended = done; el.onerror = done;
    this.voice = { el, url };
    el.volume = clamp01(this._master() * this._channel('dialogueVolume'));
    this.duckTarget = DUCK_LEVEL; this._ensureTimer();
    el.play().catch(done);
    return true;
  }
  stopVoice() {
    if (!this.voice) return;
    const { el } = this.voice; this.voice = null; el.onended = null; el.onerror = null; el.pause();
    this.duckTarget = 1; this._ensureTimer();
  }
  pauseVoice() { this.voice?.el.pause(); }
  resumeVoice() { this.voice?.el.play().catch(() => {}); }

  // ---- effects / ui (no sounds supplied yet) ----------------------------------------------------------------
  play(channel, url) {
    const a = new Audio(url); a.dataset.channel = channel;
    a.volume = clamp01(this._master() * this._channel(channel === 'ui' ? 'uiVolume' : 'effectsVolume'));
    this.effects.add(a); a.addEventListener('ended', () => this.effects.delete(a));
    a.play().catch(() => this.effects.delete(a));
    return a;
  }

  // ---- procedural effects + ambience (Web Audio) ------------------------------------------------------------
  _warnOnce(key, msg) { if (this.warned.has(key)) return; this.warned.add(key); console.warn('[audio]', msg); }
  _watchGesture() {
    if (typeof window === 'undefined') return;
    const mark = () => { this.gestureSeen = true; if (this._context()) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); this._applyAmbience(); } };
    window.addEventListener('pointerdown', mark, true); window.addEventListener('keydown', mark, true);
  }
  /** The shared context, or null before the first gesture / without Web Audio. */
  _context() {
    if (this.ctx) return this.ctx;
    if (!this.gestureSeen) return null;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    try {
      const ctx = new AC();
      const comp = ctx.createDynamicsCompressor();      // safety net: stacked cues can never clip
      comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.25;
      comp.connect(ctx.destination);
      const mk = () => { const g = ctx.createGain(); g.gain.value = 0; g.connect(comp); return g; };
      this.ctx = ctx; this.buses = { effects: mk(), ui: mk(), amb: mk() };
      this._applyBuses(true);
    } catch (e) { this._warnOnce('ctx', `Sound effects unavailable: ${e.message}`); this.gestureSeen = false; this.ctx = null; return null; }
    return this.ctx;
  }
  _applyBuses(instant = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, tau = instant ? 0.001 : 0.03;
    const duckAmb = 1 - ((1 - this.duck) / (1 - DUCK_LEVEL)) * (1 - AMBIENCE_DUCK_UNDER_VOICE);   // follows the music duck while a voice line plays
    this.buses.effects.gain.setTargetAtTime(this._master() * this._channel('effectsVolume'), t, tau);
    this.buses.ui.gain.setTargetAtTime(this._master() * this._channel('uiVolume'), t, tau);
    this.buses.amb.gain.setTargetAtTime(this.ambPaused ? 0 : this._master() * this._channel('effectsVolume') * duckAmb, t, this.ambPaused ? 0.08 : tau);
  }

  /** Play a procedural cue by id (see data/audio/sfx.js). Returns true if it started. Silent when muted, throttled or unavailable. */
  sfx(id, params = {}) {
    const def = SFX[id];
    if (!def) { this._warnOnce(`id:${id}`, `Unknown sound id: ${id}`); return false; }
    const chan = def.channel === 'ui' ? 'uiVolume' : 'effectsVolume';
    if (this._master() * this._channel(chan) <= 0.001 || this.hiddenPaused) return false;
    const ctx = this._context();
    if (!ctx) return false;
    if (ctx.state !== 'running') { ctx.resume().catch(() => {}); return false; }   // never queue a burst for later
    const now = performance.now();
    if (now - (this.coolAt.get(id) ?? -Infinity) < def.cooldown) return false;
    if (this.sfxActive >= MAX_CONCURRENT) return false;
    const recipe = RECIPES[def.recipe];
    if (!recipe) { this._warnOnce(`recipe:${id}`, `Sound "${id}" has no recipe`); return false; }
    this.coolAt.set(id, now);
    const v = def.vary ?? 0;
    const p = { ...params, pitch: 1 + (Math.random() * 2 - 1) * 0.06 * v, gain: 1 + (Math.random() * 2 - 1) * 0.12 * v };
    const out = ctx.createGain();
    out.gain.value = def.gain * p.gain * (ENEMY_SFX[params.enemy]?.gain ?? 1);
    out.connect(this.buses[def.channel]);
    this.sfxActive += 1;
    let dur = 0.3;
    try { dur = recipe(ctx, out, ctx.currentTime + 0.005, p); } catch (e) { this._warnOnce(`run:${id}`, `Sound "${id}" failed: ${e.message}`); }
    setTimeout(() => { this.sfxActive -= 1; try { out.disconnect(); } catch (e) { /* gone */ } }, (dur + 0.5) * 1000);
    return true;
  }

  /** Make `regionId` the ambience (null = none). Same region again does nothing; beds never stack. */
  setAmbience(regionId) { this.wantedAmbience = regionId || null; this._applyAmbience(); }
  setAmbiencePaused(paused) { this.ambPaused = paused; this._applyBuses(); }
  /** Allow / forbid the rare background one-shots (forbidden while paused or in a fight). */
  setAmbientEvents(allowed) { this.eventsAllowed = allowed; }

  _applyAmbience() {
    const ctx = this._context();
    if (!ctx) return;                                   // applied at the first gesture
    if (this.bed && this.bed.id === this.wantedAmbience) return;
    if (this.bed) { this._fadeOutBed(this.bed); this.bed = null; }
    clearTimeout(this.eventTimer); this.eventTimer = null;
    const region = REGIONS[this.wantedAmbience];
    if (!region) return;
    const gain = ctx.createGain();
    gain.gain.value = 0; gain.connect(this.buses.amb);
    const dispose = createBed(ctx, gain, region.bed);
    gain.gain.setTargetAtTime(region.level, ctx.currentTime, AMBIENCE_FADE / 3);
    this.bed = { id: this.wantedAmbience, gain, dispose };
    this._scheduleAmbientEvent(region);
  }
  _fadeOutBed(bed) {
    const t = this.ctx.currentTime;
    bed.gain.gain.cancelScheduledValues(t); bed.gain.gain.setValueAtTime(bed.gain.gain.value, t);
    bed.gain.gain.setTargetAtTime(0, t, AMBIENCE_FADE / 4);
    this.fading.add(bed);
    bed.timer = setTimeout(() => this._freeBed(bed), AMBIENCE_FADE * 1000 + 300);
    while (this.fading.size > 3) this._freeBed(this.fading.values().next().value);   // rapid region changes must not pile up beds
  }
  _freeBed(bed) { clearTimeout(bed.timer); this.fading.delete(bed); bed.dispose(); try { bed.gain.disconnect(); } catch (e) { /* gone */ } }
  _scheduleAmbientEvent(region) {
    if (!region.events) return;
    const [lo, hi] = region.events.every;
    this.eventTimer = setTimeout(() => {
      const busy = this.voice || this.ambPaused || !this.eventsAllowed || document.hidden;   // never over a voice line, a pause or a fight
      if (!busy) this.sfx(region.events.cue);
      this._scheduleAmbientEvent(region);
    }, secondsBetween(lo, hi) * 1000);
  }

  // ---- background playback setting ---------------------------------------------------------------------------
  setBackgroundPlayback(allowed) {
    this.allowBackground = allowed;
    if (this._vis) return;
    this._vis = () => {
      const all = () => [...[...this.tracks.values()].map((t) => t.el), this.voice?.el, ...this.effects].filter(Boolean);
      if (document.hidden && !this.allowBackground) { this.hiddenPaused = true; all().forEach((a) => a.pause()); this.ctx?.suspend().catch(() => {}); }
      else if (!document.hidden && this.hiddenPaused) { this.hiddenPaused = false; all().forEach((a) => a.play().catch(() => {})); this.ctx?.resume().catch(() => {}); }
    };
    document.addEventListener('visibilitychange', this._vis);
  }
}
export const audio = new AudioManager();
