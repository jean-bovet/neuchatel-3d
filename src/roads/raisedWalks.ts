import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import type {pathStyle} from './paths';
import type {roadOffsets} from './rail';

type Road = Geography['roads'][number];

// Level a footway or stair keeps between points i - 1 and i, where the outer grid is
// too coarse for the wall it runs on. Like the lanes, it never sinks below it.
export function walkRim({rim}: Road, i: number, t: number) {
 return rim?.[i] === undefined ? -Infinity : rim[i - 1] + t * (rim[i] - rim[i - 1]);
}

// Start, direction, first level, rise and half width of each such leg, listed in
// every square of the plan it can cover. A crowd asks thousands of times a frame.
const legs = new Map<number, number[][]>();
const square = 16;
const cell = (i: number, j: number) => i * 65536 + j;
const row = (v: number) => Math.floor(v / square);
export function addWalk(leg: number[]) {
 const [x, z, dx, dz, , , width] = leg;
 for (let i = row(Math.min(x, x + dx) - width); i <= row(Math.max(x, x + dx) + width); i++)
  for (let j = row(Math.min(z, z + dz) - width); j <= row(Math.max(z, z + dz) + width); j++) {
   const here = legs.get(cell(i, j));
   if (here) here.push(leg);
   else legs.set(cell(i, j), [leg]);
  }
}

// Walkers and the camera stand on the footway, not on the bank under it.
export function walkFloor(x: number, z: number, ground: number) {
 const near = legs.get(cell(row(x), row(z)));
 if (!near) return ground;
 let floor = ground;
 for (const [a, b, dx, dz, y, rise, width] of near) {
  const t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz);
  if (t >= 0 && t <= 1 && Math.hypot(x - a - t * dx, z - b - t * dz) <= width) floor = Math.max(floor, y + t * rise);
 }
 return floor;
}

// At Rue des Acacias two footways turn on to a stair on a shared landing: way, leg
// and side with no wall between them. 1152401416 has one across its outer end. Both
// flights of the switchback steps reach the landing between them (1152410855).
const landing: Record<number, number[]> = {
 1152401415: [3, -1],
 1152401416: [1, -1],
 1152410849: [3, 1],
 1152410855: [1, 1]
};

// At the switchback steps beside that street: the ends that stand on the wall, of the
// footway above the upper flight and of the landing between the two flights.
// Then the footway that starts beside the pavement south of the Mulets bridge.
const closed: Record<number, number[]> = {1152410853: [0], 1152410855: [0, 1], 1482507490: [0]};

// The two paths beside the bridge from Rue des Fahys (32479120) open on to the street
// pavement: way, leg from which the coping on that side lies under the paving, side.
// The second runs beside Avenue des Portes-Rouges from there.
const flush: Record<number, number[]> = {1314736903: [25, -1], 1482453365: [46.01, 1]};

// Edges of three lanes that stand 5 to 45 cm over the surface beside them, where no
// coping belongs: x, z and height of the asphalt, with the drop on the right. Chemin-Vieux
// from Rue Martenet to 40 cm inside the end of its wall, then the two sides of the point
// between the service lanes at Vauseyon. Check them against network.ts when a lane moves.
const edges: Record<number, number[][]> = {
 44680234: [
  [-1586.17, 718.7, 21.211],
  [-1589.81, 722.38, 21.708]
 ],
 43492372: [
  [-1769.53, 162.99, 103.089],
  [-1768.22, 164.39, 102.904],
  [-1766.43, 166.3, 102.529]
 ],
 86914149: [
  [-1766.54, 161.76, 102.936],
  [-1768.29, 162.48, 103.023],
  [-1769.53, 162.99, 103.089]
 ]
};

