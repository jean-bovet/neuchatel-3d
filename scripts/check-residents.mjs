import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {createServer} from 'vite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const json = name => JSON.parse(read('data/' + name + '.json'));
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
try {
 const {casting, models, person, plant, sit, stride, itinerary, pavingHeight, route, crowd, encounter, stumble} =
  await server.ssrLoadModule('/src/moving/residents.ts');
 const {makePlace, own} = await server.ssrLoadModule('/src/places/index.ts');
 const roads = new T.Group(),
  g = json('geography');
 g.coreTerrain = json('terrain-core').terrain;
 for (const id of ['seyon', 'moulins', 'tresor', 'croix', 'puryest', 'esplanade']) {
  const geo = makePlace(id, g).ground.batches.solid.build();
  const mesh = new T.Mesh(geo);
  mesh.name = id + ' paving solid';
  roads.add(mesh);
 }
 const floor = pavingHeight(g, roads),
  data = gunzipSync(read('assets/residents.bin'));
 const library = models(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));

 // The first row of waterfront benches stands above the elevation grid.
 assert(floor(25.81, 180.23) >= 5.179);
 // Simulate an occupied slot, eviction and return in a different slot.
 const castGroup = new T.Group(),
  cast = casting(library, castGroup);
 const seen = new Set(),
  cuts = new Set();
 for (let i = 0; i < 96; i++) {
  const a = cast.assign(0, i);
  const original = a.variants[0].attributes.color;
  seen.add(original);
  cuts.add(a.model);
  cast.assign(0, i + 17);
  const b = cast.assign(1, i);
  assert.equal(a.model, b.model);
  assert.equal(original, b.variants[0].attributes.color);
  assert.equal(a.bag?.name, b.bag?.name);
  assert.deepEqual(a.mesh.scale, b.mesh.scale);
  assert.notEqual(a.pose, b.pose);
  assert.equal(castGroup.children.length, 2);
 }
 // Five residents on one rig must split into two draws without sharing
 // transformations, clothing or pose values. Reuse the pool on zoom.
 const {crowdBatch} = await server.ssrLoadModule('/src/moving/crowdBatch.ts');
 const root = new T.Group(),
  batch = crowdBatch(root, new T.Texture());
 const people = Array.from({length: 5}, (_, i) => person(library[0], i));
 batch.begin();
 for (const [i, a] of people.entries()) {
  if (a.bag) assert.equal(a.bag.children.length, 1);
  a.mesh.position.x = i;
  a.pose[0].makeTranslation(0, i, 0);
  batch.add(a, 1);
  assert.equal(a.mesh.layers.mask, 0);
 }
 assert.deepEqual(
  root.children.map(m => m.count),
  [4, 1]
 );
 // Street lighting needs both stages, including the instanced projection.
 const shader = {...T.ShaderLib.standard, uniforms: {}};
 root.children[0].material.onBeforeCompile(shader);
 const near = {...T.ShaderLib.standard, uniforms: {}};
 people[0].mesh.material.onBeforeCompile(near);
 for (const stage of [shader, near]) {
  assert.match(stage.vertexShader, /streetUV=.*mvPosition/);
  assert.match(stage.fragmentShader, /texture2D\(streetField,streetUV\)/);
 }
 assert.equal(near.uniforms.streetField.value, shader.uniforms.streetField.value);
 for (let i = 0; i < 4; i++) {
  assert.equal(root.children[0].instanceMatrix.array[16 * i + 12], i);
  assert.equal(shader.uniforms.rigs.value[192 * i + 13], i);
  // The uniform rounds each palette component to float32 on upload.
  const uploaded = shader.uniforms.outfits.value.slice(21 * i, 21 * i + 21);
  assert.deepEqual(Array.from(uploaded), Array.from(people[i].palette, Math.fround));
 }
 batch.begin();
 assert(root.children.every(m => !m.visible && !m.count));
 batch.add(people[0], 0);
 assert.equal(people[0].mesh.layers.mask, 1);
 batch.add(people[4], 1);
 assert.equal(root.children.length, 2);
 assert.equal(shader.uniforms.rigs.value[13], 4);
 assert.equal(seen.size, 96);
 assert.equal(cuts.size, 12);
 console.log({outfits: seen.size, models: cuts.size});
 const {swimPath} = await server.ssrLoadModule('/src/moving/lakeSwimmers.ts');
 const {actions, perform} = await server.ssrLoadModule('/src/moving/residentPoses.ts');
 assert.equal(new Set(actions.map(a => JSON.stringify(a))).size, 50);
 const bodies = new Set();
 const sample = person(library[0], 0);
 const foot = new T.Vector3(),
  aux = new T.Vector3();
 let poseClearance = Infinity;
 for (let i = 0; i < actions.length; i++) {
  const a = sample;
  stride(a, 0, 1, 0, 1, -1);
  perform(a.joints, i, 1, 1.35);
  a.updatePose();
  const {position, skinIndex, skinWeight} = a.model.geometry.attributes;
  a.mesh.position.set(40, 0, -55);
  a.mesh.position.y = plant(a, floor, i < 6);
  a.mesh.updateMatrix();
  for (let j = 0; j < position.count; j++) {
   foot.fromBufferAttribute(position, j);
   aux.copy(foot).applyMatrix4(a.pose[skinIndex.getY(j)]);
   foot
    .applyMatrix4(a.pose[skinIndex.getX(j)])
    .lerp(aux, 1 - skinWeight.getX(j))
    .applyMatrix4(a.mesh.matrix);
   poseClearance = Math.min(poseClearance, foot.y - floor(foot.x, foot.z));
  }
  const values = a.pose.flatMap(m => m.elements);
  assert(values.every(Number.isFinite));
  bodies.add(values.join(','));
 }
 assert.equal(bodies.size, 50);
 assert(poseClearance >= 0);
 let gap = Infinity,
  jump = 0,
  prior = [];
 for (let n = 0; n <= 3200; n++) {
  const time = n * 0.05;
  const frame = Array.from({length: 10}, (_, i) => swimPath(i, time));
  for (const [i, p] of frame.entries()) {
   for (const q of frame.slice(0, i)) gap = Math.min(gap, Math.hypot(p.x - q.x, p.z - q.z));
   if (n) jump = Math.max(jump, Math.hypot(p.x - prior[i].x, p.z - prior[i].z, p.h - prior[i].h));
  }
  prior = frame;
 }
 console.log({gap, jump, poses: bodies.size, poseClearance});
 assert(gap > 2 && jump < 0.5);
 for (const m of library.slice(12)) {
  assert(m.parts.includes(7) && m.parts.includes(8));
  for (const [i, part] of m.parts.entries()) if (m.geometry.attributes.position.getY(i) < 1.44) assert(part >= 7);
 }
 const {seyonPots} = await server.ssrLoadModule('/src/places/seyon-place.ts');
 const walls = json('buildings-manifest').meshes.walls.positions,
  bin = read('data/buildings.bin');
 globalThis.document = {createElement: () => ({getContext: () => new Proxy({}, {get: () => () => {}})})};
 g.furniture = [];
 for (const id of Object.keys(own)) {
  const k = makePlace(id, g);
  g.furniture.push(...k.seats, ...k.lamps, ...(k.close?.seats ?? []));
 }
 delete globalThis.document;
 const {fittings} = await server.ssrLoadModule('/src/ground/courtObjects.ts');
 const {sampleHeight} = await server.ssrLoadModule('/src/data/geography.ts');
 const props = new T.Group(),
  start = g.furniture.length;
 const show = fittings(g, {height: (x, z) => sampleHeight(g, x, z, true)}, props);
 show(new T.Vector3(163, 7, 18));
 assert(props.children.some(o => o.visible));
 show(new T.Vector3(-800, 1150, -1700));
 assert(props.children.every(o => !o.visible));
 const additions = g.furniture.slice(start);
 console.log({mappedFittings: additions.length});
 const city = crowd(g, new Float32Array(bin.buffer, bin.byteOffset + walls.offset, walls.count));
 for (const [x, z, u = x, v = z] of additions) assert(city.blocked((x + u) / 2, (z + v) / 2));
 const idle = person(library[0], 0);
 const bends = [],
  hang = [];
 for (let n = 0; n < 100; n++) {
  stride(idle, 0, 1.2, 1, 1, -1, 0, 0, 0, 0, n * 0.1);
  const b = idle.joints;
  bends.push(b[3].rotation.x - b[8].rotation.x);
  hang.push(b[5].rotation.x);
  assert(b[4].rotation.x < 0 && b[9].rotation.x < 0);
 }
 assert(Math.max(...bends) > 0.18 && Math.min(...bends) < -0.18);
 assert(Math.max(...hang) - Math.min(...hang) > 0.05);
 const benches = g.furniture.filter(a => a.length === 5);
 for (const [x, z, u, v] of benches) assert(city.blocked((x + u) / 2, (z + v) / 2));
 const seated = city.people.filter(p => p.seat);
 console.log({benches: benches.length, seated: seated.length});
 assert(seated.length > 0);
 for (const model of library.slice(0, 12)) {
  const actor = person(model, 1);
  for (const geometry of actor.variants) {
   actor.mesh.geometry = geometry;
   let last = 0;
   for (let frame = 0; frame <= 80; frame++) {
    const w = T.MathUtils.smoothstep(Math.min(frame, 80 - frame), 0, 40);
    actor.mesh.position.set(0, 0, 0);
    stride(actor, 0, 1, 1, 1, -1);
    sit(actor, w);
    actor.updatePose();
    const y = plant(actor, () => 0);
    actor.mesh.position.y = y;
    assert(Math.abs(plant(actor, () => 0) - y) < 1e-6);
    assert(Math.abs(y - last) < 0.05);
    last = y;
    if (frame === 40) assert(y < -0.18);
   }
  }
 }

 console.log('people', city.people.length, 'groups', city.circles);
 assert.equal(city.circles.length, 16);
 assert(city.people.every(p => p.group >= 0 || p.length >= 95));
 // Adjacent vertices should usually face the same way. A wrong byte
 // offset in the packed normals produces random shading despite unit length.
 for (const {geometry} of library) {
  const normal = geometry.attributes.normal;
  const a = new T.Vector3(),
   b = new T.Vector3();
  let agreement = 0;
  for (let j = 0; j < geometry.index.count; j += 3) {
   a.fromBufferAttribute(normal, geometry.index.getX(j));
   b.fromBufferAttribute(normal, geometry.index.getX(j + 1));
   agreement += a.dot(b);
  }
  assert(agreement / (geometry.index.count / 3) > 0.55, 'unexpectedly jagged surface normals');
 }
 for (const m of library)
  for (const {geometry} of m.levels) {
   assert(geometry.index.count % 3 === 0);
   assert(geometry.index.array.every(i => i < geometry.attributes.position.count));
  }
 const turn = itinerary(30, 0, true);
 assert.equal(turn(33.2).u, 1);
 assert(turn(34.4).pivot > 0.4 && turn(34.4).pivot < 0.6);
 assert.equal(turn(36).pivot, 1);
 const eye = new T.Vector3(40, 8, -32);
 let last = new Map(),
  maxStep = 0;
 let waves = 0,
  clashes = 0,
  minPot = Infinity,
  blocked = 0;
 for (let n = 0; n <= 1200; n++) {
  const time = n * 0.2,
   seen = city.update(time, eye);
  for (const [k, p] of seen.entries()) {
   if (p.id && last.has(p.id)) {
    const prev = last.get(p.id);
    const dx = p.point.x - prev.x,
     dz = p.point.z - prev.z;
    assert(Math.abs(dx * p.heading.z - dz * p.heading.x) < 1e-6, 'lateral drift');
    assert(dx * p.heading.x + dz * p.heading.z >= -1e-6, 'backward slide');
    maxStep = Math.max(maxStep, Math.hypot(prev.x - p.point.x, prev.z - p.point.z));
   }
   if (p.wave === time) {
    const other = city.people[p.target];
    assert(seen.includes(other) && other.target === p.id);
    waves++;
   }
   if (city.blocked(p.point.x, p.point.z) && p.id !== 0 && !p.seat) blocked++;
   for (let j = 0; j < k; j++)
    if ((p.point.x - seen[j].point.x) ** 2 + (p.point.z - seen[j].point.z) ** 2 < 0.939 ** 2) clashes++;
   if (p.id === 0) for (const [x, z] of seyonPots) minPot = Math.min(minPot, Math.hypot(x - p.point.x, z - p.point.z));
  }
  last = new Map(seen.map(p => [p.id, p.point.clone()]));
 }
 console.log({waves, clashes, minPot, blocked, maxStep});
 assert(maxStep < 0.45);
 for (const [x, z] of [
  [40, -50],
  [0, -243],
  [-1670, 855],
  [740, -470],
  [1330, -450],
  [-540, -260],
  [310, 130],
  [26, 180],
  [116, 184],
  [740, -76]
 ]) {
  for (let frame = 0; frame < 60; frame++) {
   const local = city.update(99 + frame * 0.2, eye.set(x, 0, z));
   assert(local.length > 0 && local.length <= 128);
   for (const p of local) {
    if (p.id && !p.seat) assert(!city.blocked(p.point.x, p.point.z));
    for (const q of local)
     if (q.seat && p !== q) assert(Math.hypot(p.point.x - q.point.x, p.point.z - q.point.z) >= 0.939);
   }
  }
 }
 assert(!encounter(99));
 assert.equal(encounter(120).t, 0);
 assert.equal(encounter(240).t, 0);
 assert(waves > 0 && clashes === 0 && blocked === 0);
 // At film speed nobody may blink, jump or shrink the gap to a neighbour, and
 // nobody waits for long. Arrivals and departures ease through `presence`.
 let pops = 0,
  stall = 0,
  tightest = Infinity,
  stride30 = 0;
 for (const at of [
  [41, 8.4, -47],
  [-13, 8.6, -12],
  // Croix-du-Marché, where a mapped footway meets the raised terraces.
  [-12, 9, -128]
 ]) {
  const street = crowd(g, new Float32Array(bin.buffer, bin.byteOffset + walls.offset, walls.count)),
   waits = new Map();
  let shown = new Map();
  eye.set(...at);
  for (let n = 1; n <= 1800; n++) {
   const seen = street.update(n / 30, eye);
   assert(seen.length <= 128);
   const next = new Map(seen.map(p => [p.id, {x: p.point.x, z: p.point.z, size: p.presence}]));
   if (n > 1) for (const [id, p] of shown) if (!next.has(id) && p.size > 0.15) pops++;
   for (const [k, p] of seen.entries()) {
    const old = shown.get(p.id);
    if (old) stride30 = Math.max(stride30, Math.hypot(p.point.x - old.x, p.point.z - old.z));
    else if (n > 1 && p.presence > 0.15) pops++;
    const still = p.id && p.group < 0 && !p.blend && p.pace < 0.05;
    waits.set(p.id, still ? (waits.get(p.id) ?? 0) + 1 / 30 : 0);
    stall = Math.max(stall, waits.get(p.id));
    for (let j = 0; j < k; j++)
     tightest = Math.min(tightest, Math.hypot(p.point.x - seen[j].point.x, p.point.z - seen[j].point.z));
   }
   shown = next;
  }
 }
 console.log({pops, stall, tightest, stride30});
 assert(pops === 0 && tightest > 0.939 && stall < 20 && stride30 < 0.08);
 // The cyclists turn round inside their strip. Nobody jumps to the other end.
 const {ride} = await server.ssrLoadModule('/src/moving/promenade.ts');
 let leap = 0,
  aside = 0;
 for (let n = 1; n < 8000; n++) {
  const a = ride(n - 1),
   b = ride(n);
  leap = Math.max(leap, Math.hypot(b.x - a.x, b.z - a.z));
  aside = Math.max(aside, Math.abs(b.z));
  assert(b.x > 0 && b.x < 206 && b.metres > a.metres);
  assert(Math.cos(b.bearing - a.bearing) > 0.98);
 }
 console.log({leap, aside});
 assert(leap < 0.14 && aside < 1.43);
 const totals = [0, 0, 0],
  v = new T.Vector3(),
  w = new T.Vector3();
 let clearance = Infinity,
  lowest = Infinity;
 for (let i = 0; i < 12; i++) {
  const actor = person(library[i], i),
   {mesh, pose} = actor;
  const {position: p, skinWeight: weight, skinIndex: bone} = mesh.geometry.attributes;
  for (let n = 0; n <= 44; n++) {
   const {x, z, t, facing, travel} = encounter(119.8 + n * 0.1);
   mesh.position.set(x, 0, z);
   mesh.rotation.y = facing;
   const blend = T.MathUtils.smoothstep(t, -0.28, 0.04) - T.MathUtils.smoothstep(t, 3.87, 5.4);
   stride(actor, travel, 1.04, 0, blend, -1);
   if (t > -0.12 && t < 3.94) stumble(actor, t);
   actor.updatePose();
   mesh.position.y = plant(actor, floor, true);
   mesh.updateMatrix();
   for (let j = 0; j < p.count; j++) {
    v.fromBufferAttribute(p, j);
    w.copy(v).applyMatrix4(pose[bone.getY(j)]);
    v.applyMatrix4(pose[bone.getX(j)])
     .lerp(w, 1 - weight.getX(j))
     .applyMatrix4(mesh.matrix);
    const h = v.y - floor(v.x, v.z);
    lowest = Math.min(lowest, h);
    clearance = Math.min(clearance, Math.hypot(v.x - 40, v.z + 33) - (h < 0.75 ? 0.42 : h < 1.07 ? 0.057 : 0.67));
   }
  }
 }
 console.log({lowest, clearance});
 assert(lowest >= 0 && clearance >= 0);
 const gestures = new Set();
 let min = Infinity,
  checks = 0;
 for (let i = 0; i < 48; i++) {
  const a = person(library[i % 12], i),
   curve = route(i),
   {mesh, pose} = a;
  a.variants.forEach((geo, k) => (totals[k] += geo.index.count / 3));
  const {position: p, skinWeight: weight, skinIndex: bone} = mesh.geometry.attributes;
  const feet = Array.from({length: p.count}, (_, j) => j).filter(j => p.getY(j) < 0.09);
  const at = itinerary(30, i);
  const stopped = Array.from({length: 340}, (_, k) => at(k / 10)).filter(s => s?.blend === 1);
  assert(stopped.length >= 14);
  for (const s of stopped) {
   assert(Math.abs(s.u - stopped[0].u) < 1e-8);
   if (s.gesture === 0) assert(a.bag);
   gestures.add(s.gesture);
  }
  const next = 30 + 3.2 + (i % 5) * 0.34 + 5 + (i % 9);
  gestures.add(at(next + 30 * stopped[0].u + 1.5).gesture);
  assert.equal(at(35), undefined);
  assert(at(30 + 3.2 + (i % 5) * 0.34 + 5 + (i % 9) + 0.001).u < 0.001);
  for (let n = 0; n <= 120; n++) {
   const u = n <= 100 ? n / 100 : (n - 100) / 22,
    h = curve.getTangentAt(u);
   mesh.position.copy(curve.getPointAt(u));
   mesh.position.y = 0;
   mesh.rotation.y = Math.atan2(h.x, h.z);
   stride(a, u * curve.getLength(), 1.03 + (0.44 * ((i * 19) % 47)) / 46, i, n > 100 ? 1 : 0, n % 4, n * 0.2);
   a.updatePose();
   mesh.position.y = plant(a, floor);
   mesh.updateMatrix();
   for (const j of feet) {
    v.fromBufferAttribute(p, j);
    w.copy(v).applyMatrix4(pose[bone.getY(j)]);
    v.applyMatrix4(pose[bone.getX(j)])
     .lerp(w, 1 - weight.getX(j))
     .applyMatrix4(mesh.matrix);
    min = Math.min(min, v.y - floor(v.x, v.z));
    checks++;
   }
  }
 }
 assert.deepEqual(gestures, new Set([0, 1, 2, 4, 5]));
 console.log({totals, checks, min, gestures});
 assert(min >= 0 && min < 0.02);
 assert(totals[0] > totals[1] && totals[1] > totals[2]);
} finally {
 await server.close();
}
