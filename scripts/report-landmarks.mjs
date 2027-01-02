import {execFileSync} from 'node:child_process';
import {lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {gzip} from './gzip.mjs';
import {packAnatomy} from './landmark-pack.mjs';

// A performance report for a batch of landmarks. See docs/notes/landmark-report.md.
// It reads the built site, then opens it as a desktop and as a phone. Counts
// that depend only on the code and data are listed as such. Times and heap
// are kept apart as observations. It changes no limit and no file of the site.
const stable = name => (name.startsWith('assets/') ? name.replace(/-[\w-]{8}(?=\.\w+$)/, '') : name);
const text = /\.(js|css|html|json|txt|md|svg|xml|webmanifest)$/;
const n = value => (typeof value === 'number' ? value.toLocaleString('en') : (value ?? '—'));
const option = (name, fallback) => {
 const at = process.argv.indexOf('--' + name);
 return at < 0 ? fallback : process.argv[at + 1];
};

/** The built site, file by file. A static host compresses text, so a text file
 * transfers at its compressed size and everything else as stored. */
export function readBuild(dist = 'dist') {
 const assets = {};
 for (const entry of readdirSync(dist, {recursive: true}).sort()) {
  const path = entry.replaceAll('\\', '/');
  if (!lstatSync(dist + '/' + path).isFile()) continue;
  const data = readFileSync(dist + '/' + path);
  assets[stable(path)] = {bytes: data.length, transfer: text.test(path) ? gzip(data).length : data.length};
 }
 const sum = key => Object.values(assets).reduce((total, asset) => total + asset[key], 0);
 const archives = {};
 for (const name of ['architecture', 'ground']) {
  const file = readdirSync(dist + '/assets').find(f => stable('assets/' + f) === `assets/${name}.pack`);
  if (file) archives[name] = packAnatomy(readFileSync(dist + '/assets/' + file));
 }
 return {
  published: {files: Object.keys(assets).length, bytes: sum('bytes'), transfer: sum('transfer')},
  assets,
  archives
 };
}

/** Runs in the page: tell which part of the city an object belongs to.
 * `ids` are the landmark files, which name the groups they build. */
export function installParts(ids) {
 const known = new Set(ids),
  tiers = [' fittings', ' distant', ' paving'];
 window.cityPart = object => {
  const {layers} = neuchatel;
  let top = object,
   layer = 'other';
  for (let o = object; o.parent; o = o.parent) {
   const found = Object.entries(layers).find(([, root]) => root === o.parent);
   if (found) {
    top = o;
    layer = found[0];
    break;
   }
  }
  const name = top.name ?? '';
  const tier = tiers.find(end => name.endsWith(end)) ?? '';
  const id = name.slice(0, name.length - tier.length);
  if (known.has(id)) return {part: 'landmarks' + (tier ? ' ·' + tier : ''), id};
  if (name.startsWith('Shared fronts')) return {part: 'landmarks', id: '(shared fronts)'};
  if (name === 'Harbour decks' || name === 'Évole depot') return {part: 'landmarks', id: name};
  return {part: layer};
 };
}

// Runs in the page. One settled frame, then what each part of the scene holds
// and draws.
function measureFrame() {
 const {scene, renderer, pipeline, layers} = neuchatel;
 const bucket = window.cityPart;
 const parts = {},
  places = {},
  seen = new Set(),
  restore = [];
 const entry = (table, key) => (table[key] ??= {meshes: 0, bufferBytes: 0, drawCalls: 0, triangles: 0});
 const drawn = {};
 const info = renderer.info.render;
 scene.traverse(object => {
  const geometry = object.geometry;
  if (!geometry) return;
  const {part, id} = bucket(object);
  const rows = [entry(parts, part), ...(id ? [entry(places, id)] : [])];
  let bytes = 0;
  for (const attribute of [
   ...Object.values(geometry.attributes),
   geometry.index,
   ...(object.userData.indexLists?.values() ?? [])
  ]) {
   const buffer = attribute?.data ?? attribute;
   if (!buffer || seen.has(buffer)) continue;
   seen.add(buffer);
   bytes += buffer.count * (buffer.stride ?? buffer.itemSize) * buffer.array.BYTES_PER_ELEMENT;
  }
  for (const row of rows) {
   row.meshes++;
   row.bufferBytes += bytes;
  }
  // Count what the scene passes draw of this object: the view and the lake
  // reflection. Shadow and effect passes stay in the frame total.
  const before = object.onBeforeRender,
   after = object.onAfterRender;
  let calls = 0,
   triangles = 0;
  object.onBeforeRender = function (...a) {
   before.apply(this, a);
   calls = info.calls;
   triangles = info.triangles;
  };
  object.onAfterRender = function (...a) {
   for (const row of rows) {
    row.drawCalls += info.calls - calls;
    row.triangles += info.triangles - triangles;
   }
   const used = (drawn[part] ??= {meshes: new Set(), materials: new Set()});
   used.meshes.add(object);
   for (const material of [object.material].flat()) used.materials.add(material);
   after.apply(this, a);
  };
  restore.push(() => Object.assign(object, {onBeforeRender: before, onAfterRender: after}));
 });
 pipeline.render();
 for (const undo of restore) undo();
 // What one more frame sends to the graphics chip again, although nothing moved.
 const gl = renderer.getContext(),
  uploaded = {bytes: 0, calls: 0},
  {bufferData, bufferSubData} = gl;
 const sent = (data, length) =>
  typeof data === 'number' ? data : length ? length * (data.BYTES_PER_ELEMENT ?? 1) : (data?.byteLength ?? 0);
 gl.bufferData = function (...a) {
  uploaded.calls++;
  uploaded.bytes += sent(a[1], a[4]);
  return bufferData.apply(this, a);
 };
 gl.bufferSubData = function (...a) {
  uploaded.calls++;
  uploaded.bytes += sent(a[2], a[4]);
  return bufferSubData.apply(this, a);
 };
 pipeline.render();
 delete gl.bufferData;
 delete gl.bufferSubData;
 // Meshes that share a material could be one draw call in each pass.
 for (const [part, row] of Object.entries(parts)) {
  row.drawnMeshes = drawn[part]?.meshes.size ?? 0;
  row.drawnMaterials = drawn[part]?.materials.size ?? 0;
 }
 const textures = new Map();
 const keep = value => {
  const image = value?.isTexture && value.image;
  if (!image?.width) return;
  const file = (image.currentSrc || image.src || '').split('?')[0].split('/').pop();
  textures.set(value, {
   name: value.name || file.replace(/-[\w-]{8}(?=\.\w+$)/, '') || 'generated',
   width: image.width,
   height: image.height,
   mipmaps: value.generateMipmaps
  });
 };
 scene.traverse(object => {
  for (const material of [object.material].flat()) {
   if (!material) continue;
   Object.values(material).forEach(keep);
   for (const uniform of Object.values(material.uniforms ?? {})) keep(uniform?.value);
  }
 });
 keep(scene.environment);
 keep(scene.background);
 keep(layers.terrain.userData.groundCover);
 const list = [...textures.values()].sort(
  (a, b) => b.width * b.height - a.width * a.height || a.name.localeCompare(b.name)
 );
 const sum = key => Object.values(parts).reduce((total, part) => total + part[key], 0);
 return {
  frame: {
   drawCalls: info.calls,
   triangles: info.triangles,
   geometries: renderer.info.memory.geometries,
   textures: renderer.info.memory.textures,
   programs: renderer.info.programs.length,
   placePrograms: renderer.info.programs.filter(program => program.cacheKey.includes('place-')).length,
   geometryBytes: sum('bufferBytes'),
   texturePixels: list.reduce((total, t) => total + t.width * t.height, 0),
   bytesSentAgain: uploaded.bytes,
   buffersSentAgain: uploaded.calls
  },
  parts,
  places,
  textures: list
 };
}

/** The landmark files, which name the groups they build. */
export const landmarkIds = () =>
 readdirSync('src/places')
  .filter(name => name.endsWith('-place.ts'))
  .map(name => name.slice(0, -9));

const devices = {
 desktop: {viewport: {width: 1440, height: 900}, deviceScaleFactor: 1},
 phone: {hasTouch: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2}
};

/** Open the built site on both devices and measure each view once it has settled. */
export async function openCity(each, names = Object.keys(devices)) {
 const {chromium} = await import('playwright');
 const {serve} = await import('../tests/browser/server.mjs');
 const server = await serve({logLevel: 'silent'});
 const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu', '--enable-precise-memory-info']});
 try {
  for (const device of names) {
   const page = await browser.newPage(devices[device]);
   const requested = new Set(),
    errors = [];
   page.on('pageerror', e => errors.push(e.message));
   page.on('response', r => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    else if (r.url().startsWith(server.origin)) requested.add(new URL(r.url()).pathname.slice(1) || 'index.html');
   });
   // The same settling and arrival as tests/browser/check-performance.mjs.
   const settle = async () => {
    for (let quiet = 0; quiet < 2; ) {
     await page.waitForLoadState('networkidle');
     await page.waitForFunction(
      () => neuchatel.ready && document.querySelector('#status').textContent.includes('At rest')
     );
     const frame = () => page.evaluate(() => neuchatel.renderer.info.render.frame);
     const before = await frame();
     await page.waitForTimeout(500);
     quiet = (await frame()) === before ? quiet + 1 : 0;
    }
   };
   const arrive = async view => {
    await page.evaluate(name => {
     const now = performance.now;
     performance.now = () => now.call(performance) - 60000;
     try {
      neuchatel.goTo(name);
     } finally {
      delete performance.now;
     }
    }, view);
    await page.waitForTimeout(200);
    await settle();
   };
   await page.goto(server.origin + '/');
   await page.waitForSelector('#startup', {state: 'detached'});
   await settle();
   await each({device, page, arrive, settle, startup: [...requested].sort(), errors});
   await page.close();
  }
 } finally {
  await browser.close();
  server.httpServer.close();
 }
}

