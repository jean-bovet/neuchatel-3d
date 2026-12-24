import * as T from 'three';
import {railBeds, roadOffsets, platformAxes, stationAngle} from '../roads/rail';
import {itinerary, service} from './trainRoute';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';

// One indexed mesh per rigid part. Local x points towards the leading cab.
function coach(kind: 'front' | 'middle' | 'rear' | 'bogie') {
 const xyz: number[] = [],
  rgb: number[] = [],
  light: number[] = [],
  indices: number[] = [];
 const cube = new T.BoxGeometry(),
  wheel = new T.CylinderGeometry(0.399, 0.399, 0.14, 12).rotateX(Math.PI / 2);
 const red = 0xd32027,
  white = 0xeeeae0,
  black = 0x212831,
  glass = 0x374d5b,
  roof = 0x888884;
 function box(
  x: number,
  y: number,
  z: number,
  l: number,
  h: number,
  w: number,
  color: number,
  lit = 0,
  tilt = 0,
  shape: T.BufferGeometry = cube
 ) {
  const p = shape.attributes.position,
   c = new T.Color(color),
   base = xyz.length / 3;
  for (let i = 0; i < p.count; i++) {
   xyz.push(x + p.getX(i) * l + tilt * p.getY(i), y + p.getY(i) * h, z + p.getZ(i) * w);
   rgb.push(c.r, c.g, c.b);
   light.push(lit);
  }
  for (const j of shape.index!.array) indices.push(base + j);
 }
 if (kind === 'bogie') {
  box(0, 0.59, 0, 3.3, 0.43, 1.33, black);
  for (const s of [-1, 1]) {
   box(0, 0.55, s * 0.9, 2.8, 0.23, 0.17, black);
   for (const x of [-1, 1]) box(x, 0.41, s * 0.718, 1, 1, 1, 0x505053, 0, 0, wheel);
  }
 } else {
  const cab = kind === 'front' ? 1 : kind === 'rear' ? -1 : 0;
  box(0, 0.66, 0, 10.6, 0.64, 2.38, black);
  box(-cab * 0.55, 2.22, 0, 19.45 - Math.abs(cab) * 1.1, 2.73, 2.82, white);
  box(-cab * 0.55, 3.66, 0, 19.36 - Math.abs(cab) * 1.1, 0.21, 2.58, roof);
  box(0, 3.89, 0, 6.4, 0.29, 1.85, 0x656865);
  for (let i = -3; i <= 3; i++) box(i * 0.41, 4.05, 0, 0.19, 0.04, 1.44, black);
  if (kind !== 'front') box(9.97, 2.17, 0, 0.68, 2.45, 2.36, black);
  for (const s of [-1, 1]) {
   const z = s * 1.415;
   box(-cab * 0.55, 2.51, z, 19.45 - Math.abs(cab) * 1.1, 1.25, 0.035, black);
   box(-cab * 0.55, 1.06, z, 19.45 - Math.abs(cab) * 1.1, 0.27, 0.035, 0x424853);
   box(-cab * 0.55, 3.43, z, 19.45 - Math.abs(cab) * 1.1, 0.09, 0.035, red);
   for (let i = -5; i <= 5; i++)
    if (Math.abs(i) !== 4 && i * cab !== 5)
     box(i * 1.68, 2.51, z * 1.015, 1.47, 0.92, 0.035, glass, 0.55 + (i % 3) * 0.08);
   for (const end of [-1, 1]) {
    box(end * 6.72, 2.11, z * 1.018, 1.7, 2.49, 0.05, red);
    for (const d of [-1, 1]) box(end * 6.72 + d * 0.38, 2.42, z * 1.04, 0.55, 1.03, 0.03, glass, 0.45);
    box(end * 6.72, 2.11, z * 1.04, 0.027, 2.4, 0.03, black);
   }
  }
  if (cab) {
   box(cab * 8.64, 2.18, 0, 1.71, 2.69, 2.79, red, 0, -cab * 0.76);
   box(cab * 9.36, 1.42, 0, 0.79, 1.04, 2.53, red, 0, -cab * 0.18);
   box(cab * 9.43, 2.62, 0, 0.26, 1.16, 2.51, black, 0, -cab * 0.44);
   for (const s of [-1, 1]) {
    box(cab * 8.32, 2.62, s * 1.407, 1.14, 1.11, 0.05, glass, 0, -cab * 0.35);
    box(cab * 9.78, 1.52, s * 0.91, 0.16, 0.19, 0.34, cab > 0 ? white : red, cab > 0 ? 3 : -2);
   }
   if (cab > 0) box(9.19, 3.14, 0, 0.25, 0.14, 0.31, white, 3);
   box(cab * 9.68, 0.85, 0, 0.54, 0.27, 0.53, black);
  }
 }
 const geo = new T.BufferGeometry();
 geo.setIndex(indices);
 geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
 geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
 geo.setAttribute('lamp', new T.Float32BufferAttribute(light, 1));
 geo.computeVertexNormals();
 return geo;
}

