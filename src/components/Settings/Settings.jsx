import { useEffect, useState } from 'react';
import Button from '../Common/Button.jsx';
import { actions } from '../../state/gameStore.js';
import { useGame } from '../../hooks/useGame.js';
import { audio } from '../../game/managers/AudioManager.js';

const TABS = ['GAMEPLAY', 'VIDEO', 'SOUND', 'CONTROL'];

function Row({ label, children }) { return <div className="srow"><div className="srow__label">{label}</div>{children}</div>; }
function Slider({ value, min = 0, max = 100, step = 1, onChange, onCommit, fmt = (v) => v }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <>
      <input className="slider" type="range" min={min} max={max} step={step} value={value} style={{ '--pct': `${pct}%` }} onChange={(e) => onChange(Number(e.target.value))} onPointerUp={onCommit} onKeyUp={onCommit} />
      <div className="srow__value">{fmt(value)}</div>
    </>
  );
}
function Toggle({ on, onChange }) { return <Button className={`toggle ${on ? 'toggle--on' : ''}`} sfx={on ? 'ui_toggle_off' : 'ui_toggle_on'} aria-pressed={on} onClick={() => onChange(!on)} />; }

export default function Settings() {
  const { settings: s } = useGame();
  const [tab, setTab] = useState('GAMEPLAY');
  const up = (patch) => actions.updateSettings(patch);
  useEffect(() => { const k = (e) => e.key === 'Escape' && actions.closeSettings(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const pct = (v) => `${v}%`;
  const fullscreen = async (on) => {
    try { if (on) await document.documentElement.requestFullscreen(); else if (document.fullscreenElement) await document.exitFullscreen(); up({ fullscreen: on }); } catch { up({ fullscreen: Boolean(document.fullscreenElement) }); }
  };
  return (
    <div className="settings">
      <h1 className="settings__title">Settings</h1>
      <div className="settings__tabs">{TABS.map((t) => <Button key={t} className={`btn--tab ${tab === t ? 'is-active' : ''}`} sfx="ui_tab" onClick={() => setTab(t)}>{t}</Button>)}</div>
      <div className="settings__body">
        {tab === 'GAMEPLAY' && (<>
          <Row label="LANGUAGE"><Button className="srow__select" disabled>{s.language}</Button></Row>
          <Row label="TEXT SPEED"><Slider value={s.textSpeed} onChange={(v) => up({ textSpeed: v })} /></Row>
          <Row label="AUTO-FORWARD TIME"><Slider value={s.autoForward} min={0.5} max={5} step={0.5} onChange={(v) => up({ autoForward: v })} fmt={(v) => v.toFixed(1)} /></Row>
        </>)}
        {tab === 'VIDEO' && <Row label="FULLSCREEN"><Toggle on={s.fullscreen} onChange={fullscreen} /></Row>}
        {tab === 'SOUND' && (<>
          <Row label="MASTER VOLUME"><Slider value={s.masterVolume} onChange={(v) => up({ masterVolume: v })} onCommit={() => audio.sfx('ui_slider')} fmt={pct} /></Row>
          <Row label="MUSIC VOLUME"><Slider value={s.musicVolume} onChange={(v) => up({ musicVolume: v })} fmt={pct} /></Row>
          <Row label="DIALOGUE VOLUME"><Slider value={s.dialogueVolume} onChange={(v) => up({ dialogueVolume: v })} fmt={pct} /></Row>
          <Row label="EFFECTS VOLUME"><Slider value={s.effectsVolume} onChange={(v) => up({ effectsVolume: v })} onCommit={() => audio.sfx('hit_enemy', { enemy: 'ratwolf' })} fmt={pct} /></Row>
          <Row label="UI VOLUME"><Slider value={s.uiVolume} onChange={(v) => up({ uiVolume: v })} onCommit={() => audio.sfx('ui_slider')} fmt={pct} /></Row>
          <Row label="PLAY SOUND IN BACKGROUND"><Toggle on={s.playInBackground} onChange={(v) => up({ playInBackground: v })} /></Row>
        </>)}
        {tab === 'CONTROL' && <Row label="VIBRATION FUNCTION"><Toggle on={s.vibration} onChange={(v) => up({ vibration: v })} /></Row>}
      </div>
      <Button className="settings__back" sfx={false} onClick={() => actions.closeSettings()}>BACK</Button>
    </div>
  );
}
