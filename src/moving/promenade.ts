import * as T from 'three';
import {Kit, iron, type P} from '../places/shared/kit';
import {type Geography} from '../data/geography';

// The cyclists ride up one side of the strip, slow down, swing round inside its
// width and come back on the other. One direction is stepped thirty times a
// second as [x, z, bearing, metres]. The way back is the same, turned about.
const lap = (() => {
 const R = 1.4,
  swerve = Math.acos((0.61 + R) / (2 * R)),
  straight = 197,
  turn = R * (Math.PI + 4 * swerve);
 const rows = [[4.5, 0.61, 0, 0]];
 for (let [x, z, bearing, s] = rows[0]; s < straight + turn; ) {
  const calm = T.MathUtils.smoothstep(Math.min(s, straight - s), 0, 7),
   step = (1.8 + 2.2 * calm) / 30,
   a = (s + step / 2 - straight) / R;
  // Out a little, round, then back in line.
  bearing = a < 0 ? 0 : a < swerve ? -a : Math.min(a - 2 * swerve, 2 * Math.PI + 4 * swerve - a);
  x += Math.cos(bearing) * step;
  z -= Math.sin(bearing) * step;
  s += step;
  rows.push([x, z, bearing, s]);
 }
 rows[rows.length - 1] = [201.5, -0.61, Math.PI, straight + turn];
 return rows;
})();
const half = lap.length - 1;
export function ride(frame: number) {
 const back = Math.floor(frame / half) % 2,
  f = frame % half,
  i = Math.floor(f);
 const [x, z, bearing, s] = lap[i].map((v, k) => v + (lap[i + 1][k] - v) * (f - i));
 const lean = -0.18 * 30 * (lap[i + 1][2] - lap[i][2]);
 return {
  x: back ? 206 - x : x,
  z: back ? -z : z,
  bearing: bearing + back * Math.PI,
  lean,
  metres: s + Math.floor(frame / half) * lap[half][3]
 };
}
// Where each cyclist is after four seconds, the pose shown without live activity.
const starts = [126, 61, 22, 165].map((x, i) => {
 const k = lap.findIndex(row => row[0] >= x);
 return k - (lap[k][0] - x) / (lap[k][0] - lap[k - 1][0]) + (i % 2) * half;
});

