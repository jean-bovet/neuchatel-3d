import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {
 archHead,
 collegialeArch,
 collegialeClear,
 collegialeDoor,
 collegialeFloor,
 collegialeFronts,
 collegialeGlow,
 collegialeHead,
 collegialeInner,
 collegialeLevel,
 collegialeOpening,
 collegialePass,
 collegialeShut,
 doorHead,
 innerHead
} = await server.ssrLoadModule('/src/roads/collegialePass.ts');
const {afterDark, buildingNight} = await server.ssrLoadModule('/src/rendering/evening.ts');
const {CameraGround} = await server.ssrLoadModule('/src/ground/cameraGround.ts');
const {RoofMap} = await server.ssrLoadModule('/src/ground/roofMap.ts');

// The real ground of the castle hill, roofs and walls.
const hill = JSON.parse(readFileSync('public/data/hill.json'));
const bytes = readFileSync('public/data/hill-heights.bin');
const heights = new Uint16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const relief = new Float32Array(heights.length * 3);
heights.forEach((h, i) => {
 relief[3 * i] = hill.minX + (i % hill.columns) / 2;
 relief[3 * i + 1] = h / 1000;
 relief[3 * i + 2] = hill.minZ + Math.floor(i / hill.columns) / 2;
});
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const bin = readFileSync('public/data/buildings.bin');
const points = ({offset, count}) =>
 new Float32Array(bin.buffer.slice(bin.byteOffset + offset, bin.byteOffset + offset + count * 4));
const roofs = new RoofMap();
const roofPoints = points(manifest.meshes.roofs.positions);
for (const {meshes} of manifest.buildings)
 if (meshes.walls.vertexCount) roofs.add(roofPoints, meshes.roofs.firstVertex, meshes.roofs.vertexCount);
roofs.trim();
function camera() {
 const ground = new CameraGround();
 ground.add(hill, relief, true);
 ground.roofs = roofs;
 return ground;
}
const ground = camera();

const {west, east} = collegialeFronts;
const spot = ({at, along, into}, u, d) => [at[0] + along[0] * u + into[0] * d, at[1] + along[1] * u + into[1] * d];
const local = ({at, along, into}, [x, z]) => [
 (x - at[0]) * along[0] + (z - at[1]) * along[1],
 (x - at[0]) * into[0] + (z - at[1]) * into[1]
];
/** A share `k` of the way through, `u` metres south of the axis, which is a little skew to both walls. */
const within = (k, u) => [0, 1].map(i => spot(west, u, 0)[i] * (1 - k) + spot(east, u, 0)[i] * k);
const indoors = p => local(west, p)[1] > 0 && local(east, p)[1] > 0;

const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A triangle prepared for many rays: its plane, and the two edge functions on it. */
function prepare([a, b, c]) {
 const e = sub(b, a),
  g = sub(c, a),
  n = cross(e, g),
  k = 1 / dot(n, n),
  p = cross(g, n).map(v => v * k),
  q = cross(n, e).map(v => v * k);
 return {n, p, q, no: dot(n, a), po: dot(p, a), qo: dot(q, a)};
}
/** Distance along a ray to a prepared triangle, or Infinity. */
function meet([x, y, z], [i, j, k], {n, p, q, no, po, qo}) {
 const t = (no - n[0] * x - n[1] * y - n[2] * z) / (n[0] * i + n[1] * j + n[2] * k);
 if (!(t > 0)) return Infinity;
 x += i * t;
 y += j * t;
 z += k * t;
 const u = p[0] * x + p[1] * y + p[2] * z - po,
  v = q[0] * x + q[1] * y + q[2] * z - qo;
 return u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9 ? Infinity : t;
}
const wallPoints = points(manifest.meshes.walls.positions),
 castle = JSON.parse(readFileSync('public/data/landmarks.json')).landmarks.find(l => l.key === 'chateau');
const walls = [];
for (let i = castle.meshes.walls.firstVertex, end = i + castle.meshes.walls.vertexCount; i < end; i += 3) {
 const t = [0, 1, 2].map(j => [...wallPoints.subarray((i + j) * 3, (i + j) * 3 + 3)]);
 if (t.some(([x, , z]) => Math.hypot(x + 138.2, z + 192.3) < 14)) walls.push(prepare(t));
}
const lining = [],
 shades = [],
 tints = [];
