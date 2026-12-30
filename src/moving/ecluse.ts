import * as T from 'three';
import {sampleHeight, type Geography} from '../data/geography';
import {Kit} from '../places/shared/kit';
import {heading, start} from './ecluseLine';
import {bank, carDistances, cuttings, east, half, length, loopSide, place, platforms, slope, west} from './ecluseRoute';

// The Écluse–Plan funicular: its cuttings, tunnel mouths, halts and two cars.
// Sources and estimates: docs/places/ecluse-plan.md.
type P = [number, number, number];
const concrete = 0xa7a69d,
 rock = 0xa69e8b,
 green = 0x414b36,
 dark = 0x14161a,
 steel = 0x6f7476;

// Keep the crown count and the surveyed heights. Where a crown reaches a
// cutting, place its centre just outside it.
export function clearEcluse(survey: number[][] = []) {
 for (const row of survey) {
  const [x, z, , radius] = row,
   d = start[1] - z,
   aside = x - place(d).x;
  if (row.length !== 4 || Math.abs(aside) >= radius + 2.5) continue;
  if (cuttings.some(c => z < c.south + radius && z > c.north - radius && d > c.from - radius && d < c.to + radius))
   row[0] = place(d).x + Math.sign(aside || 1) * (radius + 2.5);
 }
}

