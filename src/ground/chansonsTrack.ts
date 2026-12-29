// The railway beside Rue des Chansons in Peseux lies on the ground, in the
// same 20 m squares as the street and the platform paths with grades. Its bank
// follows the diagonal of the squares drawn as two triangles. Refined between
// their four corners instead, they would sag by up to 80 cm under the track.
// North-west corners of the squares refined for these grades only.
const squares = new Set(
 [
  [-2450, 630],
  [-2430, 630],
  [-2410, 610],
  [-2410, 630],
  [-2390, 610],
  [-2370, 590],
  [-2350, 570],
  [-2350, 590],
  [-2330, 570],
  [-2310, 550],
  [-2270, 550]
 ].map(([x, z]) => x * 1e4 + z)
);
const corner = (v: number) => Math.floor((v + 10) / 20) * 20 - 10;

export const trackSquare = (x: number, z: number) =>
 x > -2450 && x < -2250 && z > 550 && z < 650 && squares.has(corner(x) * 1e4 + corner(z));

// The two triangles of such a square, from its corner heights.
export function trackFacet(x: number, z: number, height: (x: number, z: number) => number) {
 const u = corner(x),
  v = corner(z),
  a = (x - u) / 20,
  b = (z - v) / 20,
  east = height(u + 20, v),
  south = height(u, v + 20);
 if (a + b <= 1) {
  const h = height(u, v);
  return h + a * (east - h) + b * (south - h);
 }
 const h = height(u + 20, v + 20);
 return h + (1 - a) * (south - h) + (1 - b) * (east - h);
}

// The paths and the stair at the platform end 4.7 m from the axis. Nearer to the
// track than this, their grades leave the ground alone.
const clear = 3.5;
export const besideTrack = (x: number, z: number) =>
 x > -2312 && x < -2262 && z > 540 && z < 585 && Math.abs(z - 545.47 + (x + 2257.31) * 0.604) * 0.856 < clear;
