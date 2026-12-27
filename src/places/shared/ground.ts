import * as T from 'three';
import type {Kit, XY} from './kit';
import {litGround} from '../../rendering/cityLight';
import {releaseImageAfterUpload} from '../../rendering/releaseCopies';
import {crossingUniform, crossingPaint} from '../../roads/crossings';

// World coordinates keep the joints aligned across separately drawn ways.
// Slightly irregular rows, warm and cool blocks and fine grain fade at distance.
export const seyonGrid = 'mat2(.94,.342,-.342,.94)*roadXZ/vec2(.42,.26)';
// Approximate colours, sett sizes and spacing from street photographs.
// Use the same world-space bands on adjoining sheets and strips. The two
// components are distance along the street and offset from its drain.
// Château has a distinct tint. Match the shaded stone at the foot of Seyon's
// walls by channel ratio. Moulins bends twice, Seyon already has channels,
// Bassin follows the diagonal across Treille's slightly darker paving
// (0xb4ab99) and Hôpital overlaps a separate polygon.
export const stoneFinish = `
 bool chateau=abs(roadXZ.x+39.)<45.&&abs(roadXZ.y+138.)<15.&&distance(diffuseColor.rgb,vec3(.462,.381,.279))<.003;
 if(chateau)paver=roadXZ.yx/vec2(.16,.12);
 vec2 stoneAA=max(fwidth(paver),vec2(.001));
 float row=floor(paver.y);
 paver.x=paver.x*(1.+.045*sin(row*8.))+.5*mod(row,2.);
 vec3 hash=fract(floor(paver).xyx*vec3(.1031,.103,.0973));
 hash+=dot(hash,hash.yzx+33.33);
 float noise=fract((hash.x+hash.y)*hash.z);
 vec2 f=fract(paver);
 vec2 inset=smoothstep(vec2(.008),vec2(.033+.019*noise)+stoneAA*.53,min(f,1.-f));
 float seam=1.-inset.x*inset.y;
 float bevel=(1.-inset.y)*sign(.5-f.y);
 vec3 stoneTone=1.+(1.-smoothstep(.28,1.,length(stoneAA)))*((noise-.5)*vec3(.18,.21,.26)-.36*seam+.105*bevel);
 float aa=clamp(length(fwidth(roadXZ))*.48,.002,.5);
 if(chateau)stoneTone*=vec3(.83,.56,.58);
 if(abs(roadXZ.x-20.)<125.&&abs(roadXZ.y+156.)<171.){
 float x=roadXZ.x,y=roadXZ.y;
 vec2 lane=vec2(0.);
 bool walk=distance(diffuseColor.rgb,vec3(1.,.871,.681)*diffuseColor.r)<.002;
 if(walk||distance(diffuseColor.rgb,vec3(.456,.407,.319))<.003){
  float m=x-2.47-.403*(y+143.13)+.063*min(0.,y+220.)-.79*min(0.,y+279.);
  if(y< -148.&&y> -324.&&abs(m)<6.5)lane=vec2(y+.403*x,m);
  if(y<12.&&y> -148.&&abs(x-48.-.137*y-.093*min(y+88.,0.))<9.)lane=vec2(y+.137*x,10.);
  float b=x-118.33-.49*(y+23.);
  if(y<14.&&y> -87.&&abs(b)<6.8)lane=vec2(y+.49*x,abs(b)-3.);
 }
 if(x>40.&&x<141.&&abs(y+157.)<11.&&(walk||distance(diffuseColor.rgb,vec3(.305,.292,.238))<.003))
 lane=vec2(x,abs(y+156.4+.12*max(0.,x-94.))-3.1);
 if(lane.x!=0.){
  float bar=abs(mod(lane.x,4.8)-2.4);
  vec3 base=mix(vec3(.2,.19,.18),vec3(.65,.58,.45),1.-smoothstep(.12-aa,.12+aa,bar));
  stoneTone=mix(base,vec3(.12)*(1.+.4*noise),1.-smoothstep(.21-aa,.21+aa,abs(lane.y)))/max(diffuseColor.rgb,vec3(.1));
 }
 }`;

// One world-scale finish for painted junctions and terrain-following strips.
// Preserve the light stone, grass and crossing paint in mixed road sheets.
// The same light stone appears on street canvases and 3D strips.
export const asphaltFinish = `
 vec2 aggregate=floor(roadXZ*32.);
 vec3 chips=fract(aggregate.xyx*vec3(.1031,.1030,.0973));
 chips+=dot(chips,chips.yzx+33.33);
 float grit=fract((chips.x+chips.y)*chips.z)-.5;
 float footprint=length(fwidth(roadXZ));
 float tarmac=(1.-smoothstep(.18,.30,diffuseColor.g))*
  (1.-smoothstep(.023,.065,abs(diffuseColor.r-diffuseColor.g)));
 float wear=sin(dot(roadXZ,vec2(.41,.79))+1.8*sin(roadXZ.y*1.3))*sin(roadXZ.x*.76);
 { vec2 paver=${seyonGrid};
 ${stoneFinish}
 if(distance(diffuseColor.rgb,vec3(.468,.407,.319))<.003)diffuseColor.rgb*=stoneTone; }
 diffuseColor.rgb*=1.+grit*.27*(1.-smoothstep(.025,.11,footprint))
  +tarmac*(-.14+.038*wear*(1.-smoothstep(.18,.86,footprint)));

`;

