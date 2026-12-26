import {Vector3, MathUtils} from 'three';
import {sampleHeight, type Geography} from '../data/geography';
import {croixEdges} from '../places/croixLevels';
import {seyonPots} from '../places/seyon-place';
import {prebarreauPathSkip} from '../roads/prebarreauPath';

// Local street fittings and the measured façade edges share a horizontal
// clearance test. The radius includes room for a swinging arm or a bag.
export const conversations = [
 [39, -65, 3],
 [45, -30, 3],
 [26, -132, 2],
 [-4, -35, 3],
 [32, 44, 3],
 [12, -146, 2],
 [-14, -5, 2],
 [-10, -23, 3],
 [-6, -43, 2],
 [-15, 3, 3],
 // Keep the conversations shoreward of the tree and bicycle rows.
 ...[18, 44, 74, 116, 157, 182].map((u, i) => [116 + 0.83945 * u - 4.4, 194 - 0.54346 * u - 6.8, 2 + (i % 2)])
];
export function obstacles(g: Geography, walls: Float32Array) {
 const cells = new Map<number, number[]>(),
  key = (x: number, z: number) => Math.floor(x / 8) + 4096 * Math.floor(z / 8);
 function edge(x: number, z: number, u: number, v: number, r: number) {
  for (let a = Math.floor((Math.min(x, u) - r) / 8); a <= Math.floor((Math.max(x, u) + r) / 8); a++)
   for (let b = Math.floor((Math.min(z, v) - r) / 8); b <= Math.floor((Math.max(z, v) + r) / 8); b++) {
    const k = a + b * 4096;
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k)!.push(x, z, u - x, v - z, r * r);
   }
 }
 // Seat half-depth plus a shoulder, bag and stride margin.
 let indexed = 0;
 // The awning legs and counters occupy the same rotated footprints as marche.ts.
 for (const [x, z, yaw] of [
  [-21.1, -6, 1.15],
  [-18.9, -10.98, 1.15],
  [-16.7, -16, 1.15],
  [-7.48, -4, -1.92],
  [-5.69, -9.3, -1.92],
  [-3.87, -14.6, -1.92],
  [-1.1, -24.9, -1.76],
  [-0.08, -30.7, -1.76],
  [0.93, -36.35, -1.76]
 ]) {
  const dx = 1.84 * Math.cos(yaw),
   dz = -1.84 * Math.sin(yaw);
  edge(x - dx, z - dz, x + dx, z + dz, 1.79);
 }
 for (const [x, z, u, v, r] of croixEdges) edge(x, z, u, v, r);
 for (const [x, z] of seyonPots) edge(x, z, x, z, 1.18);
 for (const [x, z] of [
  [38.6, -47],
  [45.2, -48],
  [34.3, -77],
  [40.3, -78]
 ])
  edge(x, z, x, z, 0.6);
 edge(43.3, -54.8, 43.7, -52.8, 0.91);
 edge(36.9, -58.9, 37.6, -57.1, 0.85);
 for (let i = 0; i < walls.length; i += 9) {
  // Each wall triangle normally has a horizontal base and a vertical edge.
  const h = Math.min(walls[i + 1], walls[i + 4], walls[i + 7]);
  if (h > sampleHeight(g, walls[i], walls[i + 2], true) + 2.2) continue;
  let a = i,
   b = i,
   l = 0;
  for (let j = i; j < i + 9; j += 3) {
   const k = j === i + 6 ? i : j + 3;
   const d = (walls[j] - walls[k]) ** 2 + (walls[j + 2] - walls[k + 2]) ** 2;
   if (d > l) {
    a = j;
    b = k;
    l = d;
   }
  }
  if (l > 0.001) {
   const x = walls[a],
    z = walls[a + 2];
   edge(x, z, walls[b], walls[b + 2], Math.abs(x) < 65 && Math.abs(z) < 220 ? 0.91 : 0.56);
  }
 }

 return (x: number, z: number) => {
  // Nearby courtyard props can arrive after walkers have started.
  while (g.furniture && indexed < g.furniture.length) {
   const [a, b, u, v, , radius] = g.furniture[indexed++];
   edge(a, b, u ?? a, v ?? b, radius ?? (u === undefined ? 0.68 : 0.98));
  }
  const list = cells.get(key(x, z));
  if (list)
   for (let j = 0; j < list.length; j += 5) {
    const dx = x - list[j],
     dz = z - list[j + 1],
     a = list[j + 2],
     b = list[j + 3];
    const t = MathUtils.clamp((dx * a + dz * b) / (a * a + b * b || 1), 0, 1);
    if ((dx - a * t) ** 2 + (dz - b * t) ** 2 < list[j + 4]) return true;
   }
  return false;
 };
}

