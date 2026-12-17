// Single communication channel between React (UI) and Phaser (rendering).
//   React  -> Phaser : stage state (what to draw) and one-shot fx (shake, fall)
//   Phaser -> React  : notifications (ready, token arrived)
// Neither side touches the other's objects. Game RULES live in src/systems and never import React or Phaser.
import Phaser from 'phaser';
export const EventBus = new Phaser.Events.EventEmitter();
export const EVT = {
  SCENE_READY: 'scene-ready',
  STAGE_SET: 'stage-set',            // React -> Phaser: { view:'none'|'scene'|'combat'|'map', bg, actors, enemy, node }
  STAGE_FX: 'stage-fx',              // React -> Phaser: 'enemy-shake' | 'enemy-fall' | 'flash'
  MAP_ARRIVED: 'map-arrived',        // Phaser -> React
  MAP_STEP: 'map-step',              // Phaser -> React: the token starts walking one segment of the path (footstep sound)
};
let lastStage = { view: 'none' };
export const sendStage = (state) => { lastStage = state; EventBus.emit(EVT.STAGE_SET, state); };
export const getLastStage = () => lastStage;
export const sendFx = (fx) => EventBus.emit(EVT.STAGE_FX, fx);
