import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {
 BufferGeometry,
 DoubleSide,
 Float32BufferAttribute,
 FrontSide,
 Mesh,
 MeshBasicMaterial,
 Raycaster,
 Vector3
} from 'three';
import {
 tertreBank,
 tertreDeck,
 tertreFloor,
 tertreKeep,
 tertreOpen,
 tertreOpening,
 tertrePass,
 tertrePath,
 tertreTail
} from '../../src/roads/tertrePass.ts';

// The survey grid as it is drawn and as the camera stands on it.
const {terrain: t} = JSON.parse(readFileSync('public/data/terrain-core.json'));
function grid(x, z) {
 const u = (x - t.minX) / 4,
  v = (z - t.minZ) / 4,
  i = Math.floor(u),
  j = Math.floor(v),
  a = u - i,
  b = v - j,
  k = j * t.columns + i,
  h = t.heights;
 const [p, q, r, s] = [h[k], h[k + 1], h[k + t.columns], h[k + t.columns + 1]];
 return (a + b <= 1 ? p * (1 - a - b) + q * a + r * b : s * (a + b - 1) + q * (1 - b) + r * (1 - a)) - 429;
}
const height = (x, z) => Math.max(grid(x, z), tertreDeck(x, z) ?? -Infinity);

// The rule of the ground shader, run as it is written.
const discards = new Function(
 'x',
 'z',
 'courtHeight',
 `const {abs,max,min}=Math,metres={x,y:z};let out=false;` +
  tertreOpening
   .replaceAll(/dot\(metres-vec2\((.+?),(.+?)\),vec2\((.+?),(.+?)\)\)/g, '((metres.x-($1))*($3)+(metres.y-($2))*($4))')
   .replaceAll('float d', 'const d')
   .replaceAll('discard', 'return true') +
  ';return out'
);

const faces = [];
const lining = tertrePass({height}, (...p) => faces.push(p));
const bank = tertreBank(new MeshBasicMaterial({side: FrontSide}), new MeshBasicMaterial());
const built = new Mesh(
 new BufferGeometry().setAttribute(
  'position',
  new Float32BufferAttribute(
   faces.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].flat()),
   3
  )
 ),
 new MeshBasicMaterial({side: DoubleSide})
);
const ray = new Raycaster();
function hits(from, to, meshes = [built, lining, bank]) {
 const a = new Vector3(...from),
  d = new Vector3(...to).sub(a);
 ray.far = d.length();
 ray.set(a, d.normalize());
 return ray.intersectObjects(meshes, false);
}
// Middle of the walk from the end of the west path to the foot of the steps.
const walk = [
 [135.55, -379.65],
 [139.22, -376.9],
 [144.65, -375.65],
 [145.78, -373.79],
 [148.97, -369.31]
];
function* along(step = 0.1) {
 for (let i = 1; i < walk.length; i++) {
  const [a, b] = [walk[i - 1], walk[i]],
   l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let s = 0.02; s < l; s += step)
   yield {
    i: i - 1,
    s,
    l,
    x: a[0] + ((b[0] - a[0]) * s) / l,
    z: a[1] + ((b[1] - a[1]) * s) / l,
    u: (b[0] - a[0]) / l,
    v: (b[1] - a[1]) / l
   };
 }
}

test('Rue du Tertre joins its two mapped paths at the surveyed levels', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
 const way = id => roads.find(r => r.id === id).points;
 for (const [x, z] of way(1594044815)) assert.ok(tertreFloor(x, 49.9, z) !== undefined, [x, z].join());
 assert.deepEqual(
  roads.filter(r => tertrePath(r.id)).map(r => r.id),
  [1594044816]
 );
 assert.equal(tertreTail(1594044814, true), 4.6);
 assert.equal(tertreTail(1594044814, false), undefined);
 assert.equal(tertreTail(undefined, true), undefined);
 // Ground returns of the 2025 laser survey on the walking line.
 for (const [x, z, h] of [
  [138.98, -377.1, 49],
  [137.4, -378.3, 49.72],
  [145.95, -373.55, 47.97],
  [146.6, -372.6, 47.94],
  [147.7, -371.1, 47.02],
  [148.5, -369.95, 46.21]
 ])
  assert.ok(Math.abs(tertreFloor(x, 50, z) - h) < 0.12, [x, z, tertreFloor(x, 50, z), h].join());
 let last;
 for (const {x, z} of along(0.05)) {
  const h = tertreFloor(x, last === undefined ? 50 : last + 1.8, z);
  assert.ok(h !== undefined && Math.abs(h - (last ?? h)) < 0.05, [x, z, h, last].join());
  last = h;
 }
 // Both ends meet the ground that is there already.
 for (const [x, z, lift] of [
  [136.05, -380.35, 0.08],
  [135.02, -378.87, 0.08],
  [149.85, -370.02, 0.05],
  [147.97, -368.68, 0.05]
 ])
  assert.ok(
   Math.abs(tertreFloor(x, 50, z) - grid(x, z) - lift) < 0.1,
   [x, z, tertreFloor(x, 50, z), grid(x, z)].join()
  );
});

