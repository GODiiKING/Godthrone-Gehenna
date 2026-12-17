import Phaser from 'phaser';
import StageScene from './scenes/StageScene.js';

export const GAME_WIDTH = 1920;
export const GAME_HEIGHT = 1080;

export function createGame(parent) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#000000',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [StageScene],
    audio: { noAudio: true }, // audio is handled by game/managers/AudioManager (later: music + voice)
  });
}
