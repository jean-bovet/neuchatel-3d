// Writes sitemap.xml for the built site: every page that names its canonical
// address and does not ask to stay out of the index. Runs after the build.
// node scripts/sitemap.mjs [folder], dist by default.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const attribute = (tag, name) => {
 const found = tag.match(new RegExp('\\s' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i'));
 return found && (found[1] ?? found[2] ?? found[3]).replaceAll('&amp;', '&');
};
const rel = (tag, word) => (attribute(tag, 'rel') ?? '').toLowerCase().split(/\s+/).includes(word);
const xml = text =>
 text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** The canonical address and the language alternates a page declares, or nothing
 * when it has no canonical link or carries noindex. */
export function listing(html) {
 // Comments and scripts can quote tags that are not part of the page.
 const page = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/gi, '');
 const metas = page.match(/<meta\b[^>]*>/gi) ?? [],
  links = page.match(/<link\b[^>]*>/gi) ?? [];
 if (
  metas.some(
   tag => /^(robots|googlebot)$/i.test(attribute(tag, 'name') ?? '') && /noindex/i.test(attribute(tag, 'content') ?? '')
  )
 )
  return;
 const address = links.filter(tag => rel(tag, 'canonical')).map(tag => attribute(tag, 'href'))[0];
 if (!address) return;
 const alternates = links
  .filter(tag => rel(tag, 'alternate') && attribute(tag, 'hreflang') && attribute(tag, 'href'))
  .map(tag => [attribute(tag, 'hreflang'), attribute(tag, 'href')]);
 return {address, alternates};
}

/** The sitemap of a built folder, the same text for the same pages. */
export function sitemap(folder) {
 const pages = new Map();
 for (const entry of readdirSync(folder, {recursive: true}).sort()) {
  if (!entry.endsWith('.html')) continue;
  const page = listing(readFileSync(folder + '/' + entry, 'utf8'));
  if (!page) continue;
  if (!/^https:\/\/[^/]+\//.test(page.address)) throw Error(entry + ' has a canonical address without https://');
  if (pages.has(page.address)) throw Error(entry + ' repeats the canonical address ' + page.address);
  pages.set(page.address, page.alternates);
 }
 const sorted = [...pages].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
 const languages = sorted.some(([, alternates]) => alternates.length);
 return (
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"' +
  (languages ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : '') +
  '>\n' +
  sorted
   .map(
    ([address, alternates]) =>
     ' <url><loc>' +
     xml(address) +
     '</loc>' +
     alternates
      .map(
       ([language, href]) =>
        '\n  <xhtml:link rel="alternate" hreflang="' + xml(language) + '" href="' + xml(href) + '"/>'
      )
      .join('') +
     (alternates.length ? '\n ' : '') +
     '</url>\n'
   )
   .join('') +
  '</urlset>\n'
 );
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
 const folder = process.argv[2] ?? 'dist',
  text = sitemap(folder);
 writeFileSync(folder + '/sitemap.xml', text);
 console.log('Sitemap', text.split('<loc>').length - 1, 'pages');
}