test('The walking space is clear, and the drawn floor is the one the camera stands on', () => {
 let spots = 0;
 for (const {x, z, u, v} of along(0.17))
  for (const w of [-0.85, -0.5, 0, 0.5, 0.85]) {
   const p = x - v * w,
    q = z + u * w,
    h = tertreFloor(p, 50, q);
   if (h === undefined) continue;
   spots++;
   const down = hits([p, h + 1.2, q], [p, h - 2, q])[0];
   assert.ok(down && Math.abs(down.point.y - h) < 0.14, ['floor', p, q, h, down?.point.y].join());
   const up = hits([p, h + 0.3, q], [p, h + 12, q])[0];
   if (tertreFloor(p, 60, q) === undefined)
    assert.ok(up.point.y - h > 2.2 && up.point.y - h < 2.42, ['ceiling', p, q].join());
   else if (Math.abs(w) < 0.8) assert.equal(up, undefined, ['sky', p, q].join());
  }
 assert.ok(spots > 350, String(spots));
});

test('Walls close both sides of the covered run, and both mouths are open', () => {
 for (const {i, s, l, x, z, u, v} of along(0.23)) {
  if (i % 3 === 0 || s < 0.3 || l - s < 0.3) continue;
  for (const side of [-1, 1])
   for (const up of [0.1, 1, 1.8]) {
    const h = tertreFloor(x, 49.9, z) + up,
     wall = hits([x, h, z], [x - v * side * 3, h, z + u * side * 3])[0];
    assert.ok(wall && wall.distance > 0.85 && wall.distance < 1.6, [x, z, side, up, wall?.distance].join());
   }
 }
 // Sight lines through each mouth, at three heights and across its width.
 for (const [k, from] of [
  [1, 0],
  [3, 4]
 ])
  for (const w of [-0.7, 0, 0.7])
   for (const up of [0.3, 1.1, 1.9]) {
    const [x, z] = walk[k],
     [a, b] = walk[from],
     l = Math.hypot(a - x, b - z),
     [u, v] = [(a - x) / l, (b - z) / l];
    const p = [x + u * 0.7 - v * w, z + v * 0.7 + u * w],
     q = [x - u * 0.8 - v * w, z - v * 0.8 + u * w],
     h = tertreFloor(x, 49.9, z) + up;
    assert.equal(hits([p[0], h, p[1]], [q[0], h, q[1]]).length, 0, [k, w, up].join());
   }
});

test('The lawn closes over the passage and the slope around it keeps its height', () => {
 let cut = 0,
  raised = 0,
  same = 0;
 for (let x = 128.07; x <= 158; x += 0.25)
  for (let z = -389.93; z <= -362; z += 0.25) {
   const h = grid(x, z),
    open = discards(x, z, h),
    top = hits([x, 60, z], [x, 40, z], [bank])[0]?.point.y ?? -Infinity,
    floor = tertreFloor(x, 60, z);
   if (floor !== undefined) {
    // An open approach: nothing of the old slope hangs over it.
    assert.ok(open, ['slope over the steps', x, z].join());
    continue;
   }
   if (open) {
    cut++;
    assert.ok(top > h, ['hole', x, z].join());
    assert.ok(!discards(x, z, top), ['hole in the lawn', x, z].join());
   }
   const drawn = Math.max(open ? -Infinity : h, top);
   assert.ok(Math.abs(drawn - height(x, z)) < 0.02, ['camera', x, z, drawn, height(x, z)].join());
   if (drawn > h + 0.02) raised++;
   else same++;
   if (Math.hypot(x - 142.5, z + 375.5) > 8) assert.equal(drawn, h);
   // Seen from inside, the old slope never crosses the walking space.
   const under = tertreFloor(x, 49.9, z);
   if (under !== undefined && !open) assert.ok(h > under + 2.25, ['slope inside', x, z].join());
  }
 assert.ok(cut > 200 && raised > 250 && same > 12000, [cut, raised, same].join());
});

test('Nothing on the lawn is taken for the passage below', () => {
 for (const {i, x, z} of along()) {
  if (i === 1 || i === 2) {
   assert.equal(tertreFloor(x, height(x, z), z), undefined);
   assert.ok(height(x, z) >= 51.43);
  }
 }
 for (const [x, z] of [
  [142, -380],
  [142, -372],
  [150, -376],
  [133, -383],
  [138, -375]
 ])
  assert.equal(tertreFloor(x, 49, z), undefined, [x, z].join());
 assert.ok(tertreOpen(137.5, -378.5) && tertreOpen(147.5, -371.5));
 assert.ok(!tertreOpen(142.5, -377.5) && !tertreOpen(130, -385) && !tertreOpen(500, 0));
});