export function trains(g: Geography, ground: CameraGround, night: {value: number}) {
 const route = itinerary(span => railBeds(g, ground, null, roadOffsets, span), stationAngle, platformAxes[2]);
 const {sample, west, east} = route,
  {pose, period} = service(route);
 const material = new T.MeshLambertMaterial({vertexColors: true});
 // Cut the cars progressively at the recessed faces of the two portals.
 material.onBeforeCompile = shader => {
  shader.uniforms.night = night;
  const vary = 'varying vec3 trainWorld; varying float glow;\n';
  shader.vertexShader =
   vary +
   'attribute float lamp;\n' +
   shader.vertexShader.replace(
    '#include <project_vertex>',
    '#include <project_vertex>\ntrainWorld=(modelMatrix*vec4(transformed,1.)).xyz;glow=lamp;'
   );
  shader.fragmentShader =
   vary +
   'uniform float night;\n' +
   shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `
   if(dot(trainWorld.xz-vec2(-974.23,69.09),vec2(.39,-.92))<-.25 ||
      dot(trainWorld.xz-vec2(2965.55,-2028.13),vec2(.89,-.455))>.25)discard;
   totalEmissiveRadiance+=glow<0.?vec3(1.,.01,.01):vec3(1.,.76,.46)*glow*(night+step(2.,glow)*.42);
  `
   );
 };
 const group = new T.Group(),
  bogie = coach('bogie');
 group.name = 'Passenger trains';
 const bodies = [coach('front'), coach('middle'), coach('rear')];
 const mesh = (geo: T.BufferGeometry) => new T.Mesh(geo, material);
 const fleet = [0, 1].map(() => {
  const unit = new T.Group();
  group.add(unit);
  return {
   unit,
   cars: bodies.map(geo => {
    const body = mesh(geo),
     a = mesh(bogie),
     b = mesh(bogie);
    unit.add(body, a, b);
    return {body, a, b};
   })
  };
 });
 const x = new T.Vector3(),
  y = new T.Vector3(),
  z = new T.Vector3(),
  matrix = new T.Matrix4();
 function place(m: T.Mesh, d: number, dir: number, r: number) {
  const a = sample(d - dir * r),
   b = sample(d + dir * r);
  m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.014, (a.z + b.z) / 2);
  x.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
  z.set(-x.z, 0, x.x).normalize();
  m.setRotationFromMatrix(matrix.makeBasis(x, y.crossVectors(z, x), z));
 }
 let time = 0;
 function update(dt: number) {
  time = (time + dt) % period;
  fleet.forEach(({unit, cars}, index) => {
   const {d, dir} = pose(time, index);
   unit.visible = d >= -west - 33 && d <= east + 33;
   if (!unit.visible) return;
   cars.forEach(({body, a, b}, i) => {
    const centre = d + (1 - i) * 20 * dir;
    place(body, centre, dir, 7);
    place(a, centre - 7, dir, 1);
    place(b, centre + 7, dir, 1);
   });
  });
 }
 update(0);
 return {group, update};
}
