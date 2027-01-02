import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {gzip} from './gzip.mjs';
import {batchesOf, expandedBytes, fields, openPack} from './landmark-pack.mjs';
import {installParts, landmarkIds, openCity} from './report-landmarks.mjs';

// What each way of making landmarks cheaper would gain, measured one at a
// time without building it. See docs/notes/landmark-report.md.
//  1. Archive encodings: the real archive is rewritten each way and packed
//     again with the build's own compressor. Every variant is lossless.
//  2. Shared geometry: the bytes and draw calls of drawing repeated shapes
//     as instances, computed from the archive.
//  3. Drawing: the running city with one thing switched off at a time, in
//     alternating pairs against the unchanged city in the same page.
// Nothing here changes the site, the build or a limit.
const n = value => (typeof value === 'number' ? value.toLocaleString('en') : (value ?? '—'));
const option = (name, fallback) => {
 const at = process.argv.indexOf('--' + name);
 return at < 0 ? fallback : process.argv[at + 1];
};
const stable = name => name.replace(/-[\w-]{8}(?=\.\w+$)/, '');

// Bytes of the same position in every number, together: the high bytes of
// neighbouring numbers repeat far more often than whole numbers do.
function shuffle(bytes, width) {
 const count = bytes.length / width,
  out = Buffer.alloc(bytes.length);
 for (let i = 0; i < count; i++) for (let b = 0; b < width; b++) out[b * count + i] = bytes[i * width + b];
 return out;
}

/** Rewrite an unpacked archive with some encodings changed and return it packed. */
export function encodeArchive(raw, {index16, narrow, dropNormals, shuffled, places} = {}) {
 const {header, payload} = openPack(raw);
 const view = ([start, count], width) => payload.subarray(start, start + count * width);
 // An archive of some places only, with the shapes they use.
 const renumbered = new Map();
 if (places) {
  header.places = Object.fromEntries(Object.entries(header.places).filter(([id]) => places.includes(id)));
  for (const plan of Object.values(header.places))
   for (const {batch} of batchesOf(plan)) {
    const bytes = view(batch.commands, 8),
     ids = new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length / fields));
    for (const id of ids) if (!renumbered.has(id)) renumbered.set(id, renumbered.size);
   }
  header.shapes = [...renumbered.keys()].map(id => header.shapes[id]);
 }
 // Every stored span once, in file order: shapes share attributes.
 const chunks = new Map();
 const note = (span, kind) =>
  span && chunks.set(span[0], {...chunks.get(span[0]), kind, spans: [...(chunks.get(span[0])?.spans ?? []), span]});
 for (const [p, normal, c, i] of header.shapes) {
  note(p, 'float');
  note(normal, 'float');
  note(c, 'float');
  note(i, 'index');
 }
 const plans = [];
 const walk = plan => {
  plans.push(plan);
  for (const batch of Object.values(plan.batches ?? {})) note(batch.commands, 'pieces');
  if (plan.rocks) {
   note(plan.rocks.matrices, 'float');
   note(plan.rocks.colors, 'float');
  }
  for (const key of ['close', 'light', 'terrace', 'ground']) if (plan[key]) walk(plan[key]);
 };
 Object.values(header.places).forEach(walk);
 // A field can be stored in 32 bits when no value of it, anywhere, loses a bit.
 const exact = Array(fields).fill(true);
 if (narrow)
  for (const {kind, spans} of chunks.values()) {
   if (kind !== 'pieces') continue;
   const bytes = view(spans[0], 8),
    values = new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)),
    count = values.length / fields;
   for (let field = 0; field < fields; field++)
    for (let i = 0; exact[field] && i < count; i++)
     if (Math.fround(values[field * count + i]) !== values[field * count + i]) exact[field] = false;
  }
 const out = [];
 let offset = 0;
 for (const start of [...chunks.keys()].sort((a, b) => a - b)) {
  const {kind, spans} = chunks.get(start);
  let data;
  if (kind === 'float') data = view(spans[0], 4);
  else if (kind === 'index') {
   const bytes = view(spans[0], 4),
    indices = new Uint32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
   data = index16 ? Buffer.from(Uint16Array.from(indices).buffer) : bytes;
  } else {
   const bytes = view(spans[0], 8),
    values = new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)),
    count = values.length / fields,
    parts = [];
   if (places) for (let i = 0; i < count; i++) values[i] = renumbered.get(values[i]);
   for (let field = 0; field < fields; field++) {
    // The normal matrix is the inverse transpose of the transform beside it.
    if (dropNormals && field >= 13 && field <= 21) continue;
    const column = values.subarray(field * count, (field + 1) * count);
    const small = narrow && exact[field];
    const stored = Buffer.from(small ? Float32Array.from(column).buffer : Float64Array.from(column).buffer);
    parts.push(shuffled ? shuffle(stored, small ? 4 : 8) : stored);
   }
   data = Buffer.concat(parts);
  }
  const padding = (8 - (data.length % 8)) % 8;
  for (const span of spans) span[0] = offset;
  out.push(data, Buffer.alloc(padding));
  offset += data.length + padding;
 }
 const text = Buffer.from(JSON.stringify(header)),
  prefix = Buffer.alloc(Math.ceil((4 + text.length) / 8) * 8);
 prefix.writeUInt32LE(text.length);
 text.copy(prefix, 4);
 const archive = Buffer.concat([prefix, ...out]);
 return {rawBytes: archive.length, packedBytes: gzip(archive, 6).length, exactFields: exact.filter(Boolean).length};
}

