import {type Kit, type Place, type XY, glass} from './shared/kit';

// Parking du Seyon, Rue du Seyon 38 (1977). Survey 906B8CDE keeps the
// volumes; buildings.ts gives it concrete walls and its flat roofs.
// Local metres: x runs along the long axis from the centre of the west
// curve, +z faces Rue de l'Écluse. See docs/places/parking-seyon.md.
const west: XY = [-68.26, -360.95],
 span = 29.71,
 outer = 14.83,
 street = 10.2;
const concrete = 0x9d978b,
 pale = 0xb5b0a5,
 dark = 0x24282a,
 rail = 0x6a7072,
 sand = 0xcdb98a;

function arc(x: number, r: number, from: number, to: number, n: number): XY[] {
 return Array.from({length: n + 1}, (_, i) => {
  const t = from + ((to - from) * i) / n;
  return [x + r * Math.cos(t), r * Math.sin(t)];
 });
}
// Half of the oval, west to east: the street side, or the slope side.
function half(r: number, side: 1 | -1, n: number, straight = 1): XY[] {
 const q = Math.PI / 2;
 const line: XY[] = Array.from({length: straight - 1}, (_, i) => [((i + 1) * span) / straight, side * r]);
 return [...arc(0, r, side * Math.PI, side * q, n), ...line, ...arc(span, r, side * q, 0, n)];
}
// A frame on each stretch of a line. Local x runs along it and +z is on
// its right, which is outside for the street side walked west to east.
function along(k: Kit, line: XY[], fn: (length: number, at: number, mid: XY) => void) {
 let total = 0,
  done = 0;
 for (let i = 1; i < line.length; i++) total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
 for (let i = 1; i < line.length; i++) {
  const [a, b] = [line[i - 1], line[i]],
   dx = b[0] - a[0],
   dz = b[1] - a[1],
   length = Math.hypot(dx, dz);
  k.at([a[0], 0, a[1]], Math.atan2(-dz, dx), () =>
   fn(length, (done + length / 2) / total, [a[0] + dx / 2, a[1] + dz / 2])
  );
  done += length;
 }
}

function draw(k: Kit) {
 k.at([west[0], 0, west[1]], -0.259, () => {
  decks(k);
  gallery(k);
  terrace(k);
  block(k);
 });
}

// Interpreted: open parking decks behind concrete parapets, 2.75 m apart,
// parallel to the surveyed eaves, which fall 2.3 m from west to east.
function decks(k: Kit, far = false) {
 along(k, half(outer, 1, 9, 12), (L, at, [x, z]) => {
  // The slope covers the curved ends; the gallery covers the street front.
  const centre = Math.min(span, Math.max(0, x)),
   out = 1 + 1.5 / outer,
   u = centre + (x - centre) * out,
   v = z * out;
  const eaves = 27.4 - 2.3 * at,
   foot = Math.max(street + 3.3, k.height(west[0] + 0.9666 * u - 0.2561 * v, west[1] + 0.2561 * u + 0.9666 * v));
  k.box([L / 2, eaves - 0.4, 0.13], [L + 0.12, 0.8, 0.3], pale);
  for (let y = eaves - 0.8; y - 1 > foot; y -= 2.75) {
   k.box([L / 2, y - 0.5, 0.04], [L + 0.06, 1, 0.1], dark);
   if (far) continue;
   const low = Math.max(foot, y - 2.75);
   k.box([L / 2, (y - 1 + low) / 2, 0.11], [L + 0.1, y - 1 - low, 0.26], concrete);
   k.fine(near => near.box([0, y - 0.5, 0.11], [0.34, 1, 0.24], concrete));
  }
 });
}

// Interpreted from SWISSIMAGE: a flat concrete canopy on posts along the
// street, 52 m long, with the way in and out under it. Its height, the
// posts and the openings are estimates.
function gallery(k: Kit) {
 const top = street + 3.3,
  from = -12,
  to = 40,
  mid = (from + to) / 2;
 k.box([mid, top - 0.17, 16], [to - from, 0.34, 2.6], pale);
 k.box([mid, top - 0.05, 17.26], [to - from, 0.5, 0.14], concrete);
 k.box([mid, street, 16], [to - from, 0.14, 2.8], 0xa9a59c);
 // The street level is closed behind the gallery, between it and the curves.
 k.box([span / 2, (street + 11.8) / 2 - 0.3, outer - 0.2], [span + 2, 12.4 - street, 0.5], concrete);
 for (const [x, w] of [
  [9.5, 6.4],
  [19.5, 6.4]
 ])
  k.box([x, street + 1.25, outer + 0.07], [w, 2.5, 0.1], dark);
 k.box([27.2, street + 1.3, outer + 0.07], [2.6, 2.6, 0.1], glass);
 for (const end of [-1, 1])
  for (let i = 0; i < 6; i++) {
   const x = end < 0 ? from + 1 + i * 2 : to - 1 - i * 2,
    d = end < 0 ? -x : x - span,
    back = Math.sqrt(Math.max(0, outer * outer - d * d)) - 0.3;
   k.box([x, (street + top) / 2 - 0.5, (back + outer) / 2], [2, top - street + 1, outer - back], concrete);
  }
 for (let x = from + 0.3; x < to; x += 5.71)
  k.box([x, (street + top) / 2 - 0.4, 17.05], [0.36, top - street + 0.2, 0.36], concrete);
}

