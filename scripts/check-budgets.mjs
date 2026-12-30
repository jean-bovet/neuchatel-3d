import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {gzip as compress} from './gzip.mjs';
import {gunzipSync} from 'node:zlib';
import {budgets, gate, gateLandmarks, landmarkTriangles, fail, report, stable, update} from './budgets.mjs';
import {phoneSkies, phoneDetail, detailScript} from './budgets.mjs';

// Sizes of the built site. No browser: this also runs in the Pages workflow.
function dimensions(name, data) {
 if (name.endsWith('.png')) return [data.readUInt32BE(16), data.readUInt32BE(20)];
 if (/\.jpe?g$/.test(name)) {
  for (let i = 2; i < data.length; ) {
   const marker = data[i + 1];
   if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
    return [data.readUInt16BE(i + 7), data.readUInt16BE(i + 5)];
   i += 2 + data.readUInt16BE(i + 2);
  }
 }
 if (name.endsWith('.webp')) {
  const kind = data.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)];
  if (kind === 'VP8 ') return [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') {
   const bits = data.readUInt32LE(21);
   return [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)];
  }
 }
 if (name.endsWith('.hdr')) {
  const size = data.toString('latin1', 0, 4096).match(/-Y (\d+) \+X (\d+)/);
  if (size) return [+size[2], +size[1]];
 }
 throw Error('Cannot read the dimensions of ' + name);
}

const placePages = '(place pages)';
const bytes = {},
 gzip = {},
 pixels = {};
for (const entry of readdirSync('dist', {recursive: true}).sort()) {
 const path = entry.replaceAll('\\', '/');
 if (!lstatSync('dist/' + path).isFile()) continue;
 const name = stable(path),
  data = readFileSync('dist/' + path);
 // The place pages come from one template, so they share one limit.
 // tests/unit/place-pages.test.mjs limits each page.
 if (/^(en|fr|de|it)\/.*\.html$/.test(name)) {
  bytes[placePages] = (bytes[placePages] ?? 0) + data.length;
  gzip[placePages] = (gzip[placePages] ?? 0) + compress(data).length;
  continue;
 }
 if (name in bytes) fail('Two built files share the name ' + name);
 bytes[name] = data.length;
 // Static hosts compress text responses. Data packs are measured as stored.
 if (/\.(js|css|html)$/.test(name)) gzip[name] = compress(data).length;
 if (/\.(png|jpe?g|webp|hdr)$/.test(name)) {
  const [w, h] = dimensions(name, data);
  pixels[name] = w * h;
 }
}
bytes['(total)'] = Object.values(bytes).reduce((a, b) => a + b, 0);
const build = (budgets.build ??= {});
if (phoneDetail) {
 if (!(detailScript in bytes)) fail('Missing phone worker: ' + detailScript);
 build.bytes[detailScript] = budgets.phoneDetail.bytes;
 build.gzip[detailScript] = budgets.phoneDetail.gzip;
}
if (phoneSkies) {
 for (const [name, limit] of Object.entries(budgets.phoneSkies.bytes)) {
  if (!(name in bytes)) fail('Missing phone sky: ' + name);
  build.bytes[name] = limit;
  build.pixels[name] = 2048 * 1024;
 }
}
build.bytes = gate('Built file bytes', bytes, 0.02, build.bytes);
build.gzip = gate('Compressed script bytes', gzip, 0.02, build.gzip);
build.pixels = gate('Image pixels', pixels, 0, build.pixels);
// The prepared shapes know what each landmark draws at every distance. The
// miniature sites of the budget tests have no pack.
const pack = readdirSync('dist/assets').find(name => stable('assets/' + name) === 'assets/architecture.pack');
if (pack) {
 const triangles = landmarkTriangles(gunzipSync(readFileSync('dist/assets/' + pack)));
 const heaviest = Object.entries(triangles).sort((a, b) => b[1][0] - a[1][0]);
 build.landmarks = gateLandmarks(triangles, build.landmarks);
 if (process.argv.includes('--landmarks')) {
  console.log('Landmark triangles · always drawn · near-only');
  for (const [id, counts] of heaviest) console.log(id, '·', counts.join(' · '));
 } else if (!update)
  console.log(
   'Landmarks always drawn',
   heaviest.reduce((sum, [, [always]]) => sum + always, 0),
   'triangles · heaviest',
   heaviest[0][0],
   heaviest[0][1][0]
  );
}
if (!update)
 console.log(
  'Site',
  (bytes['(total)'] / 1e6).toFixed(1),
  'MB · main script',
  (gzip['assets/index.js'] / 1e3).toFixed(0),
  'KB compressed'
 );
report('check-budgets');
