import * as THREE from 'three';
import {local, type Sample, wings} from './timing.ts';
import {venues} from './venues.ts';

type Point = [number, number, number];

export function port(height: Sample, formed: Sample, roof: boolean) {
 const positions: number[] = [],
  colors: number[] = [],
  times: number[] = [],
  facades: number[] = [];
 for (const {index, u, v, w, d, eaves, rise} of wings) {
  const center = local(u + w / 2, v + d / 2);
  const land = formed(...center);
  if (land > 1946) continue;
  const base = height(...center);
  // Clear the two landing sheds before shore retreat and a third before replacement.
  const end = index === 22 || index === 23 ? 1960 : index === 21 ? 1997 : 2023;
  // No earlier survey for these wings. Ease them in towards the observation.
  const span = [base, end, Math.max(land, 1920 + (index % 7) * 3), 0];
  const shade = Math.abs(index);
  const color = new THREE.Color(
   roof ? [0xad5741, 0xb96745, 0x9d4536, 0x725d58][shade % 4] : [0xead1a0, 0xe2b77f, 0xf3deb5][shade % 3]
  );
  function vertex(x: number, z: number, y = eaves): Point {
   const [east, south] = local(u + x, v + z);
   return [east, base + y, south];
  }
  function face(...points: Point[]) {
   for (let i = 2; i < points.length; i++) {
    for (const p of [points[0], points[i - 1], points[i]]) {
     positions.push(...p);
     times.push(...span);
     if (!roof) facades.push(1);
     colors.push(color.r, color.g, color.b);
    }
   }
  }
  const a = vertex(0, 0),
   b = vertex(w, 0),
   c = vertex(w, d),
   d0 = vertex(0, d);
  if (!roof) {
   const corners = [a, b, c, d0];
   for (let i = 0; i < 4; i++) {
    const p = corners[i],
     q = corners[(i + 1) % 4];
    face(p, q, [q[0], base - 1, q[2]], [p[0], base - 1, p[2]]);
   }
  } else {
   const dx = w >= d ? (w - d * 0.7) / 2 : 0,
    dz = d > w ? (d - w * 0.7) / 2 : 0;
   const left = vertex(w / 2 - dx, d / 2 - dz, eaves + rise),
    right = vertex(w / 2 + dx, d / 2 + dz, eaves + rise);
   if (w >= d) {
    face(a, left, right, b);
    face(b, right, c);
    face(c, right, left, d0);
    face(d0, left, a);
   } else {
    face(a, left, b);
    face(b, left, right, c);
    face(c, right, d0);
    face(d0, right, left, a);
   }
  }
 }
 venues(height, formed, roof, positions, colors, times, facades);
 const g = new THREE.BufferGeometry();
 g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 g.setAttribute('timeline', new THREE.Float32BufferAttribute(times, 4));
 if (!roof) g.setAttribute('facadeKind', new THREE.Uint8BufferAttribute(facades, 1));
 return g;
}