export function finishSheet(mat: T.MeshStandardMaterial, paint = '') {
 mat.onBeforeCompile = s => {
  s.vertexShader =
   'varying vec2 roadXZ;\n' +
   s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroadXZ=position.xz;');
  s.fragmentShader =
   'varying vec2 roadXZ;\n' +
   s.fragmentShader.replace(
    '#include <map_fragment>',
    '#include <map_fragment>\n' + paint + asphaltFinish + crossingPaint
   );
 };
 crossingUniform(mat);
 litGround(mat);
}

// A shared, terrain-following sheet avoids seams at intersecting road markings.
export function roadSheet(
 k: Kit,
 source: HTMLCanvasElement | T.DataTexture,
 x: number,
 z: number,
 w: number,
 h: number
) {
 const map = releaseImageAfterUpload(source instanceof T.DataTexture ? source : new T.CanvasTexture(source));
 if (map instanceof T.CanvasTexture) map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 8;
 const geo = new T.PlaneGeometry(w, h, Math.ceil(w), Math.ceil(h));
 geo.rotateX(-Math.PI / 2).translate(x, 0, z);
 const p = geo.attributes.position;
 for (let i = 0; i < p.count; i++) p.setY(i, k.height(p.getX(i), p.getZ(i)) + 0.32);
 geo.computeVertexNormals();
 const material = new T.MeshStandardMaterial({map, roughness: 0.94, alphaTest: 0.5});
 finishSheet(material);
 const mesh = new T.Mesh(geo, material);
 mesh.receiveShadow = true;
 return mesh;
}

// Subdivide along and across each strip so that markings follow the local slope.
export function strip(k: Kit, [x, z]: XY, [u, v]: XY, width: number, color: number, lift = 0.23) {
 const length = Math.hypot(u - x, v - z);
 if (length < 0.01) return;
 const geometry = new T.PlaneGeometry(length, width, Math.ceil(length / 1.5), Math.ceil(width / 1.5));
 geometry
  .rotateX(-Math.PI / 2)
  .rotateY(Math.atan2(z - v, u - x))
  .translate((x + u) / 2, 0, (z + v) / 2);
 const p = geometry.attributes.position;
 for (let i = 0; i < p.count; i++) p.setY(i, k.height(p.getX(i), p.getZ(i)) + lift);
 geometry.computeVertexNormals();
 k.pavement.add(geometry, [0, 0, 0], color);
}
// Bake a short falloff into the paving at the foot of a wall. The first
// endpoint is on the right as seen from the street, as in craft.front.
export function sidewalk(k: Kit, [a, b, c, d]: number[], width: number, lift: number, colour: number) {
 const L = Math.hypot(a - c, b - d),
  dx = (a - c) / L,
  dz = (b - d) / L;
 const g = new T.PlaneGeometry(L, 1, Math.ceil(L / 0.65), 6);
 const p = g.attributes.position,
  tint = new T.Color(colour),
  rgb = new Float32Array(p.count * 3);
 for (let i = 0; i < p.count; i++) {
  const u = p.getX(i) + L / 2,
   v = width * (0.5 - p.getY(i)) ** 1.5;
  const x = c + dx * u - dz * v,
   z = d + dz * u + dx * v;
  p.setXYZ(i, x, k.height(x, z) + lift, z);
  const light = 1 - 0.68 * Math.exp(-Math.max(0, v - 0.31) * 2.35);
  tint
   .clone()
   .multiplyScalar(light)
   .toArray(rgb, i * 3);
 }
 g.setAttribute('color', new T.BufferAttribute(rgb, 3));
 g.computeVertexNormals();
 k.pavement.add(g, [0, 0, 0], colour);
}
export function walk(
 k: Kit,
 path: XY[],
 width: number | number[],
 c: number,
 h = 0.23,
 finish: 'solid' | 'asphalt' = 'solid',
 spacing = 1.2,
 minLevel = -Infinity
) {
 // Share the cross section at each bend to avoid triangular holes between strips.
 if (Array.isArray(width) && width.length !== path.length) throw Error('Expected one width per path point');
 const columns = Math.ceil((typeof width === 'number' ? width : Math.max(...width)) / spacing);
 const points = path.map(p => new T.Vector2(...p));
 const normals = points.slice(1).map((p, i) => {
  const d = p.clone().sub(points[i]).normalize();
  return new T.Vector2(-d.y, d.x);
 });
 const offsets = points.map((_, i) => {
  const a = normals[i - 1] ?? normals[0],
   b = normals[i] ?? a;
  const n = a.clone().add(b).normalize();
  const span = typeof width === 'number' ? width : width[i];
  return n.multiplyScalar((0.5 * span) / Math.max(0.5, n.dot(b)));
 });
 for (let i = 1; i < points.length; i++) {
  const steps = Math.ceil(points[i - 1].distanceTo(points[i]) / spacing);
  const geometry = new T.PlaneGeometry(1, 1, steps, columns);
  const p = geometry.attributes.position;
  for (let j = 0; j < p.count; j++) {
   const t = p.getX(j) + 0.5,
    offset = offsets[i - 1].clone().lerp(offsets[i], t);
   const {x, y: z} = points[i - 1]
    .clone()
    .lerp(points[i], t)
    .addScaledVector(offset, -2 * p.getY(j));
   p.setXYZ(j, x, Math.max(minLevel, k.height(x, z)) + h, z);
  }
  geometry.computeVertexNormals();
  k.pavement.add(geometry, [0, 0, 0], c, finish);
 }
}
