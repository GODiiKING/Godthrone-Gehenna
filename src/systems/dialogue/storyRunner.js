import { SEQUENCE } from '../../data/story/sequence.js';
import { LINE_BY_ID } from '../../data/story/lines.js';

// Pure helpers over the story sequence (no React / Phaser).
export const beatAt = (i) => SEQUENCE[i] ?? null;
export const lineOf = (beat) => (beat?.t === 'say' ? LINE_BY_ID[beat.line] : null);

// Fold scene patches from the start up to and including `index`.
export function sceneAt(index, sequence = SEQUENCE) {
  let bg = null;
  const actors = new Set();
  for (let i = 0; i <= index && i < sequence.length; i++) {
    const s = sequence[i].scene;
    if (!s) continue;
    if (s.bg) bg = s.bg;
    s.hide?.forEach((a) => actors.delete(a));
    s.show?.forEach((a) => actors.add(a));
  }
  return { bg, actors: [...actors] };
}

// REWIND is only possible through consecutive dialogue lines (never back across a fight or map).
export const canRewind = (index, sequence = SEQUENCE) => index > 0 && sequence[index]?.t === 'say' && sequence[index - 1]?.t === 'say';

// Beats the player has seen, newest last, for the dialogue history.
export function historyUpTo(index, sequence = SEQUENCE) {
  const out = [];
  for (let i = 0; i <= index; i++) if (sequence[i].t === 'say') out.push(LINE_BY_ID[sequence[i].line]);
  return out;
}

export function validateSequence(sequence = SEQUENCE) {
  const errors = [];
  sequence.forEach((b, i) => {
    if (b.t === 'say' && !LINE_BY_ID[b.line]) errors.push(`beat ${i}: unknown line ${b.line}`);
  });
  const used = new Set(sequence.filter((b) => b.t === 'say').map((b) => b.line));
  for (let n = 1; n <= 88; n++) if (!used.has(`L${String(n).padStart(2, '0')}`)) errors.push(`story line ${n} never used`);
  return errors;
}
