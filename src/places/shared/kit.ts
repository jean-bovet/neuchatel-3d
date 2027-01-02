import {patina} from '../../rendering/patina';
import * as T from 'three';
import {treeRandom} from '../../ground/planting';
import {glazing} from '../../buildings/glazing';
import {registerLamp, litGround} from '../../rendering/cityLight';
import {Batch, cylinder, unitBox} from './batch';
import {asphaltFinish, seyonGrid, stoneFinish} from './ground';
import {groundCover, tint} from '../../ground/green';
import {winterBare} from '../../ground/season';
import {crossingUniform, crossingPaint} from '../../roads/crossings';
import {sampleHeight, type Geography} from '../../data/geography';
import type {PreparedPlace} from './architecture';
import {portRocks} from '../portRocks';

export type P = [number, number, number];
export type XY = [number, number];
export const stone = 0xc9ab79,
 cream = 0xeadbc0,
 iron = 0x37413d,
 oak = 0x79472c,
 glass = 0x253a40;
export type Finish = 'solid' | 'pane' | 'glass' | 'lamp' | 'leaves' | 'asphalt';
export type Maker = (kit: Kit) => void;
/** What a <id>-place.ts file exports as `place`. See docs/adding-to-the-city.md. */
export interface Place {
 draw: Maker;
 /** Where phones measure the distance from, for a place without a view. */
 target?: P;
 /** Clocks, flags and lettering: anything the build cannot prepare. */
 signs?: (kit: Kit, night: {value: number}) => T.Object3D;
 /** A painted ground sheet of its own. Every device draws it at startup. */
 sheet?: (kit: Kit) => T.Object3D;
 /** The simple version phones show from afar. Not for a live place. */
 far?: Maker;
 /** The version computers show from beyond 430 m. Only for a front: see light.ts. */
 light?: Maker;
 /** Level the ground before anything is placed on it. */
 grade?: (g: Geography) => void;
 /** Give the solid parts the limestone finish. */
 limestone?: boolean;
 /** Share static world-space solid, pane and glass draws with other fronts. */
 facade?: boolean;
 /** Build on the device, because draw() attaches its own objects. */
 live?: boolean;
}
const V = T.Vector3;
export const limestonePlaces: string[] = [];

// Only static places opt in. Vehicles customize their own shader uniforms.
export type PlaceFinishes = Map<string, T.MeshStandardMaterial>;