async function browse(views, ids, assets) {
 const found = {},
  observations = {};
 await openCity(async ({device, page, arrive, startup, errors}) => {
  const files = startup.map(stable);
  const sum = key => files.reduce((total, name) => total + (assets[name]?.[key] ?? 0), 0);
  const result = (found[device] = {
   startup: {files: files.length, bytes: sum('bytes'), transfer: sum('transfer'), list: files},
   views: {}
  });
  observations[device] = await page.evaluate(() => {
   const round = value => (value === undefined ? null : Math.round(value));
   const at = name => round(performance.getEntriesByName(name)[0]?.startTime);
   const took = name => round(performance.getEntriesByName(name)[0]?.duration);
   const places = performance
    .getEntriesByType('measure')
    .filter(m => m.name.startsWith('city-place-'))
    .map(m => [m.name.slice(11), Math.round(m.duration * 10) / 10])
    .sort((a, b) => b[1] - a[1]);
   return {
    firstFrameMs: at('city-first-frame'),
    visibleMs: at('city-visible'),
    heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6),
    architectureMs: took('city-architecture'),
    placesMs: took('city-places'),
    slowestPlacesMs: Object.fromEntries(places.slice(0, 8))
   };
  });
  await page.evaluate(installParts, ids);
  // The view the city opens on, before any move, then each named view.
  result.views.opening = await page.evaluate(measureFrame);
  for (const view of views) {
   await arrive(view);
   result.views[view] = await page.evaluate(measureFrame);
  }
  if (errors.length) throw Error(device + ': ' + errors.join(', '));
 });
 return {found, observations};
}

