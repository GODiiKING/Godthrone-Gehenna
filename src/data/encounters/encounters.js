// An encounter = which enemy + where combat takes place. Background comes from the story scene at that beat.
// Moloch is a two-phase boss (owner confirmed): moloch-1 ends -> dialogue lines 76-81 -> moloch-2. Player HP carries over.
export const ENCOUNTERS = {
  slime: { id: 'slime', enemy: 'slime' },
  ratwolf: { id: 'ratwolf', enemy: 'ratwolf' },
  reaper1: { id: 'reaper1', enemy: 'reaper1' },
  reaper2: { id: 'reaper2', enemy: 'reaper2' },
  'moloch-1': { id: 'moloch-1', enemy: 'moloch1', phase: 1 },
  'moloch-2': { id: 'moloch-2', enemy: 'moloch2', phase: 2 },
};
