import * as T from 'three';
import type {Geography} from '../data/geography';
import {Kit, iron, oak} from '../places/shared/kit';
import {bridges, piers} from './funicularLine';
import {carDistance, end, line, location, place} from './funicularRoute';

// Keep the crown count and the surveyed heights. Where a crown reaches the
// track, place its centre just outside the track reserve.
export function clearFunicular(survey: number[][] = []) {
 for (const row of survey) {
  const [x, z, , radius] = row;
  if (row.length !== 4 || z > -2020 || x < 2310 || x > 2490) continue;
  const near = line.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
  const aside = (x - near.x) * Math.cos(near.yaw) - (z - near.z) * Math.sin(near.yaw),
   move = Math.sign(aside) * (radius + 2) - aside;
  if (Math.abs(aside) >= radius + 2 || Math.hypot(x - near.x, z - near.z) > radius + 10) continue;
  row[0] = x + move * Math.cos(near.yaw);
  row[1] = z - move * Math.sin(near.yaw);
 }
}

const concrete = 0x969589;
// Underside of the first viaduct's beam, in metres under the rail head.
export const firstDeck = 0.55;
// Draw a section along the track: a run of points to its right and above the
// rail head, clockwise as seen from below. Few triangles for a long line.
function sweep(k: Kit, from: number, to: number, section: number[][], color: number) {
 const run = line.filter(p => p.d >= from && p.d <= to),
  position: number[] = [],
  index: number[] = [];
 for (let j = 1; j < section.length; j++)
  run.forEach(({x, y, z, yaw}, i) => {
   const n = position.length / 3;
   for (const [u, v] of [section[j - 1], section[j]])
    position.push(x + u * Math.cos(yaw), y + v, z - u * Math.sin(yaw));
   if (i) index.push(n - 2, n - 1, n, n - 1, n + 1, n);
  });
 const shape = new T.BufferGeometry();
 shape.setAttribute('position', new T.Float32BufferAttribute(position, 3));
 shape.setIndex(index);
 shape.computeVertexNormals();
 k.add(shape, [0, 0, 0], color);
}

function formation(k: Kit) {
 const solid = [0, ...bridges.flat(), end];
 for (let i = 0; i < solid.length; i += 2)
  sweep(
   k,
   solid[i],
   solid[i + 1],
   [
    [-1.67, -4],
    [-1.67, -0.26],
    [1.67, -0.26],
    [1.67, -4]
   ],
   0x817e72
  );
 // The laser survey shows the track on the right edge of a deck 2.9 m wide,
 // and the aerial image a pale grating beside it. The depth and the piers
 // are approximate: no photograph of them was found.
 // The Mater-Haut trail passes under the first viaduct, where the survey
 // leaves 2.8 m from the gravel to the rail head. Its beam is therefore
 // drawn 0.55 m deep under the rail head, and its walkway as a thin tray:
 // both depths are estimates, chosen to leave standing room over the trail.
 for (const [from, to] of bridges) {
  sweep(
   k,
   from,
   to,
   from === bridges[0][0]
    ? [
       [-0.85, -0.26],
       [0.85, -0.26],
       [0.85, -firstDeck],
       [-0.85, -firstDeck],
       [-0.85, -0.3],
       [-2.1, -0.3],
       [-2.1, -0.2]
      ]
    : [
       [-0.85, -0.26],
       [0.85, -0.26],
       [0.85, -0.95],
       [-2.1, -0.95],
       [-2.1, -0.2]
      ],
   concrete
  );
  sweep(
   k,
   from,
   to,
   [
    [-2.1, -0.2],
    [-0.85, -0.2]
   ],
   0xb9bbb6
  );
 }
 // The platforms, along the first 16 metres outside each station.
 for (const from of [0, end - 16])
  for (let d = from + 2; d < from + 16; d += 4) {
   const {x, y, z, yaw} = place(d),
    rise = (place(d - 2).y - place(d + 2).y) / 4;
   k.at([x, y, z], yaw, () =>
    k.add(
     new T.BoxGeometry(1.78, 5.15, 4.05).applyMatrix4(new T.Matrix4().makeShear(0, 0, 0, 0, 0, rise)),
     [2.33, -1.98, 0],
     0xb7ac94
    )
   );
  }
 for (const d of bridges.flat()) {
  const {x, y, z, yaw} = place(d);
  k.at([x, y, z], yaw, () => k.box([0, -2.2, 0], [3.34, 3.8, 0.8], concrete));
 }
 for (const [d, ground] of piers) {
  const {x, y, z, yaw} = place(d),
   top = y - (d < bridges[0][1] ? firstDeck : 0.6),
   foot = ground - 2.5;
  k.at([x, 0, z], yaw, () => k.box([-0.62, (top + foot) / 2, 0], [2.2, top - foot, 1.1], concrete));
 }
 // The Mater-Haut path crosses above the cutting on a surveyed deck, 6 m
 // long. Both ends are carried on over the drawn banks, which are wider.
 k.at([2349.9, 0, -2366.24], 0.201, () => {
  k.box([-1.5, 173.35, 0], [9.4, 0.5, 3.6], concrete);
  k.add(
   new T.BoxGeometry(3.2, 0.5, 3.6).applyMatrix4(new T.Matrix4().makeShear(-0.2, 0, 0, 0, 0, 0)),
   [4.8, 173.03, 0],
   concrete
  );
 });
 for (const s of [-1, 1])
  sweep(
   k,
   0,
   end,
   [
    [0.534 * s - 0.04, -0.26],
    [0.534 * s - 0.04, 0],
    [0.534 * s + 0.04, 0],
    [0.534 * s + 0.04, -0.26]
   ],
   0x474844
  );
 sweep(
  k,
  0,
  end,
  [
   [-0.024, -0.106],
   [0.024, -0.106]
  ],
  0x282827
 );
}

