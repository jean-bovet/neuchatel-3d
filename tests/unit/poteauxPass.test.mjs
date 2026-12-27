import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {
 poteauxAt,
 poteauxFloor,
 poteauxHalf,
 poteauxKeep,
 poteauxLength,
 poteauxOpening,
 poteauxPass,
 poteauxReach,
 poteauxSpring
} from '../../src/roads/poteauxPass.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const grid = JSON.parse(readFileSync('public/data/terrain-core.json')).terrain;
// The real ground, as the terrain draws its 4 m squares.
const ground = (x, z) => {
 const u = (x - grid.minX) / 4,
  v = (z - grid.minZ) / 4;
 const col = Math.floor(u),
  row = Math.floor(v),
  a = u - col,
  b = v - row;
 const h = (i, j) => grid.heights[col + i + (row + j) * grid.columns] - 429;
 return a + b <= 1
  ? h(0, 0) * (1 - a - b) + h(1, 0) * a + h(0, 1) * b
  : h(1, 1) * (a + b - 1) + h(1, 0) * (1 - b) + h(0, 1) * (1 - a);
};

// Everything the passage draws: the unlit lining and the lit stone surround.
const faces = [];
const lining = poteauxPass(undefined, (...p) => faces.push(p));
const built = (() => {
 const positions = [...lining.geometry.getAttribute('position').array],
  indices = [...lining.geometry.getIndex().array];
 for (const [a, b, c, d] of faces) {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 }
 const geometry = new BufferGeometry();
 geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
 geometry.setIndex(indices);
 const mesh = new Mesh(geometry, new MeshBasicMaterial({side: DoubleSide}));
 mesh.updateMatrixWorld();
 return mesh;
})();
const near = (a, b) => Math.abs(a - b) < 0.001;
const first = (from, to) => {
 const a = new Vector3(...from),
  d = new Vector3(...to).sub(a);
 const length = d.length();
 return new Raycaster(a, d.normalize(), 0, length).intersectObject(built)[0];
};

test('The corridor follows the mapped link from the street front to the house door', () => {
 const [[x, z], [a, b]] = roads.find(r => r.id === 1076257134).points;
 const start = poteauxAt(0, 0),
  end = poteauxAt(poteauxLength, 0);
 assert.ok(Math.hypot(start[0] - x, start[2] - z) < 0.15);
 assert.ok(Math.hypot(end[0] - a, end[2] - b) < 0.4);
 for (let i = 0; i <= 40; i++) {
  const px = x + ((a - x) * i) / 40,
   pz = z + ((b - z) * i) / 40;
  const h = poteauxFloor(px, ground(px, pz) + 1.8, pz);
  // The paved block under the houses lies 27 cm above the bare ground.
  if (i < 40) assert.ok(h - ground(px, pz) > 0.27 && h - ground(px, pz) < 0.4, `${i}: ${h - ground(px, pz)}`);
 }
});

test('The drawn floor and the camera floor agree over the full width, on the real ground', () => {
 for (let s = 0.05; s < poteauxLength; s += 0.45)
  for (const w of [-1.15, -0.6, 0, 0.6, 1.15]) {
   const [x, y, z] = poteauxAt(s, w);
   const hit = first([x, y + 1.7, z], [x, y - 3, z]);
   assert.ok(Math.abs(hit.point.y - y) < 0.005, `floor first at ${s},${w}: ${hit.point.y - y}`);
   assert.ok(near(poteauxFloor(x, y + 1.8, z), y));
   const lift = y - ground(x, z);
   assert.ok(lift > 0.27 && lift < 0.42, `lift ${lift} at ${s},${w}`);
  }
});