/** Local x is right and +z faces the viewer. Units are metres. */
export class Kit {
 details: T.Object3D[] = [];
 trees: number[][] = [];
 lamps: XY[] = [];
 seats: number[][] = [];
 ground?: Kit;
 close?: Kit;
 fine(draw: (local: Kit) => void) {
  const local = (this.close ??= new Kit(this.g));
  local.basis = this.basis;
  draw(local);
 }
 /** What a computer draws from afar in place of the batches of this kit. */
 light?: Kit;
 /** Café tables, parasols and flowers that are put away in winter. */
 terrace?: Kit;
 summer(draw: (local: Kit) => void) {
  const local = (this.terrace ??= new Kit(this.g));
  local.basis = this.basis;
  draw(local);
 }
 get pavement(): Kit {
  return (this.ground ??= new Kit(this.g));
 }
 readonly batches: Record<Finish, Batch> = {
  solid: new Batch(),
  pane: new Batch(),
  glass: new Batch(),
  lamp: new Batch(),
  leaves: new Batch(),
  asphalt: new Batch()
 };
 private basis = new T.Matrix4();
 private seed = 737;
 get solidVertexCount() {
  return this.batches.solid.vertexCount;
 }
 constructor(
  public g: Geography,
  private prepared?: PreparedPlace
 ) {
  if (!prepared) return;
  this.trees = prepared.trees;
  this.seats = prepared.seats ?? [];
  this.lamps = prepared.lamps;
  for (const [x, z] of prepared.lamps) registerLamp(x, z);
  if (prepared.close) this.close = new Kit(g, prepared.close);
  if (prepared.light) this.light = new Kit(g, prepared.light);
  if (prepared.ground) this.ground = new Kit(g, prepared.ground);
  if (prepared.terrace) this.terrace = new Kit(g, prepared.terrace);
  if (prepared.rocks) {
   const rocks = portRocks();
   rocks.count = prepared.rocks.colors.length / 3;
   rocks.instanceMatrix.array.set(prepared.rocks.matrices);
   rocks.instanceColor = new T.InstancedBufferAttribute(prepared.rocks.colors, 3);
   this.details.push(rocks);
  }
 }
 tree(x: number, z: number, radius: number, variation: number, form = 0) {
  const size = radius + treeRandom(x, z, radius, variation, form)() * variation;
  this.trees.push(form ? [x, z, size, form] : [x, z, size]);
 }
 random() {
  this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
  return this.seed / 4294967296;
 }
 height(x: number, z: number) {
  return sampleHeight(this.g, x, z, true);
 }
 attach(object: T.Object3D, p: P, yaw = 0) {
  object.position.set(...p);
  object.rotation.y = yaw;
  object.applyMatrix4(this.basis);
  this.details.push(object);
 }
 at(p: P, yaw: number, fn: () => void) {
  const saved = this.basis;
  this.basis = saved.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(...p));
  fn();
  this.basis = saved;
 }
 add(geo: T.BufferGeometry, p: P, color: number, kind: Finish = 'solid', size?: P, rotation?: T.Quaternion) {
  if (kind === 'solid' && (color === glass || color === 0x31404b)) kind = 'glass';
  const matrix = new T.Matrix4();
  if (rotation) matrix.makeRotationFromQuaternion(rotation);
  if (size) matrix.scale(new V(...size));
  matrix.setPosition(...p).premultiply(this.basis);
  this.batches[kind].add(geo, matrix, color);
 }
 box(p: P, size: P, color: number, kind: Finish = 'solid') {
  this.add(unitBox, p, color, kind, size);
 }
 post(p: P, base: number, top: number, h: number, color: number, n = 12, kind: Finish = 'solid') {
  if (base === top && base > 0) return this.add(cylinder(n), p, color, kind, [base, h, base]);
  this.add(new T.CylinderGeometry(top, base, h, n), p, color, kind);
 }
 bar(a: P, b: P, r: number, color: number, n = 7, top = r) {
  const v = new V(...b).sub(new V(...a));
  if (v.length() < 0.0001) return;
  const h = v.length(),
   rotation = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), v.normalize());
  const tapered = top !== r;
  const shape = tapered ? new T.CylinderGeometry(top, r, h, n) : cylinder(n);
  this.add(
   shape,
   new V(...a).lerp(new V(...b), 0.5).toArray(),
   color,
   'solid',
   tapered ? undefined : [r, h, r],
   rotation
  );
 }
 arch(x: number, y: number, z: number, w: number, h: number, pointed = false, fill = glass) {
  const r = w / 2,
   s = h - r * (pointed ? 1.36 : 1);
  const line = new T.Shape();
  line.moveTo(-r, 0);
  line.lineTo(r, 0);
  line.lineTo(r, s);
  if (pointed) {
   line.quadraticCurveTo(r, s + r * 0.74, 0, h);
   line.quadraticCurveTo(-r, s + r * 0.74, -r, s);
  } else line.absarc(0, s, r, 0, Math.PI, false);
  line.lineTo(-r, 0);
  this.add(new T.ShapeGeometry(line, 10), [x, y, z], fill);
  const curve = line.getPoints(10).slice(1);
  const path = new T.CatmullRomCurve3(curve.map(p => new V(p.x, p.y, 0)));
  this.add(new T.TubeGeometry(path, 36, 0.078, 7), [x, y, z + 0.07], stone);
 }
 lamp(x: number, y: number, z: number, h = 3.5) {
  const point = new V(x, y, z).applyMatrix4(this.basis);
  registerLamp(point.x, point.z);
  this.lamps.push([point.x, point.z]);
  this.post([x, y + h / 2, z], 0.074, 0.044, h, iron, 7);
  this.post([x, y + 0.26, z], 0.16, 0.105, 0.53, iron, 8);
  this.post([x, y + h + 0.21, z], 0.136, 0.23, 0.48, 0xffe7bb, 6, 'lamp');
  this.post([x, y + h + 0.51, z], 0.32, 0.06, 0.19, iron, 6);
  this.post([x, y + h + 0.65, z], 0.054, 0.04, 0.12, iron, 6);
 }
 bench(x: number, y: number, z: number, yaw: number) {
  this.at([x, y, z], yaw, () => {
   const a = new V(-0.96, 0, 0).applyMatrix4(this.basis),
    b = new V(0.96, 0, 0).applyMatrix4(this.basis);
   this.seats.push([a.x, a.z, b.x, b.z, a.y + 0.522]);
   for (const s of [-0.7, 0.7]) {
    for (const t of [-0.2, 0.2]) this.box([s, 0.21, t], [0.075, 0.55, 0.07], iron);
    this.bar([s, 0.4, -0.21], [s, 0.98, -0.32], 0.034, iron);
   }
   for (let i = 0; i < 4; i++) this.box([0, 0.49, i * 0.144 - 0.217], [1.92, 0.064, 0.125], oak);
   for (let i = 0; i < 3; i++) this.box([0, 0.67 + i * 0.134, -0.25 - i * 0.029], [1.92, 0.106, 0.048], oak);
  });
 }
 build(name: string, night: {value: number}, pool?: PlaceFinishes) {
  const group = new T.Group();
  group.name = name;
  if (this.details.length) group.add(...this.details);
  if (this.terrace) group.add(winterBare(this.terrace.build(name, night, pool)));
  for (const kind of Object.keys(this.batches) as Finish[]) {
   const baked = this.prepared?.batches[kind];
   const geometry = baked ? new T.BufferGeometry() : this.batches[kind].build();
   if (!geometry) continue;
   if (baked) {
    geometry.setIndex(new T.BufferAttribute(baked.index, 1));
    geometry.setAttribute('position', new T.BufferAttribute(baked.position, 3));
    geometry.setAttribute('normal', new T.BufferAttribute(baked.normal, 3, true));
    geometry.setAttribute('color', new T.BufferAttribute(baked.color, 3, baked.color instanceof Uint16Array));
   }
   const mesh = new T.Mesh(geometry, finish(name, kind, night, pool));
   // These batches use world coordinates, including their bounding spheres.
   if (pool && !name.endsWith(' paving') && (kind === 'solid' || kind === 'pane' || kind === 'glass'))
    mesh.userData.facadeDetail = true;
   mesh.name = name + ' ' + kind;
   mesh.castShadow = !name.endsWith(' paving') && (kind === 'solid' || kind === 'leaves');
   mesh.receiveShadow = true;
   group.add(mesh);
  }
  return group;
 }
}