const variants = {
 'as built (check)': {},
 '16-bit shape indices': {index16: true},
 'piece numbers with their bytes grouped': {shuffled: true},
 'piece numbers in 32 bits where exact': {narrow: true},
 'normal matrix recomputed, not stored': {dropNormals: true},
 'all four together': {index16: true, shuffled: true, narrow: true, dropNormals: true}
};

function encodings(dist) {
 const found = {};
 for (const name of ['architecture', 'ground']) {
  const file = readdirSync(dist + '/assets').find(f => stable(f) === name + '.pack');
  if (!file) continue;
  const packed = readFileSync(dist + '/assets/' + file),
   raw = gunzipSync(packed);
  found[name] = {packedBytes: packed.length, rawBytes: raw.length, variants: {}};
  for (const [label, options] of Object.entries(variants)) {
   console.error(`${name}.pack · ${label}`);
   found[name].variants[label] = encodeArchive(raw, options);
  }
 }
 return found;
}

/** The box of every prepared place, all tiers, in scene metres: [west, down, north, east, up, south]. */
export function placeBounds(raw) {
 const {header, payload} = openPack(raw);
 const floats = ([start, count], width = 4) => {
  const bytes = payload.subarray(start, start + count * width);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);
  return width === 4 ? new Float32Array(buffer) : new Float64Array(buffer);
 };
 const positions = new Map();
 const bounds = {};
 for (const [id, plan] of Object.entries(header.places)) {
  const box = (bounds[id] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  for (const {batch} of batchesOf(plan)) {
   const a = floats(batch.commands, 8),
    count = a.length / fields;
   for (let piece = 0; piece < count; piece++) {
    const shape = header.shapes[a[piece]][0];
    if (!positions.has(shape[0])) positions.set(shape[0], floats(shape));
    const p = positions.get(shape[0]),
     m = field => a[field * count + piece];
    for (let i = 0; i < p.length; i += 3)
     for (let axis = 0; axis < 3; axis++) {
      const value = m(1 + axis) * p[i] + m(4 + axis) * p[i + 1] + m(7 + axis) * p[i + 2] + m(10 + axis);
      if (value < box[axis]) box[axis] = value;
      if (value > box[3 + axis]) box[3 + axis] = value;
     }
   }
  }
 }
 return bounds;
}

