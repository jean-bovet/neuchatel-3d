import type {Finish} from '../history/blocks/finishes.ts';

type Point = [number, number, number];
// The finish names the material for the historical city. Today's model ignores it.
type Panel = (colour: number, finish: Finish, ...corners: Point[]) => void;

// Convert's pavilion. Wrap the surveyed shell, retaining its walls and shade
// under the glass. Local x is along the short frontage, z towards the lake.
export function puryPavilion(panel: Panel, today = false) {
 const frame = 0x253532,
  brass = 0xb69c70;
 const point = (x: number, y: number, z: number): Point => [
  55.4 + 0.986 * x + 0.167 * z,
  y,
  25.7 + 0.986 * z - 0.167 * x
 ];
 // Straight bays joined by quarter circles. Corresponding corners carry the
 // fan of glazing bars all the way out to the edge of the marquise.
 function ring(w: number, d: number, r: number, y: number) {
  const rim: Point[] = [];
  for (let i = 0; i < 4; i++) {
   const x = (i === 0 || i === 3 ? 1 : -1) * (w - r),
    z = (i < 2 ? 1 : -1) * (d - r);
   for (let j = 0; j <= 4; j++) {
    const a = ((4 * i + j) * Math.PI) / 8;
    rim.push(point(x + r * Math.cos(a), y, z + r * Math.sin(a)));
   }
  }
  return rim;
 }
 const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t
 ];
 const at = (a: Point, y: number): Point => [a[0], y, a[2]];
 function band(bottom: Point[], top: Point[], colour: number, finish: Finish = 'iron') {
  bottom.forEach((a, i) => {
   const j = (i + 1) % bottom.length;
   panel(colour, finish, a, top[i], top[j], bottom[j]);
  });
 }
 const body = ring(3.85, 6.14, 2.2, 8.64),
  edge = ring(5.91, 8.29, 3.96, 8.55);
 band(edge, body, 0x70898c, 'glass');
 band(
  edge.map(p => at(p, 8.45)),
  edge,
  frame
 );
 const foot = ring(3.78, 6.06, 2.15, 5.12);
 band(
  foot,
  foot.map(p => at(p, 8.56)),
  frame
 );
 foot.forEach((a, i) => {
  const j = (i + 1) % foot.length,
   b = foot[j],
   n = i === 9 || i === 19 ? 7 : i % 5 === 4 ? 3 : 1;
  const bay = (u: number, y: number, offset = 0.03): Point => {
   const p = mix(a, b, u / n);
   const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
   return [p[0] + (offset * (b[2] - a[2])) / length, y, p[2] - (offset * (b[0] - a[0])) / length];
  };
  for (let k = 0; k < n; k++) {
   const pane = (lo: number, hi: number, colour: number, inset = 0.07, offset = 0.03, finish: Finish = 'iron') => {
    const l = k + inset,
     r = k + 1 - inset;
    panel(colour, finish, bay(l, lo, offset), bay(l, hi, offset), bay(r, hi, offset), bay(r, lo, offset));
   };
   pane(5.61, 5.82, 0xa69982, 0);
   pane(5.9, 6.32, 0x40534c, 0.07, 0.03, 'glass');
   pane(6.41, 7.83, (i + k) % 3 ? 0x597679 : 0x7c9390, 0.07, 0.03, 'glass');
   pane(7.9, 8.24, 0xbab69a);
   pane(8.32, 8.37, brass, 0);
   if (today && (i === 3 || (i === 4 && k === 0))) {
    pane(7.75, 8.19, brass, -0.02, 0.08, 'plain');
    pane(7.78, 8.16, 0x239aba, 0.01, 0.09, 'plain');
    for (let l = 0; l < 6; l++) {
     const x = k + 0.14 + l * 0.125;
     panel(0xfaf3dc, 'plain', bay(x, 7.9, 0.1), bay(x, 8.05, 0.1), bay(x + 0.08, 8.05, 0.1), bay(x + 0.08, 7.9, 0.1));
    }
    for (let l = 0; l < 3; l++)
     for (let m = 0; m < 4; m++) {
      const x = k + 0.07 + m * 0.22,
       y = 6.37 + l * 0.21;
      panel(
       [0xc98556, 0xdacda4, 0x92a4a6, 0xb57350][(m + l) % 4],
       'plain',
       bay(x, y, 0.08),
       bay(x, y + 0.18, 0.08),
       bay(x + 0.2, y + 0.18, 0.08),
       bay(x + 0.2, y, 0.08)
      );
     }
   }
   const outer = mix(edge[i], edge[j], k / n);
   for (const u of [k, k + 0.5]) {
    const rib = (rim: Point[], t: number, y: number) => at(mix(rim[i], rim[j], t / n), y);
    panel(
     frame,
     'iron',
     rib(edge, u, 8.565),
     rib(body, u, 8.655),
     rib(body, u + 0.035, 8.655),
     rib(edge, u + 0.035, 8.565)
    );
   }
   if (k % 2 === 0) {
    // Swept iron brackets below the overhang.
    const p = bay(k, 7.73),
     q = mix(p, outer, 0.54);
    for (const [u, v] of [
     [p, at(q, 7.98)],
     [at(q, 7.98), at(outer, 8.48)]
    ]) {
     panel(frame, 'iron', u, at(u, u[1] + 0.09), at(v, v[1] + 0.09), v);
    }
   }
  }
 });
 // Truncated copper dome and open crest, after INSA fig. 204.
 let last = body;
 for (let i = 1; i <= 12; i++) {
  const t = (i * Math.PI) / 24;
  const w = 2.15 + 1.88 * Math.cos(t);
  const next = ring(w, w + 2.29, w - 1.49, 8.64 + 2.26 * Math.sin(t));
  band(last, next, i % 2 ? 0x513f39 : 0x58473f, 'copper');
  last = next;
 }
 const lid = ring(2.15, 4.44, 0.66, 10.98);
 band(last, lid, frame);
 const centre = point(0, 10.98, 0);
 lid.forEach((a, i) => {
  const b = lid[(i + 1) % lid.length];
  panel(0x574741, 'copper', a, centre, b);
  const count = i === 9 || i === 19 ? 10 : i % 5 === 4 ? 4 : 1;
  for (let j = 0; j < count; j++) {
   const p = mix(a, b, j / count),
    q = mix(a, b, (j + 0.09) / count);
   panel(frame, 'iron', p, at(p, 11.34), at(q, 11.34), q);
   const r = mix(a, b, (j + 0.5) / count);
   panel(frame, 'iron', p, at(p, 11.05), at(r, 11.31), at(r, 11.24));
  }
 });
 band(
  lid.map(p => at(p, 11.27)),
  lid.map(p => at(p, 11.34)),
  frame
 );
}