// Every number of a report that must not change between two runs of one build.
function flatten(value, path = '', out = {}) {
 if (value && typeof value === 'object')
  for (const [key, child] of Object.entries(value)) flatten(child, path ? path + ' · ' + key : key, out);
 else out[path] = value;
 return out;
}

/** The lines of one report, for a person. */
export function describe(report) {
 const {build, devices: found, observations} = report;
 const lines = [`# Landmark performance report · ${report.label}`, '', `Revision ${report.revision}.`, ''];
 const table = (head, rows) => {
  lines.push('| ' + head.join(' | ') + ' |', '|' + head.map((_, i) => (i ? ' ---: ' : ' --- ')).join('|') + '|');
  for (const row of rows) lines.push('| ' + row.map(n).join(' | ') + ' |');
  lines.push('');
 };
 lines.push('## Counts (the same on every run of one build)', '', '### Published content, tracked apart', '');
 table(
  ['Whole site', 'Files', 'Bytes on disk', 'Bytes as transferred'],
  [['Everything published', build.published.files, build.published.bytes, build.published.transfer]]
 );
 lines.push('### Startup transfers', '');
 table(
  ['Device', 'Files', 'Bytes on disk', 'Bytes as transferred'],
  Object.entries(found).map(([device, d]) => [device, d.startup.files, d.startup.bytes, d.startup.transfer])
 );
 lines.push('### Largest assets', '');
 const largest = Object.entries(build.assets).sort((a, b) => b[1].bytes - a[1].bytes);
 const starts = name =>
  Object.entries(found)
   .filter(([, d]) => d.startup.list.includes(name))
   .map(([device]) => device)
   .join(', ');
 table(
  ['Asset', 'Bytes on disk', 'As transferred', 'Loaded at startup by'],
  largest.slice(0, 25).map(([name, a]) => [name, a.bytes, a.transfer, starts(name) || '—'])
 );
 for (const [name, pack] of Object.entries(build.archives)) {
  lines.push(`### ${name}.pack`, '');
  table(
   ['Packed', 'Unpacked', 'Places', 'Unique shapes', 'Placed pieces', 'Merged batches', 'Expanded in memory'],
   [[pack.packedBytes, pack.rawBytes, pack.places, pack.shapes, pack.pieces, pack.batches, pack.expandedBytes]]
  );
  table(['Part of the unpacked file', 'Bytes'], Object.entries(pack.parts));
 }
 const places = Object.entries(build.archives.architecture?.perPlace ?? {}).sort(
  (a, b) => b[1].expandedBytes - a[1].expandedBytes
 );
 if (places.length) {
  lines.push('### Heaviest prepared landmarks (triangles by tier, from the archive)', '');
  table(
   ['Landmark', 'Always drawn', 'Near-only', 'Summer', 'Paving', 'Pieces', 'Expanded bytes'],
   places.slice(0, 20).map(([id, p]) => [id, p.always, p.nearOnly, p.summer, p.paving, p.pieces, p.expandedBytes])
  );
 }
 for (const [device, d] of Object.entries(found)) {
  lines.push(`### Settled frames · ${device}`, '');
  const keys = Object.keys(Object.values(d.views)[0].frame);
  table(
   ['View', ...keys],
   Object.entries(d.views).map(([view, v]) => [view, ...keys.map(key => v.frame[key])])
  );
  for (const [view, v] of Object.entries(d.views)) {
   lines.push(
    `Scene passes of ${view}, by part (every pass that draws the city’s objects; shadow and effect passes are only in the frame total):`,
    ''
   );
   table(
    ['Part', 'Meshes', 'Buffer bytes', 'Draw calls', 'Triangles', 'Meshes drawn', 'Their materials'],
    Object.entries(v.parts)
     .sort((a, b) => b[1].bufferBytes - a[1].bufferBytes)
     .map(([part, p]) => [part, p.meshes, p.bufferBytes, p.drawCalls, p.triangles, p.drawnMeshes, p.drawnMaterials])
   );
   lines.push(`Heaviest landmarks in ${view}:`, '');
   table(
    ['Landmark', 'Meshes', 'Buffer bytes', 'Draw calls', 'Triangles'],
    Object.entries(v.places)
     .sort((a, b) => b[1].triangles - a[1].triangles || b[1].bufferBytes - a[1].bufferBytes)
     .slice(0, 10)
     .map(([id, p]) => [id, p.meshes, p.bufferBytes, p.drawCalls, p.triangles])
   );
  }
  const last = Object.values(d.views).at(-1);
  lines.push(`Largest textures · ${device} (last view):`, '');
  table(
   ['Texture', 'Width', 'Height', 'Pixels'],
   last.textures.slice(0, 12).map(t => [t.name, t.width, t.height, t.width * t.height])
  );
 }
 if (report.unstable?.length) {
  lines.push('### Counts that differed between the runs of this report', '');
  for (const line of report.unstable) lines.push('- ' + line);
  lines.push('');
 } else if (report.runs > 1) lines.push(`All counts were identical across ${report.runs} runs.`, '');
 lines.push(
  '## Observations (this machine, this run: never compare across machines)',
  '',
  'An emulated phone has the phone’s screen and code path with this computer’s chip.',
  ''
 );
 for (const [device, runs] of Object.entries(observations)) {
  table(
   [`${device} run`, 'First frame ms', 'Visible ms', 'Heap MB', 'Archive ready ms', 'Places built ms'],
   runs.map((o, i) => [i + 1, o.firstFrameMs, o.visibleMs, o.heapMB, o.architectureMs, o.placesMs])
  );
  lines.push(
   'Slowest places to build: ' +
    Object.entries(runs[0].slowestPlacesMs)
     .map(([id, ms]) => `${id} ${ms} ms`)
     .join(', ') +
    '.',
   ''
  );
 }
 return lines.join('\n');
}

