import type {Streets} from './street';

export const stairs: Streets = {
 31128857: {
  f: (road, points) => {
   // Stop Oratoire on the Bercles asphalt, before its uphill shoulder
   // climbs the bank. Interpolate the rim 3.4 m along the first leg.
   // The lane is hollow between its mapped ends: four more surveyed
   // heights (swissALTI3D 2021, 0.5 m, median across 2 m) every 6.7 m.
   const [a, b] = points[1],
    [c, d] = points[2];
   const mid = [0.2, 0.4, 0.6, 0.8].map(t => [a + t * (c - a), b + t * (d - b)]);
   return {
    ...road,
    points: [[11.42, -305.42], points[1], ...mid, points[2]],
    rim: [14.74, road.rim![1], 14.55, 14.18, 13.96, 13.77, road.rim![2]]
   };
  },
  j: open => open(0, 1.4)
 }, // Oratoire below Bercles
 31130852: {
  s: [
   [50, -290.6],
   [9.3, -307],
   [-25.45, -319.76],
   [-43.7, -327.74]
  ]
 }, // Bercles
 43138813: {
  p: (r, p) => {
   // Sample each fold on the eastern return of Donjon.
   const points = p.slice();
   points.splice(10, 0, [-198.77, -233.31]);
   points.splice(9, 0, [-200.91, -213.39]);
   points.splice(8, 0, [-211.04, -207.39]);
   return {...r, points, width: 2};
  }
 },
 1095297780: {w: true}, // Immobilière
 114540669: {w: true}, // Donjon
 32018573: {w: true}, // Max-Meuron
 111648395: {w: true}, // Chèvres
 26699603: {R: true, low: true} // Fornel
};
