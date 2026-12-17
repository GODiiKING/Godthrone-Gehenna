// Item data ported 1:1 from GodthroneRPG (gameStateManager.js / main.js). Behaviour lives in systems/.
// effect: heal | harm | buff | debuff | illness | cure | analyze
// NOTE: names are the RPG's; the owner may want to rename them to fit the Gehenna setting.
export const ITEMS = {
  'devils-brownies': { id: 'devils-brownies', name: "Devil's Brownies", target: 'self', effect: 'heal', value: 2 },
  'one-above-all': { id: 'one-above-all', name: 'One Above All', target: 'enemy', effect: 'harm', value: 3 },
  'kief-of-the-void': { id: 'kief-of-the-void', name: 'Kief of the Void', target: 'enemy', effect: 'illness', type: 'poison', value: 2, rate: 0.8 },
  'thousand-faced': { id: 'thousand-faced', name: 'Thousand-Faced', target: 'self', effect: 'cure', type: 'poison' },
  'abysmal-sight': { id: 'abysmal-sight', name: 'Abysmal Sight', target: 'enemy', effect: 'analyze' },
  azazeal: { id: 'azazeal', name: 'Azazeal', target: 'enemy', effect: 'debuff', targetStat: 'attack', value: 2 },
  'carnage-enigma': { id: 'carnage-enigma', name: 'Carnage Enigma', target: 'self', effect: 'buff', targetStat: 'attack', value: 2 },
  // Enemy-only items (from RPG main.js enemy inventories) - used by enemy AI.
  'blood-vial': { id: 'blood-vial', name: 'Blood Vial', target: 'self', effect: 'heal', value: 3 }, // PLACEHOLDER (new)
  spear: { id: 'spear', name: 'spear', target: 'enemy', effect: 'harm', value: 7 },
};
export const makeItem = (id) => ({ ...ITEMS[id] });