/** The archive cut into one archive per area: what each would weigh, and what the cut costs. */
export function splitByArea(raw, areas) {
 const {header} = openPack(raw),
  bounds = placeBounds(raw),
  found = {};
 for (const [area, ids] of Object.entries(areas)) {
  const places = ids.filter(id => id in header.places);
  if (!places.length) continue;
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  let triangles = 0,
   expanded = 0;
  for (const id of places) {
   bounds[id].forEach((value, i) => (box[i] = i < 3 ? Math.min(box[i], value) : Math.max(box[i], value)));
   for (const {batch} of batchesOf(header.places[id])) {
    triangles += batch.indices / 3;
    expanded += expandedBytes(batch);
   }
  }
  found[area] = {
   places: places.length,
   ...encodeArchive(raw, {places}),
   triangles,
   expandedBytes: expanded,
   // Scene metres: x east, z south.
   box: box.map(value => Math.round(value))
  };
 }
 const unassigned = Object.keys(header.places).filter(id => !Object.values(areas).flat().includes(id));
 return {areas: found, unassigned};
}

/** Repeated shapes drawn as instances instead of merged copies: bytes saved and draw calls added. */
export function instancing(raw) {
 const {header, payload} = openPack(raw);
 const shapes = header.shapes.map(([p, , c, i]) => ({vertices: p[1] / 3, indices: i ? i[1] : p[1] / 3, coloured: !!c}));
 const groups = [];
 let merged = 0,
  batches = 0;
 for (const [place, plan] of Object.entries(header.places))
  for (const {tier, kind, batch} of batchesOf(plan)) {
   merged += expandedBytes(batch);
   batches++;
   const [start, length] = batch.commands,
    count = length / fields,
    ids = new Float64Array(payload.buffer.slice(payload.byteOffset + start, payload.byteOffset + start + count * 8));
   const uses = new Map();
   for (const id of ids) uses.set(id, (uses.get(id) ?? 0) + 1);
   const wide = batch.vertices >= 65535 ? 4 : 2;
   for (const [id, pieces] of uses) {
    const shape = shapes[id];
    // Merged: every copy. Instanced: a 3 × 4 transform and a 16-bit colour per copy.
    groups.push({
     id,
     run: `${place} · ${tier} · ${kind}`,
     pieces,
     vertices: shape.vertices,
     saved: pieces * (shape.vertices * 24 + shape.indices * wide) - pieces * (48 + (shape.coloured ? 0 : 6))
    });
   }
  }
 groups.sort((a, b) => b.saved - a.saved);
 const kept = new Set(),
  steps = [];
 let saved = 0,
  calls = 0;
 const marks = [25, 50, 100, 250, 500, 1000, 2500];
 for (const group of groups) {
  // The shape itself is stored once for the whole city.
  const shape = shapes[group.id],
   own = kept.has(group.id) ? 0 : shape.vertices * 24 + shape.indices * 2;
  if (group.saved - own <= 0) continue;
  kept.add(group.id);
  saved += group.saved - own;
  calls++;
  if (marks.includes(calls)) steps.push({extraDrawCallsPerPass: calls, bytesSaved: saved});
 }
 steps.push({extraDrawCallsPerPass: calls, bytesSaved: saved});
 const largest = groups.slice(0, 15).map(({run, pieces, vertices, saved}) => ({run, pieces, vertices, saved}));
 return {mergedBytes: merged, batches, shapeGroups: groups.length, steps, largest};
}

