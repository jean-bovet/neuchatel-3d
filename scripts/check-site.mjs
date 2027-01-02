// The built site carries its licences and its map source. No browser needed.
import assert from 'node:assert/strict';
import {existsSync, lstatSync, readFileSync, readdirSync} from 'node:fs';

const read = name => readFileSync('dist/' + name, 'utf8');
for (const entry of readdirSync('dist', {recursive: true})) {
 const name = entry.replaceAll('\\', '/'),
  file = lstatSync('dist/' + name);
 assert.ok(!name.startsWith('.') && !name.includes('/.'), 'Hidden file in the site: ' + name);
 assert.ok(file.isDirectory() || file.isFile(), 'Not a plain file: ' + name);
}
assert.ok(read('index.html').length);
assert.ok(read('credits.html').includes('github.com/chchaoo/chicago-cityscape'), 'Inspiration credit is missing');
const notices = read('NOTICES.txt');
for (const path of [
 'LICENSE',
 'node_modules/three/LICENSE',
 'node_modules/suncalc/LICENSE',
 'public/data/REGIONAL_CREDITS.txt'
])
 assert.ok(notices.includes(readFileSync(path, 'utf8').trim()), 'NOTICES.txt lacks ' + path);
const {files, attribution, notices: bundled} = JSON.parse(read('map-source.json'));
assert.ok(files['public/data/geography.json'].roads.length);
assert.equal(bundled, notices);
for (const text of [notices, attribution]) {
 assert.match(text, /traffic-network\.json.*ODbL/i);
 assert.ok(text.includes('Bus timetable processed by Neuchâtel 3D · https://opentransportdata.swiss'));
 assert.ok(text.includes('https://opentransportdata.swiss/de/terms-of-use/'));
}
for (const name of ['traffic-network', 'transn']) {
 const path = 'data/' + name + '.json';
 assert.deepEqual(files['public/' + path], JSON.parse(read(path)), 'Source differs from ' + path);
 assert.ok(files['scripts/' + name + '.py']);
}
assert.ok(files['src/moving/network/index.ts']);
assert.ok(files['src/moving/transn/timetable.ts']);
assert.ok(files['scripts/transn-routes.mjs']);
assert.ok(files['scripts/transn-platforms.mjs']);
assert.deepEqual(files['public/data/transn-routes.json'], JSON.parse(read('data/transn-routes.json')));
console.log('Licences, credits and map source are in the site');

// What a search engine needs: where to crawl, which pages exist, an icon.
const exists = name => existsSync('dist/' + name) && lstatSync('dist/' + name).isFile();
for (const name of ['robots.txt', 'sitemap.xml', '404.html', 'icon.svg', 'apple-touch-icon.png', 'favicon.ico'])
 assert.ok(exists(name), 'The site lacks ' + name);
const site = 'https://neuchatel-3d.ch/';
assert.ok(read('robots.txt').includes('Sitemap: ' + site + 'sitemap.xml'), 'robots.txt does not name the sitemap');
assert.match(read('404.html'), /<meta name="robots" content="noindex">/, '404.html may be indexed');
const addresses = [...read('sitemap.xml').matchAll(/(?:<loc>|\shref=")([^<"]*)/g)].map(found =>
 found[1].replaceAll('&amp;', '&')
);
for (const address of addresses) {
 assert.ok(address.startsWith(site), 'Sitemap address outside the site: ' + address);
 const path = decodeURIComponent(new URL(address).pathname.slice(1));
 assert.ok(
  exists(path.endsWith('/') || !path ? path + 'index.html' : path),
  'Sitemap address without a file: ' + address
 );
}
for (const name of ['', 'credits.html', 'sources.html', 'whats-new.html'])
 assert.ok(addresses.includes(site + name), 'The sitemap lacks ' + site + name);
assert.ok(!addresses.includes(site + '404.html'), 'The sitemap lists 404.html');
const data = JSON.parse(read('index.html').match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(
 data['@graph'].map(item => item['@type']),
 ['WebSite', 'WebApplication'],
 'The home page does not describe the site'
);
console.log('Crawl files, sitemap of', new Set(addresses).size, 'addresses and icons are in the site');
