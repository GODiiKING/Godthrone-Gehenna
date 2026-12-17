import { useSyncExternalStore } from 'react';
import { store } from '../state/gameStore.js';
export const useGame = () => useSyncExternalStore(store.subscribe, store.getState);