// Runs in the page. Each switch turns one cost off and returns how to turn it back on.
function installSwitches() {
 const {scene, renderer} = neuchatel;
 const all = [];
 scene.traverse(object => {
  if (!object.geometry) return;
  const {part} = window.cityPart(object);
  if (part.startsWith('landmarks')) all.push({object, part});
 });
 const detail = all.filter(({part}) => part !== 'landmarks · paving').map(({object}) => object),
  paving = all.filter(({part}) => part === 'landmarks · paving').map(({object}) => object),
  fittings = all.filter(({part}) => part === 'landmarks · fittings').map(({object}) => object);
 const set = (objects, key, value) => {
  const old = objects.map(object => object[key]);
  for (const object of objects) object[key] = value;
  return () => objects.forEach((object, i) => (object[key] = old[i]));
 };
 window.citySwitches = {
  'same city twice (noise)': () => () => {},
  'no landmark detail at all': () => set(detail, 'visible', false),
  'no near-only fittings': () => set(fittings, 'visible', false),
  // The merged street fronts write their index list again for each pass.
  'no shared street fronts': () =>
   set(
    detail.filter(object => object.userData.fronts),
    'visible',
    false
   ),
  'no landmark paving': () => set(paving, 'visible', false),
  // Every draw call stays and draws one triangle: what is left is the cost of the calls.
  'landmark detail as one triangle per call': () => {
   const undo = detail.map(object => {
    if (object.isInstancedMesh) {
     const count = object.count;
     object.count = 1;
     return () => (object.count = count);
    }
    const geometry = object.geometry,
     {start, count} = geometry.drawRange,
     before = object.onBeforeRender,
     shadow = object.onBeforeShadow;
    geometry.setDrawRange(0, 3);
    // Shared fronts choose their range as they are drawn.
    object.onBeforeRender = function (...a) {
     before.apply(this, a);
     geometry.setDrawRange(0, 3);
    };
    object.onBeforeShadow = function (...a) {
     shadow.apply(this, a);
     geometry.setDrawRange(0, 3);
    };
    return () => {
     Object.assign(object, {onBeforeRender: before, onBeforeShadow: shadow});
     geometry.setDrawRange(start, count);
    };
   });
   return () => undo.forEach(back => back());
  },
  'landmarks cast no shadow': () => {
   const back = set(detail, 'castShadow', false);
   renderer.shadowMap.needsUpdate = true;
   return () => {
    back();
    renderer.shadowMap.needsUpdate = true;
   };
  },
  'landmarks receive no shadow': () => set([...detail, ...paving], 'receiveShadow', false),
  // The standard material without the stone courses, asphalt, crossings and dusk light of a place.
  'landmarks with the plain standard shader': () => {
   const plain = new Map();
   const objects = [...detail, ...paving].filter(object => !Array.isArray(object.material));
   const old = objects.map(object => object.material);
   for (const object of objects) {
    if (!object.material.isMeshStandardMaterial) continue;
    if (!plain.has(object.material)) plain.set(object.material, object.material.clone());
    object.material = plain.get(object.material);
   }
   return () => {
    objects.forEach((object, i) => (object.material = old[i]));
    for (const material of plain.values()) material.dispose();
   };
  }
 };
 return {detail: detail.length, paving: paving.length, fittings: fittings.length};
}

// Runs in the page. Blocks of frames, each timed until the graphics chip has
// finished it, alternating the unchanged city and the switched one.
function measureSwitch({name, pairs, frames, moving, refreshShadows}) {
 const {renderer, pipeline} = neuchatel;
 const gl = renderer.getContext(),
  pixel = new Uint8Array(4);
 const frame = () => {
  if (refreshShadows) renderer.shadowMap.needsUpdate = true;
  if (moving) pipeline.pause(performance.now());
  const start = performance.now();
  pipeline.render(moving);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  return performance.now() - start;
 };
 const median = list => list.sort((a, b) => a - b)[list.length >> 1];
 const block = () => median(Array.from({length: frames}, frame));
 const counts = () => {
  frame();
  frame();
  const {calls, triangles} = renderer.info.render;
  return {drawCalls: calls, triangles, programs: renderer.info.programs.length};
 };
 const before = counts();
 let off = window.citySwitches[name]();
 const during = counts();
 off();
 frame();
 const deltas = [],
  base = [];
 for (let pair = 0; pair < pairs; pair++) {
  // AB, BA, AB …: drift then falls on both sides.
  const order = pair % 2 ? [true, false] : [false, true],
   times = {};
  for (const switched of order) {
   if (switched) off = window.citySwitches[name]();
   frame();
   times[switched] = block();
   if (switched) off();
  }
  frame();
  deltas.push(times.true - times.false);
  base.push(times.false);
 }
 const round = value => Math.round(value * 100) / 100;
 return {
  drawCalls: during.drawCalls - before.drawCalls,
  triangles: during.triangles - before.triangles,
  programs: during.programs - before.programs,
  baseMs: round(median(base)),
  medianMs: round(median([...deltas])),
  minMs: round(Math.min(...deltas)),
  maxMs: round(Math.max(...deltas)),
  scale: pipeline.renderScale
 };
}

