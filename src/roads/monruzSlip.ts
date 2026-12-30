import type {Passage} from './passages';
import {Color} from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {a5Floor, a5Lining, a5Path, clearance} from './tunnelOuest.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors. Keep the common end of 61996778
// and the surface junction at the head of 37300252 in the network.
const west = [2470, -1453.7];
export function slipApproach(r: Geography['roads'][number]) {
 if (r.id === 61996778) return {...r, points: [west, r.points[1]]};
 if (r.id === 37300252) return {...r, points: r.points.slice(0, 2)};
 return r;
}

// The coarse grid sampled the two open trenches instead of the
// intervening crossing (434.3 m LN02). Restore the surface above the cut.
export function slipBank(p: Float32Array) {
 for (let i = 0; i < p.length; i += 3)
  if ((p[i] === 2490 && p[i + 2] === -1470) || (p[i] === 2510 && p[i + 2] === -1490)) p[i + 1] = 5.3;
}

const width = 3.25;
let path: ReturnType<typeof a5Path> = [];
let cuts = '';
export const slipOpening = () => cuts;
export function slipFloor(x: number, y: number, z: number) {
 if (x > 2467 && x < 2545 && z > -1518 && z < -1450) return a5Floor(path, x, y, z, width);
}

export function monruzSlip(g: Geography, ground: CameraGround, face: Face) {
 const points = (id: number) => g.roads.find(r => r.id === id)!.points;
 const [east, westPortal] = points(1394048675);
 const [head, join, bend] = points(37300252);
 const road = (p: number[]) => ground.height(p[0], p[1]) + 0.115;
 // Approximate buried grade between swissALTI3D approach samples.
 // Ease up to the coarse network at the last bend instead of taking
 // the full difference from the survey in the last nine metres.
 const joinHeight = road(join);
 path = a5Path([
  [...west, road(west)],
  [2485, -1465.9, -2.4],
  [...westPortal, -1.9],
  [...east, -1.3],
  [2520, -1494.74, -0.2],
  [...bend, -0.2 + 0.69 * (joinHeight + 0.2)],
  [...join, joinHeight]
 ]);
 // Use the network's perpendicular sections at the two seams.
 path[0] = a5Path([
  [...points(61996778)[1], 0],
  [...west, road(west)]
 ])[1];
 path[6] = a5Path([
  [...join, joinHeight],
  [...head, 0]
 ])[0];
 const [westJoin, westBend, exit, entry, rise, turn, eastJoin] = path;
 const lining = a5Lining('Monruz slip road');
 lining.line([exit, entry], width);
 const stone = new Color(0x898984),
  lip = new Color(0xbcbbb2),
  paint = new Color(0xd8d6c6),
  asphalt = new Color(0x606262);
 cuts = '';
 for (const approach of [
  [exit, westBend, westJoin],
  [entry, rise, turn, eastJoin]
 ]) {
  const mouth = approach[0];
  // Inferred flat concrete headwalls with unequal returns.
  const [x, y, z] = mouth();
  const crest = Math.max(ground.height(x, z) + 0.2, y + clearance + 0.6);
  const cap = (u: number, lift = 0) => mouth(u, crest - y + lift);
  face(mouth(-width, clearance), mouth(width, clearance), cap(width), cap(-width), stone);
  face(cap(-width), cap(width), cap(width, 0.26), cap(-width, 0.26), lip);
  const projection = mouth === exit ? -0.65 : 0.28;
  const ledge = (u: number, h: number): Point => {
   const [a, b, c] = mouth(u, clearance + h);
   const [p, , q] = mouth(1);
   return [a + projection * (q - z), b, c - projection * (p - x)];
  };
  face(ledge(-width, 0), ledge(width, 0), ledge(width, 0.32), ledge(-width, 0.32), lip);
  for (const h of [0, 0.32])
   face(ledge(-width, h), ledge(width, h), mouth(width, clearance + h), mouth(-width, clearance + h), stone);
  for (let i = 1; i < approach.length; i++) {
   const start = approach[i - 1],
    end = approach[i];
   const w = i === approach.length - 1 ? 2.1 : width;
   const rim = (u: number, lift = 0): Point => {
    const p = end(u, lift);
    if (w === 2.1) {
     const edge = end(Math.sign(u) * w);
     p[1] += ((road([edge[0], edge[2]]) - end()[1]) * Math.abs(u)) / w;
    }
    return p;
   };
   // Clip the same four edges as the open asphalt, leaving the lid intact.
   const corners = [start(-width), end(-w), end(w), start(width)];
   cuts +=
    'if(' +
    corners
     .map(([x, , z], k) => {
      const [u, , v] = corners[(k + 1) % 4],
       sign = mouth === exit ? -1 : 1;
      const normal = [sign * (z - v), sign * (u - x)].map(n => n.toFixed(6));
      return `dot(metres-vec2(${x.toFixed(5)},${z.toFixed(5)}),vec2(${normal}))>=0.`;
     })
     .join('&&') +
    ')discard;';
   for (const s of [-1, 1]) {
    const p = start(s * width),
     q = rim(s * w);
    const top = (r: Point, h = 0): Point => [r[0], Math.max(r[1], ground.height(r[0], r[2])) + 0.4 + h, r[2]];
    face(start(), p, q, rim(0), asphalt);
    face(p, q, top(q), top(p), stone);
    face(top(p), top(q), top(q, 0.18), top(p, 0.18), lip);
    const stripe = w === width ? 2.25 : 1.8;
    face(
     start(s * 2.18, 0.02),
     start(s * 2.32, 0.02),
     rim(s * (stripe + 0.07), 0.02),
     rim(s * (stripe - 0.07), 0.02),
     paint
    );
   }
  }
 }
 return lining.mesh();
}

export const passage: Passage = {
 floor: [5, slipFloor],
 opening: [8, slipOpening],
 approach: [4, slipApproach],
 draw: [4, (ground, face, g) => monruzSlip(g, ground, face), 300],
 details: {slip: slipBank}
};
