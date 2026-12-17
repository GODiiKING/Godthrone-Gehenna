import test from 'node:test';
import assert from 'node:assert/strict';
import { actions, store } from './gameStore.js';
import { SEQUENCE } from '../data/story/sequence.js';

const idxLine = (id) => SEQUENCE.findIndex((b) => b.line === id);
const idxCombat = (enc) => SEQUENCE.findIndex((b) => b.t === 'combat' && b.encounter === enc);
const win = () => { const { player, inventory } = store.getState(); actions.finishCombat({ outcome: 'victory', player, inventory }); };

test('AUTO is global state: survives combat, pause, exit to menu and a new game until toggled off', () => {
  actions.newGame(); assert.equal(store.getState().auto, false);
  actions.toggleAuto(); assert.equal(store.getState().auto, true);
  actions.debugGoto(idxCombat('slime')); assert.ok(store.getState().combat); assert.equal(store.getState().auto, true);
  win(); assert.equal(store.getState().combat, null); assert.equal(store.getState().auto, true, 'auto must survive a fight');
  actions.pause(); actions.resume(); assert.equal(store.getState().auto, true);
  actions.toMenu(); actions.newGame(); assert.equal(store.getState().auto, true);
  actions.toggleAuto(); assert.equal(store.getState().auto, false);
});

test('item gift: popup appears when LEAVING line 60, story waits, items granted once', () => {
  actions.newGame();
  actions.debugGoto(idxLine('L60'));
  let s = store.getState();
  assert.equal(s.inventory.length, 0, 'nothing granted while the line is shown');
  assert.equal(s.notice, null);
  actions.advance(); s = store.getState();
  assert.equal(s.beatIndex, idxLine('L60'), 'story must wait for the popup');
  assert.equal(s.notice.title, 'Items received'); assert.equal(s.notice.items.length, 7); assert.equal(s.inventory.length, 7);
  assert.deepEqual(s.notice.items.map((i) => i.name).slice(0, 2), ["Devil's Brownies", 'One Above All']);
  actions.advance(); assert.equal(store.getState().beatIndex, idxLine('L60'), 'advance is blocked while the popup is open');
  actions.dismissNotice(); s = store.getState();
  assert.equal(s.notice, null); assert.equal(s.beatIndex, idxLine('L60') + 1); assert.equal(SEQUENCE[s.beatIndex].t, 'map');
  assert.equal(s.inventory.length, 7);
});

test('no double grant: revisiting line 60 (e.g. rewind) never gives the items twice', () => {
  actions.newGame(); actions.debugGoto(idxLine('L60')); actions.advance(); actions.dismissNotice();
  actions.debugGoto(idxLine('L60'), { inventory: store.getState().inventory }); // simulate coming back to the beat
  actions.advance();
  assert.equal(store.getState().inventory.length, 7); assert.equal(store.getState().notice, null);
});

test('popup does not block ordinary dialogue', () => {
  actions.newGame(); actions.advance(); assert.equal(store.getState().beatIndex, 1); assert.equal(store.getState().notice, null);
});
