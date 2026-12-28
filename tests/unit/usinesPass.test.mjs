import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after, before} from 'node:test';
import {createServer} from 'vite';
import {
 usinesArch,
 usinesAt,
 usinesLength,
 usinesLevel,
 usinesLocal,
 usinesPass,
 usinesPassFloor,
 usinesPassGround,
 usinesPassOpening
} from '../../src/roads/usinesPass.ts';

const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);

// The surveyed walls as shipped, around the house.
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const bin = readFileSync('public/data/buildings.bin');
const {offset, count} = manifest.meshes.walls.positions;
const xyz = new Float32Array(bin.buffer.slice(bin.byteOffset + offset, bin.byteOffset + offset + count * 4));
const walls = [];
for (const b of manifest.buildings) {
 const [x0, , z0, x1, , z1] = b.bounds;
 if (x1 < -1885 || x0 > -1825 || z1 < 885 || z0 > 930) continue;
 const {firstVertex, vertexCount} = b.meshes.walls;
 for (let i = firstVertex; i < firstVertex + vertexCount; i += 3)
  walls.push([0, 1, 2].map(j => [...xyz.subarray((i + j) * 3, (i + j) * 3 + 3)]));
}
// The two shader rules, run as they are written.
const rule = text =>
 new Function(
  'P',
  'dot',
  text
   .replace(/vec2 q=[\w.]+-vec2\(([^,]+),([^)]+)\);/, 'let q=[P[0]-($1),P[2]-($2)];')
   .replace(/vec2\(([^()]*)\)/g, '[$1]')
   .replace(/float /g, 'let ')
   .replace(/vCityPos\.y/g, 'P[1]')
   .replace('discard', 'return true') + 'return false;'
 );
const opened = p => rule(usinesPassOpening)(p, dot),
 dug = p => rule(usinesPassGround)(p, dot);

const faces = [];
const mesh = usinesPass((...quad) => faces.push(quad.slice(0, 4)));
const position = mesh.geometry.getAttribute('position'),
 index = mesh.geometry.getIndex();
const lining = [];
for (let i = 0; i < index.count; i += 3)
 lining.push([0, 1, 2].map(j => new Array(3).fill(0).map((_, k) => position.getComponent(index.getX(i + j), k))));
const stones = faces.flatMap(([a, b, c, d]) => [
 [a, b, c],
 [a, c, d]
]);

function meet(a, b, triangles) {
 const d = sub(b, a),
  found = [];
 for (const p of triangles) {
  const e1 = sub(p[1], p[0]),
   e2 = sub(p[2], p[0]),
   h = cross(d, e2),
   det = dot(e1, h);
  if (Math.abs(det) < 1e-9) continue;
  const s = sub(a, p[0]),
   u = dot(s, h) / det,
   q = cross(s, e1),
   v = dot(d, q) / det,
   t = dot(e2, q) / det;
  if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 1) found.push(a.map((c, i) => c + d[i] * t));
 }
 return found;
}
// Everything drawn that a sight line meets: opened walls let it through.
const blocked = (a, b) => [...meet(a, b, walls).filter(p => !opened(p)), ...meet(a, b, lining), ...meet(a, b, stones)];

let server, ground, camera, under;
before(async () => {
 server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 const load = name => server.ssrLoadModule('/src/' + name + '.ts');
 const {indexGrades} = await load('ground/streetGrades');
 const {groundCuts} = await load('ground/groundCuts');
 const {CameraGround, tunnelFloor} = await load('ground/cameraGround');
 const {RoofMap} = await load('ground/roofMap');
 const {cutPositions} = await load('roads/rail');
 const {outerHeight} = await load('data/geography');
 const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
 indexGrades(g.roads);
 ground = new CameraGround();
 const patches = [];
 for (const cut of groundCuts(g)) {
  if (cut.minX > -1840 || cut.minX + cut.width < -1870 || cut.minZ > 920 || cut.minZ + cut.depth < 890) continue;
  patches.push([cut, cutPositions(cut, {height: (x, z) => outerHeight(g, x, z, true)})]);
 }
 for (const patch of patches) ground.add(...patch);
 const {offset, count} = manifest.meshes.roofs.positions,
  roofs = new RoofMap();
 roofs.add(new Float32Array(bin.buffer.slice(bin.byteOffset + offset, bin.byteOffset + offset + count * 4)));
 roofs.trim();
 camera = () => {
  const made = new CameraGround();
  for (const patch of patches) made.add(...patch);
  made.roofs = roofs;
  return made;
 };
 under = p => roofs.closed(p) && tunnelFloor(p.x, p.y, p.z) === undefined;
});
after(() => server.close());

