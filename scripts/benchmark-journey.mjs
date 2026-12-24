import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {extname} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';

const [selection = 'all', profile = 'both'] = process.argv.slice(2);
assert.ok(['all', 'route', 'links'].includes(selection));
assert.ok(['both', 'desktop', 'touch', 'touch-4x'].includes(profile));
const cpuRate = profile === 'touch-4x' ? 4 : 1;

// Run from the checkout under test, even when importing this script from another.
// Like benchmark-loading, meter response bodies across the whole origin (workers too).
const files = new Map(),
 types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png'
 };
for (const name of readdirSync('dist', {recursive: true})) {
 if (statSync('dist/' + name).isFile()) files.set('/' + name, readFileSync('dist/' + name));
}
const streams = new Set();
let mode, traffic;
const server = createServer(async (req, res) => {
 const path = req.url.split('?')[0].replace(/^\/$/, '/index.html');
 const data = files.get(path);
 if (!data) return res.writeHead(404).end();
 const row = (traffic[path] ??= {requests: 0, body: 0, disk: data.length, failed: 0});
 row.requests++;
 if (mode === 'fail' && /\/(architecture|ground)-.*\.(pack|bin)$/.test(path)) {
  row.failed++;
  return res.writeHead(503).end();
 }
 if (mode === 'slow') await wait(80);
 if (res.destroyed) return;
 res.writeHead(200, {
  'Content-Length': data.length,
  'Content-Type': types[extname(path)] ?? 'application/octet-stream',
  'Cache-Control': 'public, max-age=3600'
 });
 const stream = {res, data, row, offset: 0};
 streams.add(stream);
 res.on('close', () => streams.delete(stream));
 if (mode !== 'slow') {
  row.body += data.length;
  res.end(data);
 }
});
const tick = setInterval(() => {
 if (mode !== 'slow') return;
 const size = Math.floor(15000 / streams.size);
 for (const s of streams) {
  if (s.res.writableNeedDrain) continue;
  const chunk = s.data.subarray(s.offset, s.offset + size);
  s.res.write(chunk);
  s.offset += chunk.length;
  s.row.body += chunk.length;
  if (s.offset === s.data.length) {
   streams.delete(s);
   s.res.end();
  }
 }
}, 10);