type Node = {x: number; z: number; links: Node[]};
function path(nodes: Node[]) {
 const lengths = [0];
 let minX = Infinity,
  maxX = -Infinity,
  minZ = Infinity,
  maxZ = -Infinity;
 for (const [i, p] of nodes.entries()) {
  minX = Math.min(minX, p.x);
  maxX = Math.max(maxX, p.x);
  minZ = Math.min(minZ, p.z);
  maxZ = Math.max(maxZ, p.z);
  if (i) lengths.push(lengths[i - 1] + Math.hypot(p.x - nodes[i - 1].x, p.z - nodes[i - 1].z));
 }
 const length = lengths.at(-1)!;
 function sample(s: number, out: Vector3) {
  s = MathUtils.clamp(s, 0, length);
  let lo = 0,
   hi = nodes.length - 1;
  while (hi - lo > 1) {
   const mid = (hi + lo) >> 1;
   if (lengths[mid] < s) lo = mid;
   else hi = mid;
  }
  const a = nodes[lo],
   b = nodes[hi],
   f = (s - lengths[lo]) / (lengths[hi] - lengths[lo]);
  return out.set(a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f);
 }
 return {length, minX, maxX, minZ, maxZ, sample};
}

// Join only shared OSM nodes. Continue along the straightest unused edge
// at a junction, never jumping a gap to a visually adjacent path.
export function network(g: Geography) {
 const nodes = new Map<string, Node>(),
  paths: ReturnType<typeof path>[] = [];
 function node([x, z]: number[]) {
  const key = x + ',' + z;
  if (!nodes.has(key)) nodes.set(key, {x, z, links: []});
  return nodes.get(key)!;
 }
 for (const r of g.roads) {
  if (!['pedestrian', 'footway', 'path'].includes(r.kind) || r.tunnel || r.bridge || r.points.length < 2) continue;
  const line = r.points.map(node);
  if ((r as {name?: string}).name === 'Rue du Seyon' || prebarreauPathSkip(r.id)) continue;
  for (let j = 1; j < line.length; j++) {
   const a = line[j - 1],
    b = line[j];
   if (a === b || a.links.includes(b)) continue;
   a.links.push(b);
   b.links.push(a);
  }
 }
 function extend(line: Node[]) {
  let distance = 0;
  while (distance < 440) {
   const a = line.at(-1)!,
    b = line.at(-2);
   let best = -Infinity,
    next: Node | undefined;
   for (const n of a.links) {
    const score = b ? ((a.x - b.x) * (n.x - a.x) + (a.z - b.z) * (n.z - a.z)) / Math.hypot(n.x - a.x, n.z - a.z) : 0;
    if (score > best) {
     best = score;
     next = n;
    }
   }
   if (!next) break;
   a.links.splice(a.links.indexOf(next), 1);
   next.links.splice(next.links.indexOf(a), 1);
   distance += Math.hypot(a.x - next.x, a.z - next.z);
   line.push(next);
   if (next === line[0]) break;
  }
 }
 for (const n of [...nodes.values()].sort((a, b) => a.links.length - b.links.length)) {
  while (n.links.length) {
   const line = [n];
   extend(line);
   line.reverse();
   extend(line);
   const route = path(line);
   if (route.length >= 95) paths.push(route);
  }
 }
 return paths;
}

export function seyonPath(g: Geography) {
 const road = g.roads.find(w => (w as {name?: string}).name === 'Rue du Seyon')!;
 return path(road.points.map(([x, z]) => ({x, z, links: []})));
}