test('Nothing stands in the walking space, on any of nine sight lines and at every metre', () => {
 // From outside the street front to the door, at knee, eye and head height.
 for (const w of [-1.05, 0, 1.05])
  for (const h of [0.25, 1.6, 2.2]) {
   const hit = first(poteauxAt(-3, w, h), poteauxAt(poteauxLength + 2, w, h));
   assert.ok(hit, `no end wall at ${w},${h}`);
   assert.ok(Math.abs(hit.distance - 3 - poteauxLength) < 0.08, `${w},${h} stopped after ${hit.distance - 3} m`);
  }
 // Across the corridor: wall to wall is the full 2.4 m, and the vault clears a head.
 for (let s = 0.6; s < poteauxLength - 0.2; s += 1) {
  for (const h of [0.1, 1.2, 2.25]) {
   const east = first(poteauxAt(s, 0, h), poteauxAt(s, 3, h)),
    west = first(poteauxAt(s, 0, h), poteauxAt(s, -3, h));
   assert.ok(Math.abs(east.distance - poteauxHalf) < 0.01 && Math.abs(west.distance - poteauxHalf) < 0.01);
  }
  const up = first(poteauxAt(s, 0, 0.1), poteauxAt(s, 0, 6));
  assert.ok(Math.abs(up.distance + 0.1 - poteauxSpring - poteauxHalf) < 0.01);
  assert.ok(first(poteauxAt(s, 0.9, 0.1), poteauxAt(s, 0.9, 6)).distance > 2.9);
 }
 // Diagonals from the street, as a walker turning in sees them: clear
 // through the bay, then the far wall almost six metres inside.
 for (const from of [-2.5, 2.5]) {
  const hit = first(poteauxAt(-4, from, 1.6), poteauxAt(8, -from * 0.8, 1.6));
  assert.ok(hit && hit.distance > 10.3 && hit.distance < 10.8, `diagonal from ${from} stopped at ${hit?.distance}`);
 }
});

test('A second skin stands behind every lining, past the corners of the near plane', () => {
 // A 1 m near plane, 60 degrees high and 16:10, reaches 1.48 m into its corners.
 const reach = Math.hypot(1, Math.tan(Math.PI / 6), 1.6 * Math.tan(Math.PI / 6));
 const skin = (from, to, eye) => {
  const hit = first(from, to);
  assert.ok(hit && hit.distance + 0.02 + eye > reach, `${from}: ${hit?.distance}`);
 };
 for (let s = 0.6; s < poteauxLength; s += 1.2) {
  for (const side of [-1, 1]) skin(poteauxAt(s, side * (poteauxHalf + 0.02), 1.6), poteauxAt(s, side * 4, 1.6), 0.5);
  skin(poteauxAt(s, 0, poteauxSpring + poteauxHalf + 0.02), poteauxAt(s, 0, 9), poteauxHalf + 0.1);
 }
 skin(poteauxAt(poteauxLength + 0.02, 0, 1.6), poteauxAt(poteauxLength + 4, 0, 1.6), 0.6);
});

test('The camera floor is never given to the roof, the street or the rooms beside', () => {
 const [x, y, z] = poteauxAt(4, 0);
 assert.ok(near(poteauxFloor(x, y + 1.8, z), y));
 // The roof over the corridor is 16 to 21 m above it.
 for (const h of [3.6, 6, 16, 21, 40]) assert.equal(poteauxFloor(x, y + h, z), undefined);
 for (const [s, w] of [
  [4, 1.3],
  [4, -1.3],
  [poteauxLength + 0.1, 0],
  [-1.7, 0],
  [-1, 1.3],
  [-3, 0],
  [12, 0]
 ]) {
  const p = poteauxAt(s, w);
  assert.equal(poteauxFloor(p[0], p[1] + 1.8, p[2]), undefined, `${s},${w}`);
 }
 // Rue de l'Hôpital and the Fontaine de la Justice keep the street ground.
 for (const [a, b] of roads.find(r => r.id === 1076257135).points.slice(0, 1))
  assert.equal(poteauxFloor(a, ground(a, b) + 1.8, b), undefined);
 assert.equal(poteauxFloor(46.5, 8, -167), undefined);
});

