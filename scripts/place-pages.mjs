import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

// One static page per place and language, and one list page per language, written into dist/
// after the build: /<lang>/ and /<lang>/<slug>/. The texts and slugs are in place-pages.json,
// their sources in docs/sources.md. Nothing here depends on the date or the machine.
const read = path => JSON.parse(readFileSync(path, 'utf8'));
export const site = 'https://neuchatel-3d.ch';
export const languages = ['en', 'fr', 'de', 'it'];
export const {ui, places} = read('scripts/place-pages.json');
// The pictures of Places: 480 by 360 pixels, and the first two twice as wide.
const wide = ['lake', 'roofs'];
export const pictureSize = id => [wide.includes(id) ? 960 : 480, 360];
// A place page and its link preview show the same view at twice the size, from public/places/large.
// The list page and the viewer keep the small ones.
export const largeSize = id => pictureSize(id).map(side => side * 2);
export const largePicture = id => `/places/large/${id}.webp`;

/** LV95 to WGS84 with swisstopo's published approximate formulas (about 1 m): [latitude, longitude]. */
export function wgs84(east, north) {
 const y = (east - 2600000) / 1e6,
  x = (north - 1200000) / 1e6;
 const longitude = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3,
  latitude = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.014 * x ** 3;
 return [(latitude * 100) / 36, (longitude * 100) / 36];
}
/** What each view looks at, in scene metres: the named views, then the ones built into the viewer. */
export function targets() {
 const found = new Map();
 const builtIn = /(\w+):\s*\{\s*position:\s*\[[^\]]*\],\s*target:\s*\[([^\]]*)\]/g;
 for (const [, id, target] of readFileSync('src/app/views.ts', 'utf8').matchAll(builtIn))
  found.set(id, target.split(',').map(Number));
 for (const {id, target} of read('src/stages.json')) found.set(id, target);
 return found;
}
/** Scene x is east of E 2,561,200 and z is south of N 1,204,500. */
export function position(id, views = targets()) {
 const [x, , z] = views.get(id);
 return wgs84(2561200 + x, 1204500 - z).map(value => +value.toFixed(5));
}

const safe = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const nameOf = (place, lang) => (typeof place.name === 'string' ? place.name : place.name[lang]);
export const address = (lang, place) => `/${lang}/${place ? place.slug + '/' : ''}`;

const style =
 ':root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#203432;background:#f5f3ec;line-height:1.6}' +
 'body{max-width:800px;margin:32px auto;padding:0 24px 40px}' +
 'h1{font:clamp(30px,9vw,42px)/1.15 Georgia,serif;margin:24px 0}' +
 'h2{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#5b6f69;margin:36px 0 12px}' +
 'a{color:#35645b;text-underline-offset:3px}p{margin:0 0 20px}' +
 'img{display:block;width:100%;height:auto;border-radius:10px}' +
 'nav,ul{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 20px;margin:0;padding:0;list-style:none}' +
 'nav span{display:flex;gap:14px}ul{flex-direction:column}' +
 '.b{display:inline-block;padding:11px 24px;border-radius:99px;background:#35645b;color:#fff;font-weight:600;text-decoration:none}' +
 '.p,.g{display:grid;gap:24px}.g{grid-template-columns:repeat(auto-fill,minmax(200px,1fr));margin-top:32px}' +
 '.g a{color:inherit;font-weight:500;text-decoration:none}.g img{aspect-ratio:4/3;object-fit:cover;margin-bottom:8px}' +
 'footer{margin-top:40px;padding-top:16px;border-top:1px solid #84958d66;font-size:13px}' +
 '@media(min-width:720px){.s{grid-template-columns:3fr 2fr}ul{flex-direction:row;justify-content:start}}' +
 '@media(prefers-color-scheme:dark){:root{color:#e6ebe3;background:#14272a}a{color:#d1c398}h2{color:#a9b8b0}.b{background:#d1c398;color:#14272a}}';

function head(lang, place, title, description, image, [width, height]) {
 const url = site + address(lang, place);
 return (
  `<!doctype html>\n<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">` +
  `<title>${safe(title)}</title>\n<meta name="description" content="${safe(description)}">\n<link rel="canonical" href="${url}">\n` +
  [...languages, 'x-default']
   .map(
    code =>
     `<link rel="alternate" hreflang="${code}" href="${site + address(languages.includes(code) ? code : 'en', place)}">\n`
   )
   .join('') +
  `<meta property="og:type" content="website"><meta property="og:site_name" content="Neuchâtel 3D"><meta property="og:title" content="${safe(title)}"><meta property="og:description" content="${safe(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site + image}"><meta property="og:image:width" content="${width}"><meta property="og:image:height" content="${height}">\n` +
  `<style>${style}</style>`
 );
}
const top = (lang, place, back, label) =>
 `<nav><a href="${back}">← ${label}</a><span>` +
 languages
  .map(code =>
   code === lang
    ? `<b>${code.toUpperCase()}</b>`
    : `<a href="${address(code, place)}" hreflang="${code}" lang="${code}" aria-label="${ui[code].language}">${code.toUpperCase()}</a>`
  )
  .join('') +
 '</span></nav>';
