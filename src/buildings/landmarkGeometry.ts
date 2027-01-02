import * as THREE from 'three';
import {milestone33Porch} from './milestone33Porch';
import {packColors, packNormals} from '../rendering/vertexStorage';
import type {WindowOpening} from './windowOpenings';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export interface FacadeChart {
 normal: number[];
 tangent: number[];
 p0: number[];
 minU: number;
 maxU: number;
 minY: number;
 maxY: number;
 triangles: number[][][];
}
type DetailMaterial = 'stone' | 'glass' | 'metal' | 'wood' | 'recess';
interface WindowOptions {
 pointed?: boolean;
 mullions?: number;
 border?: number;
}

function world(face: FacadeChart, u: number, y: number, depth = 0) {
 return new THREE.Vector3(...(face.p0 as [number, number, number]))
  .addScaledVector(new THREE.Vector3(...(face.tangent as [number, number, number])), u)
  .add(new THREE.Vector3(0, y - face.minY, 0))
  .addScaledVector(new THREE.Vector3(...(face.normal as [number, number, number])), depth);
}

/** Point inclusion in the actual measured wall triangles, not only its rectangle. */
export function containsFacet(face: FacadeChart, u: number, y: number): boolean {
 const point = world(face, u, y);
 return face.triangles.some(vertices => {
  const [a, b, c] = vertices.map(p => new THREE.Vector3(...(p as [number, number, number])));
  const bary = THREE.Triangle.getBarycoord(point, a, b, c, new THREE.Vector3());
  return bary !== null && bary.x >= -0.0001 && bary.y >= -0.0001 && bary.z >= -0.0001;
 });
}

export function fitsFacet(face: FacadeChart, u: number, bottom: number, width: number, height: number): boolean {
 // Sample corners, edges and interior: a wall can be concave or have a stepped top.
 for (const dx of [-0.5, -0.25, 0, 0.25, 0.5])
  for (const dy of [0, 0.25, 0.5, 0.75, 1]) {
   if (!containsFacet(face, u + dx * width, bottom + dy * height)) return false;
  }
 return true;
}

function arch(width: number, height: number, pointed: boolean): THREE.Shape {
 const s = new THREE.Shape(),
  r = width / 2,
  shoulder = height - (pointed ? width * 0.7 : r);
 s.moveTo(-r, 0);
 s.lineTo(r, 0);
 s.lineTo(r, shoulder);
 if (pointed) {
  s.quadraticCurveTo(r * 0.75, height * 0.88, 0, height);
  s.quadraticCurveTo(-r * 0.75, height * 0.88, -r, shoulder);
 } else {
  s.absarc(0, shoulder, r, 0, Math.PI, false);
 }
 s.lineTo(-r, 0);
 return s;
}

/** Batches architectural fittings and records apertures for the Château render shell. */
export class LandmarkDetails {
 public counters = {windows: 0, roses: 0, boxes: 0, crosses: 0, geometries: 0, belfries: 0, portals: 0, shutters: 0};
 readonly openings: WindowOpening[] = [];
 constructor(private readonly recessed = false) {}

 private parts: Record<DetailMaterial, THREE.BufferGeometry[]> = {
  stone: [],
  glass: [],
  metal: [],
  wood: [],
  recess: []
 };

 private add(
  geometry: THREE.BufferGeometry,
  face: FacadeChart,
  u: number,
  y: number,
  depth: number,
  kind: DetailMaterial
 ) {
  const tangent = new THREE.Vector3(...(face.tangent as [number, number, number])).negate();
  const normal = new THREE.Vector3(...(face.normal as [number, number, number]));
  const matrix = new THREE.Matrix4().makeBasis(tangent, new THREE.Vector3(0, 1, 0), normal);
  matrix.setPosition(world(face, u, y, depth));
  geometry.applyMatrix4(matrix);
  this.parts[kind].push(geometry.index ? geometry.toNonIndexed() : geometry);
  this.counters.geometries++;
 }

 box(
  face: FacadeChart,
  u: number,
  y: number,
  width: number,
  height: number,
  depth: number,
  material: DetailMaterial,
  offset = 0.01
 ) {
  this.add(new THREE.BoxGeometry(width, height, depth), face, u, y, depth / 2 + offset, material);
  this.counters.boxes++;
 }

