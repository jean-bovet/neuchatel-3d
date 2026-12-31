import type {Streets} from './street';

export const station: Streets = {
 31739258: {
  j: (_, __, b) => {
   for (let d = 9; d <= 17; d += 0.5) b.add(d);
  }
 }, // Grands-Pins crest
 117527569: {
  f: (road, points) => {
   // The straight two-node chord crosses the garden wall. Follow the
   // continuous upper shelf in the 2 m survey back to the mapped steps.
   return {
    ...road,
    width: 2.8,
    points: [points[0], [170, -424.5], [161, -416.6], [156, -414.1], [141, -404.25], [134, -400], points[1]],
    rim: [49.65, 48.63, 48.77, 48.52, 48.65, 48.51, 46.99]
   };
  },
  B: true,
  F: Infinity
 }, // Tertre
 90926373: {B: true},
 33282437: {B: true}, // Recorbe
 33282434: {w: true},
 1237788727: {w: true},
 1237788728: {w: true},
 32017342: {
  j: (open, _, __, g) => {
   open(0, 3.05, 0);
   g.push(1);
  }
 }, // station ramp
 32275867: {
  j: (open, length, _, g) => {
   open(length - 6.3, length, 0);
   g.push(length);
  }
 },
 31799297: {
  f: (road, points) => {
   // Ease the Rocher fork into the westbound tangent. The straight
   // chord creates a kerb across the merge before the refuge starts.
   return {...road, points: [...points.slice(0, -1), [655, -886.3], [653, -882.55], points.at(-1)!]};
  }
 }, // Rocher
 // Charles-Knapp: the survey sags between the mapped nodes. Three extra
 // heights on the same axis (swissALTI3D 2 m, at 66, 96 and 110 m).
 1023642656: {
  f: (road, p) => ({
   ...road,
   points: [p[0], [141.68, -898.15], p[1], [159.08, -920.82], [163.19, -934.2], ...p.slice(2)],
   rim: [127.48, 117.57, 115.71, 114.25, 113.87, 114, 114.43, 114.17]
  })
 },
 // Pavés: the surveyed bank stands 0.8 to 2 m high within 4 m of the axis
 // on the east side here. No footway fits below it (estimate from the
 // 2 m survey and the aerial image; the ends are approximate).
 34373845: {k: open => open(386, 421, 1)},
 // Arnold-Guyot: the mapped axis runs along the foot of the garden wall on
 // the hill side here, so no footway fits (0.5 m survey and aerial image;
 // the ends are approximate).
 41226265: {k: open => open(166, 196, 0)},
 32522230: {p: (r, p) => ({...r, points: [p[0], [372.75, -479.04]], width: 2})}, // Serre
 26211758: {R: true}, // Fahys
 49508397: {H: true, X: [557, 10]}, // Côte
 27157858: {H: true},
 37884642: {H: true}
};
