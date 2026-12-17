import { useEffect } from 'react';
import Button from './Button.jsx';
import { actions } from '../../state/gameStore.js';
import { audio } from '../../game/managers/AudioManager.js';
import { describeItem } from '../../systems/inventory/inventory.js';

// Modal pop-up in the prototype's panel style. Must be acknowledged (click OK / Space / Enter); AUTO never dismisses it.
export default function Notice({ notice }) {
  useEffect(() => {
    const k = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); audio.sfx('ui_confirm'); actions.dismissNotice(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);
  const counts = new Map();
  notice.items.forEach((it) => counts.set(it.id, { item: it, n: (counts.get(it.id)?.n ?? 0) + 1 }));
  return (
    <div className="notice" role="dialog" aria-modal="true" aria-label={notice.title} data-testid="notice">
      <div className="notice__panel">
        <div className="notice__title">{notice.title}</div>
        <ul className="notice__list">
          {[...counts.values()].map(({ item, n }) => (
            <li key={item.id} className="notice__row">
              <span className="chip notice__name">{item.name}{n > 1 ? ` x${n}` : ''}</span>
              <span className="notice__desc">{describeItem(item)}</span>
            </li>
          ))}
        </ul>
        <Button className="btn--menu notice__ok" autoFocus onClick={() => actions.dismissNotice()}>OK</Button>
      </div>
    </div>
  );
}