const footer = lang =>
 `<footer>© swisstopo · FOEN/BAFU · <a href="https://www.openstreetmap.org/copyright">${ui[lang].osm}</a> · ${ui[lang].sky}<br><a href="/credits.html">${ui[lang].credits}</a></footer>\n</body></html>\n`;
// A card of the list names its place beside the picture, so its picture needs no words of its own.
const picture = (place, alt, eager, large) => {
 const [width, height] = (large ? largeSize : pictureSize)(place.id);
 return `<img src="${large ? largePicture(place.id) : `/places/${place.id}.webp`}" width="${width}" height="${height}" alt="${safe(alt)}"${eager ? '' : ' loading="lazy"'}>`;
};

export function placePage(place, lang, views = targets()) {
 const copy = ui[lang],
  name = nameOf(place, lang),
  url = site + address(lang, place),
  image = largePicture(place.id);
 const item = (position, name, item) => ({'@type': 'ListItem', position, name, item});
 // A place is a plain Place unless its entry names a closer type. One with "geo": false has no
 // single map point (the waterfront, whose view looks at the castle hill), so none is written.
 const [latitude, longitude] = place.geo === false ? [] : position(place.id, views);
 const data = {
  '@context': 'https://schema.org',
  '@graph': [
   {
    '@type': place.type ?? 'Place',
    name,
    description: place.lead[lang],
    url,
    image: site + image,
    ...(latitude && {geo: {'@type': 'GeoCoordinates', latitude, longitude}})
   },
   {
    '@type': 'BreadcrumbList',
    itemListElement: [
     item(1, 'Neuchâtel 3D', site + '/'),
     item(2, copy.places, site + address(lang)),
     item(3, name, url)
    ]
   }
  ]
 };
 return (
  head(lang, place, `${name} ${copy.in3d} · Neuchâtel 3D`, place.lead[lang], image, largeSize(place.id)) +
  `\n<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script></head>\n<body>\n` +
  top(lang, place, address(lang), copy.all) +
  `\n<h1>${safe(name)}</h1>\n<main class="p${wide.includes(place.id) ? '' : ' s'}">${picture(place, place.alt[lang], true, true)}\n` +
  `<div><p>${safe(place.text[lang])}</p>\n<a class="b" href="/#${place.id}">${copy.open}</a></div></main>\n` +
  `<h2>${copy.others}</h2>\n<ul>` +
  place.near
   .map(id => places.find(other => other.id === id))
   .map(other => `<li><a href="${address(lang, other)}">${safe(nameOf(other, lang))}</a>`)
   .join('') +
  '</ul>\n' +
  footer(lang)
 );
}
export function listPage(lang) {
 const copy = ui[lang];
 return (
  head(lang, undefined, `${copy.listTitle} · Neuchâtel 3D`, copy.listLead, '/share.jpg', [1200, 630]) +
  '</head>\n<body>\n' +
  top(lang, undefined, '/', 'Neuchâtel 3D') +
  `\n<h1>${copy.listHeading}</h1>\n<p>${safe(copy.listIntro)}</p>\n<a class="b" href="/">${copy.openCity}</a>\n<main class="g">` +
  places
   .map(
    (place, index) =>
     `<a href="${address(lang, place)}">${picture(place, '', index < 2)}${safe(nameOf(place, lang))}</a>\n`
   )
   .join('') +
  '</main>\n' +
  footer(lang)
 );
}
/** Every page, by its path inside dist/. */
export function pages() {
 const views = targets(),
  written = new Map();
 for (const lang of languages) {
  written.set(`${lang}/index.html`, listPage(lang));
  for (const place of places) written.set(`${lang}/${place.slug}/index.html`, placePage(place, lang, views));
 }
 return written;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
 const written = pages();
 let largest = 0;
 for (const [path, html] of written) {
  mkdirSync(dirname('dist/' + path), {recursive: true});
  writeFileSync('dist/' + path, html);
  largest = Math.max(largest, Buffer.byteLength(html));
 }
 console.log('Place pages', written.size, '· largest', largest, 'bytes');
}
