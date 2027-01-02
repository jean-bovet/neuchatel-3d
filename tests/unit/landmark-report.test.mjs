import assert from 'node:assert/strict';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {gzip} from '../../scripts/gzip.mjs';
import {landmarkTriangles} from '../../scripts/budgets.mjs';
import {packAnatomy} from '../../scripts/landmark-pack.mjs';
import {encodeArchive, instancing} from '../../scripts/landmark-opportunities.mjs';
import {compare} from '../../scripts/report-landmarks.mjs';

// A miniature archive in the layout of architecture.pack: one triangle shape
// and one indexed square, which shares the normals of nothing else.
function archive() {
 const chunks = [];
 let bytes = 0;
 const store = array => {
  const data = Buffer.from(array.buffer),
   span = [bytes, array.length];
  chunks.push(data, Buffer.alloc((8 - (data.length % 8)) % 8));
  bytes += Math.ceil(data.length / 8) * 8;
  return span;
 };
 const flat = store(new Float32Array(9).fill(1));
 const shapes = [
  [flat, flat],
  [
   store(new Float32Array(12).fill(2)),
   store(new Float32Array(12).fill(3)),
   null,
   store(new Uint32Array([0, 1, 2, 0, 2, 3]))
  ]
 ];
 // Field by field: the shape of each piece, then its 24 numbers.
 const pieces = (ids, value) => {
  const columns = new Float64Array(25 * ids.length).fill(value);
  columns.set(ids);
  return store(columns);
 };
 const places = {
  tower: {
   batches: {solid: {vertices: 12, indices: 18, commands: pieces([1, 1, 1], 0.5)}},
   close: {batches: {solid: {vertices: 3, indices: 3, commands: pieces([0], 0.1)}}},
   ground: {batches: {asphalt: {vertices: 4, indices: 6, commands: pieces([1], 0.25)}}}
  }
 };
 const header = Buffer.from(JSON.stringify({shapes, places})),
  prefix = Buffer.alloc(Math.ceil((4 + header.length) / 8) * 8);
 prefix.writeUInt32LE(header.length);
 header.copy(prefix, 4);
 return Buffer.concat([prefix, ...chunks]);
}

test('an archive is read by tier, with shared shape data counted once', () => {
 const raw = archive(),
  found = packAnatomy(gzip(raw, 6));
 assert.equal(found.rawBytes, raw.length);
 assert.deepEqual(found.perPlace.tower, {
  always: 6,
  nearOnly: 1,
  afar: 0,
  summer: 0,
  paving: 2,
  pieces: 5,
  batches: 3,
  expandedBytes: 12 * 24 + 18 * 2 + 3 * 24 + 3 * 2 + 4 * 24 + 6 * 2
 });
 // The triangle's positions double as its normals.
 assert.deepEqual(found.parts.positions + found.parts.normals, 36 + 48 + 48);
 assert.equal(
  Object.values(found.parts).reduce((a, b) => a + b),
  raw.length
 );
 // The size check counts the same always-drawn and near-only triangles.
 assert.deepEqual(landmarkTriangles(raw), {tower: [6, 1]});
});

test('the unchanged rewrite of an archive packs to the same bytes', () => {
 const raw = archive();
 assert.deepEqual(encodeArchive(raw), {rawBytes: raw.length, packedBytes: gzip(raw, 6).length, exactFields: 25});
 assert.equal(gunzipSync(gzip(raw, 6)).length, raw.length);
 // Nine of 25 numbers per piece go; 0.1 is the only value that needs 64 bits.
 const without = encodeArchive(raw, {dropNormals: true});
 assert.equal(raw.length - without.rawBytes, 5 * 9 * 8);
 assert.equal(encodeArchive(raw, {narrow: true}).exactFields, 1);
 assert.equal(raw.length - encodeArchive(raw, {index16: true}).rawBytes, 8);
});

test('instances save the copies of a shape and store it once', () => {
 const found = instancing(archive()),
  square = 4 * 24 + 6 * 2;
 assert.equal(found.shapeGroups, 3);
 // Three merged squares against one square and three transforms with colours,
 // then the paving's square, whose shape is already stored. The lone triangle
 // is smaller merged than as a shape and an instance.
 assert.deepEqual(found.steps, [{extraDrawCallsPerPass: 2, bytesSaved: 3 * square - 3 * 54 - square + square - 54}]);
 assert.equal(found.mergedBytes, 12 * 24 + 18 * 2 + 3 * 24 + 3 * 2 + 4 * 24 + 6 * 2);
});

test('a comparison lists the counts that changed and keeps observations apart', () => {
 const report = (label, triangles, bytes) => ({
  label,
  revision: label,
  build: {published: {files: 2, bytes}, assets: {'assets/architecture.pack': {bytes}}, archives: {}},
  devices: {
   phone: {
    startup: {files: 1, bytes, transfer: bytes, list: ['assets/index.js']},
    views: {lake: {frame: {drawCalls: 10, triangles}, parts: {landmarks: {drawCalls: 4, triangles}}}}
   }
  },
  observations: {phone: [{firstFrameMs: 900, visibleMs: 950, heapMB: 300}]}
 });
 const text = compare(report('before', 1000, 50), report('after', 1600, 80));
 assert.match(text, /\| phone · lake · triangles \| 1,000 \| 1,600 \| \+600 \|/);
 assert.match(text, /\| assets\/architecture\.pack \| 50 \| 80 \| \+30 \|/);
 assert.doesNotMatch(text, /drawCalls \| 10/);
 assert.ok(text.indexOf('## Observations') > text.indexOf('Settled frames'));
 assert.match(compare(report('a', 1, 1), report('b', 1, 1)), /Settled frames: no change\./);
});
