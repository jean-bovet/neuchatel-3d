import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {port, sheetWest} from './coast.ts';

// Stationary world-space grain. Keep Three's normal lighting, fog and
// shadow paths so changing the sun affects both surfaces together.
function surface(lake: boolean) {
 const material = new THREE.MeshStandardMaterial({
  color: lake ? 0x408b96 : 0xffffff,
  vertexColors: !lake,
  roughness: lake ? 0.42 : 1
 });
 material.customProgramCacheKey = () => (lake ? 'history-lake' : 'history-ground');
 material.onBeforeCompile = shader => {
  shader.vertexShader =
   'varying vec3 shorePoint;\n' +
   shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nshorePoint = position;');
  shader.fragmentShader =
   `
   varying vec3 shorePoint;
   float grain(vec2 p){
    vec3 a = fract(p.xyx * vec3(.1031,.103,.0973));
    a += dot(a,a.yzx + 33.33);
    return fract((a.x+a.y)*a.z);
   }
   float wash(vec2 p){
    vec2 q=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(grain(q),grain(q+vec2(1,0)),f.x),
               mix(grain(q+vec2(0,1)),grain(q+1.),f.x),f.y)-.5;
   }
  ` +
   shader.fragmentShader.replace(
    '#include <color_fragment>',
    `
   #include <color_fragment>
   vec2 p=shorePoint.xz;
   float detail=1.-smoothstep(.4,2.5,length(fwidth(p)));
   ${
    lake
     ? `
   float shallows=wash(p*.009)+.42*wash(p*.043);
   diffuseColor.rgb*=1.+vec3(.29,.27,.15)*shallows;
   float wave=wash(p*vec2(.39,2.6)+wash(p*.16));
   diffuseColor.rgb*=1.+.1*wash(p*vec2(.11,.61))+.2*wave*detail;
   diffuseColor.rgb+=vec3(.09)*smoothstep(.39,.5,wave)*detail;
   `
     : `
   diffuseColor.rgb*=1.+.13*wash(p*.06)+.11*wash(p*.25)+.18*wash(p*2.)*detail;
   diffuseColor.rgb*=mix(.52,1.,smoothstep(0.,1.35,shorePoint.y));
   `
   }
  `
   );
 };
 return material;
}
export const groundMaterial = () => surface(false);

export function lakeSurface(lake: number[][], west: number, east: number) {
 // Extend under the changing land. Elsewhere a small skirt covers the
 // interpolation error of the coarser terrain triangles at the lake edge.
 const bay = lake.findIndex(([x, z]) => x === sheetWest && z === 54.25);
 const ring = [
  ...lake.slice(0, bay < 0 ? west + 1 : bay + 1),
  [sheetWest - 0.5, -46],
  [-140, -46],
  [-140, -35],
  [195, -35],
  [195, -710],
  [lake[east][0], -710],
  ...lake.slice(east)
 ];
 const xy = ring.map(([x, z]) => new THREE.Vector2(x, z));
 const faces = THREE.ShapeUtils.triangulateShape(xy, []).flat().reverse();
 const xyz = xy.flatMap(({x, y}) => [x, 0, y]);
 for (let i = 1; i < ring.length; i++) {
  const [x, z] = ring[i - 1],
   [u, v] = ring[i];
  if (Math.abs(x) > 3050 || Math.abs(z) > 2550) continue;
  const dx = u - x,
   dz = v - z,
   len = Math.hypot(dx, dz);
  if (!len) continue;
  const a = (dx * 12) / len,
   b = (dz * 12) / len,
   n = xyz.length / 3;
  xyz.push(x - a - b, 0, z - b + a, x - a + b, 0, z - b - a, u + a + b, 0, v + b - a, u + a - b, 0, v + b + a);
  faces.push(n, n + 2, n + 1, n, n + 3, n + 2);
 }
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
 geometry.setIndex(faces);
 geometry.computeVertexNormals();
 return new THREE.Mesh(geometry, surface(true));
}

export function landing() {
 const parts: THREE.BufferGeometry[] = [],
  timber = new THREE.MeshStandardMaterial({color: 0xa57d54});
 function jetty(u: number, v: number, w: number, d: number, top: number) {
  const [x, z] = port([u + w / 2, v + d / 2]);
  parts.push(new THREE.BoxGeometry(w, top + 0.5, d).rotateY((32.4 * Math.PI) / 180).translate(x, (top - 0.5) / 2, z));
 }
 for (const [u, tip] of [
  [192, 146],
  [211, 144],
  [231, 143],
  [250, 140]
 ]) {
  jetty(u, 99, 3.5, tip - 99, 1.45);
  for (let v = 104; v < tip; v += 6) for (const x of [u - 0.3, u + 3.2]) jetty(x, v, 0.6, 0.6, 2.3);
 }
 jetty(147, 184, 35, 4, 1.5);
 const mesh = new THREE.Mesh(mergeGeometries(parts), timber);
 mesh.receiveShadow = true;
 return mesh;
}

// OpenStreetMap pier axes, matching harbour-place.ts. Metal pontoons in
// the eastern marina are held back until the outer arm has reached them.
export function pontoons(eastern: boolean) {
 const piers = eastern
  ? [
     [483, -15.1, 522, 42.7],
     [548, -24.9, 586.3, 33.5],
     [572.2, -44.7, 619.8, 28],
     [597.2, -60.1, 644.1, 11.5],
     [592.6, -89.3, 574.9, -77.5]
    ]
  : [
     [340.5, 3.9, 318.1, -29.9, 3.5],
     [363.8, -12.3, 341.8, -45.6, 4.9],
     [393.2, -31.6, 365.7, -73.2, 3.5],
     [417.4, -46.7, 390, -87.7, 3.5],
     [461.7, 5.9, 443.7, -22.1],
     [331.5, 39.6, 349.3, 66.1],
     [345.9, 80.9, 387.7, 51.7],
     [341.9, 19.9, 359.8, 47],
     [346.4, 28.7, 331.3, 38.6]
    ];
 const pieces: THREE.BufferGeometry[] = [];
 for (const [x, z, u, v, w = 1.8] of piers) {
  const length = Math.hypot(u - x, v - z),
   angle = Math.atan2(z - v, u - x);
  function box(a: number, b: number, y: number, l: number, d: number, h: number, tint: number) {
   const part = new THREE.BoxGeometry(l, h, d).translate(a, y, b).rotateY(angle).translate(x, 0, z);
   const rgb = new THREE.Color(tint),
    colors: number[] = [];
   for (let i = 0; i < part.attributes.position.count; i++) colors.push(rgb.r, rgb.g, rgb.b);
   part.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
   pieces.push(part);
  }
  box(length / 2, 0, 0.18, length, w, 0.8, 0x65685e);
  box(length / 2, 0, 0.65, length, w + 0.16, 0.14, eastern ? 0x93999a : 0xb9a583);
  for (let a = 2; a < length; a += 6)
   for (const sign of [-1, 1]) {
    box(a, (sign * w) / 2, 0.52, 0.35, 0.35, 1.4, 0x4e4f48);
    box(a, (sign * w) / 2, 1.24, 0.38, 0.38, 0.08, 0xe0dcca);
   }
 }
 const mesh = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshStandardMaterial({vertexColors: true}));
 mesh.receiveShadow = true;
 return mesh;
}
