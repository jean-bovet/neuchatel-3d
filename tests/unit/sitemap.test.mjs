import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

const script = join(import.meta.dirname, '../../scripts/sitemap.mjs');
const site = 'https://example.test';
const page = head => '<!doctype html><html><head>' + head + '</head><body></body></html>';
const canonical = path => '<link rel="canonical" href="' + site + path + '">';
const alternates = slug =>
 ['en', 'fr'].map(lang => `<link rel="alternate" hreflang="${lang}" href="${site}/${lang}/${slug}">`).join('');

function build(files) {
 const folder = mkdtempSync(join(tmpdir(), 'sitemap-test-'));
 for (const [name, text] of Object.entries(files)) {
  mkdirSync(join(folder, name, '..'), {recursive: true});
  writeFileSync(join(folder, name), text);
 }
 return folder;
}
const run = folder => execFileSync(process.execPath, [script, folder], {encoding: 'utf8', stdio: 'pipe'});

test('the sitemap lists canonical pages with their language alternates', () => {
 const folder = build({
  'index.html': page(canonical('/') + `<link rel="alternate" hreflang="x-default" href="${site}/">`),
  'credits.html': page("<link href='" + site + "/credits.html' rel='canonical'>"),
  'plain.html': page('<title>No canonical</title>'),
  '404.html': page('<meta name="robots" content="noindex">' + canonical('/404.html')),
  'quoted.html': page(
   '<!-- ' + canonical('/comment.html') + ' --><script>"' + canonical('/script.html') + '"</script>'
  ),
  'en/index.html': page(canonical('/en/') + alternates('')),
  'fr/index.html': page(canonical('/fr/') + alternates('')),
  'en/a&b/index.html': page(canonical('/en/a&amp;b/') + alternates('a&amp;b/')),
  'notes.txt': canonical('/notes.txt')
 });
 try {
  assert.match(run(folder), /Sitemap 5 pages/);
  const text = readFileSync(join(folder, 'sitemap.xml'), 'utf8');
  assert.deepEqual(
   [...text.matchAll(/<loc>(.*?)<\/loc>/g)].map(found => found[1]),
   ['/', '/credits.html', '/en/', '/en/a&amp;b/', '/fr/'].map(path => site + path)
  );
  assert.ok(text.includes(`<xhtml:link rel="alternate" hreflang="x-default" href="${site}/"/>`));
  const french = text.slice(text.indexOf('<loc>' + site + '/fr/</loc>'));
  assert.ok(french.includes(`<xhtml:link rel="alternate" hreflang="en" href="${site}/en/"/>`));
  assert.ok(french.includes(`<xhtml:link rel="alternate" hreflang="fr" href="${site}/fr/"/>`));
  assert.ok(text.includes(`hreflang="fr" href="${site}/fr/a&amp;b/"/>`));
  assert.equal(text.split('<xhtml:link').length - 1, 7);
  assert.ok(!text.includes('lastmod'));
  // The same pages give the same file, and the sitemap does not list itself.
  run(folder);
  assert.equal(readFileSync(join(folder, 'sitemap.xml'), 'utf8'), text);
 } finally {
  rmSync(folder, {recursive: true});
 }
});

test('a site without language alternates needs no xhtml namespace', () => {
 const folder = build({'index.html': page(canonical('/'))});
 try {
  run(folder);
  assert.equal(
   readFileSync(join(folder, 'sitemap.xml'), 'utf8'),
   '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    ' <url><loc>https://example.test/</loc></url>\n</urlset>\n'
  );
 } finally {
  rmSync(folder, {recursive: true});
 }
});

test('two pages cannot claim one canonical address', () => {
 const folder = build({'a.html': page(canonical('/a.html')), 'b.html': page(canonical('/a.html'))});
 try {
  assert.throws(() => run(folder), /b\.html repeats the canonical address/);
 } finally {
  rmSync(folder, {recursive: true});
 }
});
