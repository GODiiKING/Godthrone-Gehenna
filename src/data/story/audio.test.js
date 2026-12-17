import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LINES } from './lines.js';
import { TRACKS, MUSIC_CUES } from '../audio/music.js';

const exists = (p) => fs.existsSync(new URL(`../../../public/${p}`, import.meta.url));
const isEllipsisOnly = (t) => /^[.\s…]+$/.test(t);

test('every voice path points at a real file', () => LINES.filter((l) => l.voice).forEach((l) => assert.ok(exists(l.voice), `${l.id}: ${l.voice}`)));
test('every spoken story line has a recording (only "...", prototype narration allowed to be silent)', () => {
  const silent = LINES.filter((l) => !l.voice && l.source !== undefined && l.n && !isEllipsisOnly(l.text));
  assert.deepEqual(silent.map((l) => l.id), []);
});
test('only the 4 bare "..." lines are silent (narration is voiced by Joker)', () => {
  const silent = LINES.filter((l) => !l.voice).map((l) => l.id).sort();
  assert.deepEqual(silent, ['L15', 'L21', 'L39', 'L69']);
  LINES.filter((l) => l.narration).forEach((l) => { assert.equal(l.speaker, 'joker'); assert.ok(l.voice, l.id); });
});
test('line 77 voice conflict is documented', () => { const l = LINES.find((x) => x.id === 'L77'); assert.ok(l.voice && l.voiceNote.includes('I just wanted')); });
test('music tracks exist and cues reference known tracks', () => {
  Object.values(TRACKS).forEach((t) => assert.ok(exists(t.path), t.path));
  Object.values(MUSIC_CUES).forEach((id) => assert.ok(TRACKS[id], id));
});
