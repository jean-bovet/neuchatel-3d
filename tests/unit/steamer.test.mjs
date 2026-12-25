import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'vite';
import {Box3, Matrix4} from 'three';
import {gangwayLift, period, voyage} from '../../src/moving/steamerRoute.ts';

test('return alongside without discontinuities', () => {
 const berth = voyage(0);
 assert.deepEqual(voyage(period), berth);
 let last = berth;
 for (let i = 1; i <= 10000; i++) {
  const t = (i * period) / 10000,
   p = voyage(t);
  assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 0.26);
  assert.ok(Math.cos(p.a - last.a) > 0.99999);
  // Braking from 4 m/s over 50 s peaks at 1.5 * 4 / 50 m/s².
  assert.ok(Math.abs(p.speed - last.speed) <= (0.12 * period) / 10000);
  if (gangwayLift(t) < 1) assert.ok(p.tied);
  if (p.tied) assert.deepEqual(p, berth);
  last = p;
 }
});

test('stow before release, secure before lowering, creep alongside', () => {
 assert.equal(gangwayLift(0), 0);
 assert.equal(gangwayLift(14), 1);
 assert.ok(voyage(14).tied && !voyage(16).tied);
 assert.equal(voyage(17).speed, 0);
 assert.ok(Math.abs(voyage(period - 25).speed) < 0.2);
 assert.ok(!voyage(period - 14).tied && voyage(period - 12).tied);
 assert.equal(gangwayLift(period - 12), 1);
 assert.equal(gangwayLift(period - 1), 0);
});

test('swept hull and paddle boxes clear the mapped banks, docks and moored boats', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
  const {harbour, harbourDecks} = await server.ssrLoadModule('/src/places/harbour-place.ts');
  const g = JSON.parse(readFileSync('public/data/geography.json'));
  const lake = g.water.reduce((a, b) => (a.length > b.length ? a : b));
  const obstacles = [];
  function triangle(a, b, c) {
   const x = Math.min(a[0], b[0], c[0]),
    z = Math.min(a[1], b[1], c[1]);
   const X = Math.max(a[0], b[0], c[0]),
    Z = Math.max(a[1], b[1], c[1]);
   if (X > 360 && x < 535 && Z > -80 && z < 440) obstacles.push({x, z, X, Z, a, b, c});
  }
  lake.forEach((p, i) => triangle(p, p, lake[(i + 1) % lake.length]));
  for (const draw of [harbour, harbourDecks]) {
   const k = new Kit(g);
   draw(k);
   // Conservative projected bounds include even submerged riprap.
   for (const rocks of k.details.filter(o => o.name === 'Port riprap')) {
    rocks.geometry.computeBoundingBox();
    const transform = new Matrix4(),
     box = new Box3();
    for (let i = 0; i < rocks.count; i++) {
     rocks.getMatrixAt(i, transform);
     box.copy(rocks.geometry.boundingBox).applyMatrix4(transform.premultiply(rocks.matrix));
     const {min, max} = box,
      a = [min.x, min.z],
      c = [max.x, max.z];
     triangle(a, [min.x, max.z], c);
     triangle(a, [max.x, min.z], c);
    }
   }
   for (const kit of [k, k.close, k.ground])
    if (kit)
     for (const batch of Object.values(kit.batches)) {
      const mesh = batch.build();
      if (!mesh) continue;
      const v = mesh.attributes.position;
      const point = i => [v.getX(i), v.getZ(i)];
      const idx = mesh.index.array;
      for (let i = 0; i < idx.length; i += 3) triangle(point(idx[i]), point(idx[i + 1]), point(idx[i + 2]));
     }
  }
  // Every sailboat centre stays at z >= 350 - 35. Check the actual
  // placements as well, since the offshore turning circle goes farther.
  let seed = 317;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  function water(x, z) {
   let inside = false;
   for (let i = 0, j = lake.length - 1; i < lake.length; j = i++) {
    const [u, v] = lake[i],
     [m, n] = lake[j];
    if (v > z !== n > z && x < ((m - u) * (z - v)) / (n - v) + u) inside = !inside;
   }
   return inside;
  }
  const yachts = [];
  for (let i = 0; i < 18; i++) {
   const x = -1600 + 3500 * random(),
    z = 350 + 1500 * random();
   if (![0, 1, 2, 3].every(q => water(x + 80 * Math.cos((q * Math.PI) / 2), z + 80 * Math.sin((q * Math.PI) / 2))))
    continue;
   random();
   random();
   yachts.push([x, z]);
  }
  // Check the ship axes first, then the triangle normals. Padding exceeds
  // maximum corner travel to the nearest sample (under 0.15 m).
  const bands = new Map();
  for (let t = 0; t < period; t += 0.05) {
   const {x, z, a} = voyage(t),
    u = Math.cos(a),
    v = Math.sin(a);
   for (const [m, n] of yachts) assert.ok(Math.hypot(x - m, z - n) > 35 + 5 + 26);
   const band = Math.floor(z / 10) * 10;
   if (!bands.has(band))
    bands.set(
     band,
     obstacles.filter(o => o.Z >= band - 26 && o.z <= band + 36)
    );
   for (const o of bands.get(band)) {
    if (o.X < x - 26 || o.x > x + 26 || o.Z < z - 26 || o.z > z + 26) continue;
    const forward = p => (p[0] - x) * u + (p[1] - z) * v;
    const side = p => (p[1] - z) * u - (p[0] - x) * v;
    const A = forward(o.a),
     B = forward(o.b),
     C = forward(o.c);
    if (Math.min(A, B, C) > 24.3 || Math.max(A, B, C) < -22.1) continue;
    const D = side(o.a),
     E = side(o.b),
     F = side(o.c);
    if (Math.min(D, E, F) > 5.95 || Math.max(D, E, F) < -5.95) continue;
    // Long shore edges may span both intervals while passing a corner.
    function outside(p, q, r) {
     const dx = p[1] - q[1],
      dz = q[0] - p[0];
     const project = b => (b[0] - x) * dx + (b[1] - z) * dz;
     const limit = 24.3 * Math.abs(dx * u + dz * v) + 5.95 * Math.abs(dz * u - dx * v);
     return Math.min(project(p), project(r)) > limit || Math.max(project(p), project(r)) < -limit;
    }
    if (outside(o.a, o.b, o.c) || outside(o.b, o.c, o.a) || outside(o.c, o.a, o.b)) continue;
    assert.fail(JSON.stringify({t, x, z, o, A, B, C, D, E, F}));
   }
  }
 } finally {
  await server.close();
 }
});
