import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync, readdirSync, statSync, mkdtempSync, rmSync} from 'node:fs';
import {extname, join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delayMs} from 'node:timers/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// Throttle the whole origin, including worker requests. Expire the HTTP
// cache immediately to model a return after the hosting cache lifetime.
const types = {
 '.html': 'text/html',
 '.css': 'text/css',
 '.js': 'text/javascript',
 '.json': 'application/json',
 '.jpg': 'image/jpeg',
 '.webp': 'image/webp',
 '.png': 'image/png'
};
const files = new Map();
for (const name of readdirSync('dist', {recursive: true})) {
 if (!statSync('dist/' + name).isFile()) continue;
 const data = readFileSync('dist/' + name);
 files.set('/' + name, {data, etag: '"' + createHash('sha256').update(data).digest('hex') + '"'});
}
let requests, bytes, latency, mbps;
const archives = new Set();
const streams = new Set();
const server = createServer((req, res) => {
 const path = new URL(req.url, 'http://localhost').pathname;
 const file = files.get(path === '/' ? '/index.html' : path);
 if (!file) {
  res.writeHead(404).end();
  return;
 }
 requests++;
 if (path.endsWith('.pack')) archives.add(path);
 setTimeout(() => {
  if (res.destroyed) return;
  const {data, etag} = file;
  res.setHeader('Cache-Control', 'max-age=0');
  res.setHeader('ETag', etag);
  if (req.headers['if-none-match'] === etag) {
   res.writeHead(304).end();
   return;
  }
  res.setHeader('Content-Type', types[extname(path === '/' ? 'index.html' : path)] ?? 'application/octet-stream');
  res.setHeader('Content-Length', data.length);
  const stream = {res, data, offset: 0};
  streams.add(stream);
  res.on('close', () => streams.delete(stream));
 }, latency);
});
const tick = setInterval(() => {
 const size = Math.floor((mbps * 1250) / streams.size);
 for (const s of streams) {
  if (s.res.writableNeedDrain) continue;
  const chunk = s.data.subarray(s.offset, s.offset + size);
  s.res.write(chunk);
  s.offset += chunk.length;
  bytes += chunk.length;
  if (s.offset === s.data.length) {
   streams.delete(s);
   s.res.end();
  }
 }
}, 10);
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
try {
 for (const [profile, rate, delay, phone] of [
  ['4G', 12, 80, true],
  ['Wi-Fi', 80, 20, false]
 ]) {
  mbps = rate;
  latency = delay;
  // A new profile on disk, as in a real browser. An incognito context keeps
  // its cache in memory and refuses an entry as large as the building pack.
  const dir = mkdtempSync(join(tmpdir(), 'neuchatel-loading-'));
  const context = await chromium.launchPersistentContext(dir, {
   args: ['--use-angle=metal', '--enable-gpu'],
   ...(phone
    ? {hasTouch: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2}
    : {viewport: {width: 1440, height: 900}})
  });
  try {
   for (const visit of ['cold', 'return']) {
    requests = bytes = 0;
    archives.clear();
    const page = await context.newPage(),
     errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/');
    await page.waitForFunction(
     () => window.neuchatel?.layers.distant && document.querySelector('#status').textContent.includes('At rest'),
     null,
     {timeout: 90000}
    );
    // A cancelled architecture worker can leave Chromium's networkidle
    // pending. Count actual origin activity, including late photo requests.
    for (let i = 0; i < 180; i++) {
     const count = requests;
     await delayMs(500);
     if (!streams.size && count === requests) break;
    }
    assert.equal(streams.size, 0);
    const visible = await page.evaluate(() => Math.round(performance.getEntriesByName('city-visible')[0].startTime));
    assert.deepEqual(errors, []);
    console.log(profile, visit, {visible, requests, bytes});
    if (visit === 'cold') {
     assert.ok([...archives].some(path => path.includes('/buildings.bin-')));
    } else {
     assert.deepEqual([...archives], [], 'Unchanged archives should not reach the origin twice');
    }
    await page.close();
   }
  } finally {
   await context.close();
   rmSync(dir, {recursive: true, force: true});
  }
 }
} finally {
 clearInterval(tick);
 server.close();
}