function shapes(g: Geography) {
 const position: number[] = [],
  color: number[] = [],
  tint = new T.Color();
 // Seen from its front, a face runs anticlockwise. `turn` shows its other side.
 const face = (a: P, b: P, c: P, d: P, hue: number, turn = false) => {
  tint.setHex(hue);
  for (const p of turn ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) {
   position.push(...p);
   color.push(tint.r, tint.g, tint.b);
  }
 };
 // A box that climbs with the track: from d to e along it, from u to v east
 // of it, and from f to g above the rail.
 const slab = (d: number, e: number, u: number, v: number, f: number, g: number, hue: number) => {
  const at = (s: number, a: number, h: number): P => {
   const p = place(s, a);
   return [p.x, p.y + h, p.z];
  };
  const [a, b, c, k] = [at(d, u, f), at(d, v, f), at(e, v, f), at(e, u, f)],
   [m, n, o, q] = [at(d, u, g), at(d, v, g), at(e, v, g), at(e, u, g)];
  face(m, n, o, q, hue);
  face(b, a, k, c, hue);
  face(a, b, n, m, hue);
  face(c, k, q, o, hue);
  face(k, a, m, q, hue);
  face(b, c, o, n, hue);
 };
 const h = (x: number, z: number) => sampleHeight(g, x, z, true);

 for (const c of cuttings) {
  const first = start[1] - c.south,
   last = start[1] - c.north;
  // One section: the west edge, the top and foot of each wall, the east edge.
  const section = (d: number, covered: boolean, mouth: boolean): P[] => {
   const {x, y, z} = place(d),
    w = h(west, z),
    e = h(east, z),
    over = (u: number) => w + ((u - west) / (east - west)) * (e - w),
    end = !mouth && (d === first || d === last),
    xs = [-1, 1].map(s => Math.max(west + 0.05, Math.min(east - 0.05, x + s * half(d, s))));
   const top = (s: number, u: number) => (covered || end ? over(u) : bank(d, s)),
    foot = (u: number) => (covered || end ? over(u) : y - 0.2);
   return [
    [west, w, z],
    [xs[0], top(-1, xs[0]), z],
    [xs[0], foot(xs[0]), z],
    [xs[1], foot(xs[1]), z],
    [xs[1], top(1, xs[1]), z],
    [east, e, z]
   ];
  };
  const stops = [c.from, c.to].filter(d => d > first + 0.1 && d < last - 0.1);
  for (let d = first; d < last + 0.01; d += 4) stops.push(Math.min(d, last));
  const rows = stops
   .sort((a, b) => a - b)
   .flatMap(d =>
    (Math.abs(d - c.from) < 0.1
     ? [true, false]
     : Math.abs(d - c.to) < 0.1
       ? [false, true]
       : [d < c.from || d > c.to]
    ).map((k, _, both) => ({points: section(d, k, both.length > 1), covered: k}))
   );
  for (let i = 1; i < rows.length; i++)
   for (let j = 0; j < 5; j++) {
    const [a, b] = [rows[i - 1].points[j], rows[i - 1].points[j + 1]],
     [k, l] = [rows[i].points[j], rows[i].points[j + 1]];
    face(
     a,
     b,
     l,
     k,
     j % 4 === 0 || (rows[i - 1].covered && rows[i].covered)
      ? green
      : j === 2 && !rows[i - 1].covered && !rows[i].covered
        ? concrete
        : rock,
     // Where the track runs above the ground beside it, the wall faces outwards.
     j === 1 ? a[1] + k[1] < b[1] + l[1] : j === 3 && a[1] + k[1] > b[1] + l[1]
    );
   }
  // A dark arch stands for each tunnel: the cars pass behind it.
  for (const [d, out] of [
   [c.from, -1],
   [c.to, 1]
  ]) {
   if (d < first - 0.1 || d > last + 0.1) continue;
   const {x, y, z} = place(d),
    r = half(d, -1) - 0.25,
    arch = (reach: number, spring: number, back: number, hue: number) => {
     const rim = Array.from({length: 9}, (_, i): P => {
      const a = (Math.PI * i) / 8;
      return [x - reach * Math.cos(a), y + spring + reach * 0.8 * Math.sin(a), z + out * back];
     });
     face([x - reach, y - 0.2, z + out * back], [x + reach, y - 0.2, z + out * back], rim[8], rim[0], hue, out < 0);
     for (let i = 1; i < 8; i++) face(rim[0], rim[i + 1], rim[i], rim[i], hue, out < 0);
    };
   arch(r + 0.35, 2.6, 0.04, 0xb5ad98);
   arch(r, 2.5, 0.08, dark);
  }
 }

 // The bridge of Chemin du Petit-Catéchisme, 326.5 to 331.5 m up the line.
 // The road lies on the ground, which is level across the cutting there.
 const deck = [326.5, 331.5].map(d => {
  const z = place(d).z;
  return [
   [west, h(west, z), z],
   [east, h(east, z), z]
  ] as P[];
 });
 const under = ([x, y, z]: P, by: number): P => [x, y - by, z];
 face(deck[0][0], deck[0][1], deck[1][1], deck[1][0], concrete);
 face(under(deck[0][1], 0.7), under(deck[0][0], 0.7), under(deck[1][0], 0.7), under(deck[1][1], 0.7), 0x77766f);
 deck.forEach(([a, b], north) => {
  face(under(a, 0.7), under(b, 0.7), b, a, concrete, !!north);
  for (const turn of [false, true]) {
   face(under(a, -1.06), under(b, -1.06), under(b, -1), under(a, -1), steel, turn);
   face(a, b, under(b, -0.3), under(a, -0.3), concrete, turn);
  }
 });

 // The rails, the cable and the service stair on the east side, wherever the
 // track is in the open and a few metres into each tunnel.
 for (const [from, to] of [
  [0, 20],
  [112, 178],
  [249, length]
 ])
  for (let d = from, e = d; d < to; d = e) {
   // The heights bend little: eight metres at a time, four around the turnout.
   e = Math.min(to, d + (d >= 152 && d < 180 ? 4 : 8));
   for (const s of d >= 156 && d < 178 ? [-1, 1] : [0]) {
    const [u, v] = [d, e].map(t => s * loopSide(t));
    for (const r of [-0.53, 0, 0.53]) {
     const [a, b, c, k] = [
      [d, u + r - 0.04],
      [d, u + r + 0.04],
      [e, v + r + 0.04],
      [e, v + r - 0.04]
     ].map(([t, o]): P => {
      const p = place(t, o);
      return [p.x, p.y - (r ? 0 : 0.1), p.z];
     });
     face(a, b, c, k, r ? 0x45464a : 0x232325);
     if (r) {
      face(under(a, 0.2), a, k, under(k, 0.2), 0x45464a);
      face(b, under(b, 0.2), under(c, 0.2), c, 0x45464a);
     }
    }
   }
  }
 for (const [from, to] of [
  [10, 18],
  [118, 124.5],
  [137.5, 156],
  [265.5, 372]
 ])
  for (let d = from; d < to; d += 8) {
   const e = Math.min(to, d + 8);
   const [a, b, c, k] = [
    [d, 1.05],
    [d, 1.6],
    [e, 1.6],
    [e, 1.05]
   ].map(([t, o]): P => {
    const p = place(t, o);
    return [p.x, p.y + 0.02, p.z];
   });
   face(a, b, c, k, 0xb9b8b0);
   face(under(a, 0.22), a, k, under(k, 0.22), 0xb9b8b0);
  }

 // Boine and Côte: a platform in steps on the east side, behind platform
 // doors. Boine has a grey shelter. At Côte the surveyed building is the
 // shelter, and a steel beam crosses the track below it.
 platforms.forEach((p, i) => {
  for (let d = p - 5; d < p + 4.9; d += 2.5) slab(d, d + 2.5, 1.15, 3.55, -0.2, 0.75 + slope(d) * 1.25, concrete);
  slab(p - 5, p + 5, 1.12, 1.2, 0.95, 3.05, 0x3c4a52);
  for (const d of [p - 5, p - 1.7, p + 1.6, p + 4.85]) slab(d, d + 0.15, 1.1, 1.22, 0.9, 3.2, steel);
  if (i) slab(p - 5.4, p - 5.15, -1.9, 3.6, 4.3, 4.6, steel);
  else {
   slab(p - 5, p + 5, 3.4, 3.58, 0.7, 3.3, 0x8d9193);
   slab(p - 5.3, p + 5.3, 0.9, 3.8, 3.2, 3.38, 0x7f8486);
  }
 });
 // The berth at Écluse stands under a tiled lean-to roof between rock faces.
 slab(1, 9.5, -2.4, 2.6, 4.1, 4.3, 0x8a6a58);
 for (let d = 2; d < 9; d += 2.3) slab(d, d + 2.3, 1.15, 2.6, -0.2, 0.75 + slope(d) * 1.15, concrete);

 const shape = new T.BufferGeometry();
 shape.setAttribute('position', new T.Float32BufferAttribute(position, 3));
 shape.setAttribute('color', new T.Float32BufferAttribute(color, 3));
 shape.computeVertexNormals();
 return shape;
}