test('Only the bay is cut from the surveyed street front, below the first floor', () => {
 const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json')),
  file = readFileSync('public/data/buildings.bin');
 const {offset, count} = manifest.meshes.walls.positions,
  p = new Float32Array(file.buffer, file.byteOffset + offset, count);
 // The cut written into the wall material, read back as numbers.
 const n = [...poteauxOpening.matchAll(/(?<![A-Za-z\d.])-?\d*\.?\d+/g)].map(Number);
 const [ox, oz, ux, uz, half, nx, nz, depth, spring, square, reach] = n;
 // Beyond the reach of the lining the wall is whole again.
 assert.ok(reach < poteauxReach && reach > 150);
 assert.match(readFileSync('src/roads/railDetails.ts', 'utf8'), /\[poteauxPass\(ground, face\), poteauxReach\]/);
 assert.match(poteauxOpening, /distance\(cameraPosition,vCityPos\)</);
 assert.deepEqual([half, depth, square], [poteauxHalf, 0.3, poteauxHalf ** 2]);
 assert.ok(Math.abs(nx - uz) < 1e-9 && Math.abs(nz + ux) < 1e-9);
 assert.ok(Math.abs(spring - poteauxAt(0, 0, poteauxSpring)[1]) < 1e-9);
 assert.ok(Math.hypot(ox - poteauxAt(0, 0)[0], oz - poteauxAt(0, 0)[2]) < 1e-9);
 const cut = (x, y, z) => {
  const a = (x - ox) * ux + (z - oz) * uz;
  return (
   Math.abs(a) < half && Math.abs((x - ox) * nx + (z - oz) * nz) < depth && y < spring + Math.sqrt(square - a * a)
  );
 };
 // The top of the bay stays under the sills of the first floor, 3.9 m up.
 assert.equal(cut(...poteauxAt(0, 0, 3.45)), true);
 assert.equal(cut(...poteauxAt(0, 0, 3.55)), false);
 assert.equal(cut(...poteauxAt(0, 1.1, 2.9)), false);
 assert.equal(cut(...poteauxAt(0, 1.25, 1)), false);
 let front = 0,
  others = 0;
 for (let i = 0; i < p.length; i += 9) {
  if (Math.abs(p[i] - 66) > 40 || Math.abs(p[i + 2] + 165) > 40) continue;
  // Sample each wall triangle on a fine lattice.
  let touched = false;
  for (let a = 0; a <= 60 && !touched; a++)
   for (let b = 0; b <= 60 - a && !touched; b++) {
    const s = a / 60,
     t = b / 60,
     r = 1 - s - t;
    touched = cut(
     p[i] * r + p[i + 3] * s + p[i + 6] * t,
     p[i + 1] * r + p[i + 4] * s + p[i + 7] * t,
     p[i + 2] * r + p[i + 5] * s + p[i + 8] * t
    );
   }
  if (!touched) continue;
  // The street front runs from 63.27, -164.82 to 75.76, -163.97.
  const onFront = [0, 3, 6].every(k => Math.abs(p[i + k + 2] + 164.82 - (p[i + k] - 63.27) * 0.06805) < 0.02);
  if (onFront) front++;
  else others++;
 }
 assert.ok(front >= 1);
 assert.equal(others, 0);
});

