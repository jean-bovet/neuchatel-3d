import * as THREE from 'three';
import type {Geography} from '../../data/geography';
import {firstYear} from '../era.ts';
import {opening} from './early.ts';
import {bounded, illustrative, routeEvidence} from './evidence.ts';
import {links} from './links.ts';
import {approach, cleared, quay} from './crossings.ts';
import type {Point} from '../waterfront/trace.ts';

export type Field = (x: number, z: number) => number;
type Way = Geography['roads'][number];
const angle = (32.4 * Math.PI) / 180,
 c = Math.cos(angle),
 s = Math.sin(angle);

// LV95 relative to the city origin, including the local HIST registration.
export function port([u, v]: Point): Point {
 return [120 + c * u + s * v, -15 - s * u + c * v];
}
export function inPort(x: number, z: number) {
 const u = c * (x - 120) - s * (z + 15),
  v = s * (x - 120) + c * (z + 15);
 return Math.min(u, 550 - u, v - 5, 180 - v);
}

// First view, start and end in the local quay frame. Use the same axis for
// the walk and its flanking trees. See docs/history-1776-streets.md.
export const promenade = [
 [firstYear, 390, -8, 490, -15],
 [1787, 250, -3, 390, -8],
 [1787, 490, -15, 540, -17],
 [1802, 540, -17, 610, -22],
 [1812, 610, -22, 690, -13],
 [1820, 690, -13, 750, -4],
 [1830, 750, -4, 820, 10]
];

const widths: Record<string, number> = {
 primary: 10,
 secondary: 9,
 tertiary: 8,
 residential: 6,
 unclassified: 5,
 living_street: 5,
 pedestrian: 5,
 service: 3.6,
 footway: 2,
 path: 1.6,
 cycleway: 2.5,
 track: 2.8,
 steps: 1.8,
 primary_link: 5,
 secondary_link: 5,
 tertiary_link: 5,
 archive: 9,
 rail: 3.7
};

