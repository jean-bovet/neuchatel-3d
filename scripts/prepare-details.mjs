import {createServer} from 'vite';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {gzip} from './gzip.mjs';
import {createHash} from 'node:crypto';
import {Matrix3, Color} from 'three';
import assert from 'node:assert/strict';

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'));
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
try {
 const {loadDistricts} = await server.ssrLoadModule('/src/data/geography.ts');
 const {
  gradePlaces,
  makePlace,
  nearbyRadius,
  own,
  places: views,
  preparedPlaces
 } = await server.ssrLoadModule('/src/places/index.ts');
 const {phoneOpening} = await server.ssrLoadModule('/src/app/views.ts');
 const {unpackArchitecture} = await server.ssrLoadModule('/src/places/shared/architecture.ts');
 const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
 for (const id in own)
  assert.notEqual(
   views.some(view => view.id === id),
   !!own[id].target,
   id + '-place.ts needs either a view in stages.json with the same id or its own target, not both'
  );
 const {packColors, packNormals} = await server.ssrLoadModule('/src/rendering/vertexStorage.ts');
 assert.deepEqual(packNormals(Float32Array.of(-1, -0.25, 0, 0.25, 1)), Int16Array.of(-32767, -8192, 0, 8192, 32767));
 assert.deepEqual(packColors(Float32Array.of(0, 0.5, 1)), Uint16Array.of(0, 32768, 65535));
 for (const value of [-0.1, 1.32]) {
  const extended = Float32Array.of(0.5, value, 1);
  assert.equal(packColors(extended), extended, 'Preserve out-of-range colours');
 }
 const g = read('geography');
 await loadDistricts(g, read);
 g.coreTerrain = read('terrain-core').terrain;
 g.hill = read('hill');
 const heights = readFileSync('public/data/hill-heights.bin');
 g.hill.heights = Array.from(
  new Uint16Array(heights.buffer, heights.byteOffset, heights.byteLength / 2),
  y => 429 + y / 1000
 );
 g.surfaceAreaIds = new Set();
 gradePlaces(g);

 const chunks = [],
  shapes = [],
  templates = new Map();
 let byIdentity = new WeakMap();
 let bytes = 0;
 function store(array) {
  const data = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
  const span = [bytes, array.length];
  const padding = (8 - (data.length % 8)) % 8;
  chunks.push(data, Buffer.alloc(padding));
  bytes += data.length + padding;
  return span;
 }
 // Different shapes often share identical normals or indices. Spans are
 // read-only during expansion, so each archive needs only one copy.
 const attributes = new Map();
 function attributeSpan(array) {
  if (!array) return null;
  const key = createHash('sha256').update(array).digest('hex');
  if (!attributes.has(key)) attributes.set(key, store(array));
  return attributes.get(key);
 }
 function template(shape) {
  if (byIdentity.has(shape)) return byIdentity.get(shape);
  const {position, normal, color} = shape.attributes;
  const arrays = [position.array, normal.array, color?.array, shape.index && Uint32Array.from(shape.index.array)];
  const hash = createHash('sha256');
  for (const a of arrays) {
   hash.update(String(a?.length) + ':');
   if (a) hash.update(a);
  }
  const key = hash.digest('hex');
  if (!templates.has(key)) {
   templates.set(key, shapes.length);
   // Optional colour and index spans may be absent. Keep interior nulls
   // so an index span always occupies the fourth slot.
   const spans = arrays.map(attributeSpan);
   while (spans.at(-1) === null) spans.pop();
   shapes.push(spans);
  }
  const id = templates.get(key);
  byIdentity.set(shape, id);
  return id;
 }
 const originals = new Map();
 function encode(kit) {
  const batches = {};
  for (const [kind, batch] of Object.entries(kit.batches)) {
   if (!batch.vertexCount) continue;
   const commands = [];
   for (const {shape, matrix, color} of batch.pieces) {
    const m = matrix.elements;
    commands.push(
     template(shape),
     m[0],
     m[1],
     m[2],
     m[4],
     m[5],
     m[6],
     m[8],
     m[9],
     m[10],
     m[12],
     m[13],
     m[14],
     ...new Matrix3().getNormalMatrix(matrix).elements,
     ...new Color(color).toArray()
    );
   }
   // Adjacent pieces often repeat a scale, normal matrix or colour. Store
   // each field together so deflate can reuse it without rounding anything.
   const count = batch.pieces.length;
   const columns = new Float64Array(commands.length);
   for (let i = 0; i < count; i++)
    for (let field = 0; field < 25; field++) columns[field * count + i] = commands[25 * i + field];
   batches[kind] = {vertices: batch.vertexCount, indices: batch.indices, commands: store(columns)};
  }
  const result = {batches, trees: kit.trees, lamps: kit.lamps, seats: kit.seats};
  for (const detail of kit.details) {
   assert.equal(detail.name, 'Port riprap');
   assert.ok(
    detail.count <= detail.instanceMatrix.count && detail.count <= detail.instanceColor.count,
    'Port rocks exceed the allocated instance buffers'
   );
   result.rocks = {
    matrices: store(detail.instanceMatrix.array.slice(0, detail.count * 16)),
    colors: store(detail.instanceColor.array.slice(0, detail.count * 3))
   };
  }
  if (kit.close) result.close = encode(kit.close);
  if (kit.terrace) result.terrace = encode(kit.terrace);
  if (kit.ground) result.ground = encode(kit.ground);
  return result;
 }
 function reset() {
  chunks.length = shapes.length = bytes = 0;
  templates.clear();
  attributes.clear();
  byIdentity = new WeakMap();
 }
 const pilot = process.env.VITE_PORT_PILOT === '1';
 const places = {};
 for (const id of preparedPlaces) {
  const kit = makePlace(id, g);
  const {trees, lamps, ground} = kit;
  places[id] = pilot && id === 'harbour' ? {trees, lamps, batches: {}, ground: encode(ground)} : encode(kit);
  originals.set(id, kit);
 }
 function serialize(plans) {
  const header = Buffer.from(JSON.stringify({shapes, places: plans}));
  const prefix = Buffer.alloc(Math.ceil((4 + header.length) / 8) * 8);
  prefix.writeUInt32LE(header.length);
  header.copy(prefix, 4);
  return Buffer.concat([prefix, ...chunks]);
 }
 const archive = serialize(places);
 // Smaller deflate blocks adapt better to alternating mesh and matrix data.
 const packed = gzip(archive, 6);
 assert.ok(gunzipSync(packed).equals(archive));
 const decoded = unpackArchitecture(archive.buffer.slice(archive.byteOffset, archive.byteOffset + archive.length), []);
 function verify(id, kit, prepared) {
  for (const [kind, batch] of Object.entries(kit.batches)) {
   const geometry = batch.build();
   if (!geometry) continue;
   for (const name of ['position', 'normal', 'color', 'index']) {
    const expected = name === 'index' ? geometry.index : geometry.getAttribute(name);
    const actual = prepared.batches[kind][name];
    assert.equal(actual.constructor, expected.array.constructor);
    assert.equal(expected.normalized, name === 'normal' || (name === 'color' && actual instanceof Uint16Array));
    assert.ok(Buffer.from(actual.buffer).equals(Buffer.from(expected.array.buffer)), id + ' ' + kind + ' ' + name);
   }
  }
  if (kit.close) verify(id, kit.close, prepared.close);
  if (kit.terrace) verify(id, kit.terrace, prepared.terrace);
  if (kit.ground) verify(id, kit.ground, prepared.ground);
 }
 for (const [id, kit] of originals) {
  if (pilot && id === 'harbour') verify(id, kit.ground, decoded[id].ground);
  else verify(id, kit, decoded[id]);
 }
 console.log(preparedPlaces.length, 'places', shapes.length, 'templates', archive.length, '→', packed.length, 'bytes');
 mkdirSync('.generated', {recursive: true});
 writeFileSync('.generated/architecture.pack', packed);
 if (pilot) {
  reset();
  const kit = originals.get('harbour');
  const detail = encode({...kit, ground: undefined, trees: [], lamps: []});
  const raw = serialize({harbour: detail});
  const compressed = gzip(raw, 7);
  const restored = gunzipSync(compressed);
  assert.ok(restored.equals(raw));
  const buffers = [];
  const {harbour} = unpackArchitecture(
   restored.buffer.slice(restored.byteOffset, restored.byteOffset + restored.length),
   buffers
  );
  verify('harbour', {...kit, ground: undefined}, harbour);
  const rocks = kit.details[0];
  assert.deepEqual(harbour.rocks.matrices, rocks.instanceMatrix.array.slice(0, rocks.count * 16));
  assert.deepEqual(harbour.rocks.colors, rocks.instanceColor.array.slice(0, rocks.count * 3));
  const size = buffers.reduce((sum, b) => sum + b.byteLength, 0);
  assert.ok(size <= 20_000_000);
  console.log('Harbour detail', size, 'expanded bytes,', compressed.length, 'packed');
  writeFileSync('.generated/harbour.pack', compressed);
 } else {
  // Vite resolves asset URLs before eliminating the disabled worker path.
  writeFileSync('.generated/harbour.pack', Buffer.alloc(0));
 }

 if (process.env.VITE_PHONE_DETAIL === '1') {
  const {generateDetail} = await server.ssrLoadModule('/src/places/shared/generateDetail.ts');
  for (const id of ['osterwald', 'esplanade']) {
   const {place, transfer} = generateDetail(id);
   const transferred = structuredClone(place, {transfer});
   assert.ok(transfer.every(b => b.byteLength === 0));
   verify(id, {...originals.get(id), ground: undefined}, transferred);
  }
 }

 // Keep paving, trees and lamps available everywhere on a phone. The viewer
 // generates building details only for places near the camera.
 reset();
 // Deferring any target in range at opening would make every phone
 // download the nearby script before the visitor moves.
 const [x, y, z] = phoneOpening.position;
 const opening = new Set(
  views.filter(({target: [a, b, c]}) => Math.hypot(x - a, y - b, z - c) < nearbyRadius).map(view => view.id)
 );
 const base = {},
  fronts = {},
  distant = new Map();
 for (const [id, kit] of originals) {
  const {trees, lamps, ground} = kit;
  base[id] = {
   trees,
   lamps,
   seats: [...kit.seats, ...(kit.close?.seats ?? [])],
   batches: {},
   ground: ground && encode(ground)
  };
  const place = own[id];
  // Keep startup hooks such as signs and grading with their generator.
  if (
   place.facade &&
   place.far &&
   !opening.has(id) &&
   Object.keys(place).every(key => ['draw', 'far', 'facade', 'limestone'].includes(key))
  ) {
   const far = new Kit(g);
   place.far(far);
   assert.ok(
    !far.close &&
     !far.terrace &&
     !far.ground &&
     !far.details.length &&
     !far.lamps.length &&
     !far.seats.length &&
     !far.trees.length,
    id + ': only the visible batches belong in a distant front'
   );
   base[id].batches = encode(far).batches;
   fronts[id] = !!place.limestone;
   distant.set(id, far);
  }
 }
 const mobile = serialize(base);
 const ground = unpackArchitecture(mobile.buffer.slice(mobile.byteOffset, mobile.byteOffset + mobile.length), []);
 for (const [id, kit] of originals) if (kit.ground) verify(id, kit.ground, ground[id].ground);
 for (const [id, kit] of distant) verify(id, kit, ground[id]);
 writeFileSync('.generated/fronts.json', JSON.stringify(fronts));
 writeFileSync('.generated/ground.bin', mobile);
 const compressed = gzip(mobile, 6);
 assert.ok(gunzipSync(compressed).equals(mobile));
 writeFileSync('.generated/ground.pack', compressed);
} finally {
 await server.close();
}
