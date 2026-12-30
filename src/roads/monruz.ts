import type {Passage} from './passages';
import * as T from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Road = Geography['roads'][number];
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// © OpenStreetMap contributors. Keep the open links at Monruz separate.
// Signed number of points removed from the end (+) or start (-) of a
// surface way. The network still owns the joins to the short covers.
const trims = new Map([
 [24641564, 2],
 [36740484, -1],
 [36740487, 1],
 [1343526351, -2],
 [43145603, -1],
 [37300255, -1]
]);
const gap = [2366.5, -1377.38];
export function monruzApproach(r: Road) {
 // End the cut before 61996778 converges on the main carriageway.
 if (r.id === 37300251) return {...r, points: [[2471, -1446.82], ...r.points.slice(1)]};
 if (r.id === 1311531851) return {...r, points: [r.points[0], gap]};
 const n = trims.get(r.id!);
 return n ? {...r, points: n > 0 ? r.points.slice(0, -n) : r.points.slice(-n)} : r;
}

const clear = 4.85;
type Row = {x: number; z: number; h: number; nx: number; nz: number; w: number};
const spans: [Row, Row][] = [];
export function monruzFloor(x: number, y: number, z: number) {
 if (x < 2000 || x > 2900 || z < -1670 || z > -810) return;
 for (const [a, b] of spans) {
  const dx = b.x - a.x,
   dz = b.z - a.z;
  // Use the shared section planes at bends and at the divider nose.
  // Extending each chord would also claim the adjoining surface lane.
  const from = (x - a.x) * a.nz - (z - a.z) * a.nx;
  const to = (b.x - x) * b.nz - (b.z - z) * b.nx;
  if (from < 0 || to < 0) continue;
  const k = from / (from + to);
  const h = a.h + k * (b.h - a.h);
  if (y >= h - 1 && y < h + clear && Math.hypot(x - a.x - k * dx, z - a.z - k * dz) < a.w + k * (b.w - a.w)) return h;
 }
}

// Discard the sloping DTM only in the open cut and under each headwall.
// Emit the four actual edges, including the skewed join to the road.
let openings = '';
export function monruzOpening() {
 return 'if(metres.x>2000. && metres.x<2900. && metres.y< -810.){' + openings + '}';
}

// The coarse grid blends the open westbound trench into the street
// on the eastbound lid. Swiss height samples along Route des Falaises
// descend from 436.1 at x=2332 to 434.2 at x=2450 (LN02).
export function monruzBank(p: Float32Array) {
 for (let i = 0; i < p.length; i += 3) {
  const x = p[i],
   z = p[i + 2];
  if (x > 2295 && x < 2490 && Math.abs(z + (x * 2) / 3 - 213) < 7.5)
   p[i + 1] = Math.max(p[i + 1], 7.05 - (x - 2332) * 0.016);
 }
}

