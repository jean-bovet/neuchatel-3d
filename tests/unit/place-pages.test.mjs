import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import test from 'node:test';
import {
 address,
 languages,
 largePicture,
 largeSize,
 nameOf,
 pages,
 pictureSize,
 places,
 position,
 site,
 targets,
 ui,
 wgs84
} from '../../scripts/place-pages.mjs';

const written = pages();
const html = (lang, place) => written.get(address(lang, place).slice(1) + 'index.html');
const attribute = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1]);
const words = text => text.split(/\s+/).filter(word => /\p{L}|\d/u.test(word)).length;

test('the pages are the fourteen pictures of Places, each in four languages', () => {
 const source = readFileSync('src/app/destinations.ts', 'utf8');
 const landmarks = [...source.match(/const landmarks = \[([^]*?)\n\];/)[1].matchAll(/\['(\w+)'/g)].map(m => m[1]);
 assert.equal(landmarks.length, 14);
 assert.deepEqual(
  places.map(place => place.id),
  landmarks
 );
 assert.equal(written.size, 4 * 15);
 for (const lang of languages) {
  assert.ok(html(lang), lang + ' has no list page');
  for (const place of places) assert.ok(html(lang, place), `${lang} ${place.id} has no page`);
 }
});

test('the Guide link of the viewer knows the address of every page', () => {
 const source = readFileSync('src/app/guide.ts', 'utf8');
 const known = [...source.match(/const slugs[^{]*\{([^]*?)\n\};/)[1].matchAll(/(\w+): '([^']+)'/g)].map(m => [
  m[1],
  m[2]
 ]);
 assert.deepEqual(
  known,
  places.map(place => [place.id, place.slug])
 );
});

test('slugs are unique, lower-case ASCII with hyphens', () => {
 const slugs = places.map(place => place.slug);
 assert.equal(new Set(slugs).size, slugs.length);
 for (const slug of slugs) assert.match(slug, /^[a-z]+(-[a-z]+)*$/);
 // A slug may not hide a list page or a file of the site.
 for (const slug of slugs) assert.ok(!languages.includes(slug) && !existsSync('public/' + slug));
});

test('every view exists, with its picture', () => {
 const views = targets();
 const named = new Set(JSON.parse(readFileSync('src/stages.json', 'utf8')).map(row => row.id));
 // Five of the fourteen are built into the viewer (src/app/views.ts), not rows of stages.json.
 const builtIn = places.filter(place => !named.has(place.id)).map(place => place.id);
 assert.deepEqual(builtIn, ['lake', 'roofs', 'chateau', 'collegiale', 'port']);
 for (const place of places) {
  assert.equal(views.get(place.id)?.length, 3, place.id + ' has no target');
  // The small picture of Places and the list, and the one twice its size of the place's own page.
  for (const [path, size] of [
   [`/places/${place.id}.webp`, pictureSize(place.id)],
   [largePicture(place.id), largeSize(place.id)]
  ]) {
   const data = readFileSync('public' + path);
   // Lossy WebP. A small one has its size in the first frame header. A large one, written by the
   // browser, starts with a header that carries the size and is followed by a colour profile.
   const kind = data.toString('latin1', 12, 16);
   assert.equal(kind, path.includes('/large/') ? 'VP8X' : 'VP8 ', path);
   assert.deepEqual(
    kind === 'VP8X'
     ? [1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)]
     : [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff],
    size,
    path
   );
   // No transparency and no animation: flags 0x10 and 0x02 of the extended header.
   if (kind === 'VP8X') assert.equal(data[20] & 0x12, 0, path);
  }
 }
});

test('LV95 becomes WGS84 as in the swisstopo examples', () => {
 // The origin of LV95 in Bern, and the worked example of the swisstopo formulas (46°02′38.87″ N, 8°43′49.79″ E).
 const near = (found, expected) =>
  found.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 2e-5, value + ' is not ' + expected[i]));
 near(wgs84(2600000, 1200000), [46.951081, 7.438637]);
 near(wgs84(2700000, 1100000), [46.044131, 8.730497]);
 // Every place is in or just above Neuchâtel.
 for (const place of places) {
  const [latitude, longitude] = position(place.id);
  assert.ok(latitude > 46.98 && latitude < 47.04 && longitude > 6.9 && longitude < 6.98, place.id);
  assert.equal(latitude, +latitude.toFixed(5));
 }
});