function finish(name: string, kind: Finish, night: {value: number}, pool?: PlaceFinishes) {
 const paving = name.endsWith(' paving');
 const limestone = limestonePlaces.includes(name.replace(/ afar$/, '')) && kind === 'solid';
 // The Vauseyon motorway spans several crossings on the streets below.
 const deck = name === 'vauseyon paving' && kind === 'asphalt';
 const key = kind + (deck ? '-deck' : paving ? '-paving' : limestone ? (name === 'bcn' ? '-bank' : '-stone') : '');
 const existing = pool?.get(key);
 if (existing) return existing;
 const glazed = kind === 'pane' || kind === 'glass';
 const material = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: glazed ? 0.25 : 0.89});
 material.shadowSide = T.BackSide;
 // Kinds that differ only by the colour of their dusk light share a shader:
 // the colour is passed in.
 const family = glazed ? 'glazed' : kind === 'leaves' || kind === 'asphalt' ? kind : 'plain';
 material.customProgramCacheKey = () => 'place-' + family + paving + limestone;
 const glow = kind === 'lamp' ? [4.65, 2.59, 1.02] : kind === 'pane' ? [0.57, 0.324, 0.169] : undefined;
 material.onBeforeCompile = s => {
  s.uniforms.uDusk = night;
  // Light of its own, and light tinted by its surface.
  s.uniforms.uGlow = {value: new T.Vector3(...(glow ?? [0, 0, 0]))};
  s.uniforms.uTint = {value: new T.Vector3(...(glow ? [0, 0, 0] : [0.14, 0.09, 0.048]))};
  if (kind === 'asphalt') {
   s.uniforms.allowCrossings = {value: !deck};
   s.fragmentShader = 'uniform bool allowCrossings;\n' + s.fragmentShader;
  }
  s.vertexShader =
   'varying vec3 vPlace;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\nvPlace=' +
     (glazed
      ? '(modelMatrix*vec4(position,1.)).xyz;'
      : // Instances of a shared shape keep the surface detail of their own spot.
        'position;\n#ifdef USE_INSTANCING\nvPlace=(instanceMatrix*vec4(position,1.)).xyz;\n#endif')
   );
  if (limestone)
   s.fragmentShader = s.fragmentShader.replace(
    '#include <color_fragment>',
    `
     #include <color_fragment>
     vec3 p=vPlace;
     vec3 face=abs(cross(dFdx(p),dFdy(p)));
     vec2 wall=vec2(${name === 'bcn' ? 'dot(p.xz,vec2(.414,-.9103))' : 'face.x>face.z?p.z:p.x'},p.y);
     vec2 course=wall/vec2(1.23,.525);
     course.x+=.5*mod(floor(course.y),2.);
     vec2 seam=abs(fract(course+.5)-.5);
     vec2 aa=max(fwidth(course),vec2(.001));
     vec2 bed=smoothstep(vec2(.002),vec2(.01)+aa,seam);
     float block=fract(sin(dot(floor(course),vec2(47.32,91.73)))*43758.545);
     float pores=fract(sin(dot(floor(p*39.),vec3(37.2,93.4,12.6)))*43758.545);
     float stone=smoothstep(.08,.28,diffuseColor.r-diffuseColor.b);
     float visible=1.-smoothstep(.07,.34,length(aa));
     diffuseColor.rgb*=1.+stone*(visible*((block-.5)*.135-.24*(1.-bed.x*bed.y)+.036*sin(wall.y*28.+block*3.+sin(wall.x*6.)))
      +.19*(pores-.5)*(1.-smoothstep(.012,.045,length(fwidth(p))))-.035);
    `
   );
  if (paving) s.fragmentShader = groundCover + s.fragmentShader;
  if (kind === 'asphalt')
   s.fragmentShader = s.fragmentShader.replace(
    '#include <color_fragment>',
    `
     #include <color_fragment>
     vec2 roadXZ=vPlace.xz;
     ${asphaltFinish}
     ${paving ? centreAsphalt : ''}
     if(allowCrossings&&tarmac>.5){${crossingPaint}}
     ${
      paving
       ? `
     if(${tint(0x758f45, true)}||${tint(0x778d46, true)})
      diffuseColor.rgb=turf(vColor.rgb,roadXZ,footprint,1.);
     else if(${tint(0x66573d)})
      diffuseColor.rgb=looseGround(vColor.rgb,roadXZ,footprint,0.);
     else if(${tint(0xbdae93)})
      diffuseColor.rgb=looseGround(vColor.rgb,roadXZ,footprint,1.);
     `
       : ''
     }
    `
   );
  // Project staggered courses along vertical quay walls. Skip the joints
  // on Esplanade beds and Jardin walks in the same geometry batch.
  else if (paving)
   s.fragmentShader = s.fragmentShader.replace(
    '#include <color_fragment>',
    `
     #include <color_fragment>
     vec2 roadXZ=vPlace.xz,paver=${seyonGrid};
     vec3 face=abs(cross(dFdx(vPlace),dFdy(vPlace)));
     bool upright=face.y<.05*max(face.x,face.z);
     if(upright)paver=vec2(face.x>face.z?vPlace.z:vPlace.x,vPlace.y)/vec2(1.12,.43);
     ${stoneFinish}
     float span=length(fwidth(vPlace.xz));
     if(${tint(0x6b894a)})
      diffuseColor.rgb=turf(diffuseColor.rgb,vPlace.xz,span,1.);
     else if(${tint(0xc7bda8)})
      diffuseColor.rgb=looseGround(diffuseColor.rgb,vPlace.xz,span,1.);
     else diffuseColor.rgb*=stoneTone*(1.+grain(floor(roadXZ*32.))*.27*(1.-smoothstep(.025,.11,span)));
     if(upright)diffuseColor.rgb*=mix(vec3(.36,.4,.32),vec3(1.),smoothstep(.23,.89,vPlace.y+.12*noise));
    `
   );
  s.fragmentShader =
   'varying vec3 vPlace;uniform float uDusk;uniform vec3 uGlow,uTint;\n' +
   s.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>
      totalEmissiveRadiance+=uDusk*uGlow+uDusk*diffuseColor.rgb*uTint*(.72+.45*max(0.,inverseTransformDirection(normal,viewMatrix).y));
    `
   );
  if (glazed)
   s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + glazing).replace(
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>
      totalEmissiveRadiance+=windowSky(vPlace,inverseTransformDirection(normal,viewMatrix),uDusk);`
   );
  if (!glazed && !paving && kind !== 'asphalt') patina(s, 'vPlace', '1.', kind === 'leaves');
 };
 if (kind === 'asphalt') crossingUniform(material);
 if (paving) litGround(material);
 pool?.set(key, material);
 return material;
}

// Project onto the straight Pury and Hôpital axes between junctions.
// Infer gutter tone, the lighter bus pad and a darker longitudinal repair.
const centreAsphalt = `
 bool bus=${tint(0x757471)};
 if(bus||${tint(0x686868)}){
  vec2 d=roadXZ-(bus?vec2(28,71.6):vec2(297,-226.065));
  vec2 n=normalize(bus?vec2(39,15):vec2(33.51,58.33));
  float u=abs(dot(d,vec2(n.y,-n.x))),v=dot(d,n);
  float a=bus?4.5:2.66;
  if(u<13.&&abs(v)<a){
   float w=max(.01,footprint);
   float r=max(u-8.,bus?abs(v)-4.:abs(v-1.42)-.41);
   diffuseColor.rgb*=1.+(1.-smoothstep(.08,.42,w))*smoothstep(0.,2.,13.-u)*
    ((bus?.14:-.21)*(1.-smoothstep(-w,w,r))-.22*smoothstep(a-.2-w,a-.2+w,abs(v)));
  }
 }`;