export function monruz(g: Geography, ground: CameraGround, face: Face) {
 spans.length = 0;
 openings = '';
 const pos: number[] = [],
  rgb: number[] = [],
  idx: number[] = [];
 const points = (id: number) => g.roads.find(r => r.id === id)!.points;
 const at = (r: Row, u: number, h = 0): Point => [r.x + u * r.nx, r.h + h, r.z + u * r.nz];
 const edge = (r: Row, s: number, h = 0) => at(r, s * r.w, h);
 const concrete = new T.Color(0x81827e),
  grass = new T.Color(0x586249),
  trim = new T.Color(0xaaa99d);
 function cut(a: Row, b: Row, limit = 20) {
  const corners = [edge(a, -1), edge(b, -1), edge(b, 1), edge(a, 1)];
  openings +=
   'if(courtHeight<' +
   limit.toFixed(3) +
   '&&' +
   corners
    .map(([x, , z], i) => {
     const [u, , v] = corners[(i + 1) % 4];
     return `dot(metres-vec2(${x.toFixed(5)},${z.toFixed(5)}),vec2(${(z - v).toFixed(6)},${(u - x).toFixed(6)}))>=0.`;
    })
    .join('&&') +
   ') discard;';
 }
 function portal(r: Row, s: number) {
  const back = {...r, x: r.x + s * r.nz * 21, z: r.z - s * r.nx * 21};
  cut(s > 0 ? r : back, s > 0 ? back : r, r.h + clear + 0.25);
  // Retain the higher bank under the transverse road at Falaises.
  const top = Math.max(clear + 0.82, ground.height(r.x, r.z) - r.h + 0.1);
  face(edge(r, -1, clear), edge(r, 1, clear), edge(r, 1, top), edge(r, -1, top), concrete);
  face(edge(r, -1, top), edge(r, 1, top), edge(r, 1, top + 0.22), edge(r, -1, top + 0.22), trim);
  face(edge(r, -1, top), edge(r, 1, top), edge(back, 1, top), edge(back, -1, top), grass);
  for (const side of [-1, 1]) {
   face(edge(r, side, top), edge(back, side, top), edge(back, side, clear), edge(r, side, clear), concrete);
  }
 }
 // Interpolate unknown underground profiles by chainage between Swiss
 // height samples on the approaches (metres LN02 minus 429) and forks.
 function rows(p: number[][], start: number, end: number, w = 4.5) {
  const d = [0];
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return p.map(([x, z], i) => {
   const [a, b] = p[Math.max(0, i - 1)],
    [c, e] = p[Math.min(p.length - 1, i + 1)],
    l = Math.hypot(c - a, e - b);
   return {x, z, h: start + ((end - start) * d[i]) / (d.at(-1) || 1), nx: (b - e) / l, nz: (c - a) / l, w};
  });
 }
 function strip(a: Row, b: Row, join?: Row, fork = 0) {
  const open = !!join;
  spans.push([a, b]);
  if (open) cut(a, b);
  function panel(u: number, v: number, h: number, k: number, color: number) {
   const j = pos.length / 3,
    c = new T.Color(color);
   for (const r of [a, b]) {
    pos.push(...at(r, u * r.w, h), ...at(r, v * r.w, k));
    rgb.push(...c.toArray(), ...c.toArray());
   }
   idx.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
  }
  if (open) {
   const beams = join.x > 2300 && join.x < 2500;
   const lip = join === a ? b : a;
   for (const s of [-1, 1]) {
    const rim = (r: Row) => {
     const p = edge(r, s);
     if (r === join) p[1] = ground.height(p[0], p[2]) + 0.115;
     return p;
    };
    const wall = (r: Row, w = 0, h = 0): Point => {
     const p = rim(r);
     const crest = Math.max(lip.h + clear + 0.82, ground.height(lip.x, lip.z) + 0.1);
     return [p[0] + s * w * r.nx, (beams || r === lip ? crest : p[1] + 0.48) + h, p[2] + s * w * r.nz];
    };
    face(at(a, 0), at(b, 0), rim(b), rim(a), new T.Color(0x5c5e5a));
    face(rim(a), rim(b), wall(b), wall(a), concrete);
    face(wall(a), wall(b), wall(b, 0.38), wall(a, 0.38), trim);
    face(wall(a, 0.38), wall(b, 0.38), wall(b, 0.38, -5), wall(a, 0.38, -5), concrete);
    face(wall(join), wall(join, 0.38), wall(join, 0.38, -0.5), rim(join), concrete);
    // Continue the shoulder paint to the crown of the draped road.
    const line = (r: Row, u: number): Point => {
     const p = rim(r);
     return [r.x + (p[0] - r.x) * u, r.h + (p[1] - r.h) * u + 0.025, r.z + (p[2] - r.z) * u];
    };
    face(line(a, 0.88), line(a, 0.91), line(b, 0.91), line(b, 0.88), trim);
   }
   // Transverse concrete beams across the open westbound trench,
   // as in the 2008 approach images. Leave daylight between them.
   if (beams) {
    for (const t of [0.12, 0.27]) {
     const beam = (s: number, d: number, h: number): Point => {
      const p = edge(lip, s, clear + h),
       q = edge(join, s);
      return [p[0] + (q[0] - p[0]) * d, p[1], p[2] + (q[2] - p[2]) * d];
     };
     face(beam(-1, t, 0), beam(1, t, 0), beam(1, t, 0.6), beam(-1, t, 0.6), concrete);
     face(beam(-1, t, 0), beam(1, t, 0), beam(1, t + 0.02, 0), beam(-1, t + 0.02, 0), concrete);
    }
   }
   return;
  }
  panel(-1, 1, 0, 0, 0x353635);
  for (const s of [-1, 1]) {
   if (fork === s) continue;
   panel(s, s, 0, 0.85, 0x89877b);
   panel(s, s, 0.85, clear, 0x474644);
   panel(s * 0.88, s * 0.91, 0.018, 0.018, 0xd8d5c7);
  }
  panel(-1, 1, clear, clear, 0x292a29);
  panel(-0.67, -0.64, clear - 0.04, clear - 0.04, 0xffce82);
  if (a.w > 3) panel(-0.014, 0.014, 0.012, 0.012, 0x9b998c);
 }
 function tube(path: Row[], entry: number, exit: number, branch?: Row[], split = 0) {
  for (const [r, id, s] of [
   [path[0], entry, 1],
   [path.at(-1)!, exit, -1]
  ] as const) {
   if (!id) continue;
   const p = monruzApproach(g.roads.find(w => w.id === id)!).points;
   const [x, z] = p.at(s > 0 ? -1 : 0)!,
    [u, v] = p.at(s > 0 ? -2 : 1)!;
   const l = Math.hypot(x - u, z - v);
   const join = {
    x,
    z,
    h: ground.height(x, z) + 0.115,
    nx: (s * (v - z)) / l,
    nz: (s * (x - u)) / l,
    w: r.w > 3 ? 3.5 : 2.1
   };
   strip(s > 0 ? join : r, s > 0 ? r : join, join);
   portal(r, s);
  }
  for (let i = 1; i < path.length; i++) {
   const a = path[i - 1],
    b = path[i];
   strip(a, b, undefined, branch && i === split + 1 ? 1 : 0);
   if (branch && i === split + 1) {
    // The ramp opens from the right wall. Its inner edge follows the
    // through lane to the divider nose, leaving no wall across the fork.
    const offset = (r: Row, w: number) => ({...r, x: r.x + (r.w + w) * r.nx, z: r.z + (r.w + w) * r.nz, w});
    const nose = offset(b, 2.8);
    const start = offset(a, 0);
    strip(start, nose, undefined, -1);
    branch.unshift(nose);
   }
  }
 }
 const east = rows(points(40070626), 3.1, -2.95);
 const west = rows(points(137361923), 0.48, 0.42);
 const slip = rows(points(37300254), -2.95, -2, 2.8).slice(1);
 const ramp = rows(points(33678839).slice(1), 1, 1.28, 2.8);
 function extend(path: Row[], id: number, h: number) {
  const split = path.length - 1;
  const p = points(id).slice();
  if (id === 488094413) p.splice(1, 0, [2491.9, -1448.1]);
  else p.splice(1, 1);
  const next = rows(p, path[split].h, h);
  path[split] = next[0];
  path.push(...next.slice(1));
  return split;
 }
 const e = extend(east, 488094413, -3.28),
  w = extend(west, 488093635, -0.1);
 // Ease below the two low shoulders of the surface grid. Neither
 // the underground vertical curves nor the clearance are surveyed.
 for (const r of east) r.h -= Math.max(0, Math.min(0.95, (r.x - 2158) * 0.06, (2332 - r.x) * 0.018));
 for (const r of west) r.h -= Math.max(0, Math.min(1.8, (r.z + 1024) * 0.031, (-830 - r.z) * 0.033));
 tube(east, 24641564, 36740484, slip, e);
 tube(west, 1311531851, 1343526351, ramp, w);
 tube(rows(points(137361924), -3.46, -2.45), 36740487, 37300251);
 tube(slip, 0, 37300255);
 tube(ramp, 0, 43145603);
 return tunnelMesh('A5 Falaises – Monruz', pos, rgb, idx);
}

export const passage: Passage = {
 floor: [3, monruzFloor],
 opening: [6, monruzOpening],
 approach: [3, monruzApproach],
 bank: [
  0,
  (cut, points) => {
   if (cut.open && cut.minX > 1900) monruzBank(points);
  }
 ],
 draw: [2, (ground, face, g) => monruz(g, ground, face), 650],
 details: {outerBank: monruzBank}
};
