import type {Streets} from './street';
// Start the Jardin Anglais walk at the Orangerie kerb.
export const jardinWalk = ([x, z]: number[]) => (x === 471.8 && z === -274.1 ? 0.235 : 0);

export const waterfront: Streets = {
 51622182: {
  f: (road, points) => {
   // The Godet sheet ends on a north-south section at x = -353.
   return {...road, points: [[-352.85, 53.49], ...points.slice(1)]};
  }
 },
 104030497: {f: (r, p) => ({...r, points: p.slice(0, -1)})},
 37299405: {
  f: (road, points) => {
   // Keep the service lane above the bank, following swissALTI3D
   // down the ramp. Retain the existing port ground beneath it.
   return {...road, width: 4.1, rim: [4.65, 1.85, 2.06, 2.09, 2.01]};
  },
  P: true,
  F: 1
 },
 113470165: {
  f: (road, points) => {
   // Stop where the permanent lower quay takes over the lane.
   return {
    ...road,
    width: 4.1,
    points: [...points.slice(0, 3), [380.13, -81.79], points[3], [396.58, -90.65]],
    rim: [2.01, 2.08, 1.92, 1.78, 1.82, 1.77]
   };
  },
  P: true,
  c: 4
 },
 1125608205: {c: 2},
 35431604: {f: (r, p) => ({...r, points: p.slice(0, 4)}), j: (open, length) => open(length - 3, length)}, // Oriette
 32795527: {f: (r, p) => ({...r, points: p.slice(2)}), j: open => open(0, 7)}, // Balance beyond the Godet service lane
 321474664: {f: (r, p) => ({...r, points: p.slice(-2)})}, // Premier-Mars narrows towards the Faubourg du Lac
 706206933: {
  j: (open, length) => {
   open(0, length, 0);
   open(0, 5);
   open(length - 10, length);
  },
  f: (r, p) => ({...r, points: p.slice(0, 3)})
 },
 37299398: {h: -238.39}, // keep north arm at Beaux-Arts
 373752986: {w: true},
 // Clip the paint, keeping the footway across both kerbs.
 1288320595: {
  b: [
   [383.0, -188.29],
   [378.8, -185.43]
  ]
 },
 57830177: {
  b: [
   [215.1, -49.99],
   [209.97, -49.42]
  ]
 } // break before Numa-Droz
};
