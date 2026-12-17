import { audio } from '../../game/managers/AudioManager.js';

// Every button gets a quiet interface sound: hover (mouse only) and click.
// `sfx` picks the click sound; `sfx={false}` = none, used when the state change the click causes plays its own sound (pause, settings).
export default function Button({ className = '', children, sfx = 'ui_confirm', onClick, onPointerEnter, ...rest }) {
  const enter = (e) => { if (e.pointerType === 'mouse' && !e.currentTarget.disabled) audio.sfx('ui_hover'); onPointerEnter?.(e); };
  const click = (e) => { if (sfx) audio.sfx(sfx); onClick?.(e); };
  return <button type="button" className={`btn ${className}`} onPointerEnter={enter} onClick={click} {...rest}>{children}</button>;
}