// A camera moved by hand, as cameraGround.constrain does it: the corridor's
// own keeper first, then the floor under the vault.
const eye = 1.8;
const local = ({x, z}) => {
 const [ax, , az] = poteauxAt(0, 0),
  [bx, , bz] = poteauxAt(1, 0),
  [cx, , cz] = poteauxAt(0, 1);
 return [(x - ax) * (bx - ax) + (z - az) * (bz - az), (x - ax) * (cx - ax) + (z - az) * (cz - az)];
};
const place = (s, w, h = eye) => {
 const [x, y, z] = poteauxAt(s, w, h);
 // On the street the eye stands on the real ground.
 const p = {x, y: s < 0 ? ground(x, z) + h : y, z};
 poteauxKeep(p, true);
 return p;
};
const step = (p, ds, dw, dy = 0) => {
 const [x, , z] = poteauxAt(1, 0),
  [ox, , oz] = poteauxAt(0, 0),
  [wx, , wz] = poteauxAt(0, 1);
 const q = {x: p.x + (x - ox) * ds + (wx - ox) * dw, y: p.y + dy, z: p.z + (z - oz) * ds + (wz - oz) * dw};
 const stopped = poteauxKeep(q, false);
 const floor = poteauxFloor(q.x, q.y, q.z);
 if (floor !== undefined) q.y = Math.max(q.y, floor + eye);
 return [q, stopped, floor];
};

test('Slow steps from the street reach the door: the camera floor starts outside the wall check', () => {
 // The wall check holds a hand-moved camera about a metre in front of the
 // street front. Every step size, down to a wheel notch, must find the floor
 // from there on.
 for (const size of [0.01, 0.05, 0.2, 0.82]) {
  let p = place(-2.6, 0);
  let previous = p.y;
  for (let i = 0; local(p)[0] < poteauxLength - 1 && i < 2000; i++) {
   const [q, , floor] = step(p, size, 0);
   const [s] = local(q);
   if (s > -1.3) assert.notEqual(floor, undefined, `no floor at ${s} with ${size} m steps`);
   // No jump at the mouth: the eye never moves more than the slope allows.
   if (floor !== undefined) {
    assert.ok(Math.abs(q.y - previous) < 0.06 + size * 0.2, `eye jumps ${q.y - previous} at ${s}`);
    previous = q.y;
   }
   p = q;
  }
  assert.ok(local(p)[0] >= poteauxLength - 1, `stuck at ${local(p)[0]} with ${size} m steps`);
 }
 // Half a metre either side of the axis as well.
 for (const w of [-1, 1]) assert.notEqual(poteauxFloor(...Object.values(place(-1.25, w))), undefined);
});

test('A hand-moved camera stays between the walls, under the vault and before the door', () => {
 for (const side of [-1, 1]) {
  let p = place(4, 0);
  for (let i = 0; i < 6; i++) [p] = step(p, 0, side * 0.85);
  assert.ok(Math.abs(local(p)[1]) <= poteauxHalf - 0.49, `side ${local(p)[1]}`);
  assert.notEqual(poteauxFloor(p.x, p.y, p.z), undefined);
 }
 let p = place(0.3, 0);
 for (let i = 0; i < 16; i++) [p] = step(p, 0.82, 0.02);
 assert.ok(local(p)[0] <= poteauxLength - 0.59, `through the door to ${local(p)[0]}`);
 // A repeated long drag does not get through either.
 for (let i = 0; i < 6; i++) [p] = step(p, 7, 0.1);
 assert.ok(local(p)[0] <= poteauxLength - 0.59);
 let stopped;
 for (let i = 0; i < 8; i++) [p, stopped] = step(p, 0, 0, 0.6);
 assert.equal(stopped, true);
 assert.ok(p.y < poteauxAt(local(p)[0], 0, poteauxSpring)[1]);
 assert.notEqual(poteauxFloor(p.x, p.y, p.z), undefined);
});

