import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {serve} from './server.mjs';

const server = await serve();
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
mkdirSync('test-results/languages', {recursive: true});
try {
 for (const [lang, title, places, search, source, settings] of [
  ['de', 'Die Stadt im Browser erkunden', 'Orte', 'Westportal', 'Quellcode', 'Einstellungen'],
  ['fr', 'Explorez la ville dans votre navigateur', 'Lieux', 'Portail ouest', 'Code source', 'Réglages'],
  ['it', 'Esplora la città nel browser', 'Luoghi', 'Portale ovest', 'Codice sorgente', 'Impostazioni'],
  ['en', 'Explore the city in your browser', 'Places', 'West portal', 'Source code', 'Settings']
 ]) {
  const page = await browser.newPage({
   viewport: {width: 320, height: 690},
   hasTouch: true,
   locale: lang === 'en' ? 'es-MX' : lang + '-CH'
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
   if (r.status() >= 400) errors.push(r.url());
  });
  await page.addInitScript(
   languages => Object.defineProperty(navigator, 'languages', {value: languages}),
   lang === 'en' ? ['es-MX', 'pt-BR'] : ['es-MX', lang + '-CH', 'en-GB']
  );
  const shot = async name => page.screenshot({path: 'test-results/languages/' + lang + '-' + name + '.png'});
  const settle = async () =>
   page.evaluate(
    () =>
     new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
     )
   );
  await page.goto(origin, {waitUntil: 'domcontentloaded'});
  assert.equal(await page.title(), 'Neuchâtel 3D · ' + title);
  assert.equal(await page.getAttribute('html', 'lang'), lang);
  await page.waitForSelector('#startup', {state: 'detached'});
  assert.equal(await page.locator('#settings').textContent(), settings);
  assert.equal(await page.innerText('#sun-label'), {fr: 'Soleil', de: 'Sonne', it: 'Sole', en: 'Sun'}[lang]);
  assert.equal(await page.locator('#landmark option[value=chateau]').textContent(), 'Château');
  assert.equal(await page.getAttribute('#browse-places', 'aria-label'), places);
  const links = page.locator('.project-links');
  const timetable = page.locator('.bus-credit');
  const processor = {
   en: 'Bus timetable processed by Neuchâtel 3D',
   fr: 'Horaires de bus traités par Neuchâtel 3D',
   de: 'Busfahrplan bearbeitet von Neuchâtel 3D',
   it: 'Orari dei bus elaborati da Neuchâtel 3D'
  }[lang];
  assert.equal(await timetable.innerText(), processor + ' opentransportdata.swiss');
  assert.equal(await timetable.locator('a').getAttribute('href'), 'https://opentransportdata.swiss');
  assert.equal(await links.locator('a').last().innerText(), source);
  // The Guide link leads to the list of places, and to the page of a place once it is shown.
  const guide = links.locator('a').first();
  assert.equal(await guide.innerText(), {fr: 'Guide', de: 'Stadtführer', it: 'Guida', en: 'Guide'}[lang]);
  assert.equal(await guide.getAttribute('href'), `/${lang}/`);
  await page.evaluate(() => {
   location.hash = '#chateau';
  });
  await page.waitForFunction(() => document.querySelector('#landmark').value === 'chateau');
  await guide.focus();
  assert.equal(await guide.getAttribute('href'), `/${lang}/chateau/`);
  await guide.blur();
  assert.ok(await links.evaluate(row => row.getBoundingClientRect().height < 30), lang + ' links wrap');
  for (const colorScheme of ['light', 'dark']) {
   await page.emulateMedia({colorScheme});
   await page.setViewportSize({width: colorScheme === 'light' ? 320 : 375, height: 690});
   await settle();
   const controls = await page.locator('.controls').boundingBox(),
    credits = await page.locator('.credits').boundingBox();
   assert.ok(controls.y + controls.height <= credits.y, lang + ' controls overlap credits');
   assert.ok(await page.locator('.credits').evaluate(c => c.scrollWidth <= c.clientWidth), lang + ' credits clipped');
   await shot(colorScheme + '-map');
   await page.click('#more');
   // Each row of the menu keeps its icon and its words on one line.
   assert.ok(
    await page
     .locator('#more-menu button')
     .evaluateAll(rows => rows.every(b => b.scrollWidth <= b.clientWidth && b.clientHeight <= 44)),
    lang + ' menu row is clipped or wrapped'
   );
   await shot(colorScheme + '-more');
   await page.click('#settings');
   assert.ok(await page.locator('#settings-panel').evaluate(p => p.scrollWidth <= p.clientWidth));
   const panel = await page.locator('#settings-panel').boundingBox();
   assert.ok(panel.y + panel.height <= credits.y, lang + ' settings overlap credits');
   await shot(colorScheme + '-settings');
   // Each tab label stays on one line, whichever tab is selected.
   const tabsFit = async () =>
    assert.ok(
     await page.locator('#settings-panel [role=tab]').evaluateAll(tabs =>
      tabs.every(tab => {
       const range = document.createRange();
       range.selectNodeContents(tab);
       return range.getClientRects().length === 1 && tab.scrollWidth <= tab.clientWidth;
      })
     ),
     lang + ' tab label is clipped or wrapped'
    );
   await tabsFit();
   await page.click('#tab-graphics');
   await tabsFit();
   assert.ok(await page.locator('#pane-graphics').evaluate(p => p.scrollWidth <= p.clientWidth));
   await shot(colorScheme + '-graphics');
   await page.click('#tab-performance');
   await tabsFit();
   assert.ok(await page.locator('#performance').evaluate(p => p.scrollWidth <= p.clientWidth));
   assert.ok(
    await page.locator('#performance :is(.tiles span,.actions button)').evaluateAll(labels =>
     labels.every(label => {
      const range = document.createRange();
      range.selectNodeContents(label);
      return range.getClientRects().length === 1 && label.scrollWidth <= label.clientWidth;
     })
    ),
    lang + ' performance label is clipped or wrapped'
   );
   await page.locator('#performance details').evaluateAll(groups =>
    groups.forEach(group => {
     group.open = true;
    })
   );
   await shot(colorScheme + '-performance');
   await page.locator('#performance details').evaluateAll(groups =>
    groups.forEach(group => {
     group.open = false;
    })
   );
   await shot(colorScheme + '-performance-folded');
   // The movement test takes over the screen until it ends or is stopped.
   await page.click('#movement-test');
   const pill = page.locator('#test-pill');
   await pill.locator('span').filter({hasText: '1 / 3'}).waitFor();
   assert.ok(await page.locator('#settings-panel').isHidden(), lang + ' settings cover the movement test');
   assert.ok(await page.locator('#app').evaluate(app => app.inert));
   const box = await pill.boundingBox(),
    text = pill.locator('span');
   assert.ok(box.x >= 0 && box.x + box.width <= page.viewportSize().width, lang + ' test pill is clipped');
   assert.ok(await text.evaluate(span => span.scrollWidth <= span.clientWidth), lang + ' test progress is clipped');
   await shot(colorScheme + '-movement-test');
   await page.keyboard.press('Escape');
   await pill.waitFor({state: 'detached'});
   assert.ok(await page.locator('#app').evaluate(app => !app.inert));
   assert.ok(await page.locator('#performance [role=status]').innerText());
   await page.click('#tab-scene');
   await page.click('#more');
   await page.click('#browse-places');
   await page.locator('#options img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
   await shot(colorScheme + '-places');
   await page.fill('#destinations input', search);
   assert.ok(await page.locator('[data-place="portal"]').isVisible());
   await page.fill('#destinations input', '');
   await page.click('#places-close');
   await links.locator('a[href="/credits.html"]').click();
   const frame = page.frameLocator('#credits-dialog iframe');
   await frame.locator('#regional').filter({hasText: 'TINITALY'}).waitFor();
   assert.equal(await frame.locator('html').getAttribute('lang'), lang);
   assert.equal(await frame.locator('.creator a').last().innerText(), source);
   assert.equal(await frame.locator('[data-copy="bus"]').innerText(), processor);
   assert.equal(
    await frame.locator('[data-copy="busTerms"]').getAttribute('href'),
    'https://opentransportdata.swiss/de/terms-of-use/'
   );
   assert.notEqual(
    await frame.locator('[data-copy="busTerms"]').innerText(),
    await frame.locator('[data-copy="terms"]').innerText()
   );
   assert.equal(await frame.locator('a[download]').getAttribute('href'), '/map-source.json');
   assert.ok(await frame.locator('body').evaluate(b => b.scrollWidth <= b.clientWidth));
   await shot(colorScheme + '-credits');
   await page.click('#credits-dialog button');
   await links.locator('a[href="/whats-new.html"]').click();
   const news = page.frameLocator('#news-dialog iframe');
   await news.locator('li').first().waitFor();
   assert.equal(
    await page.innerText('#news-title'),
    {en: 'What’s new', fr: 'Nouveautés', de: 'Neuigkeiten', it: 'Novità'}[lang]
   );
   assert.equal(await news.locator('html').getAttribute('lang'), lang);
   assert.ok(await news.locator('body').evaluate(b => b.scrollWidth <= b.clientWidth));
   // Every name stays on one line.
   assert.ok(
    await news
     .locator('li a span')
     .evaluateAll(names =>
      names.every(name => name.getClientRects().length === 1 && name.getBoundingClientRect().right <= innerWidth)
     ),
    lang + ' name is clipped or wrapped'
   );
   await shot(colorScheme + '-news');
   if (colorScheme === 'dark') {
    // A link opens its place behind the dialog and closes it.
    await news.locator('a[href="/#history-waterfront"]').click();
    await page.waitForSelector('#city-history .port1946 canvas');
    await page.click('#city-history .history-head > button');
    await links.locator('a[href="/whats-new.html"]').click();
    const first = news.locator('li a:not([href^="/#history-"],[href^="/#year/"])').first();
    await first.waitFor();
    const view = (await first.getAttribute('href')).slice(2);
    await first.click();
    await page.waitForSelector('#news-dialog', {state: 'hidden'});
    if (view !== 'pury360') assert.equal(new URL(page.url()).hash, '#' + view);
    // The flight starts. Built-in views such as Old town are not in the menu: Places
    // marks its picture instead.
    if (view === 'pury360') {
     await page.waitForSelector('#locate[aria-pressed=true]');
     await page.waitForFunction(() => neuchatel.camera.near === 0.1 && neuchatel.camera.fov === 65);
     await page.click('#locate');
    } else if (view === 'flight') {
     await page.waitForFunction(
      () =>
       document.body.classList.contains('flying') && !document.querySelector('#flight-veil').classList.contains('on')
     );
     await page.keyboard.press('Escape');
    } else if (await page.locator(`#landmark option[value="${view}"]`).count())
     await page.waitForFunction(id => document.querySelector('#landmark').value === id, view);
    else {
     await page.click('#browse-places');
     assert.equal(await page.locator('.place-tile[aria-current]').getAttribute('data-place'), view);
     await page.click('#places-close');
    }
   } else await page.click('#news-dialog button');
  }
  await page.setViewportSize({width: 1024, height: 768});
  await settle();
  await shot('desktop');
  for (const width of [960, 768, 611]) {
   await page.setViewportSize({width, height: 720});
   await settle();
   const places = await page.locator('#browse-places').boundingBox();
   const sun = await page.locator('#sun-toggle').boundingBox();
   assert.equal(places.y, sun.y, 'Keep Places and sunlight together');
   assert.ok(await page.locator('.controls').evaluate(el => el.scrollWidth <= el.clientWidth));
  }
  assert.deepEqual(errors, []);
  // Startup must still explain a failed bundle in the selected language.
  await page.route('**/assets/index-*.js', route => route.abort());
  await page.setViewportSize({width: 320, height: 690});
  await page.reload();
  await page.waitForSelector('#retry');
  assert.equal(
   await page.innerText('#retry'),
   {en: 'Try again', fr: 'Réessayer', de: 'Erneut versuchen', it: 'Riprova'}[lang]
  );
  await shot('retry');
  await page.close();
  console.log(lang, 'viewer and credits passed');
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
