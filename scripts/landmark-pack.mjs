import {gunzipSync} from 'node:zlib';

// What a prepared-shape archive (architecture.pack, ground.pack) holds, read
// without a browser. The layout is the one unpackArchitecture() expands: a
// JSON header, then unique shapes, then 25 numbers per placed piece.
const tiers = {close: 'nearOnly', light: 'afar', terrace: 'summer', ground: 'paving'};
export const fields = 25;

/** Split an unpacked archive into its header, its payload and the typed spans of the payload. */
export function openPack(raw) {
 const length = raw.readUInt32LE(0),
  offset = Math.ceil((4 + length) / 8) * 8,
  header = JSON.parse(raw.subarray(4, 4 + length));
 return {header, offset, payload: raw.subarray(offset)};
}

// Expanded size of one merged batch, as the viewer uploads it: positions as
// 32-bit floats, normals and colours as 16-bit integers, and an index. A
// batch with extended colours keeps them as floats, so this is a floor.
export const expandedBytes = ({vertices, indices}) => vertices * (12 + 6 + 6) + indices * (vertices >= 65535 ? 4 : 2);

/** Every batch of one place, with the tier it belongs to. */
export function* batchesOf(plan, tier = 'always') {
 for (const [kind, batch] of Object.entries(plan.batches ?? {})) yield {tier, kind, batch};
 for (const [key, name] of Object.entries(tiers))
  if (plan[key]) yield* batchesOf(plan[key], tier === 'always' ? name : tier);
}

/** Sizes and counts of an archive: the parts of the file, then one line per place. */
export function packAnatomy(packed) {
 const raw = gunzipSync(packed),
  {header, payload} = openPack(raw);
 const parts = {
  header: raw.length - payload.length,
  positions: 0,
  normals: 0,
  colours: 0,
  indices: 0,
  pieces: 0,
  rocks: 0
 };
 // Shapes share identical attributes, and the file stores each one once.
 const stored = new Set();
 const once = (part, span) => {
  if (!span || stored.has(span[0])) return;
  stored.add(span[0]);
  parts[part] += span[1] * 4;
 };
 let largest = 0;
 for (const [p, n, c, i] of header.shapes) {
  once('positions', p);
  once('normals', n);
  once('colours', c);
  once('indices', i);
  largest = Math.max(largest, p[1] / 3);
 }
 const places = {},
  total = {pieces: 0, batches: 0, expandedBytes: 0};
 for (const [id, plan] of Object.entries(header.places)) {
  const place = (places[id] = {
   always: 0,
   nearOnly: 0,
   afar: 0,
   summer: 0,
   paving: 0,
   pieces: 0,
   batches: 0,
   expandedBytes: 0
  });
  for (const {tier, batch} of batchesOf(plan)) {
   place[tier] += batch.indices / 3;
   place.pieces += batch.commands[1] / fields;
   place.batches++;
   place.expandedBytes += expandedBytes(batch);
   parts.pieces += batch.commands[1] * 8;
  }
  const rocks = plan.rocks;
  if (rocks) parts.rocks += (rocks.matrices[1] + rocks.colors[1]) * 4;
  for (const key of Object.keys(total)) total[key] += place[key];
 }
 // Each stored array starts on an 8-byte boundary.
 parts.padding = raw.length - Object.values(parts).reduce((a, b) => a + b);
 return {
  packedBytes: packed.length,
  rawBytes: raw.length,
  parts,
  shapes: header.shapes.length,
  largestShapeVertices: largest,
  places: Object.keys(places).length,
  ...total,
  perPlace: places
 };
}