// SWISSIMAGE: lawn with sandy patches, a round bed and stepping slabs at
// the east end, a paved corner to the north-west and two paths to the walk.
function terrace(k: Kit) {
 const y = 30.6;
 // The planted roof is public: a low wall on the slope side, a rail above the walk.
 along(k, half(outer - 0.15, -1, 8, 6).reverse(), L => k.box([L / 2, y + 0.4, 0], [L + 0.1, 0.8, 0.3], pale));
 k.fine(near =>
  along(near, half(9.5, 1, 6, 5), L => {
   near.box([L / 2, y + 1, 0], [L, 0.06, 0.06], rail);
   near.box([L / 2, y + 0.5, 0], [L, 0.04, 0.04], rail);
   near.box([0, y + 0.5, 0], [0.06, 1, 0.06], rail);
  })
 );
 for (const [x, z, r] of [
  [-3, -10.8, 1.5],
  [-1.2, -10.4, 1.1],
  [8.6, -10.9, 1.4],
  [10.6, -10.3, 1.7],
  [19.7, -11, 1.3],
  [21.5, -10.5, 1.2],
  [30.1, -10.8, 1.6],
  [-12.2, -3, 1.2],
  [34, 6.9, 1.1],
  [41.2, -3, 1]
 ])
  k.post([x, y + 0.03, z], r, r, 0.06, sand, 10);
 k.post([36.3, y + 0.05, -3.6], 2.6, 2.6, 0.1, 0x4a4640, 16);
 k.box([-4.5, y + 0.03, -8.4], [12, 0.06, 3], 0x66686a);
 for (const x of [3, 27]) k.box([x, y + 0.03, 8], [1.2, 0.06, 3], sand);
 k.fine(near => {
  for (let i = 0; i < 12; i++)
   near.box([32.5 + (i % 4) * 1.1 + (i >> 2) * 0.5, y + 0.04, (i >> 2) * 1.15], [0.6, 0.06, 0.6], 0xb9b6ae);
 });
}

// The two floors on the roof, from the photographs in the city's 2015
// report: glazed offices set back under a slab, flats above, a concrete
// stair drum at each end. Window sizes and spacing are estimates.
function block(k: Kit) {
 const from = 2.6,
  to = 27.1,
  L = to - from,
  mid = (from + to) / 2;
 for (const [face, s] of [
  [6.39, 1],
  [-6.56, -1]
 ]) {
  const z = face + s * 0.04;
  k.box([mid, 31, z], [L, 0.8, 0.08], 0x565b5d);
  k.box([mid, 32.2, z], [L, 1.6, 0.08], glass);
  k.box([mid, 33.42, face + s * 0.5], [L + 0.8, 0.28, 1.1], 0x7d776c);
  for (let i = 0; i < 5; i++) {
   const x = from + ((i + 0.5) * L) / 5;
   k.box([x, 34.95, z], [3.3, 1.3, 0.08], glass);
   k.fine(near => {
    near.box([x, 34.25, z + s * 0.04], [3.5, 0.08, 0.16], pale);
    for (const dx of [-1.1, 0, 1.1]) near.box([x + dx, 34.95, z + s * 0.03], [0.06, 1.3, 0.06], pale);
   });
  }
  k.fine(near => {
   for (let x = from; x <= to + 0.1; x += L / 8) near.box([x, 31.9, face + s * 0.1], [0.24, 2.6, 0.2], 0xcdc7b9);
  });
 }
 // Pale edge around the gravel roof, and a rooflight on each stair drum.
 for (const z of [6.24, -6.41]) k.box([span / 2, 36.62, z], [span, 0.24, 0.3], pale);
 k.fine(near => {
  for (const x of [1.1, 28.6]) near.box([x, 37.42, 0], [1.2, 0.24, 1.2], 0x9fb2b8);
 });
}

export const place: Place = {
 draw,
 // From afar a phone shows the surveyed shell with the rows of open decks.
 far: k => k.at([west[0], 0, west[1]], -0.259, () => decks(k, true)),
 // The four-metre raster runs a bank from the street up the front of the
 // building. Bring the forecourt and the gallery down to the street.
 grade(g) {
  const t = g.coreTerrain;
  if (!t) return;
  for (let i = 0; i < t.heights.length; i++) {
   const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1) - west[0],
    z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1) - west[1];
   const a = 0.9666 * x + 0.2561 * z,
    c = 0.9666 * z - 0.2561 * x;
   if (a > -13 && a < 41 && c > 9 && c < 21) t.heights[i] = Math.min(t.heights[i], 429 + street);
  }
 }
};
