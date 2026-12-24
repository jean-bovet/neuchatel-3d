import {cityData} from '../data/cityData';
import {packNormals} from '../rendering/vertexStorage';
import * as THREE from 'three';
import {sampleHeight, type Geography} from '../data/geography';

interface DistantGrid {
 minX: number;
 minZ: number;
 width: number;
 depth: number;
 columns: number;
 rows: number;
 heightsUrl: string;
 waterMaskUrl: string;
}
type Point = [number, number, number];

// The colour and the altitude of a vertex follow from its position, so the
// shader in distantTerrain.ts works them out.
// A flat local frame covers the lake; the distant mountain horizon transitions
// to Earth curvature. This deliberately leaves planar lake reflections local.
function curvature(x: number, z: number) {
 const r = Math.hypot(x, z);
 return ((r * r) / (2 * 6371000)) * THREE.MathUtils.smoothstep(r, 45000, 75000);
}

function clip(polygon: Point[], axis: 0 | 2, boundary: number, keepLess: boolean): Point[] {
 const result: Point[] = [];
 for (let i = 0; i < polygon.length; i++) {
  const a = polygon[i],
   b = polygon[(i + 1) % polygon.length];
  const aIn = keepLess ? a[axis] <= boundary : a[axis] >= boundary,
   bIn = keepLess ? b[axis] <= boundary : b[axis] >= boundary;
  if (aIn) result.push(a);
  if (aIn !== bIn) {
   const t = (boundary - a[axis]) / (b[axis] - a[axis]);
   result.push([
    THREE.MathUtils.lerp(a[0], b[0], t),
    THREE.MathUtils.lerp(a[1], b[1], t),
    THREE.MathUtils.lerp(a[2], b[2], t)
   ]);
  }
 }
 return result;
}

