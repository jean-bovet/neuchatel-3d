import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import sharp from 'sharp';
import {gunzipSync} from 'node:zlib';
import {gzip} from './gzip.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {encodeGrid, encodeBuildings, encodePlants} from './map-encoding.mjs';
import {stable} from './budgets.mjs';

// Static preview hosts do not have to set Content-Encoding. The viewer
// streams the compressed payload and retains the original files as fallback.
const server = await createServer({
 configFile: false,
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {grids, unpackGrid, unpackBuildings, unpackPlants} = await server.ssrLoadModule('/src/data/transport.ts');
await server.close();
const prepare = process.argv.includes('--prepare');
const root = prepare ? 'public' : 'dist';
const manifest = JSON.parse(readFileSync(root + '/data/buildings-manifest.json'));
const names = JSON.parse(readFileSync('src/data/packed.json', 'utf8'));
if (prepare) mkdirSync('.generated/maps', {recursive: true});
const dir = prepare ? '.generated/maps' : 'dist/assets';
const files = readdirSync(dir);
if (prepare)
 for (const file of files)
  assert.ok(
   names.some(n => n + '.pack' === file),
   'Unexpected map input ' + file
  );
let total = 0,
 transferred = 0;
for (const name of names) {
 const source = readFileSync(root + '/data/' + name);
 if (prepare) {
  const data =
   name === 'vegetation.json'
    ? encodePlants(source)
    : grids.includes(name)
      ? encodeGrid(source)
      : name === 'buildings.bin'
        ? encodeBuildings(source, manifest)
        : source;
  writeFileSync(dir + '/' + name + '.pack', gzip(data));
 }
 const file = prepare ? name + '.pack' : files.find(f => stable('assets/' + f) === 'assets/' + name + '.pack');
 assert.ok(file, name);
 const packed = readFileSync(dir + '/' + file),
  decoded = gunzipSync(packed);
 if (grids.includes(name)) assert.deepEqual(unpackGrid(name, decoded), JSON.parse(source), name);
 else if (name === 'vegetation.json') assert.deepEqual(unpackPlants(decoded), JSON.parse(source), name);
 else if (name === 'buildings.bin') assert.ok(Buffer.from(unpackBuildings(decoded)).equals(source), name);
 else assert.ok(decoded.equals(source), name);
 total += source.length;
 transferred += packed.length;
}
console.log('Lossless city data', total, '→', transferred, 'bytes');
if (prepare) process.exit(0);

// Keep all four translations in the source. Official names often have
// identical spellings, so the built page can share the English field.
const news = JSON.parse(readFileSync('public/whats-new.json', 'utf8'));
if (process.argv.includes('--verify')) {
 const built = JSON.parse(readFileSync('dist/whats-new.json', 'utf8'));
 for (const item of built) for (const lang of ['fr', 'de', 'it']) item[lang] ??= item.en;
 assert.deepEqual(built, news, 'Every news title must survive packing in every language');
 process.exit(0);
}
for (const item of news) for (const lang of ['fr', 'de', 'it']) if (item[lang] === item.en) delete item[lang];
writeFileSync('dist/whats-new.json', JSON.stringify(news));

// Match cityPhoto's maximum phone texture size. Keep all original URLs intact.
const aerials = readdirSync('dist/data').filter(name => /\.(jpg|webp)$/.test(name));
for (const path of [...aerials.map(name => 'data/' + name), 'assets/hochberg-gabd.jpg']) {
 mkdirSync('dist/phone/' + path.split('/')[0], {recursive: true});
 const {width, height} = await sharp('dist/' + path)
  .autoOrient()
  .resize(1024, 1024, {fit: 'inside', withoutEnlargement: true})
  .webp({quality: 92})
  .toFile('dist/phone/' + path.replace(/\.jpg$/, '.webp'));
 assert.ok(Math.max(width, height) <= 1024, path);
}

// Phone experiment only. Store twelve stops in an opaque WebP, retaining
// the panorama resolution and radiance above white for reflections and bloom.
if (process.env.VITE_PHONE_SKIES === '1') {
 const {HDRLoader} = await import('three/addons/loaders/HDRLoader.js');
 const {FloatType} = await import('three');
 const loader = new HDRLoader().setDataType(FloatType);
 for (const name of readdirSync('dist/assets').filter(n => n.endsWith('_puresky_2k.hdr'))) {
  const {data, width, height} = loader.parse(readFileSync('dist/assets/' + name).buffer);
  const rgb = Buffer.alloc(width * height * 3);
  for (let i = 0, j = 0; i < data.length; i++) {
   if (i % 4 === 3) continue;
   const value = Math.round((Math.log2(1 + 8 * data[i]) * 255) / 12);
   if (!(value >= 0 && value <= 255)) throw Error('Sky radiance outside encoding range: ' + name);
   rgb[j++] = value;
  }
  await sharp(rgb, {raw: {width, height, channels: 3}})
   .webp({quality: 100, smartSubsample: true})
   .toFile('dist/phone/assets/' + name.replace(/\.hdr$/, '.webp'));
 }
}