export function network(
 g: Geography & {railFeatures?: Omit<Way, 'kind'>[]},
 height: Field,
 formed: Field,
 phone: boolean,
 year: THREE.IUniform<number>,
 ground?: THREE.BufferGeometry,
 evidence = new THREE.Uniform(false)
) {
 const positions: number[] = [],
  timing: number[] = [],
  openings: number[] = [],
  levels: number[] = [],
  surface: number[] = [],
  indices: number[] = [];
 const {minX, minZ, width, depth} = g.terrain;
 function draw(way: Way, observed = opening(way), until = 0, level = routeEvidence(way, observed)) {
  const {kind, points, bridge, tunnel, width: lane, id} = way;
  const size = widths[kind];
  if (!size || tunnel || points.length < 2) return;
  // Byte zero is reserved for ways with no historical evidence.
  const ready = observed ? observed - firstYear + 1 : 0;
  const archive = kind === 'archive',
   rail = kind === 'rail';
  const paving = archive ? -1 : rail ? 2 : size <= 3 || kind === 'pedestrian' ? 1 : 0;
  const step = rail ? (phone ? 3 : 2) : phone ? 6 : 3.5;
  let distance = 0;
  const normals = points.slice(1).map(([x, z], i) => {
   const dx = x - points[i][0],
    dz = z - points[i][1],
    len = Math.hypot(dx, dz);
   distance += len;
   return {x: -dz / (len || 1), z: dx / (len || 1), len};
  });
  const total = distance;
  const start = bridge ? height(points[0][0], points[0][1]) : 0;
  const end = bridge ? height(points.at(-1)![0], points.at(-1)![1]) : 0;
  // Only mapped bridges can span water. Wait for both dry abutments.
  const deckDate = bridge
   ? Math.max(1700, ...[points[0], points.at(-1)!].map(([u, v]) => formed(u, v)).filter(y => y <= 2023))
   : 0;
  const lift = (rail ? 0.115 : archive ? 0.095 : 0.065) + ((id ?? 0) % 17) * 0.001;
  const columns = size > step ? 2 : 1;
  let previous = -1,
   previousDate = 1700;
  distance = 0;
  for (let i = 0; i < points.length; i++) {
   const [x, z] = points[i],
    a = normals[i - 1],
    b = normals[i];
   const n = b || a;
   const count = b ? Math.max(1, Math.ceil(b.len / step)) : 1;
   for (let j = 0; j < count; j++) {
    const d = distance + (j * n.len) / count;
    const px = x + n.z * (d - distance),
     pz = z - n.x * (d - distance);
    if (px < minX || px > minX + width || pz < minZ || pz > minZ + depth) {
     previous = -1;
     continue;
    }
    const m = !j && a ? a : n;
    const scale = 1 / Math.max(1, 1 + m.x * n.x + m.z * n.z);
    const w = typeof lane === 'number' ? lane : (lane?.find(([from, to]) => from <= d && to >= d)?.[2] ?? size);
    const first = positions.length / 3;
    let date = deckDate || Math.max(formed(px, pz), cleared(id, px, pz));
    for (let k = 0; k <= columns; k++) {
     const across = w * (k / columns - 0.5);
     const u = px + (m.x + n.x) * scale * across,
      v = pz + (m.z + n.z) * scale * across;
     const h = bridge ? start + ((end - start) * d) / (total || 1) : height(u, v);
     if (!bridge) date = Math.max(date, formed(u, v));
     positions.push(u, h + lift, v);
     surface.push(across, d, w / 2, paving);
    }
    // Delay both ends of a strip until the whole section has emerged.
    if (previous >= 0 && date <= 2023) {
     for (let k = 0; k <= columns; k++) {
      const offset = (previous + k) * 2;
      timing[offset] = Math.max(timing[offset], date);
     }
    }
    // Temporary routes outside the port use the unused blend weight for their end year.
    const edge = until ? -until : archive ? 1 : rail ? 0 : THREE.MathUtils.smoothstep(inPort(px, pz), 0, 14);
    for (let k = 0; k <= columns; k++) {
     openings.push(ready);
     levels.push(level);
     timing.push(previous < 0 ? date : Math.max(date, previousDate), edge);
     if (k && previous >= 0 && date <= 2023) {
      const p = previous + k,
       q = first + k;
      indices.push(p - 1, p, q - 1, p, q, q - 1);
     }
    }
    previous = date > 2023 ? -1 : first;
    previousDate = date;
   }
   if (b) distance += b.len;
  }
 }
 for (const way of g.roads) draw(way);
 const ids = new Set(g.roads.map(w => w.id));
 if (ids.has(26699583)) {
  for (const [from, u, v, a, b] of promenade)
   draw(
    {kind: 'footway', width: 6, points: [port([u, v]), port([a, b])]},
    from,
    1865,
    from === 1812 || from === 1820 ? illustrative : bounded
   );
 }
 for (const [id, from, until, ...path] of links) {
  if (!ids.has(id)) continue;
  const points = approach(id, from, path);
  // Map-backed approaches and passages, otherwise estimated junction fills.
  const level = [27350417, 56129645, 26198069, 240451942].includes(id) && from !== 1901 ? bounded : illustrative;
  // Clip to the rendered terrain on the steep stadium bank and Desor hill.
  // Sampling only at strip vertices can bury a bend on the coarser phone mesh.
  const drape = id === 56129645 || id === 26198069;
  if (ground && drape) {
   for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
     [u, v] = points[i];
    const len = Math.hypot(u - x, v - z),
     c = (u - x) / len,
     s = (v - z) / len;
    const pos = ground.getAttribute('position'),
     index = ground.index!;
    const half = widths.residential / 2;
    for (let j = 0; j < index.count; j += 3) {
     const a = index.getX(j);
     if (Math.abs(pos.getX(a) - x) > len + 34 || Math.abs(pos.getZ(a) - z) > len + 34) continue;
     // Local x is chainage and z is signed distance from the centreline.
     let polygon = [a, index.getX(j + 1), index.getX(j + 2)].map(k => {
      const dx = pos.getX(k) - x,
       dz = pos.getZ(k) - z;
      return new THREE.Vector3(dx * c + dz * s, pos.getY(k), dz * c - dx * s);
     });
     for (const [axis, sign, limit] of [
      ['x', -1, i === 1 ? 0 : half],
      ['x', 1, len],
      ['z', -1, half],
      ['z', 1, half]
     ] as const) {
      if (!polygon.length) break;
      const clipped: THREE.Vector3[] = [];
      let p = polygon.at(-1)!;
      for (const q of polygon) {
       const b = sign * p[axis] - limit,
        d = sign * q[axis] - limit;
       if (b > 0 !== d > 0) clipped.push(p.clone().lerp(q, b / (b - d)));
       if (d <= 0) clipped.push(q);
       p = q;
      }
      polygon = clipped;
     }
     if (polygon.length < 3) continue;
     const first = positions.length / 3;
     for (const p of polygon) {
      positions.push(x + p.x * c - p.z * s, p.y + 0.065, z + p.x * s + p.z * c);
      timing.push(formed(positions.at(-3)!, positions.at(-1)!), -until);
      openings.push(from - firstYear + 1);
      levels.push(level);
      surface.push(p.z, p.x, half, 0);
     }
     for (let k = 2; k < polygon.length; k++) indices.push(first, first + k - 1, first + k);
    }
   }
  } else draw({kind: 'residential', points}, from, until, level);
 }
 for (const way of g.railFeatures ?? []) draw({...way, kind: 'rail'});
 for (const [width, ...points] of quay) draw({kind: 'archive', width, points: points.map(port)});
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('timing', new THREE.Float32BufferAttribute(timing, 2));
 geometry.setAttribute('opened', new THREE.Uint8BufferAttribute(openings, 1));
 geometry.setAttribute('routeLevel', new THREE.Uint8BufferAttribute(levels, 1));
 geometry.setAttribute('surface', new THREE.Float32BufferAttribute(surface, 4));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 const material = new THREE.MeshLambertMaterial({polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2});
 material.onBeforeCompile = shader => {
  shader.uniforms.streetYear = year;
  shader.uniforms.showEvidence = evidence;
  shader.uniforms.keyColors = {value: [0xcb99df, 0xf2bc61, 0x64d5da].map(hex => new THREE.Color(hex))};
  shader.vertexShader =
   'attribute float routeLevel; uniform vec3 keyColors[3]; varying vec3 routeColor;\n' +
   'attribute vec4 surface; attribute vec2 timing; attribute float opened; varying vec4 way; varying vec3 dates;\n' +
   shader.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\nway=surface; dates=vec3(timing,' +
     (firstYear - 1) +
     '.+opened); routeColor=keyColors[int(routeLevel)];'
   );
  shader.fragmentShader =
   'uniform float streetYear; uniform bool showEvidence; varying vec3 routeColor; varying vec4 way; varying vec3 dates;\n' +
   shader.fragmentShader.replace(
    '#include <color_fragment>',
    `
   float transition=smoothstep(1946.,1975.,streetYear);
   float reach=way.w<-.5 ? 1.-transition : mix(1.,transition,max(0.,dates.y));
   if (dates.y<0.) {
    float endYear=-dates.y;
    reach=1.-smoothstep(endYear>1946.?1946.:endYear-1.,endYear,streetYear);
   }
   float finish=dates.x<1946. ? min(1946.,dates.x+4.) : dates.x+4.;
   float growth=smoothstep(dates.x,finish,streetYear);
   if (dates.z<${firstYear}.) growth*=smoothstep(1946.,2023.,streetYear);
   else if (dates.z>1946.) growth*=smoothstep(dates.z-1.,dates.z,streetYear);
   else if (streetYear<1946.) {
    // Only corridors observed on the aerial share the twenty-year blend.
    float start=dates.z>1945.5 ? 1926. : dates.z-1.;
    growth*=smoothstep(start,dates.z,streetYear);
    if (way.w<1.5) growth*=mix(.62,1.,smoothstep(1850.,1946.,streetYear));
   }
   float r=abs(way.x);
   float aa=max(.01,fwidth(way.x));
   float along=fwidth(way.y);
   float span=way.z*reach*growth;
   if (r>=span) discard;
   vec3 asphalt=mix(vec3(.31,.28,.235),vec3(.17,.17,.165),smoothstep(1946.,2023.,streetYear));
   vec3 paving=vec3(.44,.4,.335);
   if (way.w>1.5) {
    float sleeper=(1.-smoothstep(.11,.11+along,abs(mod(way.y,.68)-.34)))*(1.-smoothstep(.12,.45,along));
    float steel=1.-smoothstep(.04,.04+aa,abs(r-.72));
    diffuseColor.rgb=vec3(.19,.155,.125)*(1.-.38*sleeper)+vec3(.22)*steel*(1.-smoothstep(.15,.7,aa));
   } else {
    float verge=smoothstep(span-.72-aa,span-.72+aa,r);
    diffuseColor.rgb=mix(asphalt,paving,way.w>.5? .85 : .68*verge);
   }
   if (showEvidence) {
    // Keep the lit relief and margins, with a small colour floor at dusk.
    diffuseColor.rgb=routeColor*(.32+diffuseColor.g);
    totalEmissiveRadiance+=.12*routeColor;
   }
  `
   );
 };
 const mesh = new THREE.Mesh(geometry, material);
 mesh.receiveShadow = true;
 return mesh;
}