export async function buildRegionalMesh(near: Geography) {
 const manifest: {terrain: DistantGrid} = await fetch('/data/distant-terrain.json').then(r => {
  if (!r.ok) throw Error('Distant terrain manifest missing');
  return r.json();
 });
 const t = manifest.terrain,
  [buffer, maskBuffer] = await Promise.all([
   cityData(t.heightsUrl).then(r => r.arrayBuffer()),
   cityData(t.waterMaskUrl).then(r => {
    if (!r.ok) throw Error('Regional lake mask missing');
    return r.arrayBuffer();
   })
  ]);
 const heights = new Float32Array(buffer),
  waterMask = new Uint8Array(maskBuffer);
 if (heights.length !== t.columns * t.rows) throw Error('Distant terrain sample count mismatch');
 if (waterMask.length !== heights.length) throw Error('Distant lake mask sample count mismatch');
 // Reserve the regular grid once. Only the narrow seam adds vertices.
 let capacity = heights.length + 4096,
  vertices = 0,
  indexCount = 0;
 let positions = new Float64Array(capacity * 3);
 let indices = new Uint32Array(capacity * 6);
 const n = near.terrain,
  x0 = n.minX,
  x1 = x0 + n.width,
  z0 = n.minZ,
  z1 = z0 + n.depth;
 const lake = near.water.reduce((a, b) => (a.length > b.length ? a : b), [] as number[][]);
 const shorelineRows = new Map<number, [number[], number[]][]>();
 for (let i = 0, j = lake.length - 1; i < lake.length; j = i++) {
  const a = lake[i],
   b = lake[j];
  for (
   let row = Math.floor((Math.min(a[1], b[1]) - 8) / 200);
   row <= Math.floor((Math.max(a[1], b[1]) + 8) / 200);
   row++
  ) {
   if (!shorelineRows.has(row)) shorelineRows.set(row, []);
   shorelineRows.get(row)!.push([a, b]);
  }
 }
 const inLake = (x: number, z: number) => {
  let inside = false;
  for (const [a, b] of shorelineRows.get(Math.floor(z / 200)) || []) {
   if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
   const dx = b[0] - a[0],
    dz = b[1] - a[1],
    length = dx * dx + dz * dz;
   const u = length ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / length)) : 0;
   if ((x - a[0] - u * dx) ** 2 + (z - a[1] - u * dz) ** 2 < 64) return true;
  }
  return inside;
 };
 function vertex(p: Point, water?: boolean) {
  const edgeDistance = Math.max(x0 - p[0], p[0] - x1, z0 - p[2], p[2] - z1, 0);
  const blend = THREE.MathUtils.smoothstep(edgeDistance, 0, 400);
  // Match the central terrain at the rectangle, then return to regional samples.
  const underLake = water ?? inLake(p[0], p[2]);
  const height = underLake ? Math.min(p[1], -0.7) : p[1];
  const h =
   (blend === 1 ? height : THREE.MathUtils.lerp(sampleHeight(near, p[0], p[2], true), height, blend)) -
   curvature(p[0], p[2]);
  if (vertices === capacity) {
   capacity += 4096;
   const larger = new Float64Array(capacity * 3);
   larger.set(positions);
   positions = larger;
  }
  const index = vertices++,
   at = index * 3;
  positions[at] = p[0];
  positions[at + 1] = h;
  positions[at + 2] = p[2];
  return index;
 }
 for (let row = 0; row < t.rows; row++)
  for (let col = 0; col < t.columns; col++) {
   const x = t.minX + (col * t.width) / (t.columns - 1),
    z = t.minZ + (row * t.depth) / (t.rows - 1);
   vertex([x, heights[row * t.columns + col] - 429, z], waterMask[row * t.columns + col] === 1);
  }
 function source(index: number): Point {
  return [positions[index * 3], heights[index] - 429, positions[index * 3 + 2]];
 }
 function boundaryPolygon(polygon: Point[]) {
  const out: Point[] = [];
  for (let i = 0; i < polygon.length; i++) {
   const a = polygon[i],
    b = polygon[(i + 1) % polygon.length];
   out.push(a);
   // Split shared hole edges at the actual 20m central grid vertices. Height
   // interpolation then agrees even between the regional clipping intersections.
   const onX = Math.abs(a[0] - b[0]) < 0.001 && (Math.abs(a[0] - x0) < 0.001 || Math.abs(a[0] - x1) < 0.001);
   const onZ = Math.abs(a[2] - b[2]) < 0.001 && (Math.abs(a[2] - z0) < 0.001 || Math.abs(a[2] - z1) < 0.001);
   if (!onX && !onZ) continue;
   const axis = onX ? 2 : 0,
    start = axis === 2 ? z0 : x0,
    lo = Math.min(a[axis], b[axis]),
    hi = Math.max(a[axis], b[axis]);
   const cuts: number[] = [];
   for (let v = start + Math.ceil((lo - start) / 20) * 20; v < hi - 0.001; v += 20) if (v > lo + 0.001) cuts.push(v);
   if (b[axis] < a[axis]) cuts.reverse();
   for (const v of cuts) {
    const alpha = (v - a[axis]) / (b[axis] - a[axis]);
    out.push([
     THREE.MathUtils.lerp(a[0], b[0], alpha),
     THREE.MathUtils.lerp(a[1], b[1], alpha),
     THREE.MathUtils.lerp(a[2], b[2], alpha)
    ]);
   }
  }
  return out;
 }
 function emit(a: number, b: number, c: number) {
  if (indexCount + 3 > indices.length) {
   const larger = new Uint32Array(indices.length + 24576);
   larger.set(indices);
   indices = larger;
  }
  indices[indexCount++] = a;
  indices[indexCount++] = b;
  indices[indexCount++] = c;
 }
 function triangle(a: number, b: number, c: number) {
  // Nearly all triangles are completely outside the inner rectangle.
  // Keep the original double precision only until the clipping pass ends.
  const i = a * 3,
   j = b * 3,
   k = c * 3;
  if (
   Math.max(positions[i], positions[j], positions[k]) < x0 ||
   Math.min(positions[i], positions[j], positions[k]) > x1 ||
   Math.max(positions[i + 2], positions[j + 2], positions[k + 2]) < z0 ||
   Math.min(positions[i + 2], positions[j + 2], positions[k + 2]) > z1
  ) {
   emit(a, b, c);
   return;
  }
  const p = [source(a), source(b), source(c)];
  if (p.every(v => v[0] >= x0 && v[0] <= x1 && v[2] >= z0 && v[2] <= z1)) return;
  const strips = [
   clip(p, 0, x0, true),
   clip(p, 0, x1, false),
   clip(clip(clip(p, 0, x0, false), 0, x1, true), 2, z0, true),
   clip(clip(clip(p, 0, x0, false), 0, x1, true), 2, z1, false)
  ];
  for (const strip of strips) {
   if (strip.length < 3) continue;
   const poly = boundaryPolygon(strip);
   const center: Point = [0, 0, 0];
   for (const v of poly) {
    center[0] += v[0] / poly.length;
    center[1] += v[1] / poly.length;
    center[2] += v[2] / poly.length;
   }
   const centerIndex = vertex(center),
    edge = poly.map(p => vertex(p));
   for (let i = 0; i < edge.length; i++) emit(centerIndex, edge[i], edge[(i + 1) % edge.length]);
  }
 }
 for (let row = 0; row < t.rows - 1; row++)
  for (let col = 0; col < t.columns - 1; col++) {
   const a = row * t.columns + col,
    b = a + 1,
    c = a + t.columns,
    d = c + 1;
   triangle(a, c, b);
   triangle(b, c, d);
  }
 const position = new Float32Array(positions.subarray(0, vertices * 3));
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
 geometry.setIndex(new THREE.BufferAttribute(indices.subarray(0, indexCount), 1));
 geometry.computeVertexNormals();
 const normal = geometry.getAttribute('normal').array as Float32Array;

 // Give each block its own vertices, so that 16-bit indices are enough. The
 // normals already match where blocks meet.
 const blocks = Array.from({length: 64}, () => [] as number[]);
 for (let i = 0; i < indexCount; i += 3) {
  const a = indices[i] * 3,
   b = indices[i + 1] * 3,
   c = indices[i + 2] * 3;
  const x = (positions[a] + positions[b] + positions[c]) / 3;
  const z = (positions[a + 2] + positions[b + 2] + positions[c + 2]) / 3;
  const col = Math.min(7, Math.max(0, Math.floor(((x - t.minX) / t.width) * 8)));
  const row = Math.min(7, Math.max(0, Math.floor(((z - t.minZ) / t.depth) * 8)));
  blocks[row * 8 + col].push(indices[i], indices[i + 1], indices[i + 2]);
 }
 const whole = {position, normal: packNormals(normal)};
 const at = new Uint32Array(vertices);
 const chunks = blocks.map(corners => {
  const own: number[] = [],
   index = new Uint16Array(corners.length);
  corners.forEach((v, i) => {
   index[i] = (at[v] ||= own.push(v)) - 1;
  });
  for (const v of own) at[v] = 0;
  if (own.length > 65535) throw new Error('Too many points for 16-bit indices');
  return {
   index,
   attributes: Object.entries(whole).map(([name, array]) => {
    const part = new (array.constructor as Float32ArrayConstructor)(own.length * 3);
    own.forEach((v, i) => {
     for (let k = 0; k < 3; k++) part[i * 3 + k] = array[v * 3 + k];
    });
    return [name, part] as const;
   })
  };
 });
 return {grid: t, position, chunks};
}

export type RegionalMesh = Awaited<ReturnType<typeof buildRegionalMesh>>;
