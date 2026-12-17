// The travel map is a pathway (owner request) instead of the prototype's triangle placeholder.
// Coordinates are in the 1920x1080 reference frame (map area is above the caption box, y < 830).
export const MAP_NODES = [
  { id: 0, x: 240, y: 690 },
  { id: 1, x: 430, y: 610 },
  { id: 2, x: 640, y: 540 },
  { id: 3, x: 830, y: 610 },
  { id: 4, x: 1020, y: 520 },
  { id: 5, x: 1210, y: 590 },
  { id: 6, x: 1390, y: 670 },
  { id: 7, x: 1590, y: 600, label: 'Campfire' },
  { id: 8, x: 1500, y: 340 },
];
// Path edges are consecutive nodes plus the campfire -> final-hall branch.
export const MAP_EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]];
