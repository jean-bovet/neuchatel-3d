import * as THREE from 'three';
import {litGround} from '../rendering/cityLight';
import {sampleHeight, type Geography} from '../data/geography';

export interface HistoricSurface {
 id: number;
 name: string;
 points: number[][];
 material: string;
 materialEvidence: string;
}

/** Actual mapped squares and courtyards, draped at a useful paving scale. */
export function createHistoricSurfaces(g: Geography, surfaces: Pick<HistoricSurface, 'id' | 'points' | 'material'>[]) {
 // Closed OSM pedestrian area in geography.json. The continuous light
 // finish is inferred from the central SWISSIMAGE crop, not a survey tag.
 const plaza = g.roads.find(r => r.id === 31144326);
 if (plaza) surfaces = [...surfaces, {id: 31144326, points: plaza.points, material: 'paving'}];
 const groups = new Map<string, number[]>();
 function addTriangle(a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2, out: number[], depth = 0) {
  const edges = [a.distanceToSquared(b), b.distanceToSquared(c), c.distanceToSquared(a)],
   longest = Math.max(...edges);
  if (longest > 9 && depth < 14) {
   const edge = edges.indexOf(longest),
    p = [a, b, c],
    first = p[edge],
    second = p[(edge + 1) % 3],
    third = p[(edge + 2) % 3],
    mid = first.clone().lerp(second, 0.5);
   addTriangle(first, mid, third, out, depth + 1);
   addTriangle(mid, second, third, out, depth + 1);
   return;
  }
  // Shape coordinates are east/north; renderer Z increases south.
  for (const p of [a, b, c]) out.push(p.x, sampleHeight(g, p.x, -p.y, true) + 0.1, -p.y);
 }
 for (const surface of surfaces) {
  if (!['cobble', 'paving', 'concrete'].includes(surface.material)) continue;
  if (!groups.has(surface.material)) groups.set(surface.material, []);
  const shape = new THREE.Shape(surface.points.map(([x, z]) => new THREE.Vector2(x, -z))),
   geo = new THREE.ShapeGeometry(shape),
   p = geo.attributes.position,
   index = geo.index!;
  for (let i = 0; i < index.count; i += 3) {
   const pts = [0, 1, 2].map(k => new THREE.Vector2(p.getX(index.getX(i + k)), p.getY(index.getX(i + k))));
   addTriangle(pts[0], pts[1], pts[2], groups.get(surface.material)!);
  }
  geo.dispose();
 }
 const group = new THREE.Group();
 group.name = 'Historic squares and courtyards';
 for (const [kind, positions] of groups) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
   color: kind === 'cobble' ? 0x8b887e : 0x969386,
   roughness: 0.94,
   side: THREE.DoubleSide
  });
  material.customProgramCacheKey = () => `historic-ground-${kind}`;
  material.onBeforeCompile = s => {
   s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPavingPosition;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPavingPosition=position;');
   s.fragmentShader = s.fragmentShader
    .replace(
     '#include <common>',
     `#include <common>
varying vec3 vPavingPosition;float pavingHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`
    )
    .replace(
     '#include <color_fragment>',
     `#include <color_fragment>
vec2 tile=vPavingPosition.xz/vec2(${kind === 'cobble' ? '.22,.15' : '.7,.5'});tile.x+=mod(floor(tile.y),2.)*.5;
vec2 f=fract(tile),aa=max(fwidth(tile),vec2(.001));float detail=1.-smoothstep(.3,1.5,max(aa.x,aa.y));
float joint=max(1.-smoothstep(.035,.035+aa.x,min(f.x,1.-f.x)),1.-smoothstep(.04,.04+aa.y,min(f.y,1.-f.y)));
diffuseColor.rgb*=1.+((pavingHash(floor(tile))-.5)*.14-joint*.12)*detail;`
    );
  };
  litGround(material);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  group.add(mesh);
 }
 group.userData.sourceAreas = surfaces.map(s => s.id);
 return group;
}