async function drawing(views, pairs, frames) {
 const found = {},
  ids = landmarkIds();
 await openCity(async ({device, page, arrive}) => {
  await page.evaluate(installParts, ids);
  found[device] = {};
  for (const view of views) {
   await arrive(view);
   const meshes = await page.evaluate(installSwitches);
   const names = await page.evaluate(() => Object.keys(window.citySwitches));
   const rows = (found[device][view] = {meshes, settled: {}, moving: {}, shadowRefresh: {}});
   for (const name of names) {
    console.error(`${device} · ${view} · ${name}`);
    rows.settled[name] = await page.evaluate(measureSwitch, {name, pairs, frames, moving: false});
    rows.moving[name] = await page.evaluate(measureSwitch, {name, pairs, frames, moving: true});
   }
   // The shadows are drawn again only when the sun or the city changes.
   for (const name of ['same city twice (noise)', 'landmarks cast no shadow'])
    rows.shadowRefresh[name] = await page.evaluate(measureSwitch, {name, pairs, frames, refreshShadows: true});
  }
 });
 return found;
}

function describe(result) {
 const lines = ['# Landmark optimisation opportunities, each measured alone', '', `Revision ${result.revision}.`, ''];
 const table = (head, rows) => {
  lines.push('| ' + head.join(' | ') + ' |', '|' + head.map((_, i) => (i ? ' ---: ' : ' --- ')).join('|') + '|');
  for (const row of rows) lines.push('| ' + row.map(n).join(' | ') + ' |');
  lines.push('');
 };
 if (result.encodings) lines.push('## Archive encodings (counts: lossless rewrites of the built archive)', '');
 for (const [name, pack] of Object.entries(result.encodings ?? {})) {
  lines.push(`${name}.pack is ${n(pack.packedBytes)} bytes packed and ${n(pack.rawBytes)} unpacked.`, '');
  const base = pack.variants['as built (check)'];
  table(
   ['Variant', 'Packed bytes', 'Change', 'Unpacked bytes', 'Change'],
   Object.entries(pack.variants).map(([label, v]) => [
    label,
    v.packedBytes,
    n(v.packedBytes - base.packedBytes),
    v.rawBytes,
    n(v.rawBytes - base.rawBytes)
   ])
  );
 }
 if (result.areas) {
  const {areas, unassigned, whole} = result.areas,
   list = Object.values(areas),
   sum = key => list.reduce((total, area) => total + area[key], 0);
  lines.push(
   '## One archive per area (counts: the built archive cut along the areas of the given file)',
   '',
   'The box is in scene metres, x east and z south: west, north, east, south.',
   ''
  );
  table(
   ['Area', 'Places', 'Packed bytes', 'Unpacked bytes', 'Expanded in memory', 'Triangles', 'Box'],
   [
    ...Object.entries(areas).map(([name, a]) => [
     name,
     a.places,
     a.packedBytes,
     a.rawBytes,
     a.expandedBytes,
     a.triangles,
     [a.box[0], a.box[2], a.box[3], a.box[5]].join(', ')
    ]),
    ['All areas', sum('places'), sum('packedBytes'), sum('rawBytes'), sum('expandedBytes'), sum('triangles'), ''],
    ['One archive, as built', '', whole.packedBytes, whole.rawBytes, '', '', '']
   ]
  );
  if (unassigned.length) lines.push(`In no area: ${unassigned.join(', ')}.`, '');
 }
 if (result.instancing)
  lines.push('## Shared geometry (counts: instances instead of merged copies, from the archive)', '');
 for (const [name, found] of Object.entries(result.instancing ?? {})) {
  lines.push(
   `${name}.pack expands to ${n(found.mergedBytes)} bytes in ${n(found.batches)} merged batches; ${n(found.shapeGroups)} runs of one shape in one batch.`,
   ''
  );
  table(
   [
    'Largest runs drawn as instances (one more draw call each, in every pass)',
    'Buffer bytes saved',
    'Share of the expanded archive'
   ],
   found.steps.map(step => [
    step.extraDrawCallsPerPass,
    step.bytesSaved,
    ((100 * step.bytesSaved) / found.mergedBytes).toFixed(1) + ' %'
   ])
  );
  table(
   ['Largest runs', 'Copies', 'Vertices of the shape', 'Bytes saved before storing the shape once'],
   found.largest.map(run => [run.run, run.pieces, run.vertices, run.saved])
  );
 }
 if (!result.drawing) return lines.join('\n') + '\n';
 lines.push(
  '## Drawing (counts are exact; milliseconds are observations on this machine)',
  '',
  'Each row switches one thing off in the running city. Milliseconds are the change of a whole frame, timed until the graphics chip has finished it: the median of alternating pairs, then the smallest and largest pair. A change inside the range of “same city twice” is noise.',
  ''
 );
 for (const [device, views] of Object.entries(result.drawing ?? {}))
  for (const [view, rows] of Object.entries(views)) {
   lines.push(
    `### ${device} · ${view} (${rows.meshes.detail} landmark meshes, ${rows.meshes.fittings} of them near-only, ${rows.meshes.paving} paving)`,
    ''
   );
   const names = Object.keys(rows.settled);
   const ms = r => `${r.medianMs} [${r.minMs} to ${r.maxMs}]`;
   table(
    [
     'Switched off',
     'Draw calls',
     'Triangles',
     'Programs',
     `Settled frame ms (base ${rows.settled[names[0]].baseMs})`,
     `Moving frame ms (base ${rows.moving[names[0]].baseMs})`
    ],
    names.map(name => [
     name,
     rows.settled[name].drawCalls,
     rows.settled[name].triangles,
     rows.settled[name].programs,
     ms(rows.settled[name]),
     ms(rows.moving[name])
    ])
   );
   const shadow = rows.shadowRefresh;
   table(
    [`A frame that redraws the shadows (base ${Object.values(shadow)[0].baseMs} ms)`, 'Draw calls', 'Triangles', 'ms'],
    Object.entries(shadow).map(([name, r]) => [name, r.drawCalls, r.triangles, ms(r)])
   );
  }
 return lines.join('\n') + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
 const out = option('out');
 if (!out)
  throw Error(
   'Usage: node scripts/landmark-opportunities.mjs --out DIRECTORY [--views a,b] [--pairs 8] [--frames 20] [--only encodings|instancing|drawing|areas] [--areas FILE.json]'
  );
 const only = option('only');
 const result = {revision: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim()};
 mkdirSync(out, {recursive: true});
 // A part measured earlier into the same directory stays in the result.
 try {
  Object.assign(result, JSON.parse(readFileSync(out + '/opportunities.json', 'utf8')), {revision: result.revision});
 } catch {
  /* First part written to this directory. */
 }
 if (!only || only === 'encodings') result.encodings = encodings('dist');
 if (!only || only === 'instancing') {
  result.instancing = {};
  for (const name of ['architecture', 'ground']) {
   const file = readdirSync('dist/assets').find(f => stable(f) === name + '.pack');
   if (file) result.instancing[name] = instancing(gunzipSync(readFileSync('dist/assets/' + file)));
  }
 }
 // {"area": ["place", …]}: a proposal to weigh, kept outside the project.
 if (option('areas')) {
  const file = readdirSync('dist/assets').find(f => stable(f) === 'architecture.pack'),
   packed = readFileSync('dist/assets/' + file);
  result.areas = {
   ...splitByArea(gunzipSync(packed), JSON.parse(readFileSync(option('areas'), 'utf8'))),
   whole: {packedBytes: packed.length, rawBytes: gunzipSync(packed).length}
  };
 }
 if (!only || only === 'drawing')
  result.drawing = await drawing(
   ['lake', 'panorama', 'pury', ...(option('views')?.split(',') ?? [])],
   Number(option('pairs', 8)),
   Number(option('frames', 20))
  );
 writeFileSync(out + '/opportunities.json', JSON.stringify(result, null, 1) + '\n');
 writeFileSync(out + '/opportunities.md', describe(result));
 console.log(`Wrote ${out}/opportunities.md and ${out}/opportunities.json`);
}