// Track explicit WebGL allocations, not VRAM or JavaScript heap.
function install() {
 const tasks = [],
  gl = WebGL2RenderingContext.prototype;
 if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
  new PerformanceObserver(list => {
   for (const e of list.getEntries()) tasks.push([e.startTime, e.duration]);
  }).observe({type: 'longtask', buffered: true});
 }
 const sizes = new WeakMap(),
  bound = new Map(),
  elements = new WeakMap(),
  base = {};
 let vao = base,
  bytes = 0,
  count = 0,
  submitted = 0,
  uploadMs = 0,
  peak = 0;
 for (const key of ['bindVertexArray', 'bindBuffer', 'deleteBuffer', 'bufferData', 'bufferSubData']) {
  const original = gl[key];
  gl[key] = function (...args) {
   const [target, data] = args;
   if (key === 'bindVertexArray') vao = target ?? base;
   if (key === 'bindBuffer') {
    if (target === this.ELEMENT_ARRAY_BUFFER) elements.set(vao, data);
    else bound.set(target, data);
   }
   if (key === 'deleteBuffer' && sizes.has(target)) {
    bytes -= sizes.get(target);
    count--;
    sizes.delete(target);
   }
   if (key === 'bufferData' || key === 'bufferSubData') {
    const buffer = target === this.ELEMENT_ARRAY_BUFFER ? elements.get(vao) : bound.get(target);
    const i = key === 'bufferData' ? 1 : 2,
     src = args[i];
    const n =
     typeof src === 'number'
      ? src
      : (args[i + 3] || 0) * (src.BYTES_PER_ELEMENT || 1) ||
        src.byteLength - (args[i + 2] || 0) * (src.BYTES_PER_ELEMENT || 1);
    if (key === 'bufferData' && buffer) {
     bytes += n - (sizes.get(buffer) ?? 0);
     peak = Math.max(peak, bytes);
     if (!sizes.has(buffer)) count++;
     sizes.set(buffer, n);
    }
    submitted += n;
    const start = performance.now();
    const result = original.apply(this, args);
    uploadMs += performance.now() - start;
    return result;
   }
   return original.apply(this, args);
  };
 }
 // The phone appends a wrapper group during a dedicated animation callback.
 // Time that entire callback, without modifying the builders or their order.
 const additions = [],
  raf = requestAnimationFrame;
 let tickTime = null;
 window.requestAnimationFrame = callback =>
  raf.call(window, time => {
   const children = window.neuchatel?.layers.buildings?.children;
   const before = children?.length,
    index = frames.length,
    start = performance.now();
   tickTime = time;
   try {
    return callback(time);
   } finally {
    tickTime = null;
    const ms = performance.now() - start;
    if (frames.length > index) frames[index].callbackMs = ms;
    if (children && children.length > before) {
     const names = children
      .slice(before)
      .flatMap(group => group.children.map(o => o.name))
      .filter(Boolean);
     additions.push({start, ms, names});
    }
   }
  });
 const frames = [],
  drawn = Object.create(null);
 window.probe = {
  frames,
  drawn,
  additions,
  tasks: PerformanceObserver.supportedEntryTypes.includes('longtask') ? tasks : null,
  buffers: () => ({bytes, count, submitted, uploadMs, peak})
 };
 // Hook before the first city frame. Record main-scene submissions, excluding paving and distant substitutes.
 let viewer;
 Object.defineProperty(window, 'neuchatel', {
  get: () => viewer,
  set(value) {
   viewer = value;
   const {pipeline, renderer, scene} = value,
    render = pipeline.render;
   pipeline.render = function (moving, ...rest) {
    const start = performance.now();
    const result = render.call(this, moving, ...rest);
    const {calls, triangles} = renderer.info.render;
    const frame = {
     start,
     moving,
     calls,
     triangles,
     scale: pipeline.renderScale,
     end: performance.now(),
     submitted,
     tickTime
    };
    frames.push(frame);
    if (!moving) {
     const list = renderer.renderLists.get(scene, 0);
     const now = performance.now();
     for (const items of [list.opaque, list.transmissive, list.transparent]) {
      for (const {object} of items) {
       const name = object.parent?.name;
       if (name === 'harbour' || name === 'harbour fittings') frame[name] = (frame[name] ?? 0) + 1;
       if (name && !name.includes(' ')) drawn[name] ??= now;
      }
     }
    }
    return result;
   };
  }
 });
}

function sample({id, start}) {
 const {frames, tasks, drawn, buffers, additions} = window.probe;
 const {renderer, scene, camera} = neuchatel;
 const areas = Object.create(null);
 for (const e of performance.getEntriesByType('measure')) {
  if (e.name.startsWith('city-place-')) areas[e.name.slice(11)] = {ms: e.duration, bytes: 0};
 }
 const seen = new Set();
 scene.traverse(o => {
  const area = areas[o.parent?.name?.split(' ')[0]];
  if (!area || !o.geometry) return;
  for (const a of [...Object.values(o.geometry.attributes), o.geometry.index, o.instanceMatrix, o.instanceColor]) {
   // Uploaded size: a released array keeps its type and count, not its data.
   if (a?.array && !seen.has(a)) {
    area.bytes += a.count * (a.itemSize ?? a.data.stride) * a.array.BYTES_PER_ELEMENT;
    seen.add(a);
   }
  }
 });
 const moving = frames.filter(f => f.moving && f.start >= start);
 const gaps = moving.slice(1).map((f, i) => f.start - moving[i].start);
 const mean = k => (moving.length ? moving.reduce((sum, f) => sum + f[k], 0) / moving.length : null);
 const detail = Object.fromEntries(
  Object.keys(areas)
   .filter(k => drawn[k] >= start)
   .map(k => [k, drawn[k] - start])
 );
 const rest = frames.filter(f => !f.moving && f.start >= (moving.at(-1)?.start ?? start));
 const complete = rest.find(f => f.harbour && f['harbour fittings']);
 const full = complete ? complete.end - rest[0].start : null;
 const cache = performance
  .getEntriesByType('mark')
  .filter(e => /^harbour-(cached|reused|expired)$/.test(e.name) && e.startTime >= start);
 return {
  id,
  start,
  full,
  cache,
  rest: id === 'harbour' ? rest : undefined,
  position: camera.position.toArray(),
  detail,
  areas,
  gaps,
  scale: mean('scale'),
  timing: frames
   .filter(f => f.start >= start)
   .map(({start, end, moving, tickTime, callbackMs}) => ({start, end, moving, tickTime, callbackMs})),
  additions: additions.filter(e => e.start >= start),
  calls: mean('calls'),
  triangles: mean('triangles'),
  settled: frames.at(-1),
  tasks: tasks?.filter(([t]) => t >= start) ?? null,
  ...buffers(),
  ...renderer.info.memory
 };
}