// A CWA car of 1985, refurbished in 2015: one box that leans with the slope,
// green below and white above. Its size is estimated from photographs.
function cabin(k: Kit) {
 const body = 0x5a9826,
  white = 0xf0f0ee,
  pane = 0x27333d,
  black = 0x1b1d20;
 k.box([0, 0.45, 0], [1.5, 0.3, 6.9], black);
 k.box([0, 1.1, 0], [2.1, 1, 7.4], body);
 k.box([0, 2.2, 0], [2.1, 1.2, 7.4], white);
 k.box([0, 2.86, 0], [2.02, 0.12, 7.2], 0xd9dad6);
 for (const s of [-1, 1]) {
  k.box([0, 2.15, s * 3.71], [1.7, 0.85, 0.04], pane);
  for (const [z, w] of [
   [-2.6, 1.1],
   [-0.9, 1.9],
   [1.1, 1.7]
  ])
   k.box([s * 1.06, 2.15, z], [0.04, 0.85, w], pane);
  k.box([s * 1.06, 1.75, 2.85], [0.04, 2.05, 1.15], s > 0 ? pane : white);
  if (s > 0) k.box([1.07, 1.75, 2.85], [0.04, 2.1, 0.05], black);
 }
}

export function ecluseFunicular(g: Geography, roads: T.Object3D, activity: T.Object3D) {
 const material = new T.MeshLambertMaterial({vertexColors: true}),
  track = new T.Mesh(shapes(g), material);
 track.name = 'Écluse – Plan';
 roads.add(track);
 const k = new Kit(g);
 cabin(k);
 const shape = k.batches.solid.build()!,
  yaw = new T.Matrix4().makeRotationY(Math.atan2(-heading[0], -heading[1])),
  cars = [401, 402].map(number => {
   const car = new T.Mesh(shape, material);
   car.name = 'Écluse–Plan ' + number;
   car.matrixAutoUpdate = false;
   car.frustumCulled = false;
   activity.add(car);
   return car;
  });
 // Without Live activity the cars stand at Boine and Côte, where they can be seen.
 let time = 35;
 function update(dt: number) {
  time += dt;
  carDistances(time).forEach((d, i) => {
   const {x, y, z} = place(d, (2 * i - 1) * loopSide(d));
   cars[i].matrix.makeShear(0, 0, 0, 0, 0, -slope(d)).premultiply(yaw).setPosition(x, y, z);
   cars[i].matrixWorldNeedsUpdate = true;
  });
 }
 update(0);
 return update;
}
