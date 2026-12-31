import {BufferAttribute, BufferGeometry, Color} from 'three';
import type {Kit, P, Place} from './shared/kit';

// The Pierre-à-Bot erratic boulder, a granite slab the Rhône glacier left in
// the forest. swissALTI3D (0.5 m, 2021) holds it as a bump in the ground.
// From its centre, clockwise from east, fourteen directions each give the
// distance to its edge and three heights on the way there, in decimetres
// (heights above 699 m, 270 m above the lake). The undercut of its west end
// is interpreted from the author's photograph.
// See docs/places/bloc-erratique.md.
export const centre = [-1366.2, -1468.4],
 summit = 145;
// biome-ignore format: one direction per group of four.
export const survey = [
 53, 134, 118, 109, 48, 125, 104, 99, 50, 117, 92, 88, 47, 118, 98, 94, 43, 125, 111, 109, 55, 129, 107, 87,
 64, 142, 138, 125, 60, 150, 134, 120, 49, 145, 127, 118, 44, 143, 127, 123, 46, 140, 123, 120,
 48, 143, 127, 120, 52, 147, 123, 114, 64, 146, 125, 116
];
// How far the foot stands back under the edge, in metres, by direction.
const undercut = [0, 0, 0, 0, 0, 1.5, 3, 2.6, 1.2, 0, 0, 0, 0, 0];

function draw(k: Kit) {
 const [x, z] = centre,
  n = undercut.length,
  top: P = [x, 270 + summit / 10, z];
 // From the summit outwards: three points on the top, then the foot.
 const rays = undercut.map((back, i) => {
  const [reach, ...heights] = survey.slice(i * 4, i * 4 + 4),
   edge = reach / 10;
  const at = (r: number, y?: number): P => {
   const u = x + Math.cos((2 * Math.PI * i) / n) * r,
    v = z + Math.sin((2 * Math.PI * i) / n) * r;
   return [u, y ?? k.height(u, v) - 0.6, v];
  };
  return [...[0.45 * edge, 0.8 * edge, edge - 0.6].map((r, j) => at(r, 270 + heights[j] / 10)), at(edge - back)];
 });
 // Flat facets read as broken rock: moss on the top, bare granite below.
 const points: number[] = [],
  tints: number[] = [],
  moss = new Color(0x77805a),
  rock = new Color(0xa0978a);
 const facet = (tint: Color, ...corners: P[]) => {
  for (const corner of corners) {
   points.push(...corner);
   tints.push(tint.r, tint.g, tint.b);
  }
 };
 rays.forEach((a, i) => {
  const b = rays[(i + 1) % n];
  facet(moss, top, b[0], a[0]);
  for (let j = 0; j < 3; j++) facet(j < 2 ? moss : rock, a[j], b[j], b[j + 1], a[j], b[j + 1], a[j + 1]);
 });
 const shape = new BufferGeometry();
 shape.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
 shape.setAttribute('color', new BufferAttribute(new Float32Array(tints), 3));
 shape.computeVertexNormals();
 k.add(shape, [0, 0, 0], 0xa0978a);
}

export const place: Place = {draw};