 beam(a: THREE.Vector3, b: THREE.Vector3, r: number, kind: DetailMaterial) {
  const axis = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r, r, axis.length(), 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()));
  g.translate(...a.clone().lerp(b, 0.5).toArray());
  this.parts[kind].push(g.toNonIndexed());
  this.counters.geometries++;
 }

 chimney(x: number, y: number, z: number, height: number) {
  for (const [dy, w, h, d, kind] of [
   [height / 2 - 0.4, 1.07, height + 0.8, 0.77, 'stone'],
   [height - 0.21, 1.2, 0.12, 0.92, 'wood'],
   [height, 1.32, 0.17, 1.03, 'stone'],
   [height + 0.13, 1.17, 0.09, 0.91, 'metal']
  ] as const) {
   const box = new THREE.BoxGeometry(w, h, d);
   box.rotateY(0.47);
   box.translate(x, y + dy, z);
   this.parts[kind].push(box.toNonIndexed());
   this.counters.geometries++;
  }
 }

 portal(face: FacadeChart, u: number, y: number, width: number, height: number, pointed: boolean) {
  this.counters.portals++;
  for (let i = 3; i >= 0; i--) {
   const extra = i * 0.26;
   this.add(
    new THREE.ExtrudeGeometry(arch(width + extra, height + extra * 0.65, pointed), {
     depth: 0.08,
     bevelEnabled: false,
     curveSegments: 12
    }),
    face,
    u,
    y,
    0.04 + (3 - i) * 0.09,
    i === 0 ? 'wood' : i === 2 ? 'recess' : 'stone'
   );
  }
  for (let k = -5; k <= 5; k++) {
   const h = height - width * 0.7 * Math.pow(Math.abs(k) / 5, 1.65);
   this.box(face, u + (k * width) / 11, y + h / 2, k === 0 ? 0.055 : 0.014, h, 0.022, 'recess', 0.39);
  }
  for (const sign of [-1, 1]) {
   for (const level of [0.16, 0.58])
    this.box(face, u + sign * width * 0.28, y + height * level, width * 0.38, 0.078, 0.04, 'metal', 0.415);
   this.box(face, u + sign * 0.12, y + 1.2, 0.075, 0.26, 0.09, 'metal', 0.41);
   const jamb = u + sign * (width * 0.5 + 0.33),
    h = height - width * 0.64;
   this.box(face, jamb, y + h / 2, 0.34, h, 0.55, 'stone');
   for (const level of [0.22, h]) this.box(face, jamb, y + level, 0.53, 0.28, 0.64, 'stone');
  }
 }

 belfry(face: FacadeChart) {
  this.counters.belfries++;
  for (const s of [-1, 1]) {
   for (const y of [60.2, 63.08, 67.8]) {
    this.box(face, 2.76 * s, y, 0.53, 0.21, 0.42, 'stone');
    this.box(face, 2.76 * s, y - 0.18, 0.44, 0.15, 0.32, 'stone');
   }
  }
  for (let j = -5; j <= 5; j++) {
   this.box(face, j * 0.49, 67.64, 0.23, 0.33, 0.36, 'stone');
   this.box(face, j * 0.49, 67.44, 0.16, 0.14, 0.26, 'stone');
  }
  this.add(new THREE.ShapeGeometry(arch(4.1, 4.9, true)), face, 0, 60.5, 0.045, 'recess');
  for (const i of [-1, 0, 1]) {
   const h = i === 0 ? 3.28 : 2.85;
   this.add(new THREE.ShapeGeometry(arch(0.94, h, false)), face, i * 1.13, 60.54, 0.08, 'glass');
   for (let j = 0; j < 7; j++) this.box(face, i * 1.13, 60.8 + j * 0.29, 0.91, 0.075, 0.12, 'metal', 0.09);
  }
  for (const sign of [-1, 1]) {
   for (const x of [0.565, 1.71]) {
    this.box(face, sign * x, 61.73, 0.17, 2.54, 0.29, 'stone');
    this.box(face, sign * x, 62.95, 0.29, 0.18, 0.36, 'stone');
   }
   this.box(face, sign * 2.76, 64.35, 0.34, 7.74, 0.25, 'stone');
  }
  for (const y of [60.4, 67.96, 68.24]) this.box(face, 0, y, 6.28, 0.18, 0.37, 'stone');

  for (let i = -3; i <= 3; i++)
   this.add(new THREE.ShapeGeometry(arch(0.51, 0.48, false)), face, i * 0.68, 66.61, 0.045, 'recess');
  const curve = new THREE.QuadraticBezierCurve3(
   new THREE.Vector3(-2.13, 2.3, 0),
   new THREE.Vector3(-2.1, 3.8, 0),
   new THREE.Vector3(0, 5.02, 0)
  );
  for (const side of [-1, 1]) {
   const g = new THREE.TubeGeometry(curve, 12, 0.125, 6);
   g.scale(side, 1, 1);
   this.add(g, face, 0, 60.5, 0.19, 'stone');
  }
 }

 courtyardFlowers(face: FacadeChart, u: number, y: number, width: number) {
  this.box(face, u, y - 0.07, width, 0.17, 0.26, 'wood', 0.22);
  const bloom = (x: number, dy: number, r: number, color: number) => {
   const geo = new THREE.IcosahedronGeometry(r);
   const values = new Float32Array(geo.attributes.position.count * 3),
    tone = new THREE.Color(color);
   for (let j = 0; j < values.length; j += 3) tone.toArray(values, j);
   geo.setAttribute('color', new THREE.BufferAttribute(values, 3));
   this.add(geo, face, u + x, y + dy, 0.48, 'stone');
  };
  for (let i = 0; i < 22; i++) {
   const x = width * ((i + 0.5) / 22 - 0.5),
    dy = 0.065 + 0.054 * Math.sin(1.94 * i + u);
   bloom(x, dy, 0.107, i % 2 ? 0x4e6929 : 0x294723);
   bloom(x, dy + 0.09, 0.058, i % 3 ? 0xb52224 : 0xe25331);
  }
 }

 courtyardGate(face: FacadeChart, u: number, y: number) {
  this.portal(face, u, y, 2.02, 3.17, false);
  // Radial stone joints around the round-headed timber door.
  const spring = y + 2.16;
  for (let i = 0; i < 17; i++) {
   const angle = Math.PI / 17;
   const block = new THREE.RingGeometry(1.045, i === 8 ? 1.49 : 1.38, 4, 1, i * angle + 0.006, angle - 0.012);
   this.add(block, face, u, spring, 0.413, 'stone');
  }
  for (const side of [-1, 1]) {
   for (let j = 0; j < 6; j++) this.box(face, u + side * 1.25, y + 0.18 + j * 0.36, 0.345, 0.346, 0.565, 'stone');
   for (const h of [0.53, 1.84]) {
    this.box(face, u + side * 0.62, y + h, 0.72, 0.062, 0.06, 'metal', 0.422);
    for (const dx of [0.38, 0.67, 0.88]) this.box(face, u + side * dx, y + h, 0.056, 0.097, 0.046, 'metal', 0.48);
   }
   this.add(new THREE.TorusGeometry(0.081, 0.016, 6, 16), face, u + side * 0.15, y + 1.16, 0.522, 'metal');
  }
  this.box(face, u, y + 0.023, 2.82, 0.12, 0.68, 'stone');
 }

 private aperture(face: FacadeChart, u: number, y: number, contour: THREE.Vector2[], front = 0.015) {
  const ring = contour.map(p => new THREE.Vector2(u + p.x, y + p.y));
  if (ring[0].distanceToSquared(ring[ring.length - 1]) < 1e-10) ring.pop();
  if (THREE.ShapeUtils.isClockWise(ring)) ring.reverse();
  this.openings.push({face, ring});
  // Return the stone from the wall surface to the glass, including the sill.
  const positions: number[] = [];
  for (let i = 0; i < ring.length; i++) {
   const a = ring[i],
    b = ring[(i + 1) % ring.length];
   for (const p of [
    [a, front],
    [b, front],
    [b, -0.315],
    [a, front],
    [b, -0.315],
    [a, -0.315]
   ] as const)
    positions.push(...world(face, p[0].x, p[0].y, p[1]).toArray());
  }
  const mesh = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  mesh.computeVertexNormals();
  this.parts.stone.push(mesh);
 }

 casement(
  face: FacadeChart,
  u: number,
  y: number,
  w: number,
  h: number,
  shutters: boolean,
  cross = false,
  front = 0.035
 ) {
  this.counters.windows++;
  this.aperture(
   face,
   u,
   y,
   [
    new THREE.Vector2(-w / 2, 0),
    new THREE.Vector2(w / 2, 0),
    new THREE.Vector2(w / 2, h),
    new THREE.Vector2(-w / 2, h)
   ],
   front
  );
  const trim = 0.135;
  const rimDepth = front + 0.075;
  this.box(face, u, y + h / 2, w + 0.014, h + 0.014, 0.027, 'glass', -0.32);
  for (const side of [-1, 1]) {
   this.box(face, u + (side * (w + trim)) / 2, y + h / 2, trim, h + 0.09, rimDepth, 'stone', -0.018);
   this.box(face, u + side * (w / 2 - 0.041), y + h / 2, 0.074, h, 0.051, 'wood', -0.272);
   if (cross) this.box(face, u + side * w * 0.259, y + h / 2, 0.022, h, 0.021, 'metal', -0.258);
   if (shutters) this.shutter(face, u + side * (w * 0.75 + 0.21), y + h / 2, w * 0.49, h);
  }
  for (const at of [0.027, h - 0.025]) this.box(face, u, y + at, w, 0.056, 0.051, 'wood', -0.272);
  this.box(face, u, y + h / 2, cross ? 0.14 : 0.075, h, 0.153, 'stone', -0.184);
  for (const at of [0.19, 0.39, 0.64, 0.83]) {
   const transom = cross && at === 0.64;
   this.box(
    face,
    u,
    y + h * at,
    w,
    transom ? 0.128 : 0.022,
    transom ? 0.158 : 0.028,
    transom ? 'stone' : 'wood',
    transom ? -0.178 : -0.261
   );
  }
  this.box(face, u, y + h + 0.072, w + 0.29, 0.145, rimDepth, 'stone', -0.018);
  this.box(face, u, y - 0.069, w + 0.36, 0.137, front + 0.17, 'stone', -0.017);
  this.box(face, u, y - 0.153, w + 0.29, 0.047, front + 0.12, 'stone', -0.014);
 }

 archedWindow(
  face: FacadeChart,
  u: number,
  bottom: number,
  width: number,
  height: number,
  options: WindowOptions = {}
 ) {
  const border = options.border ?? 0.18;
  const outer = arch(width + border * 2, height + border * 2, !!options.pointed);
  const inner = arch(width, height, !!options.pointed);
  if (this.recessed) this.aperture(face, u, bottom, inner.getPoints(12), 0.055);
  const hole = new THREE.Path(
   inner
    .getPoints(24)
    .map(p => new THREE.Vector2(p.x, p.y + border))
    .reverse()
  );
  outer.holes.push(hole);
  this.add(
   new THREE.ExtrudeGeometry(outer, {depth: this.recessed ? 0.089 : 0.235, bevelEnabled: false, curveSegments: 12}),
   face,
   u,
   bottom - border,
   0.046,
   'stone'
  );
  if (height > 1.25 && width > 0.65) {
   const lip = Math.min(0.085, border * 0.5);
   const reveal = arch(width + 0.02, height + 0.02, !!options.pointed);
   const inset = arch(width - 2 * lip, height - 2 * lip, !!options.pointed);
   reveal.holes.push(
    new THREE.Path(
     inset
      .getPoints(8)
      .map(p => new THREE.Vector2(p.x, p.y + lip + 0.01))
      .reverse()
    )
   );
   this.add(
    new THREE.ExtrudeGeometry(reveal, {depth: 0.098, curveSegments: 8, bevelEnabled: false}),
    face,
    u,
    bottom - 0.01,
    0.052,
    'stone'
   );
  }
  this.add(new THREE.ShapeGeometry(inner, 18), face, u, bottom, this.recessed ? -0.294 : 0.028, 'glass');
  this.box(face, u, bottom - 0.09, width + border * 2 + 0.2, 0.14, 0.35, 'stone');
  const count = options.mullions ?? 1;
  for (let i = 1; i <= count; i++)
   this.box(
    face,
    u - width / 2 + (width * i) / (count + 1),
    bottom + height * 0.4,
    0.07,
    height * 0.8,
    0.075,
    'stone',
    this.recessed ? -0.24 : 0.01
   );
  if (height > 2.5) {
   for (let dy = 0.53; dy < height - width * 0.56; dy += 0.58)
    this.box(face, u, bottom + dy, width, 0.04, 0.055, 'metal');
   for (const sign of [-1, 1]) this.box(face, u + sign * (width / 2 + 0.08), bottom + 0.17, 0.31, 0.32, 0.33, 'stone');
  }
  this.counters.windows++;
 }

 private shutter(face: FacadeChart, u: number, y: number, width: number, height: number) {
  this.counters.shutters++;
  this.box(face, u, y, width, height, 0.105, 'wood');
  const geo = new THREE.PlaneGeometry(width, height, 2, 9).toNonIndexed();
  const positions = geo.attributes.position,
   colors: number[] = [];
  for (let i = 0; i < positions.count; i++) {
   const v = positions.getY(i);
   if (Math.abs(v) < height * 0.49) positions.setY(i, v + (Math.abs(positions.getX(i)) < 0.01 ? -0.105 : 0.105));
   const c = new THREE.Color(Math.floor(i / 12) % 2 === 0 ? 0xb22219 : 0xfff7df);
   colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  this.add(geo, face, u, y, 0.13, 'wood');
  for (const sign of [-1, 1]) {
   this.box(face, u + sign * (width / 2 - 0.016), y, 0.032, height, 0.025, 'wood', 0.107);
   this.box(face, u, y + sign * height * 0.37, width, 0.045, 0.035, 'metal', 0.135);
   for (const dx of [-0.36, 0.36])
    this.box(face, u + dx * width, y + sign * height * 0.37, 0.028, 0.028, 0.014, 'metal', 0.171);
  }
 }

 /** Profile of the M23 corbel from the supplied Blender model, fitted
  * to the measured gallery width and height. */
 hochbergCorbel(face: FacadeChart, u: number, y: number, w: number) {
  const profile = [
   [0, 0],
   [0.175, 0],
   [0.195, 0.09],
   [0.105, 0.14],
   [0.105, 0.24],
   [0.195, 0.31],
   [0.225, 0.42],
   [0.295, 0.47],
   [0.295, 0.54],
   [0, 0.54]
  ];
  const shape = new THREE.Shape(profile.map(([depth, height]) => new THREE.Vector2(depth * 1.8, height * 1.17)));
  const geo = new THREE.ExtrudeGeometry(shape, {depth: w, bevelEnabled: false});
  geo.rotateY(-Math.PI / 2).translate(w / 2, 0, 0);
  this.add(geo, face, u, y, 0.1, 'stone');
 }

 blindArch(face: FacadeChart, u: number, y: number, w: number, h: number) {
  // The pointed recess is behind the projecting stone piers, not a raised ornament.
  this.add(new THREE.ShapeGeometry(arch(w, h, true)), face, u, y, 0.17, 'recess');
  const rim = new THREE.Shape();
  rim.moveTo(-w * 0.81, 0);
  rim.lineTo(-w * 0.5, 0);
  const cut = arch(w, h, true).getPoints(8).slice(1, -1);
  for (const p of cut.reverse()) rim.lineTo(p.x, p.y);
  rim.lineTo(w * 0.5, 0);
  rim.lineTo(w * 0.81, 0);
  rim.lineTo(w * 0.81, h + 0.1);
  rim.lineTo(-w * 0.81, h + 0.1);
  rim.closePath();
  this.add(new THREE.ExtrudeGeometry(rim, {depth: 0.16, bevelEnabled: false}), face, u, y, 0.12, 'stone');
 }

 private roseSurround(face: FacadeChart, u: number, y: number, r: number, count: number) {
  // Radial ashlar blocks, with a continuous recessed bed behind the joints.
  const pitch = (2 * Math.PI) / count;
  this.add(new THREE.RingGeometry(r - 0.03, r + 0.3, count * 4), face, u, y, 0.045, 'recess');
  for (let i = 0; i < count; i++) {
   const a = i * pitch,
    b = a + pitch - 0.007;
   const block = new THREE.Shape();
   block.absarc(0, 0, r + 0.3, a, b, false);
   block.absarc(0, 0, r + 0.01, b, a, true);
   block.closePath();
   this.add(
    new THREE.ExtrudeGeometry(block, {depth: 0.183 + 0.009 * Math.sin(i * 17), curveSegments: 2, bevelEnabled: false}),
    face,
    u,
    y,
    0.052,
    'stone'
   );
  }
  this.add(new THREE.TorusGeometry(r + 0.29, 0.043, 6, 96), face, u, y, 0.234, 'stone');
  this.add(new THREE.TorusGeometry(r + 0.092, 0.066, 8, 96), face, u, y, 0.257, 'stone');
 }

 westRose(face: FacadeChart, u: number, y: number, r: number) {
  this.counters.roses++;
  this.add(new THREE.CircleGeometry(r, 96), face, u, y, 0.035, 'glass');
  for (const [radius, bead, depth] of [
   [r, 0.095, 0.13],
   [r - 0.15, 0.049, 0.11],
   [0.42, 0.062, 0.13]
  ]) {
   this.add(new THREE.TorusGeometry(radius, bead, 8, 72), face, u, y, depth, 'stone');
  }
  this.roseSurround(face, u, y, r, 32);
  for (let i = 0; i < 8; i++) {
   const a = (i * Math.PI) / 4;
   const profile = new THREE.Shape();
   profile.moveTo(0.42, 0);
   profile.bezierCurveTo(0.77, -0.23, 1.17, -0.52, 1.45, -0.52);
   profile.bezierCurveTo(2.09, -0.52, 2.09, 0.52, 1.45, 0.52);
   profile.bezierCurveTo(1.17, 0.52, 0.77, 0.23, 0.42, 0);
   const line = new THREE.CatmullRomCurve3(
    profile
     .getPoints(10)
     .slice(1)
     .map(p => new THREE.Vector3(p.x, p.y, 0)),
    true
   );
   this.add(new THREE.TubeGeometry(line, 36, 0.047, 6).rotateZ(a), face, u, y, 0.125, 'stone');
   const joint = new THREE.SphereGeometry(0.084, 8, 6).translate(0.42, 0, 0).rotateZ(a);
   this.add(joint, face, u, y, 0.15, 'stone');
  }
 }

 westPortal(face: FacadeChart, u: number, y: number) {
  this.counters.portals++;
  this.add(new THREE.ShapeGeometry(arch(3.67, 5.12, true)), face, u, y, 0.042, 'recess');
  this.add(new THREE.ShapeGeometry(arch(2.72, 4.47, true)), face, u, y, 0.06, 'wood');
  for (let i = -5; i <= 5; i++) {
   const h = 4.39 - 1.55 * Math.pow(Math.abs(i) / 5, 1.5);
   this.box(face, u + i * 0.24, y + h / 2, i === 0 ? 0.049 : 0.013, h, 0.018, 'recess', 0.069);
  }
  for (const side of [-1, 1]) {
   for (const level of [0.61, 2.22]) {
    this.box(face, u + side * 0.89, y + level, 0.82, 0.067, 0.048, 'metal', 0.08);
    for (const dx of [0.56, 0.79, 1.08]) this.box(face, u + side * dx, y + level, 0.064, 0.125, 0.04, 'metal', 0.13);
   }
   this.add(new THREE.TorusGeometry(0.092, 0.019, 6, 16), face, u + side * 0.17, y + 1.16, 0.143, 'metal');
  }
  for (let i = 0; i < 4; i++) {
   const w = 2.92 + i * 0.31,
    h = 4.61 + i * 0.23;
   const points = arch(w, h, true)
    .getPoints(22)
    .slice(1)
    .map(p => new THREE.Vector3(p.x, p.y, 0));
   const moulding = new THREE.CatmullRomCurve3(points);
   this.add(new THREE.TubeGeometry(moulding, 72, 0.078, 8), face, u, y, 0.117 + i * 0.09, 'stone');
   for (const side of [-1, 1]) {
    const x = u + (side * w) / 2;
    for (const dy of [0.22, h - w * 0.7]) this.box(face, x, y + dy, 0.21, 0.21, 0.26 + i * 0.09, 'stone');
   }
  }
 }

 // South-west porch. Layered arch profiles keep the surveyed shell intact.
 sidePorch(face: FacadeChart, u: number, y: number) {
  this.counters.portals++;
  for (const [w, h, z, kind] of [
   [2.51, 4.54, 0.09, 'stone'],
   [2.23, 4.36, 0.15, 'recess'],
   [1.98, 4.18, 0.19, 'stone'],
   [1.82, 4.04, 0.23, 'recess']
  ] as const) {
   this.add(new THREE.ExtrudeGeometry(arch(w, h, true), {depth: 0.036, bevelEnabled: false}), face, u, y, z, kind);
  }
  // The source Blender stone voussoir band fits the existing surveyed porch.
  // Keep the original dark inner vestibule and stairs, but use the actual
  // source band and mortar profiles instead of a flat outer arch.
  for (const part of milestone33Porch) {
   const geometry = new THREE.BufferGeometry();
   geometry.setAttribute('position', new THREE.Float32BufferAttribute(part.p, 3));
   geometry.setIndex(Array.from(part.i));
   geometry.scale(2.51, 4.54, 0.19);
   geometry.computeVertexNormals();
   this.add(geometry, face, u, y, 0.32, part.kind);
  }
  for (const s of [-1, 1]) {
   this.box(face, u + 1.04 * s, y + 1.3, 0.17, 2.6, 0.33, 'stone');
   this.box(face, u + 1.04 * s, y + 2.62, 0.27, 0.15, 0.38, 'stone');
  }
  for (let i = 0; i < 3; i++) this.box(face, u, y - 0.09 - i * 0.14, 2.45 + i * 0.14, 0.17, 0.57 + i * 0.3, 'stone');
  this.archedWindow(face, u, 54.12, 0.86, 2.24, {mullions: 0, border: 0.12});
 }

 terraceEntrance(wall: FacadeChart) {
  // Align to the M18 stair axis. The lower survey wall projects ahead
  // of the upper face, so bridge their join with a continuous stone surround.
  const doorPoint = new THREE.Vector3(-86.517, 0, -181.352);
  const u = doorPoint.sub(new THREE.Vector3().fromArray(wall.p0)).dot(new THREE.Vector3().fromArray(wall.tangent));
  const y = 31.42;
  for (const [w, h, depth, thickness, kind] of [
   [1.22, 2.09, 0.11, 0.24, 'stone'],
   [1.01, 1.94, 0.352, 0.015, 'recess'],
   [0.91, 1.87, 0.369, 0.016, 'wood']
  ] as const) {
   this.add(
    new THREE.ExtrudeGeometry(arch(w, h, false), {
     depth: thickness,
     bevelEnabled: false,
     curveSegments: 12
    }),
    wall,
    u,
    y,
    depth,
    kind
   );
  }
  for (let i = -3; i <= 3; i++) {
   const h = 1.855 - Math.abs(i) * 0.055;
   this.box(wall, u + i * 0.114, y + h / 2, 0.009, h, 0.006, 'recess', 0.385);
  }
  this.box(wall, u, y - 0.022, 1.19, 0.09, 0.33, 'stone', 0.13);
  for (const h of [0.36, 1.33]) this.box(wall, u - 0.198, y + h, 0.43, 0.032, 0.016, 'metal', 0.385);
  this.box(wall, u + 0.27, y + 0.94, 0.05, 0.09, 0.038, 'metal', 0.385);

  // The adjacent hexagonal tourelle keeps the surveyed shaft and tiled roof.
  const turretFace = {...wall, p0: [-82.435, 0, -178], minY: 0, tangent: [0, 0, -1], normal: [-1, 0, 0]};
  this.box(turretFace, -0.11, 33.84, 0.43, 0.68, 0.042, 'recess');
  this.box(turretFace, -0.11, 33.49, 0.54, 0.083, 0.15, 'stone');
  this.box(turretFace, -0.11, 34.205, 0.55, 0.075, 0.11, 'stone');
  const eaves = {...turretFace, p0: [-81.438, 0, -177.983], tangent: [-1, 0, 0], normal: [0, 0, 1]};
  // A thin flashing sits beneath the flared tiles.
  this.add(new THREE.CylinderGeometry(1.31, 1.23, 0.067, 6).rotateY(-0.017), eaves, 0, 37.15, 0, 'metal');
  const pole = new THREE.Vector3(-81.438, 40.54, -177.983);
  this.beam(pole, pole.clone().add(new THREE.Vector3(0, 0.67, 0)), 0.016, 'metal');
  this.add(new THREE.SphereGeometry(0.055, 9, 6), eaves, 0, 40.78, 0, 'metal');
  const vane = new THREE.Shape()
   .moveTo(0, 0)
   .lineTo(0.27, -0.025)
   .lineTo(0.22, 0.065)
   .lineTo(0.27, 0.16)
   .lineTo(0, 0.14)
   .closePath();
  vane.holes.push(
   new THREE.Path().moveTo(0.065, 0.027).lineTo(0.155, 0.038).lineTo(0.16, 0.099).lineTo(0.065, 0.094).closePath()
  );
  this.add(
   new THREE.ExtrudeGeometry(vane, {depth: 0.012, bevelEnabled: false}).rotateY(-0.42),
   eaves,
   0,
   41.02,
   0,
   'metal'
  );
 }

 stairTurret(face: FacadeChart, u: number) {
  // Half-round shaft with stepped string courses and an octagonal lantern.
  const drum = (y: number, h: number, r: number, segments = 24) => {
   this.add(new THREE.CylinderGeometry(r, r, h, segments), face, u, y, 0, 'stone');
  };
  for (const y of [43.32, 46.4, 49.55, 52.7, 55.85, 57.16]) drum(y, 0.093, 1.18);
  for (let j = 0; j < 4; j++) {
   this.box(face, u, 45.09 + j * 3.13, 0.135, 0.89, 0.057, 'recess', 1.12);
  }
  drum(57.27, 0.24, 1.26, 24);
  for (let i = -2; i <= 2; i++) {
   const a = (i * Math.PI) / 6;
   const slot = new THREE.ShapeGeometry(arch(0.25, 2.42, false));
   slot.translate(0, 0, 1.16).rotateY(a);
   this.add(slot, face, u, 57.77, 0, 'recess');
  }
  drum(60.71, 0.19, 1.23, 24);
 }

 // The small opening above the west rose is a quatrefoil, without spokes.
 quatrefoil(face: FacadeChart, u: number, y: number) {
  const outline = new THREE.Shape();
  for (let i = 0; i < 4; i++) {
   const a = (i * Math.PI) / 2;
   outline.absarc(0.21 * Math.cos(a), 0.21 * Math.sin(a), 0.21, a - Math.PI / 2, a + Math.PI / 2, false);
  }
  this.add(new THREE.ShapeGeometry(outline, 10), face, u, y, 0.042, 'glass');
  const edge = outline
   .getPoints(10)
   .slice(0, -1)
   .map(p => new THREE.Vector3(p.x, p.y, 0));
  this.add(
   new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 80, 0.046, 6, true),
   face,
   u,
   y,
   0.126,
   'stone'
  );
 }

 roseWindow(face: FacadeChart, u: number, centerY: number, radius: number) {
  if (radius > 1) {
   // Retain the six-lobed outline. Recessed coloured segments leave
   // narrow gaps over a continuous dark lead backing.
   this.add(new THREE.CircleGeometry(radius, 72), face, u, centerY, 0.03, 'metal');
   const palette = [0x304e72, 0x743540, 0x26626a, 0x3f3960, 0x925930, 0x274668];
   const pane = (geometry: THREE.BufferGeometry, rgb: number) => {
    const count = geometry.attributes.position.count,
     values = new Float32Array(3 * count);
    const color = new THREE.Color(rgb);
    for (let i = 0; i < count; i++) color.toArray(values, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(values, 3));
    geometry.setAttribute('aRoom', new THREE.BufferAttribute(new Float32Array(count).fill(-1), 1));
    this.add(geometry, face, u, centerY, 0.055, 'glass');
   };
   pane(new THREE.CircleGeometry(0.12, 20), 0xb28142);
   for (const [inner, outer, n, shift] of [
    [0.134, 0.36, 12, 0],
    [0.39, 0.78, 18, 1],
    [0.799, 1.2, 24, 0],
    [1.22, 1.64, 36, 1],
    [1.66, 1.9, 48, 0]
   ]) {
    const arc = (2 * Math.PI) / n;
    for (let i = 0; i < n; i++) {
     const gap = 0.019 / outer;
     const hue = ((i % (n / 6)) + shift * 2) % palette.length;
     pane(new THREE.RingGeometry(inner, outer, 4, 1, (i + 0.5 * shift) * arc, arc - gap), palette[hue]);
    }
   }
   for (const [r, bead] of [
    [radius, 0.094],
    [radius * 0.865, 0.067],
    [radius * 0.2, 0.061]
   ]) {
    this.add(new THREE.TorusGeometry(r, bead, 7, 72), face, u, centerY, 0.154, 'stone');
   }
   this.roseSurround(face, u, centerY, radius, 36);
  } else this.add(new THREE.CircleGeometry(radius, 48), face, u, centerY, 0.035, 'glass');
  for (const r of [radius, radius * 0.87, radius * 0.2]) {
   this.add(new THREE.RingGeometry(r - 0.075, r + 0.075, 48), face, u, centerY, 0.1, 'stone');
  }
  for (let i = 0; i < 6; i++) {
   const angle = (i * Math.PI) / 3;
   const center = new THREE.Vector2(Math.cos(angle), Math.sin(angle)).multiplyScalar(radius * 0.48);
   const curve = new THREE.EllipseCurve(center.x, center.y, radius * 0.32, radius * 0.16, 0, Math.PI * 2, false, angle);
   const path = new THREE.CatmullRomCurve3(
    curve.getPoints(28).map(p => new THREE.Vector3(p.x, p.y, 0)),
    true
   );
   this.add(new THREE.TubeGeometry(path, 28, 0.045, 5, true), face, u, centerY, 0.12, 'stone');
   const spoke = new THREE.BoxGeometry(radius * 0.67, 0.065, 0.08);
   spoke.rotateZ(angle);
   spoke.translate(Math.cos(angle) * radius * 0.51, Math.sin(angle) * radius * 0.51, 0);
   this.add(spoke, face, u, centerY, 0.13, 'stone');
  }
  this.counters.roses++;
 }

 cross(x: number, y: number, z: number, height: number) {
  const vertical = new THREE.BoxGeometry(height * 0.055, height, height * 0.055);
  vertical.translate(x, y + height * 0.5, z);
  const horizontal = new THREE.BoxGeometry(height * 0.48, height * 0.055, height * 0.055);
  horizontal.translate(x, y + height * 0.72, z);
  this.parts.metal.push(vertical.toNonIndexed(), horizontal.toNonIndexed());
  this.counters.crosses++;
 }

 build(): THREE.Group {
  const group = new THREE.Group();
  const colors: Record<DetailMaterial, number> = {
   stone: 0xc7a569,
   glass: 0x233441,
   wood: 0x59321c,
   metal: 0x454342,
   recess: 0x37291e
  };
  for (const kind of Object.keys(this.parts) as DetailMaterial[]) {
   const parts = this.parts[kind];
   if (!parts.length) continue;
   // Every batch must have identical attributes, including colored shutters.
   const tint = new THREE.Color(colors[kind]);
   for (const geometry of parts) {
    if (kind === 'glass' && !geometry.hasAttribute('aRoom')) {
     geometry.computeBoundingSphere();
     const {x, y, z} = geometry.boundingSphere!.center;
     const seed = Math.abs(Math.sin(x * 17.7 + y * 34.2 + z * 55.3) * 4832) % 1;
     geometry.setAttribute(
      'aRoom',
      new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(seed), 1)
     );
    }
    if (!geometry.hasAttribute('color')) {
     const c = [];
     for (let i = 0; i < geometry.attributes.position.count; i++) c.push(tint.r, tint.g, tint.b);
     geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    }
    geometry.deleteAttribute('uv');
   }
   const merged = mergeGeometries(parts, false);
   if (!merged) throw new Error(`Cannot batch ${kind} landmark details`);
   const {normal, color} = merged.attributes;
   if (normal.array instanceof Float32Array)
    merged.setAttribute('normal', new THREE.BufferAttribute(packNormals(normal.array), 3, true));
   if (color.array instanceof Float32Array) {
    const tint = packColors(color.array);
    merged.setAttribute('color', new THREE.BufferAttribute(tint, 3, tint instanceof Uint16Array));
   }
   for (const value of merged.attributes.position.array)
    if (!Number.isFinite(value)) throw new Error('Nonfinite landmark detail');
   merged.computeBoundingBox();
   merged.computeBoundingSphere();
   const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0xffffff,
    roughness: kind === 'glass' ? 0.36 : 0.88,
    metalness: kind === 'metal' ? 0.5 : 0,
    side: THREE.DoubleSide
   });
   if (kind === 'glass') {
    material.roughness = 0.19;
    material.envMapIntensity = 1.75;
   }
   const mesh = new THREE.Mesh(merged, material);
   mesh.castShadow = kind !== 'glass';
   mesh.receiveShadow = true;
   mesh.name = `landmark-${kind}`;
   group.add(mesh);
  }
  group.userData.counters = {...this.counters};
  return group;
 }
}