test('each text is 60 to 120 words, complete, and Swiss in German', () => {
 for (const place of places) {
  assert.deepEqual(place.near.length, new Set(place.near).size);
  assert.ok(place.near.length >= 2 && place.near.length <= 3 && !place.near.includes(place.id), place.id);
  for (const id of place.near)
   assert.ok(
    places.some(other => other.id === id),
    id
   );
  for (const lang of languages) {
   const where = `${place.id} ${lang}`;
   const count = words(place.text[lang]);
   assert.ok(count >= 60 && count <= 120, `${where}: ${count} words`);
   assert.ok(nameOf(place, lang).length > 3, where);
   // A search result shows about 155 characters of the description.
   assert.ok(
    place.lead[lang].length >= 70 && place.lead[lang].length <= 155,
    `${where}: lead ${place.lead[lang].length}`
   );
   assert.ok(place.alt[lang].length >= 40 && place.alt[lang].length <= 140, `${where}: alt ${place.alt[lang].length}`);
   for (const text of [place.text[lang], place.lead[lang], place.alt[lang], nameOf(place, lang)]) {
    assert.equal(text, text.trim());
    assert.ok(!/['"]|\.\.\.|…| {2}|<|>/.test(text), `${where}: use typographic apostrophes and no ellipsis: ${text}`);
   }
   assert.match(place.text[lang], /\.$/);
   assert.match(place.lead[lang], /\.$/);
   assert.ok(!/\.$/.test(place.alt[lang]), where);
  }
 }
 assert.ok(!JSON.stringify([places.map(place => [place.text.de, place.lead.de, place.alt.de]), ui.de]).includes('ß'));
 for (const lang of languages)
  assert.ok(ui[lang].listLead.length <= 155 && !/['"]|…/.test(Object.values(ui[lang]).join('')), lang);
});

test('each page names its language, its own address and the same page in the other languages', () => {
 for (const lang of languages)
  for (const place of [undefined, ...places]) {
   const page = html(lang, place),
    url = site + address(lang, place);
   assert.match(page, new RegExp(`^<!doctype html>\\n<html lang="${lang}">`));
   assert.deepEqual(attribute(page, /<link rel="canonical" href="([^"]+)">/g), [url]);
   assert.deepEqual(attribute(page, /<meta property="og:url" content="([^"]+)">/g), [url]);
   const alternates = Object.fromEntries(
    [...page.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(match => [match[1], match[2]])
   );
   assert.deepEqual(Object.keys(alternates), [...languages, 'x-default']);
   assert.equal(alternates['x-default'], alternates.en);
   // Reciprocal: each alternate is a page that is written, and that names the same set.
   for (const code of languages) {
    assert.equal(alternates[code], site + address(code, place));
    const other = html(code, place);
    assert.ok(other.includes(`<link rel="alternate" hreflang="${lang}" href="${url}">`));
   }
   assert.equal(attribute(page, /<title>([^<]+)<\/title>/g).length, 1);
   assert.equal(attribute(page, /<meta name="description" content="([^"]+)">/g).length, 1);
   assert.equal(attribute(page, /<h1>([^<]+)<\/h1>/g).length, 1);
   assert.match(attribute(page, /<meta property="og:image" content="([^"]+)">/g)[0], /^https:\/\/neuchatel-3d\.ch\//);
   // Readable without a script, with no request to another site.
   assert.ok(!/<script(?! type="application\/ld\+json")|<link rel="stylesheet"|@import|url\(|<iframe/.test(page));
   assert.deepEqual(
    attribute(page, /(?:src|href)="(https?:[^"]+)"/g).filter(link => !link.startsWith(site + '/')),
    ['https://www.openstreetmap.org/copyright']
   );
   assert.ok(page.includes('© swisstopo') && page.includes('href="/credits.html"'), 'credits');
   assert.ok(Buffer.byteLength(page) < 6000, `${lang} ${place?.id ?? 'list'}: ${Buffer.byteLength(page)} bytes`);
  }
});

test('a place page has its picture, one button to the view and structured data', () => {
 const views = targets();
 const landmark = 'LandmarksOrHistoricalBuildings';
 const types = {
  chateau: landmark,
  collegiale: landmark,
  ville: landmark,
  dupeyrou: landmark,
  mah: 'Museum',
  gare: 'TrainStation',
  stade: 'StadiumOrArena',
  tourchaumont: 'TouristAttraction'
 };
 for (const lang of languages)
  for (const place of places) {
   const page = html(lang, place),
    name = nameOf(place, lang),
    [width, height] = largeSize(place.id),
    large = largePicture(place.id);
   assert.ok(page.includes(`<title>${name} ${ui[lang].in3d} · Neuchâtel 3D</title>`));
   assert.ok(page.includes(`<h1>${name}</h1>`));
   assert.ok(page.includes(`<img src="${large}" width="${width}" height="${height}" alt="${place.alt[lang]}">`));
   // The link preview is the same picture, with its size.
   assert.ok(
    page.includes(
     `<meta property="og:image" content="${site + large}"><meta property="og:image:width" content="${width}"><meta property="og:image:height" content="${height}">`
    )
   );
   assert.deepEqual(attribute(page, /<a class="b" href="([^"]+)">/g), ['/#' + place.id]);
   assert.ok(page.includes(`>${ui[lang].open}</a>`));
   assert.ok(views.has(place.id));
   const blocks = attribute(page, /<script type="application\/ld\+json">([^]*?)<\/script>/g);
   assert.equal(blocks.length, 1);
   const [attraction, crumbs] = JSON.parse(blocks[0])['@graph'];
   // A plain Place, unless the entry names a closer type: a station or a bus square is no tourist attraction.
   assert.equal(attraction['@type'], types[place.id] ?? 'Place');
   assert.ok(page.includes(`<h2>${ui[lang].others}</h2>`));
   assert.equal(attraction.name, name);
   assert.equal(attraction.description, place.lead[lang]);
   assert.equal(attraction.url, site + address(lang, place));
   assert.equal(attraction.image, site + large);
   // The waterfront has no single map point: its view looks at the castle hill.
   if (place.id === 'lake') assert.equal(attraction.geo, undefined);
   else assert.deepEqual([attraction.geo.latitude, attraction.geo.longitude], position(place.id));
   assert.equal(crumbs['@type'], 'BreadcrumbList');
   assert.deepEqual(
    crumbs.itemListElement.map(entry => [entry.position, entry.item]),
    [
     [1, site + '/'],
     [2, site + address(lang)],
     [3, site + address(lang, place)]
    ]
   );
  }
});

test('every internal link leads to a page that is written or a file of the site', () => {
 for (const [path, page] of written) {
  const links = attribute(page, /(?:href|src)="(\/[^"]*)"/g);
  assert.ok(links.length > 5, path);
  for (const link of links) {
   const [file] = link.split('#');
   const found =
    file === '/'
     ? existsSync('index.html')
     : file.endsWith('/')
       ? written.has(file.slice(1) + 'index.html')
       : existsSync('public' + file);
   assert.ok(found, `${path} links to ${link}`);
  }
  // The list reaches every place, and a place reaches the list, the other languages and its neighbours.
  const [lang, slug] = path.split('/');
  const expected = places.filter(place =>
   slug === 'index.html' ? true : places.find(p => p.slug === slug).near.includes(place.id)
  );
  for (const place of expected) assert.ok(links.includes(address(lang, place)), `${path} misses ${place.id}`);
  if (slug !== 'index.html') assert.ok(links.includes(address(lang)), path);
  for (const code of languages)
   if (code !== lang)
    assert.ok(links.includes('/' + path.replace(lang, code).replace('index.html', '')), `${path} misses ${code}`);
 }
});

test('two runs write the same bytes', () => {
 assert.deepEqual([...pages()], [...written]);
});
