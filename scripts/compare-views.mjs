// After npm run build, open every named view on the published site and in
// dist/, and list the views that look different. Needs a graphics chip.
//   npm run compare                      every view, on a desktop
//   npm run compare -- --phone           as a phone
//   npm run compare -- treilles coteau   only these views
//   npm run compare -- --with URL        compare with another site
// Each run prints a fresh external gallery path, most changed first.
// A difference is not a fault. Look at each pair and say why it changed.
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {preview} from 'vite';

const args = process.argv.slice(2);
const phone = args.includes('--phone');
const at = args.indexOf('--with');
const site = at < 0 ? 'https://neuchatel-3d.ch/' : args[at + 1];
const names = args.filter((arg, i) => !arg.startsWith('--') && (at < 0 || i !== at + 1));
const stages = JSON.parse(readFileSync('src/stages.json', 'utf8')).map(stage => stage.id);
const builtIn = ['lake', 'roofs', 'port', 'panorama', 'station', 'alps', 'chaumont'];
const known = [...builtIn, ...stages];
const unknown = names.filter(name => !known.includes(name));
if (unknown.length) {
 console.error('Unknown view: ' + unknown.join(', '));
 process.exit(1);
}
const views = names.length ? names : known;
const profile = phone ? 'phone' : 'desktop';
const folder = mkdtempSync(join(tmpdir(), 'neuchatel-' + profile + '-'));
console.log('Private gallery:', folder);

const server = await preview({logLevel: 'error', preview: {host: '127.0.0.1', port: 0}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const missing = {before: new Set(), after: new Set()};
async function capture(url, side) {
 async function work(part) {
  const page = await browser.newPage({
   locale: 'en-US',
   hasTouch: phone,
   viewport: phone ? {width: 390, height: 600} : {width: 720, height: 480}
  });
  page.setDefaultTimeout(60000);
  // A new hour may download another sky.
  let loading = 0;
  page.on('request', () => loading++);
  for (const event of ['requestfinished', 'requestfailed']) page.on(event, () => loading--);
  // Move the page's clock forward to land each flight at once.
  await page.addInitScript(() => {
   const now = performance.now.bind(performance),
    frame = window.requestAnimationFrame.bind(window);
   let ahead = 0;
   performance.now = () => now() + ahead;
   window.requestAnimationFrame = draw => frame(time => draw(time + ahead));
   window.skipAhead = () => {
    ahead += 2500;
   };
  });
  const rest = () =>
   page.waitForFunction(
    () =>
     window.neuchatel?.ready &&
     neuchatel.layers.distant &&
     neuchatel.scene.environment &&
     document.querySelector('#status').textContent.includes('At rest')
   );
  await page.goto(url);
  await rest();
  await page.addStyleTag({content: '#app,#walks{display:none!important}'});
  // The same order on both sites: tree detail depends a little on the view before.
  for (const view of views.filter((_, i) => i % 3 === part)) {
   const found = await page.evaluate(async id => {
    // The waterfront, the old town from above and the port are in no menu: their link opens them.
    if (
     !['lake', 'roofs', 'port'].includes(id) &&
     !document.querySelector('#landmark option[value="' + id + '"],[data-view="' + id + '"]')
    )
     return false;
    if (document.querySelector('[data-view="' + id + '"]')) document.querySelector('[data-view="' + id + '"]').click();
    else location.hash = id;
    await new Promise(resolve => setTimeout(resolve, 60));
    window.skipAhead();
    return true;
   }, view);
   if (!found) {
    missing[side].add(view);
    continue;
   }
   // Nearby detail and shadows arrive in the frames after the landing. A
   // phone builds the detail of a place only then.
   await page.waitForTimeout(phone ? 1200 : 450);
   if (loading > 0) {
    for (let i = 0; i < 300 && loading > 0; i++) await page.waitForTimeout(100);
    await page.waitForTimeout(450);
   }
   await rest();
   await page.screenshot({path: folder + '/' + view + '-' + side + '.png'});
  }
  await page.close();
 }
 await Promise.all([0, 1, 2].map(work));
}
try {
 await Promise.all([capture(site, 'before'), capture(server.resolvedUrls.local[0], 'after')]);
} finally {
 await browser.close();
 await server.close();
}

// Shrink first, so that a thin line drawn a little differently does not count.
const small = path => sharp(path).resize(180, 120, {fit: 'fill'}).removeAlpha().raw().toBuffer();
const changed = [];
for (const view of views) {
 if (missing.before.has(view) || missing.after.has(view)) continue;
 const [a, b] = await Promise.all(['before', 'after'].map(side => small(folder + '/' + view + '-' + side + '.png')));
 let count = 0;
 for (let i = 0; i < a.length; i += 3)
  if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) count++;
 const share = (300 * count) / a.length;
 if (share >= 0.5) changed.push([share, view]);
}
changed.sort(([a], [b]) => b - a);
const row = ([share, view]) =>
 `<h2>${view} · ${share.toFixed(1)} %</h2><p><img src="${view}-before.png" alt="Before"><img src="${view}-after.png" alt="After"></p>`;
const compared = views.filter(id => !missing.before.has(id) && !missing.after.has(id)).length;
const summary = profile + ' · ' + changed.length + ' of ' + compared + ' compared views look different';
const gaps = Object.entries(missing).map(
 ([side, ids]) => 'Missing ' + side + ': ' + ([...ids].sort().join(', ') || 'none')
);
const escapeHtml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
writeFileSync(
 folder + '/index.html',
 `<!doctype html><meta charset="utf-8"><title>Changed views</title>
<style>:root{color-scheme:light dark}body{font:16px system-ui;margin:24px;overflow-wrap:anywhere}p{display:flex;gap:8px}img{width:calc(50% - 4px);max-width:720px}</style>
<h1>${summary}</h1><p>Left: ${escapeHtml(site)} Right: this build</p>${gaps.map(line => '<p>' + escapeHtml(line) + '</p>').join('')}${changed.map(row).join('\n')}`
);
for (const [share, view] of changed) console.log(share.toFixed(1).padStart(5) + ' %  ' + view);
console.log(gaps.join('\n'));
console.log(summary + '. See ' + folder + '/index.html');