async function visit(context, phone, scenario, id, loops) {
 traffic = {};
 const page = await context.newPage(),
  errors = [];
 if (cpuRate !== 1) {
  const session = await context.newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', {rate: cpuRate});
 }
 page.on('pageerror', e => {
  console.error(e.message);
  errors.push(e.message);
 });
 await page.addInitScript(install);
 await page.goto('http://127.0.0.1:' + server.address().port + '/#' + id, {timeout: 90000});
 async function settle() {
  await page.waitForFunction(
   () =>
    window.neuchatel?.ready &&
    neuchatel.layers.distant &&
    document.querySelector('#status').textContent.includes('At rest') &&
    performance.now() - probe.frames.at(-1)?.start >= 500,
   null,
   {timeout: 90000}
  );
 }
 await settle();
 const startup = await page.evaluate(() => ({
  visible: performance.getEntriesByName('city-visible')[0].startTime,
  measures: Object.fromEntries(performance.getEntriesByType('measure').map(e => [e.name, e.duration])),
  prepared: performance.getEntriesByName('city-architecture')[0]?.detail.count ?? 0
 }));
 const stops = [await page.evaluate(sample, {id, start: 0})];
 // Sample unloaded rAF independently of the viewer's low-quality limiter.
 const cadence = await page.evaluate(async () => {
  const ticks = [];
  for (let i = 0; i < 31; i++) ticks.push(await new Promise(resolve => requestAnimationFrame(resolve)));
  return {quality: document.querySelector('#quality').value, intervals: ticks.slice(1).map((t, i) => t - ticks[i])};
 });
 async function leg(id, reverse = false) {
  const start = await page.evaluate(
   async ({id, reverse}) => {
    for (const k of Object.keys(probe.drawn)) delete probe.drawn[k];
    const t = performance.now();
    if (reverse) {
     neuchatel.goTo('gare');
     await new Promise(resolve => setTimeout(resolve, 350));
    }
    neuchatel.goTo(id);
    return t;
   },
   {id, reverse}
  );
  await wait(2200);
  await settle();
  const row = await page.evaluate(sample, {id, start});
  assert.ok(row.gaps.length && !row.settled.moving);
  stops.push(row);
 }
 for (let i = 0; i < loops; i++) {
  for (const dest of ['gare', 'pury', 'harbour', 'serrieres', 'harbour', 'pury', 'gare', 'panorama']) await leg(dest);
  console.error(phone ? 'touch' : 'desktop', scenario, i + 1, stops.at(-1).bytes);
 }
 if (loops) await leg('panorama', true);
 assert.deepEqual(errors, []);
 assert.ok(stops[0].settled);
 if (mode === 'fail') assert.ok(Object.values(traffic).some(r => r.failed));
 console.log(
  JSON.stringify({phone, scenario, version: context.browser().version(), startup, traffic, stops, cadence, cpuRate})
 );
 await page.close();
}

const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
 for (const phone of [false, true]) {
  if (profile !== 'both' && phone !== profile.startsWith('touch')) continue;
  const options = phone
   ? {hasTouch: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2}
   : {viewport: {width: 1440, height: 900}};
  for (mode of ['local', 'slow', 'fail']) {
   if (selection === 'route' && mode !== 'local') continue;
   if (mode === 'local' && selection !== 'links') {
    const context = await browser.newContext({...options, locale: 'en-US'});
    await visit(context, phone, 'route', 'panorama', 5);
    await context.close();
   }
   if (selection === 'route') continue;
   const direct = await browser.newContext({...options, locale: 'en-US'});
   await visit(direct, phone, mode + '-cold', 'gare', 0);
   if (mode !== 'fail') await visit(direct, phone, mode + '-warm', 'gare', 0);
   await direct.close();
   if (mode !== 'slow') {
    const harbour = await browser.newContext({...options, locale: 'en-US'});
    await visit(harbour, phone, mode + '-harbour', 'harbour', 0);
    await harbour.close();
   }
  }
 }
} finally {
 clearInterval(tick);
 server.close();
 await browser.close();
}