test('the passage follows the mapped way between the two sections of Rue des Usines', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
 const way = roads.find(r => r.id === 1022328952);
 assert.equal(way.tunnel, 'yes');
 const [a, b] = way.points.map(([x, z]) => usinesLocal(x, z));
 for (const [, w] of [a, b]) assert.ok(w > 1.3 && w < 1.9);
 assert.ok(Math.abs(a[0]) < 0.8 && Math.abs(b[0] - usinesLength) < 0.3);
 // The two side walls are in the survey, down to the ground.
 for (const s of [4, 8, 12])
  for (const [w, reach] of [
   [0, -0.1],
   [3.2, 0.1]
  ])
   assert.ok(meet(usinesAt(s, w - reach, 10.5), usinesAt(s, w + reach, 10.5), walls).length, `${s}, ${w}`);
});

test('the floor meets the graded ground at both mouths, and the camera stands on the drawn floor', () => {
 for (const w of [0.3, 0.8, 1.4, 2]) {
  let last;
  for (let s = -4; s < usinesLength + 4; s += 0.1) {
   const [x, , z] = usinesAt(s, w, 0),
    land = ground.height(x, z),
    floor = usinesPassFloor(x, 11, z),
    stand = floor ?? land;
   if (last !== undefined) assert.ok(Math.abs(stand - last) < 0.2, `step at ${s.toFixed(1)}, ${w}`);
   last = stand;
   if (s < -0.05 || s > usinesLength + 0.05)
    assert.ok(Math.abs(stand - land) < 0.25, `${s.toFixed(1)}, ${w}: ${stand - land}`);
   else if (s > 0.05 && s < usinesLength - 0.2) {
    const drawn = meet([x, 11, z], [x, 8, z], lining);
    assert.equal(drawn.length, 1);
    assert.ok(Math.abs(drawn[0][1] - floor) < 0.02);
    assert.ok(dug([x, 0, z]), `ground left at ${s.toFixed(1)}, ${w}`);
   }
  }
 }
 // The ground under the house stood over a man's head: the cut is needed.
 const [x, , z] = usinesAt(9, 1.5, 0);
 assert.ok(ground.height(x, z) > usinesLevel(9) + 1.8);
});

test('the ground is left out over the floor, and otherwise only inside the house', () => {
 for (let s = -4; s < usinesLength + 4; s += 0.1)
  for (let w = -3; w < 6; w += 0.1)
   if (dug(usinesAt(s, w, 0)))
    assert.ok(
     s > 0 &&
      s < usinesLength - 0.1 &&
      w > (s > 0.29 && s < 16.01 ? -1.22 : -0.01) &&
      w < (s > 0.29 && s < 16.01 ? 3.31 : 3.18),
     `${s.toFixed(1)}, ${w.toFixed(1)}`
    );
});

test('sight lines run through both mouths, and are stopped beside and above them', () => {
 const through = [
  [-5, 1.5, 11, 20, 1.2, 9.7],
  [-3, 0.6, 10, 19, 0.8, 9.3],
  [-3, 2.6, 11.1, 19, 0.5, 9.2],
  [-1, 2.9, 10, 17.5, 1.8, 9.6],
  [21, 1.1, 10.6, -4, 2.2, 10],
  [18.5, 0.3, 8.7, -2, 1.4, 10.9]
 ];
 for (const [a, b, c, d, e, g] of through)
  assert.deepEqual(blocked(usinesAt(a, b, c), usinesAt(d, e, g)), [], `${a}, ${b} to ${d}, ${e}`);
 // The shipped wall does stand across the west: without the opening the look fails.
 assert.ok(meet(usinesAt(-3, 0.6, 10), usinesAt(3, 0.6, 9.8), walls).length > 0);
 for (const [s, t, w, y] of [
  [-2, 2, 1.5, 12],
  [-2, 2, -0.5, 10.5],
  [15.5, 18.5, 1.1, 11.75],
  [15.5, 18.5, 0.12, 11.35],
  [15.5, 18.5, 2.1, 11.35],
  [15.5, 18.5, 2.45, 9.5],
  [15.5, 18.5, -0.5, 9.5]
 ])
  assert.ok(blocked(usinesAt(s, w, y), usinesAt(t, w, y)).length, `open at ${s}, ${w}, ${y}`);
});