// Wheels, legs and cranks are shared across all four bicycles. Coordinates
// here are relative to the bottom of a bicycle, heading along local +x.
export type RidePose = {x: number; y: number; z: number; bearing: number; pitch: number; lean: number; gone: number};
function cycleMotion(path: T.Group, g: Geography, dusk: {value: number}, mobile: boolean) {
 const rim = new Kit(g);
 rim.add(new T.TorusGeometry(0.327, 0.023, 7, 32), [0, 0, 0], 0x252528);
 rim.add(new T.TorusGeometry(0.299, 0.012, 5, 32), [0, 0, 0], 0xb9b6ac);
 rim.bar([0, 0, -0.067], [0, 0, 0.067], 0.033, iron);
 for (let j = 0; j < 16; j++) {
  const a = (j * Math.PI) / 8;
  rim.bar([0, 0, j % 2 ? 0.036 : -0.036], [0.299 * Math.cos(a), 0.299 * Math.sin(a), 0], 0.005, 0xacaeb2, 4);
 }
 rim.box([0.27, 0, 0], [0.043, 0.091, 0.019], 0xf3af35);
 const wheel = rim.build('Rim', dusk).children[0] as T.Mesh;
 const wheels = new T.InstancedMesh(wheel.geometry, wheel.material, 8);
 const legs = new T.InstancedMesh(
  new T.SphereGeometry(1, 9, 6),
  new T.MeshStandardMaterial({roughness: 0.87}),
  4 * 2 * 6
 );
 const shade = new T.InstancedMesh(
  new T.CircleGeometry(1, 16).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({color: 0x251f1c, transparent: true, opacity: 0.21, depthWrite: false}),
  4
 );
 wheels.name = 'Bicycle wheels';
 legs.name = 'Bicycle pedals and legs';
 shade.name = 'Bicycle contact';
 const part = new T.Object3D(),
  world = new T.Matrix4(),
  color = new T.Color();
 for (const mesh of [wheels, legs, shade]) {
  path.add(mesh);
  if (mobile) mesh.frustumCulled = false;
  mesh.boundingSphere = new T.Sphere(new T.Vector3(103, 1, -15), 106);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 }
 let painted = false;
 return (riders: T.Group[], poses: readonly (RidePose | undefined)[]) => {
  let n = 0;
  for (const [i, bike] of riders.entries()) {
   const pose = poses[i];
   bike.visible = !!pose;
   if (!pose) continue;
   const {x, y, z, bearing, pitch, lean, gone} = pose;
   const slot = n / 12;
   const angle = i * 1.47 - gone / (0.35 * 2.58);
   bike.position.set(x, y, z);
   bike.rotation.set(0.021 * Math.sin(angle) + lean, bearing, pitch, 'YXZ');
   bike.updateMatrix();
   part.position.copy(bike.position);
   part.position.y += 0.008;
   part.rotation.set(0, bearing, pitch, 'YXZ');
   part.scale.set(0.94, 1, 0.19);
   part.updateMatrix();
   part.rotation.y = 0;
   shade.setMatrixAt(slot, part.matrix);
   part.scale.setScalar(1);
   for (let j = 0; j < 2; j++) {
    part.position.set(j ? 0.52 : -0.52, 0.35, 0);
    part.rotation.z = -gone / 0.35;
    part.updateMatrix();
    wheels.setMatrixAt(2 * slot + j, world.multiplyMatrices(bike.matrix, part.matrix));
   }
   function oval(x: number, y: number, z: number, w: number, h: number, b: number, c: number, rotation = 0) {
    part.position.set(x, y, z);
    part.scale.set(w, h, b);
    part.rotation.z = rotation;
    part.updateMatrix();
    legs.setMatrixAt(n, world.multiplyMatrices(bike.matrix, part.matrix));
    if (!painted) legs.setColorAt(n, color.setHex(c));
    n++;
   }
   function link(ax: number, ay: number, bx: number, by: number, z: number, r: number, c: number) {
    oval(
     (ax + bx) / 2,
     (ay + by) / 2,
     z,
     r,
     Math.hypot(ax - bx, ay - by) / 2 + r * 0.49,
     r,
     c,
     Math.atan2(ax - bx, by - ay)
    );
   }
   for (const s of [-1, 1]) {
    const px = 0.171 * s * Math.cos(angle),
     py = 0.32 + 0.171 * s * Math.sin(angle);
    const ax = px - 0.058,
     ay = py + 0.089,
     hx = -0.19,
     hy = 0.986;
    // The forward intersection of two equal-length circles is the knee.
    const dx = ax - hx,
     dy = ay - hy,
     L = Math.hypot(dx, dy);
    const k = Math.sqrt(0.432 ** 2 - (L * L) / 4) / L;
    const kx = (ax + hx) / 2 - k * dy,
     ky = (ay + hy) / 2 + k * dx;
    const z = 0.129 * s;
    link(0, 0.32, px, py, 0.076 * s, 0.023, 0x4b525a);
    oval(px, py, z, 0.066, 0.018, 0.067, 0x31383a);
    link(hx, hy, kx, ky, z, 0.089, 0x303644);
    oval(kx, ky, z, 0.066, 0.074, 0.068, 0x373b42);
    link(kx, ky, ax, ay, z, 0.063, 0x3e4854);
    oval(px - 0.002, py + 0.057, z, 0.131, 0.05, 0.061, 0xeee6d8, -0.13);
   }
  }
  if (!painted && legs.instanceColor) legs.instanceColor.needsUpdate = true;
  painted = n === 48 || painted;
  wheels.count = n / 6;
  shade.count = n / 12;
  legs.count = n;
  for (const mesh of [wheels, legs, shade]) {
   mesh.visible = n > 0;
   mesh.instanceMatrix.needsUpdate = true;
  }
 };
}

