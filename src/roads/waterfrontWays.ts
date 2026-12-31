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
 // The double stair of the west quay, against its wall: two flights of
 // eighteen risers meet on a landing at the promenade. Drawn 0.85 m inland
 // of the mapped line, on the wall of portEast.ts. See docs/sources.md.
 1125608203: {
  p: r => ({
   ...r,
   points: [
    [313.32, 37.64],
    [316.47, 42.3],
    [317.53, 43.85],
    [320.68, 48.51]
   ],
   rim: [1.37, 4.63, 4.63, 1.37],
   flights: [
    [1, 0.4, 0.29, 18, 1.9, 0.1683],
    [2, 0, 1.88, 1, 4.93, 0],
    [3, 0.4, 0.29, 18, 1.9, 0.1683]
   ]
  })
 },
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
 // At the east bend of the Faubourg du Lac both pavements are mapped as
 // footways as well. The street already draws them: leave the copies out.
 1516925351: {p: r => ({...r, points: []})},
 1516181873: {p: r => ({...r, points: []})},
 // The path into the park leaves the north pavement there: start it on it.
 1516925347: {p: (r, p) => ({...r, points: [...p, [722.04, -444.52]]})},
 373752986: {
  p: (r, p) => {
   // Beside the sunken court at (945, -360) the 4 m ground leans to the
   // drop. Hold the two-metre walk at the inland half of swissALTI3D 2021
   // (2 m) over its last 30 m, drawn from the east end so that the heights
   // lead the list. The first three stay under the ground.
   const q = [...p].reverse();
   return {
    ...r,
    width: 2,
    points: [
     ...q.slice(0, 5),
     [952.01, -366.43],
     [948.47, -364.58],
     [944.93, -362.72],
     [941.39, -360.86],
     [937.85, -359],
     ...q.slice(5)
    ],
    rim: [3.7, 3.7, 3.7, 3.78, 3.9, 4.12, 4.22, 4.46, 4.58, 4.69]
   };
  }
 },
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
