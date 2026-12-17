import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, LINE_BY_ID } from './lines.js';
import { SEQUENCE } from './sequence.js';
import { ENCOUNTERS } from '../encounters/encounters.js';
import { ENEMIES } from '../enemies/enemies.js';
import { MAP_NODES } from './mapPath.js';
import { sceneAt, validateSequence, canRewind } from '../../systems/dialogue/storyRunner.js';

test('all 88 story lines present, unique, in numeric order within the sequence', () => {
  assert.deepEqual(validateSequence(), []);
  const nums = SEQUENCE.filter((b) => b.t === 'say').map((b) => LINE_BY_ID[b.line]).filter((l) => l.n).map((l) => l.n);
  assert.deepEqual(nums, Array.from({ length: 88 }, (_, i) => i + 1));
});
test('speaker counts match README.docx (50/9/5/12/12)', () => {
  const c = {}; LINES.filter((l) => l.n).forEach((l) => (c[l.speaker] = (c[l.speaker] ?? 0) + 1));
  assert.deepEqual(c, { joker: 50, reaper1: 9, reaper2: 5, marisyl: 12, moloch: 12 });
});
test('line 77 uses the owner-approved prototype wording and keeps the PDF original', () => {
  assert.ok(LINE_BY_ID.L77.text.startsWith('Master just wanted')); assert.ok(LINE_BY_ID.L77.storyPdfText.startsWith('I just wanted'));
});
test('7 prototype-only narration lines are kept (flagged narration, spoken by Joker)', () => assert.equal(LINES.filter((l) => l.narration).length, 7));
test('every combat beat references a real encounter/enemy; every map node exists', () => {
  SEQUENCE.filter((b) => b.t === 'combat').forEach((b) => { assert.ok(ENCOUNTERS[b.encounter]); assert.ok(ENEMIES[ENCOUNTERS[b.encounter].enemy]); });
  SEQUENCE.filter((b) => b.t === 'map').forEach((b) => assert.ok(MAP_NODES[b.node]));
});
test('encounter order matches screenshots: slime, ratwolf, reaper1, reaper2, moloch x2', () => {
  assert.deepEqual(SEQUENCE.filter((b) => b.t === 'combat').map((b) => b.encounter), ['slime', 'ratwolf', 'reaper1', 'reaper2', 'moloch-1', 'moloch-2']);
});
test('scene folding: slime shown at line 7 only until its fight ends; moloch hall has joker+moloch', () => {
  const idx = (n) => SEQUENCE.findIndex((b) => b.line === `L${String(n).padStart(2, '0')}`);
  assert.deepEqual(sceneAt(idx(7)).actors.sort(), ['joker', 'slime']); assert.deepEqual(sceneAt(idx(8)).actors, ['joker']);
  assert.deepEqual(sceneAt(idx(62)), { bg: 'molochhall', actors: ['joker', 'moloch'] });
  assert.deepEqual(sceneAt(idx(84)).actors.sort(), ['joker', 'marisyl']);
});
test('rewind only inside consecutive dialogue', () => {
  const i = SEQUENCE.findIndex((b) => b.line === 'L02'); assert.ok(canRewind(i));
  const afterMap = SEQUENCE.findIndex((b) => b.t === 'map') + 1; assert.equal(canRewind(afterMap), false);
});