export function riderModels(path: T.Group, g: Geography, dusk: {value: number}, mobile = true) {
 const riders = [0x9f3727, 0xffba40, 0x287883, 0xe3e6db].map((shirt, i) => {
  const k = new Kit(g),
   skin = mobile ? [0xb87a54, 0x815137, 0xe3a983, 0xc78b63][i] : 0xb87a54;
  const seat: P = [-0.21, 0.95, 0],
   stem: P = [0.43, 0.85, 0],
   hub: P = [-0.52, 0.35, 0],
   crank: P = [0, 0.32, 0];
  k.box([-0.21, 0.956, 0], [0.273, 0.061, 0.173], 0x3c2b24);
  k.add(new T.TorusGeometry(0.096, 0.012, 5, 24), [0, 0.32, 0.049], iron);
  k.bar([-0.52, 0.4, 0.049], [0, 0.416, 0.049], 0.008, iron);
  k.bar([-0.52, 0.298, 0.049], [0, 0.224, 0.049], 0.008, iron);
  k.box([-0.57, 0.764, 0], [0.065, 0.046, 0.081], 0xdc4529);
  k.bar([-0.68, 0.735, 0], [-0.256, 0.735, 0], 0.018, iron);
  k.bar([-0.57, 0.731, 0], hub, 0.015, iron);
  for (const [a, b] of [
   [seat, stem],
   [seat, hub],
   [hub, crank],
   [seat, crank],
   [crank, stem],
   [stem, [0.52, 0.35, 0]]
  ] as [P, P][])
   k.bar(a, b, 0.026, i % 2 ? iron : 0x3888b3);
  k.bar(stem, [0.38, 1.1, 0], 0.023, iron);
  k.bar([0.38, 1.1, -0.24], [0.38, 1.1, 0.24], 0.025, iron);
  k.box([0.45, 1, 0], [0.09, 0.074, 0.07], 0xfdf4dc, 'lamp');
  const oval = (p: P, scale: P, c: number, angle = 0) =>
   k.add(new T.SphereGeometry(1, 12, 8).scale(...scale).rotateZ(angle), p, c);
  oval([-0.18, 1.007, 0], [0.158, 0.119, 0.181], 0x303644);
  oval([-0.043, 1.211, 0], [0.142, 0.309, 0.196], shirt, -0.594);
  oval([-0.188, 1.316, 0], [0.089, 0.211, 0.151], i % 2 ? 0x846045 : 0x313943, -0.59);
  k.bar([0.064, 1.38, 0], [0.125, 1.49, 0], 0.076, skin);
  oval([0.153, 1.541, 0], [0.119, 0.149, 0.113], skin, -0.16);
  oval([0.265, 1.536, 0], [0.029, 0.032, 0.026], skin);
  oval([0.113, 1.577, 0], [0.111, 0.114, 0.118], 0x46362f);
  oval([0.136, 1.641, 0], [0.164, 0.092, 0.141], i % 2 ? iron : 0xdce1e2, -0.145);
  oval([0.251, 1.622, 0], [0.087, 0.017, 0.138], iron, -0.145);
  for (const s of [-1, 1]) {
   oval([0.199, 1.561, 0.089 * s], [0.067, 0.033, 0.029], 0x1c2c35, -0.08);
   oval([0.103, 1.665, 0.119 * s], [0.076, 0.023, 0.015], iron, -0.145);
   k.bar([0.13, 1.625, 0.107 * s], [0.212, 1.434, 0.079 * s], 0.009, iron);
   k.bar([0.025, 1.357, 0.143 * s], [0.183, 1.159, 0.204 * s], 0.058, shirt);
   oval([0.027, 1.352, 0.141 * s], [0.069, 0.068, 0.061], shirt);
   k.bar([0.179, 1.17, 0.203 * s], [0.371, 1.1, 0.203 * s], 0.042, skin);
   oval([0.383, 1.104, 0.201 * s], [0.052, 0.044, 0.046], 0x343336);
   if (i % 2) k.box([-0.554, 0.613, 0.109 * s], [0.271, 0.27, 0.129], 0x78432e);
  }
  const bike = k.build('Vélo', dusk);
  bike.traverse(o => (o.castShadow = false));
  path.add(bike);
  bike.rotation.y = i % 2 ? Math.PI : 0;
  return bike;
 });
 const pose = cycleMotion(path, g, dusk, mobile);
 return (poses: readonly (RidePose | undefined)[]) => pose(riders, poses);
}

export function cyclists(group: T.Group, g: Geography, dusk: {value: number}) {
 const pose = riderModels(deck(group), g, dusk, false);
 return (time: number) =>
  pose(
   starts.map(start => {
    const {x, z, bearing, lean, metres} = ride(start + (time - 4) * 30);
    return {x, y: 0, z: z - 14.94, bearing, pitch: 0, lean, gone: metres - ride(start).metres + 16};
   })
  );
}

// Local x follows the edge of the Osterwald deck. Leave room for benches and lamps.
export function deck(group: T.Group) {
 const path = new T.Group();
 path.position.set(116, 5.008, 194);
 path.rotation.y = Math.atan2(112, 173);
 group.add(path);
 return path;
}
