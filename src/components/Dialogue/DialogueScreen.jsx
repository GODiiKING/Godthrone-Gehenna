import { useCallback, useEffect, useState } from 'react';
import Button from '../Common/Button.jsx';
import { actions } from '../../state/gameStore.js';
import { useGame } from '../../hooks/useGame.js';
import { useTypewriter } from '../../hooks/useTypewriter.js';
import { SEQUENCE } from '../../data/story/sequence.js';
import { STRINGS } from '../../data/story/strings.js';
import { canRewind, lineOf } from '../../systems/dialogue/storyRunner.js';
import { LINE_BY_ID } from '../../data/story/lines.js';
import { charsPerSecond } from '../../state/settings.js';
import { EventBus, EVT } from '../../game/EventBus.js';
import { audio } from '../../game/managers/AudioManager.js';

// Story text box + REWIND / PAUSE / AUTO (prototype screens 9-118). Used for dialogue lines and for the map caption.
export default function DialogueScreen() {
  const { beatIndex, settings, paused, auto, notice } = useGame();
  const beat = SEQUENCE[beatIndex];
  const isMap = beat.t === 'map';
  const line = lineOf(beat);
  const text = isMap ? STRINGS.continueJourney : line?.text ?? '';
  const { shown, done, finish } = useTypewriter(text, isMap ? 1000 : charsPerSecond(settings.textSpeed));
  const [arrived, setArrived] = useState(!isMap);
  const [voiceDone, setVoiceDone] = useState(true);

  // map: wait for the token to arrive (with a safety timeout so the game can never soft-lock).
  // Sound: soft footsteps for every segment the token walks; the Campfire node (the beat that restores HP) plays its rest cue once on arrival.
  useEffect(() => {
    if (!isMap) { setArrived(true); return undefined; }
    setArrived(false);
    let arrivedOnce = false;
    const on = () => {
      setArrived(true);
      if (arrivedOnce) return;
      arrivedOnce = true;
      if (beat.rest) audio.sfx('campfire_rest');
    };
    const step = () => audio.sfx('map_walk');
    EventBus.on(EVT.MAP_ARRIVED, on); EventBus.on(EVT.MAP_STEP, step);
    const t = setTimeout(on, 4500);
    return () => { EventBus.off(EVT.MAP_ARRIVED, on); EventBus.off(EVT.MAP_STEP, step); clearTimeout(t); };
  }, [beatIndex, isMap]); // eslint-disable-line react-hooks/exhaustive-deps

  // A beat can carry a story sound (e.g. line 4): played once when the beat is shown.
  useEffect(() => { if (beat.sfx) audio.sfx(beat.sfx); }, [beatIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // Voice: plays when a line appears, stops when it is left. AUTO waits for it (voiceDone).
  useEffect(() => {
    setVoiceDone(!line?.voice);
    if (line) audio.playVoice(line, () => setVoiceDone(true));
    const upcoming = SEQUENCE.slice(beatIndex + 1, beatIndex + 4).filter((b) => b.t === 'say').map((b) => LINE_BY_ID[b.line]);
    audio.preloadVoice(upcoming);
    return () => audio.stopVoice();
  }, [line, beatIndex]);
  useEffect(() => { if (paused) audio.pauseVoice(); else audio.resumeVoice(); }, [paused]);

  const next = useCallback(() => {
    if (paused || notice) return;
    if (!done) { finish(); return; }
    if (!arrived) return;
    actions.advance();
  }, [paused, notice, done, finish, arrived]);

  // AUTO: after the line is fully shown wait `autoForward` seconds, then advance.
  useEffect(() => {
    if (!auto || !done || !arrived || !voiceDone || paused || notice) return undefined;
    const t = setTimeout(() => actions.advance(), settings.autoForward * 1000);
    return () => clearTimeout(t);
  }, [auto, done, arrived, voiceDone, paused, notice, beatIndex, settings.autoForward]);

  useEffect(() => {
    const k = (e) => {
      if (e.repeat) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); }
      else if (e.key === 'Escape') actions.pause();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [next]);

  return (
    <div className="dialogue" onClick={next}>
      <div className="hud" onClick={(e) => e.stopPropagation()}>
        <Button className="btn--hud" sfx="ui_rewind" disabled={!canRewind(beatIndex)} onClick={() => actions.rewind()}>REWIND</Button>
        <Button className="btn--hud" sfx={false} onClick={() => actions.pause()}>PAUSE</Button>
        <Button className={`btn--hud ${auto ? 'is-active' : ''}`} sfx={auto ? 'ui_toggle_off' : 'ui_toggle_on'} aria-pressed={auto} onClick={() => actions.toggleAuto()}>AUTO</Button>
      </div>
      <div className="textbox" data-testid="textbox"><p>{shown}</p></div>
    </div>
  );
}
