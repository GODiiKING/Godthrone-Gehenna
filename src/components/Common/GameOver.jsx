import Button from '../Common/Button.jsx';
import { actions } from '../../state/gameStore.js';
// NEW screen (the prototype shows none): black, same button style as the title menu.
export default function GameOver() {
  return (
    <div className="gameover">
      <div className="menu__buttons menu__buttons--pause">
        <Button className="btn--menu fade-in" onClick={() => actions.retryCombat()}>RETRY</Button>
        <Button className="btn--menu fade-in" style={{ animationDelay: '0.3s' }} sfx="ui_back" onClick={() => actions.toMenu()}>EXIT TO MENU</Button>
      </div>
    </div>
  );
}