test('no wall, pier or stone stands in the walking space, full width', () => {
 const solid = [...stones, ...lining, ...walls];
 for (let w = 0.1; w < 3.1; w += 0.1) {
  const end = w < 2.15 ? usinesLength + 1 : 16.1;
  for (const h of [0.15, 1, 1.9]) {
   const a = usinesAt(-0.6, w, usinesLevel(0) + h),
    b = usinesAt(end, w, usinesLevel(end) + h);
   const found = meet(a, b, solid).filter(p => !opened(p));
   assert.deepEqual(found, [], `something at ${w.toFixed(1)}, ${h}`);
  }
 }
 for (let w = 0.05; w < 2.17; w += 0.1) assert.ok(usinesArch(w) - usinesLevel(usinesLength) > 2.3);
});

test('only the walls across the western mouth and right behind the lining are opened', () => {
 let gone = 0;
 for (const p of walls)
  for (let i = 0; i <= 40; i++)
   for (let j = 0; j <= 40 - i; j++) {
    const q = [0, 1, 2].map(k => p[0][k] + ((p[1][k] - p[0][k]) * i + (p[2][k] - p[0][k]) * j) / 40);
    if (!opened(q)) continue;
    gone++;
    const [s, w] = usinesLocal(q[0], q[2]);
    assert.ok(
     q[1] < (s > 0.05 ? 11.6 : 11.59) && s > -0.12 && s < 16.41 && w > -0.021 && w < 3.22,
     `${s}, ${w}, ${q[1]}`
    );
    if (s > 3.2) assert.ok(w < 0.02 || w > 3.15, `opened at ${s}, ${w}`);
   }
 assert.ok(gone > 100);
});

test('every lining face looks into the walking space', () => {
 for (const [a, b, c] of lining) {
  const n = cross(sub(b, a), sub(c, a)),
   m = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3),
   [s] = usinesLocal(m[0], m[2]);
  assert.ok(dot(n, sub(usinesAt(Math.min(15.5, Math.max(0.5, s)), 1.1, 10.3), m)) > 0, `${m}`);
 }
});

test('the floor is never given to anything above or beside the passage', () => {
 for (let s = -4; s < usinesLength + 5; s += 0.25)
  for (let w = -4; w < 8; w += 0.25) {
   const [x, , z] = usinesAt(s, w, 0);
   for (const y of [11.6, 12, 13.1, 15, 20, 40])
    if (y > 13 || (s > 0 && s < usinesLength)) assert.equal(usinesPassFloor(x, y, z), undefined, `${s}, ${w}, ${y}`);
   if (w < -1.6 || w > (s < 0 ? 4 : 3.2) || s < -4 || s > usinesLength + 2.2)
    assert.equal(usinesPassFloor(x, 10, z), undefined, `${s}, ${w}, 10`);
   // Under the house, only between the walls.
   if (s > 0 && s < usinesLength && (w < 0 || w > 3.15))
    assert.equal(usinesPassFloor(x, 10, z), undefined, `${s}, ${w}, 10`);
  }
});

