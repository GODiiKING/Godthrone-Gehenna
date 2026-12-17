import { useEffect, useRef } from 'react';
import { createGame } from '../game/PhaserGame.js';

// Owns the Phaser.Game lifecycle (StrictMode-safe: destroys on unmount).
export function usePhaser() {
  const parentRef = useRef(null);
  useEffect(() => {
    const game = createGame(parentRef.current);
    return () => game.destroy(true);
  }, []);
  return parentRef;
}
