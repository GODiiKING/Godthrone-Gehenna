import { makeItem } from '../../data/items/items.js';

export const grantItems = (inventory, ids) => [...inventory, ...ids.map(makeItem)];

// Short rules text for UI (derived from the item's data, never hand-written lore).
export function describeItem(item) {
  switch (item.effect) {
    case 'heal': return `Restores ${item.value} health`;
    case 'harm': return `Deals ${item.value} damage to the enemy`;
    case 'buff': return `Raises your ${item.targetStat} by ${item.value} for the fight`;
    case 'debuff': return `Lowers the enemy's ${item.targetStat} by ${item.value}`;
    case 'illness': return `${Math.round(item.rate * 100)}% chance to inflict ${item.type} (${item.value} damage per turn)`;
    case 'cure': return `Cures ${item.type}`;
    case 'analyze': return `Reveals the enemy's health, attack and defense`;
    default: return '';
  }
}