// What the camera does for a move made by hand: hold, then stand on the floor.
function hand(p, dx, dy, dz, scripted = false) {
 p.x += dx;
 p.y += dy;
 p.z += dz;
 tertreKeep(p, scripted);
 const f = tertreFloor(p.x, p.y, p.z);
 p.y = Math.max(p.y, (f ?? height(p.x, p.z)) + 1.8);
 return f;
}
const free = p =>
 [-0.38, 0.38].every(d => tertreFloor(p.x + d, p.y, p.z) !== undefined || tertreFloor(p.x, p.y, p.z + d) !== undefined);

test('A camera walks through both ways without a jump', () => {
 for (const line of [walk, walk.toReversed()]) {
  const p = {x: line[0][0], y: 0, z: line[0][1]};
  p.y = tertreFloor(p.x, 50, p.z) + 1.8;
  hand(p, 0, 0, 0, true);
  for (const [x, z] of line.slice(1)) {
   let n = 0;
   while (Math.hypot(x - p.x, z - p.z) > 0.12) {
    const y = p.y,
     l = Math.hypot(x - p.x, z - p.z),
     f = hand(p, ((x - p.x) * 0.05) / l, 0, ((z - p.z) * 0.05) / l);
    assert.ok(f !== undefined, ['left the passage', p.x, p.y, p.z].join());
    assert.ok(Math.abs(p.y - y) < 0.12, ['jump', p.x, p.z, y, p.y].join());
    assert.ok(++n < 400, 'stuck');
   }
  }
 }
});

test('Inside, a move of any length stays between the walls or leaves by a mouth', () => {
 for (const [x, z] of [
  [141, -376.5],
  [144.6, -375.6],
  [145.3, -374.6]
 ])
  for (let k = 0; k < 48; k++)
   for (const step of [0.03, 0.6, 6, 18]) {
    const p = {x, y: 50, z},
     a = (k * Math.PI) / 24;
    hand(p, 0, 0, 0, true);
    for (let n = 0; n < Math.min(80, 40 / step); n++) {
     const f = hand(p, Math.cos(a) * step, 0, Math.sin(a) * step);
     if (f === undefined) {
      // Out in the open, just past the end of the steps.
      assert.ok(
       Math.min(...[walk[0], walk[4]].map(e => Math.hypot(p.x - e[0], p.z - e[1]))) < 4.6,
       [x, z, k, step, p.x, p.z].join()
      );
      assert.ok(p.y < 53, ['on the lawn', x, z, k, step].join());
      break;
     }
     if (tertreFloor(p.x, 60, p.z) === undefined) {
      assert.ok(free(p), ['against the wall', p.x, p.z].join());
      assert.ok(hits([p.x, f + 1, p.z], [p.x, f + 4, p.z])[0].point.y > p.y + 0.2);
     }
    }
   }
});

test('The hill lifts a camera that comes through its side, and a view set from outside is left alone', () => {
 const p = {x: 141, y: 51.9, z: -371};
 hand(p, 0, 0, 0, true);
 for (let n = 0; n < 60; n++) hand(p, 0, 0, -0.1);
 assert.ok(p.y > 53.2 && Math.abs(p.z + 377) < 0.01);
 const q = {x: 100, y: 200, z: -300};
 assert.equal(tertreKeep(q, false), false);
 const view = {x: 141, y: 50.7, z: -376.5};
 assert.equal(tertreKeep(view, false, true), false);
 assert.deepEqual(view, {x: 141, y: 50.7, z: -376.5});
});

test('A second skin stands behind the lining, and the lining darkens at night', () => {
 for (const {i, s, l, x, z, u, v} of along(0.4)) {
  if (i % 3 === 0 || s < 0.5 || l - s < 0.5) continue;
  const h = tertreFloor(x, 49.9, z) + 1.6;
  for (const side of [-1, 1]) {
   const behind = hits([x, h, z], [x - v * side * 5, h, z + u * side * 5], [lining, built]);
   assert.ok(behind.length > 1 && behind.at(-1).distance - behind[0].distance > 0.5, [x, z, side].join());
  }
  assert.ok(hits([x, h, z], [x, 60, z], [lining]).length > 1);
 }
 const sky = {isHemisphereLight: true, intensity: 0.285},
  scene = {getObjectByProperty: () => sky};
 lining.onBeforeRender(null, scene);
 assert.ok(lining.material.color.r < 0.05);
 sky.intensity = 1.1;
 lining.onBeforeRender(null, scene);
 assert.ok(lining.material.color.r > 0.99);
});