// Sleepers, platform and fences beside each station, for a close look only.
function stationTrack(k: Kit, from: number) {
 const upper = from > 0;
 const at = (d: number, draw: () => void) => {
  const {x, y, z, yaw} = place(d);
  k.at([x, y, z], yaw, draw);
 };
 for (let i = 0; i < 97; i++) {
  const d = from + (i + 0.5) * 0.76;
  const beside = upper ? end - d < 16 : d < 16;
  at(d, () => {
   k.box([0, -0.2, 0], [2.23, 0.12, 0.25], oak);
   if (i % 3 !== 1) return;
   for (const s of [-1, 1]) {
    const outer = beside && s > 0;
    k.box([s * (outer ? 3.1 : 1.58), outer ? 0.94 : 0.33, 0], [0.07, 1.21, 0.07], iron);
   }
  });
 }
 const shift = (a: number, b: number, u: number, v: number, r: number) => {
  for (let d = a; d < b - 0.1; d += (b - a) / Math.ceil((b - a) / 8)) {
   const p = place(d),
    q = place(Math.min(b, d + (b - a) / Math.ceil((b - a) / 8)));
   const [f, g] = [p, q].map(({x, y, z, yaw}): [number, number, number] => [
    x + u * Math.cos(yaw),
    y + v,
    z - u * Math.sin(yaw)
   ]);
   k.bar(f, g, r, iron, 5);
  }
 };
 const near = upper ? [end - 16, end] : [0, 16],
  rest = upper ? [from, end - 16] : [16, from + 74];
 shift(from, from + 73.7, -1.58, 0.91, 0.035);
 shift(rest[0], Math.min(end, rest[1]), 1.58, 0.91, 0.035);
 shift(near[0], near[1], 3.1, 1.5, 0.035);
}

function cabin(k: Kit) {
 const red = 0xd73336,
  blue = 0x174487,
  black = 0x19212a,
  pane = 0x354d63;
 k.box([0, 0.51, 0], [1.93, 0.4, 9.5], black);
 k.box([0, 1.04, 0], [2.48, 0.8, 9.8], blue);
 k.box([0, 1.63, 0], [2.5, 0.38, 9.81], red);
 k.box([0, 2.56, 0], [2.42, 1.51, 9.71], black);
 k.box([0, 3.37, 0], [2.55, 0.18, 9.94], red);
 k.box([0, 3.5, 0], [2.28, 0.09, 9.6], 0xb8b9b1);
 for (const s of [-1, 1]) {
  k.box([0, 2.57, s * 4.87], [2.26, 1.3, 0.05], pane);
  k.box([0, 0.68, s * 4.93], [2.48, 0.11, 0.12], 0xc5c5ba);
  for (const side of [-1, 1]) {
   k.box([side * 1.19, 2.56, s * 4.85], [0.1, 1.51, 0.13], red);
   k.box([side * 0.83, 1.14, s * 4.92], [0.28, 0.14, 0.06], 0xffedc6);
   k.bar([side * 0.44, 0.32, s * 3], [side * 0.62, 0.32, s * 3], 0.32, black, 12);
  }
  for (let j = 0; j < 8; j++) {
   const z = (j - 3.5) * 1.21,
    door = j === 1 || j === 6;
   k.box([s * 1.23, 2.54, z], [0.05, 1.34, 1.1], pane);
   k.box([s * 1.25, 2.55, z - 0.59], [0.06, 1.5, 0.07], red);
   if (door) {
    k.box([s * 1.26, 1.48, z], [0.05, 1.58, 1.15], blue);
    k.box([s * 1.3, 2, z], [0.04, 2.56, 0.05], black);
   } else
    for (let n = -1; n <= 1; n++)
     k.box(
      [s * 1.26, 1.21 + 0.22 * Math.sin(j + n), z + n * 0.34],
      [0.04, 0.7, 0.32],
      [0xf6b933, 0xd95335, 0x3d91be][n + 1]
     );
  }
 }
}

export function funicular(g: Geography, roads: T.Object3D, activity: T.Object3D) {
 const material = new T.MeshLambertMaterial({vertexColors: true});
 function batch(draw: (k: Kit) => void) {
  const k = new Kit(g);
  draw(k);
  return new T.Mesh(k.batches.solid.build()!, material);
 }
 const track = batch(formation),
  car = batch(cabin);
 track.name = 'La Coudre – Chaumont';
 roads.add(track);
 for (const from of [0, end - 73.72]) {
  const {x, y, z} = place(from + 37),
   detail = new T.LOD(),
   mesh = batch(k => stationTrack(k, from));
  mesh.position.set(-x, -y, -z);
  detail.position.set(x, y, z);
  detail.addLevel(mesh, 0).addLevel(new T.Object3D(), 350);
  detail.name = 'Station track';
  roads.add(detail);
 }
 car.name = 'Chaumont 452';
 activity.add(car);
 let time = 0;
 function update(dt: number) {
  time += dt;
  const d = carDistance(time),
   a = location(d - 3),
   b = location(d + 3);
  car.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  car.rotation.set(Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), Math.atan2(a.x - b.x, a.z - b.z), 0, 'YXZ');
 }
 update(0);
 return update;
}
