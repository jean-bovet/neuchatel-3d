import {CurvePath, LineCurve3, MathUtils, Vector3} from 'three';

export interface HillFlight {
 id: number;
 points: number[][];
 start: number;
 end: number;
 width: number;
 count: number;
 rail: boolean;
}

export function flightPath(flight: HillFlight) {
 const line = new CurvePath<Vector3>();
 for (let i = 1; i < flight.points.length; i++) {
  const [x, z] = flight.points[i - 1],
   [u, v] = flight.points[i];
  line.add(new LineCurve3(new Vector3(x, 0, z), new Vector3(u, 0, v)));
 }
 return Array.from({length: flight.count + 1}, (_, i) =>
  line.getPoint(i / flight.count).setY(MathUtils.lerp(flight.start, flight.end, i / flight.count))
 );
}

// Mitre the edges to the local path. A shared section closes the turn between flights.
export function section(points: Vector3[], i: number, offset: number) {
 const axis = (a: number, b: number) => {
  const d = points[b].clone().sub(points[a]);
  return new Vector3(-d.z, 0, d.x).normalize();
 };
 const p = points[i];
 if (!i) return p.clone().addScaledVector(axis(0, 1), offset);
 if (i === points.length - 1) return p.clone().addScaledVector(axis(i - 1, i), offset);
 const left = axis(i - 1, i),
  bisect = left
   .clone()
   .add(axis(i, i + 1))
   .normalize();
 return p.clone().addScaledVector(bisect, offset / Math.max(0.65, left.dot(bisect)));
}

type Edges = [station: number, rampart: number, houses: number];
// Cross sections measured off the bundled survey shell and eaves. Leave
// space for the rendered stone details, especially at the upper pinch.
const upperEdges: Edges[] = [
 [0, -1.475, 1.475],
 [15, -1.475, 1.475],
 [20, -1.64, 1.23],
 [24, -1.96, 0.51],
 [26, -2.06, -0.18],
 [28, -2.09, -0.49],
 [30, -1.95, -0.5],
 [33, -1.81, -0.43],
 [37, -2.04, -0.49],
 [43, -2.09, -0.53],
 [44, -2.1, -0.54],
 [46, -2.12, -0.25],
 [53, -2.22, -0.19],
 [56, -2.22, 0.1],
 [59, -2.2, 0.53]
];
const lowerEdges: Edges[] = [
 [0, -2.2, 0.53],
 [2, -2.17, 0.43],
 [7, -2, 0.21],
 [10, -1.91, 0.22],
 [16, -1.76, 0.53],
 [22, -1.69, 0.53],
 [32, -1.4, 0.35],
 [33, -1.21, 0.52],
 [34, -1.18, 0.68],
 [37, -1.22, 1.16],
 [43, -1.12, 1.12]
];

export type StairSection = {rampart: Vector3; houses: Vector3};
export const treadLevel = (a: StairSection, b: StairSection) => Math.max(a.rampart.y, b.rampart.y) + 0.035;

export function fitChateauStairs(flights: HillFlight[]) {
 const upper = flights.find(f => f.id === 27358278),
  lower = flights.find(f => f.id === 498101388);
 const sections = new Map<number, StairSection[]>();
 if (!upper || !lower) return sections;
 const path = [...flightPath(upper).slice(0, -1), ...flightPath(lower)];
 for (const [flight, edge, start] of [
  [upper, upperEdges, 0],
  [lower, lowerEdges, upper.count]
 ] as const) {
  sections.set(
   flight.id,
   Array.from({length: flight.count + 1}, (_, i) => {
    const next = Math.max(
     1,
     edge.findIndex(([station]) => i <= station)
    );
    const [a, b] = [edge[next - 1], edge[next]];
    const t = (i - a[0]) / (b[0] - a[0]);
    return {
     rampart: section(path, start + i, MathUtils.lerp(a[1], b[1], t)),
     houses: section(path, start + i, MathUtils.lerp(a[2], b[2], t))
    };
   })
  );
 }
 return sections;
}

export function chateauStairSurface(flights: Map<number, StairSection[]>) {
 const cells = new Map<number, {outline: Vector3[]; level: number}[]>();
 for (const rows of flights.values()) {
  for (let i = 1; i < rows.length; i++) {
   const a = rows[i - 1],
    b = rows[i];
   const outline = [a.rampart, a.houses, b.houses, b.rampart];
   const level = treadLevel(a, b);
   const xs = outline.map(p => p.x);
   const low = Math.floor((Math.min(...xs) - 0.1) / 3);
   const high = Math.floor((Math.max(...xs) + 0.1) / 3);
   for (let k = low; k <= high; k++) {
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k)!.push({outline, level});
   }
  }
 }
 const contains = (ring: Vector3[], x: number, z: number, margin = 0) =>
  ring.every((a, i) => {
   const b = ring[(i + 1) % ring.length];
   return (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) <= 0.001 + margin * Math.hypot(b.x - a.x, b.z - a.z);
  });
 return {
  cut(x: number, z: number, height: number) {
   for (const {outline, level} of cells.get(Math.floor(x / 3)) ?? [])
    if (contains(outline, x, z, 0.08)) height = Math.min(height, level - 0.19);
   return height;
  },
  floor(x: number, z: number) {
   return cells.get(Math.floor(x / 3))?.find(({outline}) => contains(outline, x, z))?.level;
  }
 };
}
