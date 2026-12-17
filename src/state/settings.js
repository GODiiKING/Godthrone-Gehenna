// Settings mirror the prototype's Settings screens (5-8). Persisted to localStorage (guarded: storage can be unavailable).
export const DEFAULT_SETTINGS = {
  language: 'English',
  textSpeed: 50,          // 0-100 (prototype default 50)
  autoForward: 1.0,       // seconds (prototype default 1.0)
  fullscreen: false,
  masterVolume: 100, musicVolume: 50, dialogueVolume: 100, effectsVolume: 100, uiVolume: 100, // prototype defaults
  playInBackground: false,
  vibration: false,
};
const KEY = 'godthrone-gehenna:settings';
export function loadSettings() {
  try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...DEFAULT_SETTINGS }; }
}
export function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable: settings last for this session only */ } }
// characters per second for the dialogue typewriter
export const charsPerSecond = (textSpeed) => 15 + textSpeed * 1.5;
