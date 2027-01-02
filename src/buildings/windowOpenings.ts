import * as T from 'three';
import type {FacadeChart} from './landmarkGeometry';

export interface WindowOpening {
 face: FacadeChart;
 // Convex outline in metres along the chart and above the city datum.
 ring: T.Vector2[];
}

function split(polygon: T.Vector3[], distance: (p: T.Vector3) => number) {
 const inside: T.Vector3[] = [],
  outside: T.Vector3[] = [];
 for (let i = 0; i < polygon.length; i++) {
  const a = polygon[i],
   b = polygon[(i + 1) % polygon.length];
  const da = distance(a),
   db = distance(b);
  (da >= 0 ? inside : outside).push(a);
  if (da >= 0 !== db >= 0) {
   const cut = a.clone().lerp(b, da / (da - db));
   inside.push(cut);
   outside.push(cut);
  }
 }
 return {inside, outside};
}

/** Subtract openings from the render mesh only. Keep the measured source for terrain and surveys. */
export function cutWindowOpenings(geometry: T.BufferGeometry, openings: WindowOpening[]) {
 const cuts = openings.map(({face, ring}) => {
  const along = new T.Vector3().fromArray(face.tangent);
  const origin = new T.Vector3().fromArray(face.p0);
  const plane = new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3().fromArray(face.normal), origin);
  const bounds = new T.Box2().setFromPoints(ring);
  const edges = ring.map((a, i) => {
   const b = ring[(i + 1) % ring.length];
   return (p: T.Vector3) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.dot(along) - origin.dot(along) - a.x);
  });
  return {plane, bounds, edges, along, origin};
 });
 const vertices = geometry.getAttribute('position');
 const index = geometry.index!;
 const positions: number[] = [];
 const triangle = new T.Triangle();
 const bounds = new T.Box2();
 for (let i = 0; i < index.count; i += 3) {
  const original = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(vertices, index.getX(i + k)));
  let pieces = [original];
  for (const {plane, bounds: hole, along, origin, edges} of cuts) {
   if (original.some(p => Math.abs(plane.distanceToPoint(p)) > 0.068)) continue;
   bounds.setFromPoints(original.map(p => new T.Vector2(p.dot(along) - origin.dot(along), p.y)));
   if (!bounds.intersectsBox(hole)) continue;
   const remainders: T.Vector3[][] = [];
   for (const polygon of pieces) {
    let interior = polygon;
    const outside: T.Vector3[][] = [];
    for (const edge of edges) {
     const parts = split(interior, edge);
     if (parts.outside.length >= 3) outside.push(parts.outside);
     interior = parts.inside;
     if (interior.length < 3) break;
    }
    remainders.push(...(interior.length >= 3 ? outside : [polygon]));
   }
   pieces = remainders;
  }
  for (const polygon of pieces) {
   for (let j = 2; j < polygon.length; j++) {
    triangle.set(polygon[0], polygon[j - 1], polygon[j]);
    if (triangle.getArea() < 0.000001) continue;
    for (const p of [triangle.a, triangle.b, triangle.c]) positions.push(p.x, p.y, p.z);
   }
  }
 }
 geometry.setIndex(null);
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.deleteAttribute('normal');
 geometry.computeVertexNormals();
}
