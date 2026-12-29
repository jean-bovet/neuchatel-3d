import type {Kit, P, Place} from './shared/kit';
import {evolePath, evolePathLevel, evoleRoof, evoleTerrace} from '../roads/evoleSteps';

// Rue de l'Evole, the footbridge at the foot of the steps (© OpenStreetMap
// contributors, 740725167): a stair over the gap behind the house, a walkway
// on its flat roof, and the outside stair to the car park (740725166).
// Levels, widths and rail lines are read from swissSURFACE3D 2025 (©
// swisstopo). Rail pattern, slab depths, tread counts and colours are
// interpreted.
const concrete = 0x8f8d86,
 paving = 0x9b988f,
 sleeper = 0x857a69,
 steel = 0x69726f;
const top = 12.07,
 storey = 1.75;

function rail(k: Kit, line: P[], height: number) {
 for (let i = 1; i < line.length; i++) {
  const a = line[i - 1],
   b = line[i],
   posts = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5);
  for (const h of [0.35, 0.7, 1]) {
   const y = h * height;
   k.bar([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], h === 1 ? 0.026 : 0.012, steel, 5);
  }
  for (let j = i > 1 ? 1 : 0; j <= posts; j++) {
   const t = j / posts,
    [x, y, z] = a.map((v, n) => v + t * (b[n] - v));
   k.box([x, y + height / 2 - 0.04, z], [0.045, height + 0.08, 0.045], steel);
  }
 }
}

function path(k: Kit) {
 const treads = [11, 19],
  runs = [3, 5.87];
 let i = 1,
  before = 0,
  d = 0;
 const sides: P[][] = [[], []];
 for (const [n, count] of treads.entries())
  for (let j = 0; j < count; j++, d += runs[n] / count) {
   const middle = d + runs[n] / count / 2;
   let [a, b] = [evolePath[i - 1], evolePath[i]],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]);
   while (middle > before + l && i < evolePath.length - 1) {
    before += l;
    [a, b] = [evolePath[i], evolePath[++i]];
    l = Math.hypot(b[0] - a[0], b[1] - a[1]);
   }
   const t = (middle - before) / l,
    x = a[0] + t * (b[0] - a[0]),
    z = a[1] + t * (b[1] - a[1]),
    y = evolePathLevel(d + runs[n] / count),
    // The flight over the gap is wider and has nothing under it.
    open = d > 5.6,
    half = open ? 0.95 : 0.75,
    depth = open ? 0.14 : 0.6;
   k.at([x, y, z], Math.atan2(b[0] - a[0], b[1] - a[1]), () => {
    k.box(
     [0, -depth / 2, d ? 0 : -0.2],
     // The first tread runs on under the edge of the landing.
     [2 * half, depth, runs[n] / count + (d ? 0.03 : 0.43)],
     open ? concrete : sleeper
    );
   });
   if (d > 1.5 && (j === count - 1 || j % 5 === 0))
    for (const s of [0, 1]) {
     const o = (s ? 1 : -1) * (half - 0.05);
     if (s || open) sides[s].push([x + (o * (b[1] - a[1])) / l, y, z - (o * (b[0] - a[0])) / l]);
    }
  }
 for (const line of sides) rail(k, line, 1);
 // Two beams carry the flight from the bank to the roof.
 for (const line of sides) {
  const [a, b] = [line.at(-3)!, line.at(-1)!];
  k.bar([a[0], a[1] - 0.24, a[2]], [b[0], b[1] - 0.12, b[2]], 0.1, steel, 4);
 }
}

// In the axes of the roof, z runs out from its west wall.
function roof(k: Kit) {
 const slab = (u: number, w: number, z: number, d: number, y: number, h: number, color: number) =>
  k.box([u + w / 2, y - h / 2, z + d / 2], [w, h, d], color);
 slab(-26.1, 17.6, -7.4, 2.4, evoleTerrace, 0.18, paving);
 slab(-8.5, 2.25, -7.4, 6.3, evoleTerrace, 0.18, paving);
 slab(-8.5, 2.25, -1.1, 0.35, evoleTerrace + 0.16, 0.34, concrete);
 const y = evoleTerrace;
 rail(
  k,
  [
   [-26.1, y, -7.25],
   [-6.35, y, -7.25],
   [-6.35, y, -1.1]
  ],
  1.04
 );
 rail(
  k,
  [
   [-21.9, y, -5.15],
   [-8.38, y, -5.15],
   [-8.38, y, -1.1]
  ],
  1.04
 );
 // The wall between the flights carries the landings.
 k.box([-4.95, (3.2 + 13.13) / 2, 2.15], [3.3, 13.13 - 3.2, 0.28], concrete);
 const near = 0.55,
  far = 3.95,
  north = -8.45,
  first = -6.7,
  last = -3.5,
  quay = -1.25;
 for (let n = 0; n < 5; n++) {
  const level = top - n * storey,
   west = n % 2 === 0,
   from = west ? first : last,
   to = west ? last : first,
   inner = n ? near : -0.75;
  slab(west ? north : last, west ? first - north : quay - last, inner, far - inner, level, 0.2, concrete);
  for (let j = 1; j < 10; j++)
   k.box(
    [from + ((to - from) * (j - 0.5)) / 9, level - (j * storey) / 10 - 0.16, west ? 3.13 : 1.27],
    [0.375, 0.32, west ? 1.64 : 1.44],
    concrete
   );
  const edge = west ? far - 0.04 : near + 0.04,
   turn = west ? north + 0.07 : quay - 0.05,
   other = west ? near + 0.04 : far - 0.04;
  const line: P[] = [
   [turn, level, n ? other : -1.1],
   [turn, level, edge],
   [from, level, edge],
   [to, level - storey, edge]
  ];
  // The way in from the flight above.
  if (n) line.unshift([from, level, other]);
  rail(k, line, 0.8);
 }
 rail(
  k,
  [
   [-6.35, top, -1.1],
   [-6.35, top, 2]
  ],
  0.8
 );
}

export const place: Place = {
 target: [-1051, 12, 424],
 draw(k) {
  k.fine(local => {
   path(local);
   const [x, z, east, south] = evoleRoof;
   local.at([x, 0, z], Math.atan2(-south, east), () => roof(local));
  });
 }
};
