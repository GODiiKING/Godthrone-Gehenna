import { useEffect, useMemo, useRef } from 'react';
import { usePhaser } from '../hooks/usePhaser.js';
import { useGame } from '../hooks/useGame.js';
import { useStageScale } from '../hooks/useStageScale.js';
import { currentEnemyDef, store } from '../state/gameStore.js';
import { SEQUENCE } from '../data/story/sequence.js';
import { sceneAt } from '../systems/dialogue/storyRunner.js';
import { sendStage } from '../game/EventBus.js';
import { audio } from '../game/managers/AudioManager.js';
import { MUSIC_CUES } from '../data/audio/music.js';
import { REGION_OF_BG } from '../data/audio/sfx.js';
import MainMenu from '../components/MainMenu/MainMenu.jsx';
import Settings from '../components/Settings/Settings.jsx';
import DialogueScreen from '../components/Dialogue/DialogueScreen.jsx';
import CombatScreen from '../components/Combat/CombatScreen.jsx';
import GameOver from '../components/Common/GameOver.jsx';
import Notice from '../components/Common/Notice.jsx';

// What Phaser should draw for the current game state.
function stageFor(s) {
  if (s.screen !== 'game') return { view: 'none' };
  const beat = SEQUENCE[s.beatIndex];
  const scene = sceneAt(s.beatIndex);
  if (beat.t === 'map') {
    let prevNode = 0;
    for (let i = s.beatIndex - 1; i >= 0; i--) if (SEQUENCE[i].t === 'map') { prevNode = SEQUENCE[i].node; break; }
    return { view: 'map', node: beat.node, prevNode };
  }
  if (s.combat) return { view: 'combat', bg: scene.bg, enemy: currentEnemyDef(s).actor };
  return { view: 'scene', bg: scene.bg, actors: scene.actors };
}

// Which ambience belongs to the current view: the travel map is `path`, scenes and fights use their background's region.
// Menus, the ending and game over have none.
function regionFor(s, stage) {
  if (s.screen !== 'game' || s.gameOver) return null;
  return stage.view === 'map' ? 'path' : REGION_OF_BG[stage.bg] ?? null;
}

// Runs `fn` when `value` changes (not on first render), so a state change plays its sound exactly once.
function useOnChange(value, fn) {
  const prev = useRef(value);
  useEffect(() => { if (prev.current !== value) { const was = prev.current; prev.current = value; fn(value, was); } }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
}

export default function App() {
  const game = useGame();
  const parentRef = usePhaser();
  const [frameRef, scale] = useStageScale();
  const stage = useMemo(() => stageFor(game), [game.screen, game.beatIndex, game.combat?.key, Boolean(game.combat)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { sendStage(stage); }, [stage]);
  useEffect(() => { audio.configure(game.settings); audio.setBackgroundPlayback(game.settings.playInBackground); }, [game.settings]);

  const inGame = game.screen === 'game';
  const beat = SEQUENCE[game.beatIndex];
  const cue = !inGame ? 'menu' : beat.t === 'combat' ? 'combat' : 'story';
  useEffect(() => { audio.playMusic(MUSIC_CUES[cue]); }, [cue]);

  // Ambience follows the region; it is silent while paused. Rare background sounds never play in a fight or a pause.
  const region = regionFor(game, stage);
  const inCombat = inGame && beat.t === 'combat';
  useEffect(() => { audio.setAmbience(region); }, [region]);
  useEffect(() => { audio.setAmbiencePaused(game.paused); }, [game.paused]);
  useEffect(() => { audio.setAmbientEvents(!game.paused && !inCombat); }, [game.paused, inCombat]);

  // Interface sounds for state changes (so Esc and the buttons both work, once each).
  useOnChange(game.paused, (v) => { if (v || store.getState().screen === 'game') audio.sfx(v ? 'ui_open' : 'ui_close'); });   // not when EXIT TO MENU closes it
  useOnChange(game.settingsOpen, (v) => audio.sfx(v ? 'ui_open' : 'ui_close'));
  useOnChange(Boolean(game.notice), (v) => { if (v) audio.sfx('relic_receive'); });
  useOnChange(game.gameOver, (v) => { if (v) audio.sfx('defeat'); });
  useOnChange(game.screen === 'ending', (v) => { if (v) audio.sfx('ending'); });
  return (
    <div className="stage">
      <div className="stage__frame" ref={frameRef}>
        <div ref={parentRef} className="stage__phaser" />
        <div className="ui" style={{ transform: `scale(${scale})` }}>
          {inGame && beat.t === 'combat' && game.combat && <CombatScreen key={game.combat.key} />}
          {inGame && beat.t !== 'combat' && <DialogueScreen />}
          {game.screen === 'title' && <MainMenu mode="title" />}
          {game.screen === 'ending' && <MainMenu mode="ending" />}
          {game.paused && <MainMenu mode="pause" />}
          {game.gameOver && <GameOver />}
          {game.notice && <Notice notice={game.notice} />}
          {game.settingsOpen && <Settings />}
        </div>
      </div>
    </div>
  );
}
