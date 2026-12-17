// Illness = recurring damage until cured. Matches the RPG: ticks at the start of the afflicted side's turn,
// cured only by an item of the same type. (RPG illnesses never expired; kept as-is.)
export const noIllness = () => ({ type: null, recurringDamage: 0 });
export const isIll = (c) => Boolean(c.illness.type);
export function setIllness(c, type, recurringDamage) { c.illness = { type, recurringDamage }; }
export function clearIllness(c) { c.illness = noIllness(); }