test('The camera leaves through the mouth only, and beside it only clear of the street front', () => {
 let p = place(3, 0.4);
 for (let i = 0; i < 12; i++) [p] = step(p, -0.5, 0);
 assert.ok(local(p)[0] < -2.9, 'walks out to the street');
 // Back in, then sideways in the mouth: held until clear of the wall.
 for (let i = 0; i < 5; i++) [p] = step(p, 0.5, 0);
 assert.ok(Math.abs(local(p)[0] + 0.5) < 0.2);
 for (let i = 0; i < 5; i++) [p] = step(p, 0, 0.8);
 assert.ok(local(p)[1] <= poteauxHalf + 0.001, `slipped beside the mouth to ${local(p)[1]}`);
 [p] = step(p, -0.8, 0);
 for (let i = 0; i < 3; i++) [p] = step(p, 0, 0.8);
 assert.ok(local(p)[1] > 3, 'free on the street');
 // From there a long step into the corridor would cross the wall: refused.
 const [q, stopped] = step(p, 5, -3.2);
 assert.equal(stopped, true);
 assert.ok(local(q)[0] < 0);
 // A scripted pose (a named view, a tour) is never moved.
 const view = {x: 70, y: 8, z: -168};
 assert.equal(poteauxKeep(view, true), false);
 assert.deepEqual(view, {x: 70, y: 8, z: -168});
});

test('A long step out goes through the mouth, and a step from behind or above never comes in', () => {
 // Straight for the street through the side wall: set down on the porch instead.
 const [out, stopped] = step(place(4, 0.8), -9, 8);
 assert.equal(stopped, true);
 assert.ok(local(out)[0] < -1.15 && local(out)[0] > -1.6 && Math.abs(local(out)[1]) <= poteauxHalf + 0.001);
 assert.notEqual(poteauxFloor(out.x, out.y, out.z), undefined);
 // From behind the end door, and down through the roof.
 for (const [from, height] of [
  [12, eye],
  [4, 25]
 ]) {
  const p = place(from, 0, height);
  const [s] = local(p);
  const [q, refused] = step(p, 5 - s, 0, poteauxAt(5, 0, eye)[1] - p.y);
  assert.ok(refused && Math.abs(local(q)[0] - s) < 0.01, `came in from ${s}`);
 }
});

test('The city wall check goes on from the porch, with the real roofs', async () => {
 // The app's own modules leave out the file extension.
 registerHooks({
  resolve(name, context, next) {
   try {
    return next(name, context);
   } catch (error) {
    if (name.startsWith('.')) return next(`${name}.ts`, context);
    throw error;
   }
  }
 });
 const {CameraGround} = await import('../../src/ground/cameraGround.ts');
 const {RoofMap} = await import('../../src/ground/roofMap.ts');
 const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json')),
  file = readFileSync('public/data/buildings.bin');
 const {offset, count} = manifest.meshes.roofs.positions;
 const city = new CameraGround();
 city.roofs = new RoofMap();
 city.roofs.add(new Float32Array(file.buffer, file.byteOffset + offset, count));
 const move = (p, ds, dw) => {
  const [a, , b] = poteauxAt(0, 0),
   [x, , z] = poteauxAt(ds, dw);
  p.x += x - a;
  p.z += z - b;
  city.constrain(p, false);
  return local(p);
 };
 const start = (s, w) => {
  const [x, y, z] = poteauxAt(s, w, eye);
  const p = {x, y, z};
  city.constrain(p, true);
  city.constrain(p, false);
  return p;
 };
 // Out of the corridor in long steps: the houses across the street stop it.
 const p = start(4, 0);
 let s;
 for (let i = 0; i < 6; i++) [s] = move(p, -30, 0);
 assert.ok(s < -5 && s > -20, `through the houses across the street to ${s}`);
 // Slow steps still get in, and a step at the wall beside the bay does not.
 const q = start(-2.6, 0);
 for (let i = 0; i < 400; i++) [s] = move(q, 0.05, 0);
 assert.ok(s > 7, `stuck at ${s}`);
 const r = start(-2.6, 3);
 for (let i = 0; i < 8; i++) [s] = move(r, 0.8, 0);
 assert.ok(s < -0.5, `through the front beside the bay to ${s}`);
 const [x, y, z] = poteauxAt(-3, 3, eye);
 const t = {x, y, z};
 city.constrain(t, true);
 city.constrain(t, false);
 move(t, 7, -3);
 assert.ok(city.blocked, 'a refused step is reported');
});