collegialePass(ground, (a, b, c, d, tint) => {
 for (const t of [
  [a, b, c],
  [a, c, d]
 ])
  if (Math.hypot(...cross(sub(t[1], t[0]), sub(t[2], t[0]))) > 1e-9) lining.push(prepare(t));
 shades.push([a, b, c, d]);
 tints.push(tint.r);
});
// The shader's own rule, run here.
const cut = new Function(
 'x',
 'y',
 'z',
 collegialeOpening
  .replace(/vec2 v=vCityPos\.xz-vec2\((.*?),(.*?)\);/g, 'const v=[x-($1),z-($2)];')
  .replace(/dot\(v,vec2\((.*?),(.*?)\)\)/g, '(v[0]*($1)+v[1]*($2))')
  .replace(/vCityPos\./g, '')
  .replace(/float /g, 'let ')
  .replace(/\b(abs|sqrt|max)\(/g, 'Math.$1(')
  .replace(/discard/g, 'return true') + 'return false;'
);
const first = (o, d, list, skip = () => false) => {
 let best = Infinity;
 for (const t of list) {
  const far = meet(o, d, t);
  if (far < best && !skip(...o.map((v, i) => v + d[i] * far))) best = far;
 }
 return best;
};

test('the warm surround follows both arches, leaving plaster above the jambs', () => {
 for (const [front, width, y] of [
  [west, 2.15, 47],
  [east, 1.53, 46.58]
 ])
  for (const u of [-width, width]) {
   const [x, z] = spot(front, u, -1);
   const depth = h => first([x, h, z], [front.into[0], 0, front.into[1]], lining);
   assert.ok(depth(44) < 1);
   assert.ok(depth(y) > 1);
  }
});

test('both openings are cut in the surveyed castle walls and nowhere else', () => {
 for (const [front, half, head, base] of [
  [west, 1.85, u => doorHead(u, 1.85), 43.2],
  [east, collegialeArch.half, archHead, 43.15]
 ]) {
  for (let u = -half; u <= half; u += half / 8) {
   const o = spot(front, u, -1),
    dir = [front.into[0], 0, front.into[1]];
   for (const [h, open] of [
    [0.2, true],
    [head(u) - 0.02, true],
    [head(u) + 0.35, false]
   ]) {
    const y = base + h,
     far = first([o[0], y, o[1]], dir, walls);
    assert.ok(Math.abs(far - 1) < 0.03, `wall ${far} at ${u}`);
    assert.equal(cut(o[0] + dir[0] * far, y, o[1] + dir[2] * far), open, `u ${u} h ${h}`);
   }
  }
  for (const u of [-half - 0.06, half + 0.06]) {
   const [x, z] = spot(front, u, 0);
   assert.equal(cut(x, base + 1, z), false);
  }
 }
 // A walker looks right through.
 for (const u of [-0.9, -0.5, 0, 0.5, 0.9])
  for (const h of [0.6, 1.6, 2.4]) {
   if (h > innerHead(u * 1.05) - 0.1) continue;
   const [p, q] = [spot(west, u, 0), spot(east, u, 0)],
    d = [(q[0] - p[0]) * 1.6, 0, (q[1] - p[1]) * 1.6],
    a = [p[0] - d[0] * 0.2, p[1] - d[2] * 0.2];
   assert.ok(first([a[0], 43.2 + h, a[1]], d, walls, cut) > 1, `a wall at ${u}, ${h}`);
   assert.ok(first([a[0], 43.2 + h, a[1]], d, lining) > 1, `the lining at ${u}, ${h}`);
  }
});

test('the recess on the courtyard holds a pointed arch, as photographed', () => {
 // Scaled from the photograph against the recess, to 0.1 m.
 assert.ok(Math.abs(innerHead(0) - 2.62) < 0.01 && innerHead(collegialeInner.half) < 1.56);
 for (const [u, h] of [
  [0.85, 2.05],
  [0.47, 2.43]
 ])
  assert.ok(Math.abs(innerHead(u) - h) < 0.1, `${innerHead(u)} at ${u}`);
 for (let u = -1.1; u <= 1.11; u += 0.1)
  for (let h = 0.3; h < archHead(u) - 0.05; h += 0.15) {
   const o = spot(east, u, -1),
    far = first([o[0], 43.15 + h, o[1]], [east.into[0], 0, east.into[1]], lining) - 1,
    open = Math.abs(u) < collegialeInner.half - 0.02 && h < innerHead(u) - 0.05,
    stone = Math.abs(u) > collegialeInner.half + 0.02 || h > innerHead(u) + 0.05;
   if (open) assert.ok(far > 1, `closed at ${u}, ${h}: ${far}`);
   else if (stone) assert.ok(Math.abs(far - 0.18) < 0.02, `no stone at ${u}, ${h}: ${far}`);
  }
});

// From beside the courtyard mouth a push into the wing once set the camera on its roof.
test('small steps near both mouths never lift the camera', () => {
 // Square across the way, 1.6 m outside the courtyard arch, as four key presses go.
 for (const step of [0.1, 0.31, 0.93])
  for (const turn of [-0.1, 0, 0.1]) {
   const g = camera();
   let at = place(g, [-134.26, 45.15, -193.81]);
   for (let n = 0; n < 4 / step; n++) {
    at = move(g, at, [at[0] - (0.357 + turn) * step, at[1], at[2] - 0.934 * step]);
    assert.ok(at[1] < 45.5, `lifted to ${at}`);
   }
  }
 let seed = 1;
 const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
 const lifted = [];
 for (const front of [west, east])
  for (let run = 0; run < 250; run++) {
   const g = camera(),
    [x, z] = spot(front, random() * 2 - 1, -random() * 2.6);
   if (!allowed([x, 45.2, z])) continue;
   let at = place(g, [x, 45.2, z]);
   for (let n = 0; n < 60; n++) {
    const a = random() * Math.PI * 2,
     step = random() ** 2 * 1.2,
     was = at;
    at = move(g, at, [at[0] + Math.cos(a) * step, at[1], at[2] + Math.sin(a) * step]);
    if (at[1] - was[1] > 0.4) {
     lifted.push(`${was.map(v => v.toFixed(2))} to ${at.map(v => v.toFixed(2))}`);
     break;
    }
    if (Math.abs(local(front, flat(at))[1]) > 4) break;
   }
  }
 assert.deepEqual(lifted, []);
});

test('a raised camera ducks under the courtyard arch, in and out', () => {
 for (const [from, way] of [
  [2, -1],
  [-2.2, 1]
 ])
  for (const y of [45.4, 45.7, 46, 46.3])
   for (const step of [0.05, 0.15, 0.5]) {
    const g = camera(),
     [x, z] = spot(east, 0, from);
    let at = place(g, [x, y, z]);
    for (let n = 0; n < 4.5 / step; n++) {
     at = move(g, at, [at[0] + way * east.into[0] * step, at[1], at[2] + way * east.into[1] * step]);
     const [u, d] = local(east, flat(at));
     if (d > 0 && d < 0.45) assert.ok(at[1] < 43.15 + innerHead(u), `through the stone at ${at}`);
    }
    assert.ok(way * local(east, flat(at))[1] > 1.5, `stopped at ${at}`);
   }
});

test('after dark the stones of both openings take the castle light and the room stays dim', () => {
 const light = new Function(
  'x',
  'y',
  'z',
  'red',
  collegialeGlow
   .replace(/vec2 v=railStone\.xz-vec2\((.*?),(.*?)\);/g, 'const v=[x-($1),z-($2)];')
   .replace(/dot\(v,vec2\((.*?),(.*?)\)\)/g, '(v[0]*($1)+v[1]*($2))')
   .replace(/totalEmissiveRadiance.*;/, 'return lit;')
   .replace(/railStone\./g, '')
   .replace(/vColor\.r/g, 'red')
   .replace(/float /g, 'let ')
   .replace(/smoothstep\(0\.,(.*?),d\)/g, 'smooth(d/$1)')
   .replace(/^/, 'const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};')
   .replace(/\babs\(/g, 'Math.abs(') + 'return 0;'
 );
 let lit = 0;
 shades.forEach((quad, i) => {
  const [x, y, z] = [0, 1, 2].map(k => quad.reduce((sum, p) => sum + p[k] / 4, 0)),
   value = light(x, y, z, tints[i]),
   [[u, d], [v, e]] = [west, east].map(front => local(front, [x, z]));
  const portal = (d < 0.75 && d > -0.1 && Math.abs(u) < 2.4) || (e < 0.45 && e > -0.1 && Math.abs(v) < 2);
  // Setts, timber and iron are darker than any dressed stone.
  if (portal && tints[i] > 0.23) {
   assert.ok(value > 0.34, `dark stone at ${x}, ${y}, ${z}`);
   lit++;
  } else assert.equal(value, 0, `light at ${x}, ${y}, ${z}`);
 });
 assert.ok(lit > 100);
 for (const front of [west, east]) {
  const [x, z] = spot(front, 1.2, -0.03);
  assert.equal(light(x, 45, z, 0.5), 1, 'full light on the face');
 }
 assert.match(collegialeGlow, /\*uEvening;\}$/, 'nothing by day');
});

test('stonework covers every cut edge', () => {
 // Seen from outside, no line through the cut ends in the hollow shell.
 for (const [front, half, base] of [
  [west, 1.88, 43.2],
  [east, 1.195, 43.15]
 ])
  for (const from of [-1.8, 0, 1.8]) {
   const o = spot(front, from, -4),
    eye = [o[0], base + 1.7, o[1]];
   for (let u = -half - 0.1; u <= half + 0.1; u += 0.05)
    for (let h = 0.1; h < 4.3; h += 0.1) {
     const [x, z] = spot(front, u, 0);
     if (!cut(x, base + h, z)) continue;
     const d = sub([x, base + h, z], eye),
      stone = first(eye, d, lining),
      wall = first(eye, d, walls, cut);
     if (stone < 40 && stone <= wall) continue;
     // Nothing of the lining: the line must have come out at the far mouth.
     const [e, s] = [eye[0] + d[0] * Math.min(wall, 40), eye[2] + d[2] * Math.min(wall, 40)];
     assert.ok(!indoors([e, s]) && wall > 1.5, `open at ${from} ${u.toFixed(2)} ${h.toFixed(1)}`);
    }
  }
});

test('the floor follows the drawn ground and the way is clear', () => {
 for (let d = -3.4; d < 8; d += 0.2)
  for (let u = -3.6; u <= 3.2; u += 0.2) {
   const [x, z] = spot(west, u, d),
    floor = collegialeFloor(x, 44, z);
   if (floor === undefined) continue;
   assert.ok(Math.abs(floor - ground.height(x, z)) < 0.13, `floor ${floor} ground ${ground.height(x, z)}`);
   const drawn =
    50 -
    first(
     [x, 50, z],
     [0, -1, 0],
     shades.filter(q => q.every(p => p[1] < 43.4)).flatMap(([a, b, c, e]) => [prepare([a, b, c]), prepare([a, c, e])])
    );
   if (indoors([x, z]) && Math.abs(u) < 1.1) assert.ok(Math.abs(drawn - floor) < 0.1, `drawn ${drawn} floor ${floor}`);
  }
 // Nothing but the floor stands where a walker goes.
 for (const [a, b, c, d] of shades)
  for (const s of [0, 0.5, 1])
   for (const t of [0, 0.5, 1]) {
    const p = a.map((_, i) => (a[i] * (1 - s) + b[i] * s) * (1 - t) + (d[i] * (1 - s) + c[i] * s) * t);
    if (p[1] < 43.4 || p[1] > 43.2 + 2.4 || !indoors([p[0], p[2]])) continue;
    const k = local(west, [p[0], p[2]])[1] / 5.5;
    assert.ok(
     Math.abs(local(k < 0.5 ? west : east, [p[0], p[2]])[0]) > (p[1] < 43.15 + 1.6 ? 0.98 : 0.6),
     `in the way at ${p}`
    );
   }
 // The kerb of the forecourt stops at the wall and is kept outside.
 const pieces = hill.curbs.flatMap(c => c.slice(1).map((p, i) => [(p[0] + c[i][0]) / 2, (p[1] + c[i][1]) / 2]));
 const gone = pieces.filter(([x, z]) => collegialeClear(x, z));
 assert.ok(gone.length >= 10 && gone.length < 20, String(gone.length));
 assert.ok(gone.every(indoors));
 assert.ok(!collegialeClear(...spot(west, 0, -0.1)) && !collegialeClear(...spot(east, 0, -0.1)));
});

const eyeLine = 1.8;
/** One hand-made step. Returns where the camera ends up. */
function move(g, at, to) {
 const p = {x: to[0], y: to[1], z: to[2]};
 g.constrain(p, false);
 return [p.x, p.y, p.z];
}
const place = (g, [x, y, z]) => {
 const p = {x, y, z};
 g.constrain(p, true, true);
 return [p.x, p.y, p.z];
};
const flat = ([x, , z]) => [x, z];
const allowed = p => collegialeFloor(...p) !== undefined || !roofs.closed({x: p[0], y: p[1], z: p[2]});

// Walk from open ground through a chosen spot of a mouth, then along the way.
function enter(front, u, angle, step) {
 const g = camera(),
  far = front === west ? east : west,
  goal = spot(front, u, 0),
  a = (angle * Math.PI) / 180,
  run = [
   front.into[0] * Math.cos(a) + front.along[0] * Math.sin(a),
   front.into[1] * Math.cos(a) + front.along[1] * Math.sin(a)
  ];
 // As far back as this line runs clear of the towers and wings beside the
 // mouth: on to open ground, or to the edge of the walkway between them.
 let start = 0;
 while (start < 7 && allowed([goal[0] - run[0] * (start + 0.1), 45, goal[1] - run[1] * (start + 0.1)])) start += 0.1;
 if (start < 0.8) return;
 let at = place(g, [goal[0] - run[0] * start, 45, goal[1] - run[1] * start]),
  jump = 0;
 const go = d => {
  const next = move(g, at, [at[0] + d[0] * step, at[1], at[2] + d[1] * step]);
  jump = Math.max(jump, Math.abs(next[1] - at[1]) - Math.hypot(next[0] - at[0], next[2] - at[2]) * 0.2);
  assert.ok(allowed(next), `in a wall at ${next}`);
  at = next;
 };
 for (let n = 0; n < (start + 0.6) / step + 1 && local(front, flat(at))[1] < 0.2; n++) go(run);
 const reached = indoors(flat(at));
 const out = spot(far, 0, -3);
 for (let n = 0; n < 14 / step + 2 && local(far, flat(at))[1] > -1.5; n++) {
  const [x, z] = [out[0] - at[0], out[1] - at[2]],
   l = Math.hypot(x, z);
  go([x / l, z / l]);
 }
 return {reached, through: local(far, flat(at))[1] <= -1.5, jump, end: at};
}
test('a camera enters each mouth at any angle and across its width, and leaves by the other', () => {
 let ways = 0;
 for (const [front, half] of [
  [west, collegialeDoor.half],
  [east, collegialeInner.half]
 ])
  for (const angle of [0, 25, -25, 45, -45])
   for (const share of [-0.95, -0.6, -0.3, 0, 0.3, 0.6, 0.95])
    for (const step of [0.03, 0.2, 0.9]) {
     // Aimed across the doorway at its far jamb, a long step slides past it.
     if (Math.abs(angle) === 45 && angle * share > 0.8 * 45) continue;
     const way = enter(front, half * share, angle, step),
      name = `${front === west ? 'west' : 'east'} ${angle}° ${share} step ${step}`;
     // A tower or wing stands in this line.
     if (!way) {
      assert.ok(Math.abs(angle) === 45 || angle * share < 0, `no way in: ${name}`);
      continue;
     }
     ways++;
     assert.ok(way.reached, `not in: ${name}`);
     assert.ok(way.through, `not through: ${name} ends ${way.end}`);
     assert.ok(way.jump < 0.1, `jump ${way.jump}: ${name}`);
    }
 assert.ok(ways > 160, `${ways} ways`);
});

test('from the open ground before each mouth, steering at the doorway leads in', () => {
 let ways = 0;
 const lost = [];
 for (const [front, near, spread] of [
  [west, 4.2, 4],
  [east, 2.9, 1.5]
 ])
  for (const back of [near, near + 1.5, near + 3])
   for (let u = -spread; u <= spread; u += 0.4)
    for (const aim of [-0.6, 0, 0.6])
     for (const step of [0.04, 0.3, 1]) {
      const [x, z] = spot(front, u, -back),
       [e, s] = spot(front, aim, 0.3),
       l = Math.hypot(e - x, s - z);
      if (roofs.closed({x, y: 45, z}) || Math.abs(u - aim) > back) continue;
      const g = camera();
      let at = place(g, [x, 45.2, z]);
      for (let n = 0; n < (l + 2) / step + 3 && !indoors(flat(at)); n++)
       at = move(g, at, [at[0] + ((e - x) / l) * step, at[1], at[2] + ((s - z) / l) * step]);
      ways++;
      if (!indoors(flat(at)))
       lost.push(
        `${front === west ? 'west' : 'east'} from ${u.toFixed(1)},-${back} to ${aim} step ${step}: ${local(front, flat(at)).map(v => v.toFixed(2))}`
       );
     }
 assert.ok(ways > 500, `${ways} ways`);
 assert.deepEqual(lost, []);
});

// Keep pushing one way, as a drag or a held key does, in or out and at an
// angle: the camera slides along what it meets and never stays caught.
test('a camera that keeps its heading slides on, in and out', () => {
 const caught = [];
 for (const front of [west, east])
  for (const angle of [0, 25, -25, 45, -45])
   for (const u of [-0.7, -0.3, 0.3, 0.7])
    for (const step of [0.04, 0.34, 1, 1.7]) {
     const a = (angle * Math.PI) / 180,
      run = [0, 1].map(i => front.into[i] * Math.cos(a) + front.along[i] * Math.sin(a)),
      name = `${front === west ? 'west' : 'east'} ${angle}° ${u} step ${step}`;
     let g = camera(),
      [x, z] = spot(front, u, 1.2),
      at = place(g, [x, 45.2, z]);
     const free = () => collegialeFloor(...at) === undefined && !roofs.closed({x: at[0], y: at[1], z: at[2]});
     for (let n = 0; n < 9 / step + 3 && !free(); n++) {
      at = move(g, at, [at[0] - run[0] * step, at[1], at[2] - run[1] * step]);
      assert.ok(allowed(at), `in a wall at ${at}: ${name}`);
     }
     if (!free()) caught.push(`out ${name}: ${local(front, flat(at)).map(v => v.toFixed(2))}`);
     g = camera();
     [x, z] = spot(front, u - Math.sin(a) * 1.2, -1.2);
     // One of the towers stands there.
     if (collegialeFloor(x, 45.2, z) === undefined) continue;
     at = place(g, [x, 45.2, z]);
     for (let n = 0; n < 9 / step + 3 && local(front, flat(at))[1] < 2.5; n++)
      at = move(g, at, [at[0] + run[0] * step, at[1], at[2] + run[1] * step]);
     if (local(front, flat(at))[1] < 2.5) caught.push(`in ${name}: ${local(front, flat(at)).map(v => v.toFixed(2))}`);
    }
 assert.deepEqual(caught, []);
});

// A ledge of a few centimetres in the outline once threw the camera through a wall.
test('a long drag right through and out again never ends in a building', () => {
 const lost = [];
 for (const front of [west, east])
  for (let angle = -60; angle <= 60; angle += 5)
   for (let u = -1; u < 1.05; u += 0.1)
    for (const step of [0.1, 0.25, 0.45, 0.6, 0.61, 0.8, 1.1]) {
     const a = (angle * Math.PI) / 180,
      run = [0, 1].map(i => front.into[i] * Math.cos(a) + front.along[i] * Math.sin(a)),
      [x, z] = spot(front, u, 0.8),
      g = camera();
     // The jambs stand there.
     if (collegialeFloor(x, 45.2, z) === undefined) continue;
     let at = place(g, [x, 45.2, z]);
     for (const way of [1, -1])
      for (let n = 0; n < 14 / step; n++) {
       at = move(g, at, [at[0] + way * run[0] * step, at[1], at[2] + way * run[1] * step]);
       if (allowed(at)) continue;
       lost.push(
        `${front === west ? 'west' : 'east'} ${angle}° ${u.toFixed(1)} step ${step} at ${at.map(v => v.toFixed(2))}`
       );
       break;
      }
    }
 assert.deepEqual(lost, []);
});

test('inside, a step of any length stays between the walls and under the ceiling', () => {
 for (const d of [0.17, 0.35, 0.5, 0.65, 0.85])
  for (const u of [-0.7, 0, 0.7])
   for (let a = 0; a < 360; a += 15)
    for (const far of [0.3, 1, 3, 12, 60])
     for (const rise of [0, 0.5, -0.5]) {
      const g = camera(),
       [x, z] = within(d, u),
       high = far === 1 && d < 0.85 ? 45.9 : 45.1;
      let at = place(g, [x, high, z]);
      const [e, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
      for (let n = 0; n < 3; n++) {
       const was = at;
       at = move(g, at, [at[0] + e * far, at[1] + rise * Math.min(far, 3), at[2] + s * far]);
       assert.ok(allowed(at), `${d} ${u} ${a}° ${far}: in a wall at ${at}`);
       if (!indoors(flat(at))) {
        // Out: only through a doorway.
        const side = local(west, flat(at))[1] <= 0 ? west : east;
        // A long step ends where the walls outside let it. It still leaves on
        // the side it was heading for.
        if (far > 3) {
         const ahead = e * west.into[0] + s * west.into[1];
         assert.ok(side === west ? ahead < 0.35 : ahead > -0.35, `${d} ${u} ${a}° ${far}: out on the wrong side`);
         break;
        }
        const [p, q] = [local(side, flat(was)), local(side, flat(at))],
         cross = p[0] + ((q[0] - p[0]) * p[1]) / (p[1] - q[1]);
        // Three metres may slide along a wall and on through the doorway.
        if (indoors(flat(was)) && far < 3)
         assert.ok(Math.abs(cross) < 1.5, `${d} ${u} ${a}° ${far}: through the wall at ${cross}`);
        break;
       }
       const level = collegialeLevel(at[0], at[2]);
       assert.ok(at[1] < level + collegialeHead - 0.2, `above the ceiling at ${at}`);
       assert.ok(at[1] > level + eyeLine - 0.05, `below the floor at ${at}`);
      }
     }
});

test('from above the camera rests on the roof, and backing out climbs no wall', () => {
 for (const d of [0.1, 0.3, 0.5, 0.7, 0.9])
  for (const u of [-1, 0, 1]) {
   const g = camera(),
    [x, z] = within(d, u);
   let at = place(g, [x, 72, z]);
   for (let n = 0; n < 60; n++) at = move(g, at, [x, at[1] - 1, z]);
   assert.ok(at[1] > 54, `pulled down to ${at[1]}`);
  }
 for (const [front, sign] of [
  [west, 1],
  [east, 1]
 ])
  for (const step of [0.05, 0.3, 1.5]) {
   const g = camera(),
    [x, z] = spot(front, 0, 1.5);
   let at = place(g, [x, 45.1, z]);
   for (let n = 0; n < 9 / step; n++) {
    at = move(g, at, [at[0] - front.into[0] * step * sign, at[1] + step * 0.04, at[2] - front.into[1] * step]);
    if (local(front, flat(at))[1] > -4) assert.ok(at[1] < 46, `climbed to ${at}`);
   }
   assert.ok(local(front, flat(at))[1] < -6, `stopped at ${at}`);
  }
});

// The view starts 1 m ahead of the eye. Whatever the camera is pressed
// against, the frame must begin on the lining or outside a mouth.
test('no frame opens behind the lining', () => {
 const seen = new Map();
 for (const d of [0.1, 0.5, 0.9, 1.4, 2, 2.7, 3.5, 4.2, 4.8, 5.2])
  for (const side of [-1, -0.5, 0, 0.5, 1])
   for (const lift of [0, 0.6]) {
    const g = camera(),
     middle = within(d / 5.4, 0);
    let at = place(g, [middle[0], 45.1 + lift, middle[1]]);
    // Set down in the stone over the arch.
    if (collegialeFloor(...at) === undefined) continue;
    for (let n = 0; n < 8; n++)
     at = move(g, at, [at[0] + west.along[0] * side * 0.3, at[1], at[2] + west.along[1] * side * 0.3]);
    if (!indoors(flat(at))) continue;
    const key = `${at.map(v => v.toFixed(1))}`;
    if (seen.has(key)) continue;
    seen.set(key, true);
    for (let a = 0; a < 360; a += 15)
     for (const pitch of [-0.5, 0, 0.35]) {
      const c = Math.cos(pitch),
       ahead = [c * Math.cos((a * Math.PI) / 180), Math.sin(pitch), c * Math.sin((a * Math.PI) / 180)],
       right = [-Math.sin((a * Math.PI) / 180), 0, Math.cos((a * Math.PI) / 180)],
       up = cross(right, ahead);
      for (const i of [-1, -0.5, 0, 0.5, 1])
       for (const j of [-1, 0, 1]) {
        // 60 degrees high, 16:10.
        const ray = ahead.map((v, n) => v + right[n] * i * 0.92 + up[n] * j * 0.577),
         start = at.map((v, n) => v + ray[n]),
         stone = first(start, ray, lining),
         wall = first(start, ray, walls, cut);
        if (stone <= wall && stone < 60) continue;
        // Past the lining: it must have left by a mouth, or look at the ground.
        const reach = Math.min(wall, 60);
        const crossed = [west, east].some(front => {
         const [p, q] = [
          local(front, flat(start)),
          local(front, [start[0] + ray[0] * reach, start[2] + ray[2] * reach])
         ];
         if (p[1] <= 0) return true;
         if (q[1] > 0.02) return false;
         const t = p[1] / (p[1] - q[1]),
          u = p[0] + (q[0] - p[0]) * t;
         return Math.abs(u) < (front === west ? 1.9 : 1.2);
        });
        const down = start[1] + ray[1] * reach < 43;
        // Between the wall itself and the return 13 cm behind it, the frame
        // may show the back of the same plaster.
        const back = [west, east].some(front => {
         const depth = local(front, flat(start))[1];
         return depth > -0.01 && depth < 0.14;
        });
        assert.ok(crossed || down || back, `at ${at} heading ${a} pitch ${pitch} ray ${i},${j}: wall ${wall}`);
       }
     }
   }
 assert.ok(seen.size > 50, `${seen.size} places`);
});

// Between the towers and wings outside, no wall comes nearer than the frame.
test('before both mouths the frame never opens inside a tower or a wing', () => {
 let places = 0;
 const open = [];
 for (const front of [west, east])
  for (let d = -0.1; d > -3.7; d -= 0.2)
   for (let u = -3.6; u < 3.3; u += 0.2) {
    const [x, z] = spot(front, u, d);
    if (collegialeFloor(x, 45.1, z) === undefined) continue;
    // Stand there, then let a small move push the camera off the walls.
    const g = camera(),
     at = move(g, place(g, [x, 45.1, z]), [x + 0.01, 45.1, z]);
    // Where the roof map is open, the camera has always come this near.
    if (collegialeFloor(...at) === undefined || !roofs.closed({x: at[0], y: at[1], z: at[2]})) continue;
    places++;
    for (let a = 0; a < 360; a += 10) {
     const [e, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
     for (const i of [-1.03, 0, 1.03])
      for (const j of [-0.577, 0, 0.577]) {
       const ray = [e - s * i, j, s + e * i];
       if (first(at, ray, walls, cut) > 1) continue;
       // Then a skin must stand close behind that wall, before anything else.
       // Between the gate's wall and its return only bare plaster shows.
       const start = at.map((v, n) => v + ray[n]),
        skin = first(start, ray, lining),
        [across, depth] = local(front, flat(start));
       if (depth > -0.02 && depth < 0.14) continue;
       // Right through the tower's corner, back in the open before the portal.
       if (front === west && Math.abs(across) < 2.25 && depth < 0) continue;
       const next = first(start, ray, walls, cut);
       // Across a corner the other face of the same wall follows close by.
       if (next < 1.3) continue;
       if (skin > 4 || skin > next)
        open.push(`${front === west ? 'west' : 'east'} ${local(front, flat(at)).map(v => v.toFixed(2))} heading ${a}`);
      }
    }
   }
 assert.ok(places > 100, `${places} places`);
 assert.deepEqual([...new Set(open)], []);
});

// After dark both leaves are shut.
const atNight = run => {
 buildingNight.value = 1;
 try {
  run();
 } finally {
  buildingNight.value = 0;
 }
};
const eye = ([x, y, z]) => ({x, y, z}),
 leafDepth = 0.7;
/** Before the shut leaves or behind them, for an eye in the portal, the passage or the ground at either end. */
const side = p => Math.sign(local(west, flat(p))[1] - leafDepth);

test('the leaves shut at sunset and open again at sunrise', () => {
 const p = {x: -150, y: 45, z: -186};
 for (const [value, shut] of [
  [0, false],
  [0.5, false],
  [0.74, false],
  [0.76, true],
  [1, true],
  [0.2, false]
 ]) {
  buildingNight.value = value;
  assert.equal(afterDark(), shut);
  assert.equal(collegialeShut(p), shut);
 }
 buildingNight.value = 0;
});

test('shut, the leaves fill the doorway, face both ways and carry the castle light', () => {
 const main = [],
  folded = [],
  shut = [];
 const into = list => (a, b, c, d, tint) => list.push([a, b, c, d, tint.r]);
 collegialePass(ground, into(main), into(folded), into(shut));
 assert.equal(main.length + folded.length, shades.length, 'by day the same faces as ever');
 assert.ok(folded.length > 10 && shut.length > 40);
 const list = shut.flatMap(([a, b, c, d]) => [prepare([a, b, c]), prepare([a, c, d])]);
 for (const from of [-4, 4.4])
  for (let u = -1.26; u < 1.27; u += 0.07)
   for (let h = 0.02; h < doorHead(u) - 0.03; h += 0.09) {
    const o = spot(west, u * 0.3, from),
     [x, z] = spot(west, u, leafDepth),
     far = first([o[0], 44.8, o[1]], [x - o[0], 43.2 + h - 44.8, z - o[1]], list);
    assert.ok(far < 1.01 && far > 0.95, `open at ${u}, ${h} from ${from}: ${far}`);
   }
 const text = collegialeGlow;
 assert.match(text, /\*uEvening;\}$/);
 const lit = ([, d], y, red) => {
  const [low, high] = text
    .match(/d>(\.\d+)&&d<([\d.]+)&&railStone\.y>/)
    .slice(1)
    .map(Number),
   floor = Number(text.match(/railStone\.y>(43\.2\d+)/)[1]);
  return red > 0.23 || (d > low && d < high && y > floor);
 };
 let front = 0;
 for (const [a, b, c, d, red] of shut) {
  const mid = [0, 1, 2].map(i => (a[i] + b[i] + c[i] + d[i]) / 4),
   place = local(west, flat(mid));
  // The side towards the forecourt, and nothing of the other.
  if (place[1] <= leafDepth + 1e-6) {
   if (mid[1] > 43.27) assert.ok(lit(place, mid[1], red), `dark at ${mid}`);
   front++;
  }
 }
 assert.ok(front > 30);
 // Seen from both sides, two boards in one plane would flicker through each other.
 const boards = shut
  .filter(f => Math.max(...f.slice(0, 4).map(p => p[1])) - Math.min(...f.slice(0, 4).map(p => p[1])) > 1.5)
  .map(([a, b, c, d]) => local(west, flat([0, 1, 2].map(i => (a[i] + b[i] + c[i] + d[i]) / 4)))[1]);
 const outer = Math.max(...boards.filter(d => d < leafDepth - 1e-6)),
  inner = Math.min(...boards.filter(d => d >= leafDepth - 1e-6));
 assert.ok(inner - outer > 0.02, `${inner - outer} m between the two sides`);
});

test('shut, the leaves hold every step from either side, however long and rising', () => {
 atNight(() => {
  const starts = [
   ...[-0.95, -2, -3.2, -5, -9, -16].flatMap(d => [-0.8, 0, 0.8, 2].map(u => spot(west, u, d))),
   ...[2.35, 3, 4, 5].flatMap(d => [-0.6, 0, 0.6].map(u => spot(west, u, d))),
   ...[-1.5, -3, -6, -12].flatMap(d => [-0.6, 0, 0.6].map(u => spot(east, u, d)))
  ];
  const bad = [];
  let held = 0;
  for (const [x, z] of starts)
   for (const far of [0.05, 0.4, 1.5, 3, 6, 11, 20, 45])
    for (let a = 0; a < 360; a += 15)
     for (const slope of [-0.2, 0, 0.12, 0.35]) {
      const g = camera(),
       [dx, dz] = [Math.cos((a * Math.PI) / 180) * far, Math.sin((a * Math.PI) / 180) * far];
      let at = place(g, [x, 45.05, z]);
      if (!allowed(at)) continue;
      const from = side(at);
      for (let n = 0; n < 3; n++) {
       const was = at;
       at = move(g, at, [at[0] + dx, at[1] + slope * far, at[2] + dz]);
       const [u, d] = local(west, flat(at)),
        told = `${was.map(v => v.toFixed(2))} to ${at.map(v => v.toFixed(2))} at ${a} by ${far}, ${slope}`;
       // Over the roofs or round the castle is another matter.
       if (at[1] > 48 || was[1] > 48 || Math.abs(u) > 10) break;
       if (side(at) !== from) bad.push(`through: ${told}`);
       if (Math.abs(u) < 1.3 && Math.abs(d - leafDepth) < 1.59) bad.push(`too near: ${told}`);
       if (!allowed(at)) bad.push(`in a wall: ${told}`);
       // Held, it ends on its way and is not thrown aside or up.
       if (Math.hypot(at[0] - was[0], at[2] - was[2]) > far + 1.2) bad.push(`thrown: ${told}`);
       if (Math.abs(u) < 1.3 && Math.abs(d - leafDepth) < 1.62) held++;
      }
     }
  assert.ok(held > 500, `${held} held`);
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} steps`);
 });
});

test('shut, the leaves reach for nobody beside the castle, level with them', () => {
 atNight(() => {
  const bad = [];
  let steps = 0;
  for (let u = -40; u <= 40; u += 2)
   for (const d of [0.75, 1.3, 1.9, 2.2]) {
    if (Math.abs(u) < 7) continue;
    const [x, z] = spot(west, u, d);
    for (let a = 0; a < 360; a += 3)
     for (const far of [0.1, 0.5, 2]) {
      const g = camera(),
       at = place(g, [x, g.minimum(x, z) + 0.1, z]);
      if (!allowed(at)) continue;
      const goal = [at[0] + Math.cos((a * Math.PI) / 180) * far, at[1], at[2] + Math.sin((a * Math.PI) / 180) * far],
       to = move(g, at, goal);
      steps++;
      if (Math.hypot(to[0] - goal[0], to[2] - goal[2]) > 3)
       bad.push(`${at.map(v => v.toFixed(2))} to ${to.map(v => v.toFixed(2))} at ${a} by ${far}`);
     }
   }
  assert.ok(steps > 10000, `${steps} steps`);
  assert.deepEqual(bad.slice(0, 5), [], `${bad.length} thrown`);
 });
});

test('shut, the camera still slides along the leaves and walks away from them', () => {
 atNight(() => {
  for (const [front, start, way] of [
   [west, -0.95, -1],
   [west, 2.4, 1]
  ])
   for (const step of [0.05, 0.3, 1]) {
    const g = camera();
    let at = place(g, [...spot(front, -0.5, start)].toSpliced(1, 0, 45.05));
    for (let n = 0; n < 1.2 / step; n++)
     at = move(g, at, [
      at[0] + west.along[0] * step - way * west.into[0] * step,
      at[1],
      at[2] + west.along[1] * step - way * west.into[1] * step
     ]);
    assert.ok(local(west, flat(at))[0] > 0.2, `stuck beside the leaves at ${at}`);
    for (let n = 0; n < 3 / step; n++)
     at = move(g, at, [at[0] + way * west.into[0] * step, at[1], at[2] + way * west.into[1] * step]);
    assert.ok(Math.abs(local(west, flat(at))[1] - leafDepth) > 3, `held back at ${at}`);
   }
 });
});

test('who stands in the doorway or behind it at nightfall is neither thrown nor trapped', () => {
 for (const d of [-0.8, -0.3, 0.3, 0.7, 1.2, 2, 2.2])
  for (const way of [-1, 1])
   for (const step of [0.04, 0.4, 1.5]) {
    const g = camera(),
     [x, z] = spot(west, 0.2, d);
    let at = move(g, place(g, [x, 45.05, z]), [x + 0.01, 45.05, z]);
    atNight(() => {
     assert.equal(collegialeShut(eye(at)), false, `shut on an eye at ${d}`);
     const was = at;
     at = move(g, at, [at[0], at[1], at[2]]);
     assert.ok(Math.hypot(at[0] - was[0], at[2] - was[2]) < 0.01, `pushed from ${was} to ${at}`);
     // Straight out, then on by the axis of the passage.
     for (let n = 0; n < 9 / step; n++) {
      const [u, s] = local(west, flat(at)),
       pull = way > 0 && s < 5.5 ? -0.3 * u : 0;
      at = move(g, at, [
       at[0] + (way * west.into[0] + pull * west.along[0]) * step,
       at[1],
       at[2] + (way * west.into[1] + pull * west.along[1]) * step
      ]);
     }
     const out = local(west, flat(at))[1];
     assert.ok(way > 0 ? out > 7 : out < -4, `from ${d} by ${step}: stopped at ${out}`);
     assert.equal(collegialeShut(eye(at)), true, 'shut behind it');
    });
   }
 // From the middle of the passage the way out is the courtyard.
 atNight(() => {
  const g = camera();
  let at = place(g, [...within(0.6, 0)].toSpliced(1, 0, 45.05));
  assert.equal(collegialeShut(eye(at)), true);
  for (let n = 0; n < 30; n++) at = move(g, at, [at[0] - east.into[0] * 0.3, at[1], at[2] - east.into[1] * 0.3]);
  assert.ok(local(east, flat(at))[1] < -3, `trapped at ${at}`);
 });
});

test('a tour or a named view passes the shut gate as it likes', () => {
 atNight(() => {
  const g = camera();
  for (let d = -6; d < 9; d += 0.25) {
   const [x, z] = d < 2.7 ? spot(west, 0, d) : within(d / 5.4, 0),
    p = {x, y: 45.05, z};
   g.constrain(p, true);
   assert.ok(p.x === x && p.z === z, `moved at ${d}`);
   // Never a leaf across its view.
   if (Math.abs(d - leafDepth) < 1.5) assert.equal(collegialeShut(p), false);
  }
 });
});
