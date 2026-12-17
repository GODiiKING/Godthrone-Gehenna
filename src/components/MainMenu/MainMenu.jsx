import Button from '../Common/Button.jsx';
import { actions } from '../../state/gameStore.js';

// Title / pause / ending share the prototype's title composition (screens 1-4, 119): art left, buttons fade in.
const MENUS = {
  title: (hasGame) => [
    ['START GAME', () => actions.newGame(), 'ui_start'],
    ['SETTINGS', () => actions.openSettings(), false],   // Settings opening plays its own sound (see App.jsx)
    ['QUIT GAME', () => { window.close(); }], // browsers only allow close() for script-opened windows; kept as in the prototype
  ],
  pause: () => [
    ['RESUME', () => actions.resume(), false],            // the pause closing plays its own sound
    ['SETTINGS', () => actions.openSettings(), false],
    ['EXIT TO MENU', () => actions.toMenu(), 'ui_back'],
  ],
  ending: () => [['PLAY AGAIN', () => actions.newGame(), 'ui_start'], ['SETTINGS', () => actions.openSettings(), false]],
};

export default function MainMenu({ mode = 'title', hasGame }) {
  const items = MENUS[mode](hasGame);
  return (
    <div className="menu">
      <img className="menu__art" src="assets/ui/title.png" alt="Godthrone: Gehenna" draggable={false} />
      <div className={`menu__buttons menu__buttons--${mode}`}>
        {items.map(([label, fn, sfx], i) => (
          <Button key={label} className="btn--menu fade-in" style={{ animationDelay: `${0.6 + i * 0.35}s` }} onClick={fn} {...(sfx !== undefined && { sfx })}>{label}</Button>
        ))}
      </div>
    </div>
  );
}