// The camera rule itself, with the real roofs and ground around the house.
const stand = (s, w, y) => {
 const [x, , z] = usinesAt(s, w, 0);
 return {
  x,
  y: y ?? (usinesPassFloor(x, 10, z) ?? ground.height(x, z)) + 1.8,
  z
 };
};
const start = (s, w, y) => {
 const view = camera(),
  p = stand(s, w, y);
 view.constrain(p, true);
 return [view, p];
};
const where = p => usinesLocal(p.x, p.z);
const step = (view, p, ds, dw, dy = 0) => {
 const [x0, , z0] = usinesAt(0, 0, 0),
  [x, , z] = usinesAt(ds, dw, 0),
  // A pure rise must not move sideways, not even by a rounding error.
  goal = {x: p.x + (x - x0), y: p.y + dy, z: p.z + (z - z0)};
 view.constrain(goal, false);
 return goal;
};
// In the walking space the near plane needs this much room on every side.
const roomy = (p, label) => {
 const [s, w] = where(p);
 assert.ok(!under(p), `under the house: ${label}, at ${s}, ${w}, ${p.y}`);
 if (s < 0.05 || s > usinesLength - 0.15 || Math.abs(w - 1.5) > 5 || p.y > 13) return false;
 assert.ok(w > 0.419 && w < 1.79 + Math.max(0, 0.37 * (2.7 - s)), `at the wall: ${label}, at ${s}, ${w}`);
 assert.ok(
  p.y < 11.171 + Math.max(0, 0.3 - s) && usinesArch(w) - p.y > (s > 15.5 ? 0.05 : -1),
  `at the ceiling: ${label}, at ${s}, ${p.y}`
 );
 return true;
};

test('it is entered through both mouths, straight and at 25 and 45 degrees, by steps of any length', () => {
 for (const [mouth, sign, w] of [
  [0, 1, 1.4],
  [usinesLength, -1, 1.1]
 ])
  for (const angle of [-45, -25, 0, 25, 45])
   for (const far of [0.04, 0.3, 1, 1.9]) {
    const ds = sign * Math.cos((angle * Math.PI) / 180),
     dw = Math.sin((angle * Math.PI) / 180);
    // From as far back as the houses beside the street allow.
    let back = 4;
    while (under(stand(mouth - back * ds, w - back * dw))) back -= 0.25;
    assert.ok(back > 1.2);
    let [view, p] = start(mouth - back * ds, w - back * dw);
    let deep = false,
     label = `${mouth}, ${angle}, ${far}`;
    for (let i = 0; i < 9 / far; i++) {
     const y = p.y;
     p = step(view, p, far * ds, far * dw);
     assert.ok(Math.abs(p.y - y) < 0.12 + 0.6 * far, `jump of ${p.y - y}: ${label}, at ${where(p)}`);
     deep = roomy(p, label) || deep;
    }
    assert.ok(deep && Math.abs(where(p)[0] - mouth) > 2, `not entered: ${label}, at ${where(p)}`);
    // And out again the same way.
    for (let i = 0; i < 40 && !(sign * (where(p)[0] - mouth) < -2.5); i++) {
     p = step(view, p, -sign, 0);
     roomy(p, label);
    }
    assert.ok(sign * (where(p)[0] - mouth) < -2.5, `not left: ${label}, at ${where(p)}`);
   }
});

test('no step of any length takes it through a wall, from the first one after a placement', () => {
 for (const s of [0.3, 2, 6, 10, 14, 15.8, 16.3])
  for (const w of [0.5, 1.1, Math.min(1.75, 1.75 - 0.09 * (s - 7))].filter((w, i, all) => w >= all[0]))
   for (const far of [0.06, 0.83, 6, 18, 150])
    for (const slope of [0, 0.25, 1])
     for (let turn = 0; turn < 24; turn++) {
      let [view, p] = start(s, w);
      for (let i = 0; i < 4; i++) {
       p = step(view, p, far * Math.cos((turn * Math.PI) / 12), far * Math.sin((turn * Math.PI) / 12), far * slope);
       roomy(p, [s, w, far, slope, turn, i].join());
      }
     }
});

// In from the open street, as a visitor comes, to `back` metres behind a mouth.
const ends = [
 {mouth: 0, sign: -1, name: 'west'},
 {mouth: usinesLength, sign: 1, name: 'east'}
];
const enter = ({mouth, sign}, w, slant, back) => {
 let [view, p] = start(mouth + 5 * sign, w + 1.6 * slant);
 for (let i = 0; i < 60 && sign * (where(p)[0] - mouth) > -back; i++) p = step(view, p, -0.3 * sign, -0.09 * slant);
 assert.ok(sign * (where(p)[0] - mouth) < 0.31 - back, `not entered at ${w}, ${slant}`);
 return [view, p];
};
const ways = [0.2, 0.5, 0.8, 1.1, 1.5, 1.9]
 .map(w => [w, 0])
 .concat([
  [1.1, 1],
  [1.1, -1],
  [1.9, 1]
 ]);