/** What changed between two reports: the counts first, observations apart. */
export function compare(before, after) {
 const lines = [
  `# Landmark batch · ${before.label} → ${after.label}`,
  '',
  `${before.revision} → ${after.revision}`,
  ''
 ];
 const delta = (a, b) => (a === undefined ? 'new' : b === undefined ? 'removed' : (b > a ? '+' : '') + n(b - a));
 const table = (title, head, rows) => {
  if (!rows.length) return lines.push(`${title}: no change.`, '');
  lines.push(
   `## ${title}`,
   '',
   '| ' + head.join(' | ') + ' |',
   '|' + head.map((_, i) => (i ? ' ---: ' : ' --- ')).join('|') + '|'
  );
  for (const row of rows) lines.push('| ' + row.map(n).join(' | ') + ' |');
  lines.push('');
 };
 const changed = (a, b, label = key => key) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])]
   .filter(key => a[key] !== b[key])
   .map(key => [label(key), a[key], b[key], delta(a[key], b[key])]);
 const head = ['Measure', 'Before', 'After', 'Change'];
 table('Published content (tracked apart)', head, changed(before.build.published, after.build.published));
 const sizes = report => Object.fromEntries(Object.entries(report.build.assets).map(([name, a]) => [name, a.bytes]));
 table('Assets, bytes on disk', head, changed(sizes(before), sizes(after)));
 const startup = report =>
  flatten(
   Object.fromEntries(
    Object.entries(report.devices).map(([device, d]) => [
     device,
     {files: d.startup.files, bytes: d.startup.bytes, transfer: d.startup.transfer}
    ])
   )
  );
 table('Startup transfers', head, changed(startup(before), startup(after)));
 for (const device of Object.keys(after.devices)) {
  const lists = [before, after].map(report => report.devices[device]?.startup.list ?? []);
  const added = lists[1].filter(name => !lists[0].includes(name)),
   gone = lists[0].filter(name => !lists[1].includes(name));
  if (added.length) lines.push(`New startup downloads · ${device}: ${added.join(', ')}.`, '');
  if (gone.length) lines.push(`No longer downloaded at startup · ${device}: ${gone.join(', ')}.`, '');
 }
 const frames = report =>
  flatten(
   Object.fromEntries(
    Object.entries(report.devices).map(([device, d]) => [
     device,
     Object.fromEntries(Object.entries(d.views).map(([view, v]) => [view, v.frame]))
    ])
   )
  );
 table('Settled frames', head, changed(frames(before), frames(after)));
 const landmarks = report =>
  flatten(
   Object.fromEntries(
    Object.entries(report.build.archives.architecture?.perPlace ?? {}).map(([id, p]) => [
     id,
     {'always drawn': p.always, 'near-only': p.nearOnly, paving: p.paving, 'expanded bytes': p.expandedBytes}
    ])
   )
  );
 table('Prepared landmarks', head, changed(landmarks(before), landmarks(after)));
 const drawn = report =>
  flatten(
   Object.fromEntries(
    Object.entries(report.devices).map(([device, d]) => [
     device,
     Object.fromEntries(
      Object.entries(d.views).map(([view, v]) => [
       view,
       Object.fromEntries(
        Object.entries(v.parts).map(([part, p]) => [part, {calls: p.drawCalls, triangles: p.triangles}])
       )
      ])
     )
    ])
   )
  );
 table('Scene passes by part', head, changed(drawn(before), drawn(after)));
 lines.push('## Observations (not comparable unless both ran in one session, in alternating pairs)', '');
 for (const device of Object.keys(after.observations)) {
  const show = report =>
   (report.observations[device] ?? []).map(o => `${o.firstFrameMs} / ${o.visibleMs} ms, ${o.heapMB} MB`).join('; ');
  lines.push(`- ${device}, first frame / visible, heap: ${show(before) || '—'} → ${show(after)}`);
 }
 return lines.join('\n') + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
 const at = process.argv.indexOf('--compare');
 if (at > 0) {
  const [before, after] = process.argv.slice(at + 1, at + 3).map(path => JSON.parse(readFileSync(path, 'utf8')));
  process.stdout.write(compare(before, after));
 } else {
  const out = option('out');
  if (!out)
   throw Error('Usage: node scripts/report-landmarks.mjs --out DIRECTORY [--label NAME] [--views a,b] [--runs N]');
  const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim();
  const views = ['lake', 'panorama', 'pury', ...(option('views')?.split(',') ?? [])];
  const runs = Number(option('runs', 2));
  const ids = landmarkIds();
  const build = readBuild();
  const report = {
   label: option('label', git('rev-parse', '--abbrev-ref', 'HEAD')),
   revision: git('rev-parse', 'HEAD') + (git('status', '--porcelain') ? ' with uncommitted changes' : ''),
   views,
   runs,
   build,
   observations: {}
  };
  const unstable = new Set();
  for (let run = 0; run < runs; run++) {
   console.error(`Run ${run + 1} of ${runs}: ${views.join(', ')} on a desktop and a phone`);
   const {found, observations} = await browse(views, ids, build.assets);
   for (const [device, o] of Object.entries(observations)) (report.observations[device] ??= []).push(o);
   if (report.devices) {
    const first = flatten(report.devices),
     again = flatten(found);
    for (const key of new Set([...Object.keys(first), ...Object.keys(again)]))
     if (first[key] !== again[key]) unstable.add(`${key}: ${n(first[key])} then ${n(again[key])}`);
   } else report.devices = found;
  }
  report.unstable = [...unstable];
  mkdirSync(out, {recursive: true});
  writeFileSync(out + '/report.json', JSON.stringify(report, null, 1) + '\n');
  writeFileSync(out + '/report.md', describe(report) + '\n');
  console.log(
   `Wrote ${out}/report.md and ${out}/report.json` +
    (unstable.size ? ` · ${unstable.size} counts differed between runs` : '')
  );
 }
}
