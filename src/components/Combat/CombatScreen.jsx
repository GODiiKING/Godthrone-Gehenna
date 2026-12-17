import { useEffect, useMemo, useRef, useState } from 'react';
import Button from '../Common/Button.jsx';
import Chip from '../Common/Chip.jsx';
import { actions, currentEnemyDef, store } from '../../state/gameStore.js';
import { useGame } from '../../hooks/useGame.js';
import { createBattle } from '../../systems/combat/battle.js';
import { makeItem } from '../../data/items/items.js';
import { sendFx } from '../../game/EventBus.js';
import { audio } from '../../game/managers/AudioManager.js';
import { cuesForEvent } from '../../systems/audio/combatCues.js';

const STEP_MS = 850;        // time each narration line stays up (the RPG used 1s waits)
const END_PAUSE_MS = 1300;

// Presentation only: all rules are in systems/combat/battle.js. The UI replays the engine's events one by one with
// input locked, so a click can never overlap a turn in progress.
export default function CombatScreen() {
  const game = useGame();
  const def = currentEnemyDef(game);
  const { settings } = game;
  const battle = useMemo(() => {
    const { player, inventory } = store.getState();
    return createBattle({ player, enemy: { name: def.name, stats: def.stats, items: def.items.map(makeItem) }, inventory, fleeable: def.fleeable });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps  (remounted per attempt via key)
  const [snap, setSnap] = useState(() => battle.snapshot());
  const [log, setLog] = useState([]);
  const [phase, setPhase] = useState('playing');   // playing | menu | items
  const timers = useRef([]);
  const alive = useRef(true);
  const menuRef = useRef(null);

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => () => { alive.current = false; clearTimers(); }, []);

  const play = (events) => {
    let t = 0;
    events.forEach((ev, i) => {
      const last = i === events.length - 1;
      timers.current.push(setTimeout(() => {
        if (!alive.current) return;
        setSnap(ev.snap);
        cuesForEvent(ev, def.id).forEach((c) => audio.sfx(c.id, c.params));   // one sound per replayed event, in step with the visuals
        if (ev.type === 'log') {
          setLog((l) => [...l.slice(-3), ev.text]);
          if (ev.hit === 'enemy') sendFx('enemy-shake');
          if (ev.hit === 'player') { sendFx('flash'); if (settings.vibration) navigator.vibrate?.(120); }
        } else if (ev.type === 'enemy-fall') sendFx('enemy-fall');
        if (ev.type === 'end') {
          timers.current.push(setTimeout(() => alive.current && actions.finishCombat(battle.result), END_PAUSE_MS));
        } else if (last) setPhase('menu');
      }, t));
      t += ev.type === 'log' ? STEP_MS : ev.type === 'end' ? 0 : 400;
    });
  };

  useEffect(() => { const r = battle.start(); play(r.events); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const act = (action) => {
    if (phase === 'playing') return;      // UI lock (engine also rejects out-of-turn actions)
    setPhase('playing');
    const r = battle.act(action);
    if (!r.ok) { setPhase('menu'); return; }
    play(r.events);
  };

  // arrow-key navigation inside the action menu
  const onKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const btns = [...menuRef.current.querySelectorAll('button:not(:disabled)')];
    const i = btns.indexOf(document.activeElement);
    btns[(i + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length]?.focus();
    e.preventDefault();
  };

  const busy = phase === 'playing';
  const ill = (t) => (t ? <Chip className="chip--warn">{t}</Chip> : null);
  return (
    <div className="combat" onKeyDown={onKey}>
      <aside className="panel panel--stats">
        <div className="panel__name">{def.name}</div>
        <Chip>Health: {snap.enemy.health}</Chip>
        <Chip>Attack: {snap.enemy.attack}</Chip>
        <Chip>Defense: {snap.enemy.defense}</Chip>
        {ill(snap.enemy.illness)}
        <div className="panel__sep" />
        <div className="panel__name panel__name--player">{game.player.name}</div>
        <Chip>Health: {snap.player.health}/{snap.player.maxHealth}</Chip>
        <Chip>Attack: {snap.player.attack}</Chip>
        <Chip>Defense: {snap.player.defense}</Chip>
        <Chip>Level: {snap.player.level}</Chip>
        <Chip>Exp: {snap.player.exp}</Chip>
        {ill(snap.player.illness)}
      </aside>
      <aside className="panel panel--actions" ref={menuRef}>
        <Button className="btn--action" disabled={busy || phase === 'items'} autoFocus onClick={() => act({ type: 'attack' })}>Attack</Button>
        <Button className="btn--action" disabled={busy} onClick={() => setPhase(phase === 'items' ? 'menu' : 'items')}>Item</Button>
        <Button className="btn--action" disabled={busy || phase === 'items'} onClick={() => act({ type: 'flee' })}>Flee</Button>
      </aside>
      <section className="panel panel--log" data-testid="combat-log">
        {phase === 'items' ? (
          <div className="items">
            {snap.inventory.length === 0 && <div className="items__empty">No items left</div>}
            {snap.inventory.map((it, i) => <Button key={`${it.id}-${i}`} className="btn--item" onClick={() => act({ type: 'item', index: i })}>{it.name}</Button>)}
            <Button className="btn--item" sfx="ui_back" onClick={() => setPhase('menu')}>Back</Button>
          </div>
        ) : log.map((l, i) => <p key={`${i}-${l}`}>{l}</p>)}
      </section>
    </div>
  );
}