test('zooming out leaves by a mouth and never climbs the house, across the width and at any angle', () => {
 // Further south, the house next door stands across the way out in the west.
 for (const end of ends)
  for (const [w, slant] of ways)
   for (let turn = -40; turn <= (end.sign < 0 ? 30 : 40); turn += 10)
    for (const far of [0.2, 0.5, 1.1, 1.7, 2.5, 6])
     for (const back of [0.4, 2, 3.3]) {
      let [view, p] = enter(end, w, slant, back);
      const ds = end.sign * far * Math.cos((turn * Math.PI) / 180),
       dw = far * Math.sin((turn * Math.PI) / 180);
      let climbs = 0;
      for (let i = 0; i < 30 / far && p.y < 16; i++) {
       const [s, v] = where(p);
       p = step(view, p, ds, dw, far / 4);
       // As the map does: rise by what a wall took from the step.
       if (view.blocked) p = step(view, p, 0, 0, Math.hypot(s + ds - where(p)[0], v + dw - where(p)[1]));
       if (p.y > 12 && end.sign * (where(p)[0] - end.mouth) < 1.2) climbs++;
      }
      // A long step may pass over the mouth once, on its way out.
      const label = [end.name, w, slant, turn, far, back].join();
      assert.ok(climbs < 2 && end.sign * (where(p)[0] - end.mouth) > 2, `${label}: at ${where(p)}, ${p.y}`);
     }
});

test('one long step in from the street lands clear of the walls', () => {
 for (let w = -1; w < 4; w += 0.25) {
  if (under(stand(20, w))) continue;
  for (let goal = 0.5; goal < 16; goal += 0.5)
   for (let side = 0.1; side < 2.2; side += 0.15) {
    const [view, p] = start(20, w);
    roomy(step(view, p, goal - 20, side - w), `${w} to ${goal}, ${side}`);
   }
 }
});

test('zooming out against the length of the passage finds a way out as well', () => {
 for (const s of [2, 8, 14])
  for (const ds of [-1, 1]) {
   let [view, p] = start(s, 1.1);
   for (let i = 0; i < 400 && p.y < 20; i++) {
    const [a] = where(p);
    p = step(view, p, ds * 0.6, 0, 0.15);
    if (view.blocked) p = step(view, p, 0, 0, 0.6 - Math.abs(where(p)[0] - a) + 0.01);
    roomy(p, `${s}, ${ds}, ${i}`);
   }
   assert.ok(p.y >= 20, `stuck at ${where(p)}, ${p.y}`);
  }
});

test('on foot it is left at any angle up to 60 degrees, but for the house next door', () => {
 for (const end of ends)
  for (const [w, slant] of ways)
   for (let turn = -60; turn <= (end.sign < 0 ? 10 : 60); turn += 10)
    for (const far of [0.05, 0.2, 0.5, 1.1, 1.7]) {
     let [view, p] = enter(end, w, slant, 2);
     for (let i = 0; i < 14 / far; i++)
      p = step(view, p, end.sign * far * Math.cos((turn * Math.PI) / 180), far * Math.sin((turn * Math.PI) / 180));
     assert.ok(end.sign * (where(p)[0] - end.mouth) > 2, `held: ${[end.name, w, slant, turn, far]}, at ${where(p)}`);
    }
});

test('the street outside is walked past, and scripted cameras are left alone', () => {
 for (const s of [-3, 19.5]) {
  let [view, p] = start(s, -1);
  for (let i = 0; i < 15; i++) p = step(view, p, 0, 0.2);
  assert.ok(Math.abs(where(p)[1] - 2) < 0.01 && Math.abs(where(p)[0] - s) < 0.01, `caught at ${where(p)}`);
 }
 const [view] = start(8, 1.5);
 const p = stand(8, 1.95);
 assert.equal(view.constrain(p, true), 0);
 assert.ok(!view.blocked);
});