// The faces below both edges of those footways, as for a lane on a bank.
// The bedding of a stair is 2 m wide (terrain.ts).
export function walkBanks(
 g: Geography,
 ground: Pick<CameraGround, 'height'>,
 banks: number[][],
 style: typeof pathStyle,
 offset: typeof roadOffsets
) {
 legs.clear();
 // There the street's own coping would lie along the middle of both paths. Past
 // x 1740 the pavement and the second path part.
 const doubled = ([x, z]: number[]) => Math.abs(x - 1664.7) < 75.2 && Math.abs(z + 1314) < 33.4;
 for (let i = banks.length; (i -= 2) >= 0; ) if (doubled(banks[i]) && doubled(banks[i + 1])) banks.splice(i, 2);
 for (const road of g.roads) {
  // Close them with a face that stays 2 cm under the asphalt.
  edges[road.id!]?.forEach(([x, z], i, run) => {
   if (!i) return;
   const [a, b] = run[i - 1],
    l = Math.hypot(x - a, z - b),
    n = (z - b) / l,
    m = (a - x) / l;
   for (const [u, v, h] of [run[i - 1], run[i]])
    banks.push([u - n * 0.03, v - m * 0.03, h - 0.1, u === x ? l : 0, n, m, h - ground.height(u, v)]);
  });
  const width = road.rim && (road.kind === 'steps' ? 1 : style(road)?.width);
  if (!width) continue;
  const {points} = road,
   offsets = offset(points, width),
   [turn, bare] = landing[road.id!] ?? [],
   [from, side] = flush[road.id!] ?? [];
  for (const e of closed[road.id!] ?? []) {
   const [x, z] = points[e],
    dx = points[1 - e][0] - x,
    dz = points[1 - e][1] - z,
    l = Math.hypot(dx, dz),
    h = road.rim![e] + 0.1;
   // Both corners overlap the walls along the sides, which stand 4 cm outside the paving.
   // By the Mulets bridge they end flush with those walls, where an overlap showed as a slit.
   const past = road.id === 1482507490 ? 0.04 : 0.08;
   for (const s of [-width - past, width + past]) {
    const a = x - (dz / l) * s,
     b = z + (dx / l) * s;
    banks.push([a, b, h, s + width + past, -dx / l, -dz / l, h - ground.height(a, b)]);
   }
  }
  let start = 0;
  for (let i = 1; i < road.rim!.length; i++) {
   const [x, z] = points[i - 1],
    dx = points[i][0] - x,
    dz = points[i][1] - z,
    length = Math.hypot(dx, dz),
    // Leave the edge open where the stairs above Belleroche join these two.
    open = i === 1 && (road.id === 386334772 || road.id === 386334773) ? 1.1 / length : 0,
    n = Math.ceil(length / 4);
   addWalk([x, z, dx, dz, road.rim![i - 1], road.rim![i] - road.rim![i - 1], width]);
   // This leg runs under the street by the Mulets bridge, whose own face closes it.
   if (road.id === 1482507489 && i === 2) continue;
   for (const s of [-1, 1]) {
    if (i === turn && s === bare) {
     if (road.id === 1152401416) {
      const h = road.rim![0] + 0.1,
       end = (b: number, d: number) => [x + 0.05, b, h, d, -1, 0, h - ground.height(x, b)];
      banks.push(end(z - 0.4, 0), end(z + width + 0.04, width + 0.44)); // Both corners overlap.
     }
     continue;
    }
    let last: number[] | undefined;
    for (let j = 0; j <= n; j++) {
     // By the Mulets bridge the side walls start at the face of the end wall, 4 cm out.
     const t = road.id === 1482507490 && i === 1 && !j ? -0.04 / length : open + ((1 - open) * j) / n,
      [u, v] = offsets[i - 1].map((a, k) => s * (a + t * (offsets[i][k] - a))),
      a = x + t * dx + u,
      b = z + t * dz + v,
      bed = ground.height(a, b),
      h = Math.max(bed, walkRim(road, i, t)) + 0.1,
      wide = Math.hypot(u, v);
     const edge = [a, b, h, start + t * length, u / wide, v / wide, h - bed];
     // The upper switchback flight starts level with the footway: its coping sinks there.
     if (road.id === 1152410853 && s === 1 && i === 1 && !j) edge[2] -= 0.12;
     // Four centimetres under the path. A drop under 0.5 m keeps a shared corner low.
     if (s === side && i + j / n >= from) {
      edge[2] -= 0.12;
      edge[6] = 0.49;
      // On these legs it widens to a slab: over the hole behind the rounded pavement, and
      // over the wedge, up to 0.2 m wide, where the avenue's pavement and the second path part.
      if (i === 27 || i === 46) {
       edge[6] = Math.min(0.49, h - bed);
       for (const k of [4, 5]) {
        edge[k - 4] += (i === 27 ? 0.12 : 0.2) * edge[k];
        edge[k] *= i === 27 ? 9 : 2;
       }
      }
     }
     if (last && Math.max(last[6], edge[6]) > 0.3) banks.push(last, edge);
     last = edge;
    }
   }
   start += length;
  }
 }
}
