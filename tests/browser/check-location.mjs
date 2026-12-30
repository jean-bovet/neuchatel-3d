// "Go to my location" in a built preview. Every position is mocked: Playwright's
// emulated fix or a stub, never the machine's real location.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const server = await preview({preview: {host: '127.0.0.1', port: 0}});
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
// OpenStreetMap way 31430244 (Collégiale) centroid: local x -175.07, z -175.02.
const inside = {latitude: 46.9919855, longitude: 6.9262566},
 bern = {latitude: 46.948, longitude: 7.4474};
const phone = {viewport: {width: 320, height: 690}, hasTouch: true, isMobile: true},
 desktop = {viewport: {width: 1280, height: 800}};
const raised = {
 en: 'No street view here. Choose a place to look around.',
 fr: 'Pas de vue au sol ici. Choisissez un lieu à explorer.',
 de: 'Hier gibt es keine Strassenansicht. Wählen Sie einen Ort zum Umsehen.',
 it: 'Vista stradale non disponibile qui. Scegli un luogo da esplorare.'
};
const texts = {
 en: [
  'Go to my location',
  'Finding your location',
  'Centred on your location',
  'Location access refused. Allow it in your browser, then try again.',
  'Location unavailable. Try again later.',
  'Finding your location took too long. Try again.',
  'Location is not available in this browser.',
  'Your location is outside the model. Choose a place to look around.'
 ],
 fr: [
  'Aller à ma position',
  'Recherche de votre position',
  'Vue centrée sur votre position',
  'Accès à la position refusé. Autorisez-le dans le navigateur, puis réessayez.',
  'Position indisponible. Réessayez plus tard.',
  'La recherche de votre position a pris trop de temps. Réessayez.',
  'La position n’est pas disponible dans ce navigateur.',
  'Vous êtes hors de la maquette. Choisissez un lieu à explorer.'
 ],
 de: [
  'Zu meinem Standort',
  'Standort wird gesucht',
  'Ansicht auf Ihren Standort zentriert',
  'Standortzugriff verweigert. Im Browser erlauben und erneut versuchen.',
  'Standort nicht verfügbar. Später erneut versuchen.',
  'Die Standortsuche hat zu lange gedauert. Erneut versuchen.',
  'Der Standort ist in diesem Browser nicht verfügbar.',
  'Sie sind ausserhalb des Modells. Wählen Sie einen Ort zum Umsehen.'
 ],
 it: [
  'Vai alla mia posizione',
  'Ricerca della posizione',
  'Vista centrata sulla tua posizione',
  'Accesso alla posizione negato. Consentilo nel browser e riprova.',
  'Posizione non disponibile. Riprova più tardi.',
  'La ricerca della posizione ha richiesto troppo tempo. Riprova.',
  'La posizione non è disponibile in questo browser.',
  'Sei fuori dal modello. Scegli un luogo da esplorare.'
 ]
};
const leaks = [];
async function open(lang, device, {stub, geolocation, permissions = []} = {}) {
 const context = await browser.newContext({...device, locale: lang + '-CH', geolocation, permissions});
 const page = await context.newPage();
 page.on('pageerror', e => leaks.push(e.message));
 // Startup prints library notices; none may carry a position.
 page.on('console', m => {
  if (/46\.9|6\.92|47\.0|175\.0|locat|position/i.test(m.text())) leaks.push('console: ' + m.text());
 });
 page.on('request', r => {
  if (/46\.9|6\.92|175\.0|geoloc/i.test(r.url() + (r.postData() ?? ''))) leaks.push(r.url());
 });
 await page.addInitScript(stub => {
  window.asked = 0;
  Object.defineProperty(navigator, 'clipboard', {value: {writeText: async url => (window.copied = url)}});
  if (stub === 'none') Object.defineProperty(navigator, 'geolocation', {value: undefined});
  else if (stub)
   Object.defineProperty(navigator, 'geolocation', {
    value: {
     getCurrentPosition(found, failed) {
      window.asked++;
      window.answer = (kind, coords) =>
       kind === 'fix' ? found({coords}) : failed({code: {denied: 1, unavailable: 2, timeout: 3}[kind]});
     },
     watchPosition() {
      window.watched = true;
     }
    }
   });
 }, stub);
 await page.goto(origin);
 await page.waitForSelector('#startup', {state: 'detached'});
 return page;
}
// To a micrometre: the orbit solver may change the last bits of a pose at rest.
const pose = page =>
 page.evaluate(() => {
  const round = v => v.toArray().map(n => +n.toFixed(6));
  return JSON.stringify([round(neuchatel.camera.position), round(neuchatel.controls.target), location.href]);
 });
const status = page => page.locator('#location-status');
const stored = page => page.evaluate(() => JSON.stringify([{...localStorage}, {...sessionStorage}, document.cookie]));
// The message fits the screen, above the buttons, in one piece.
async function fits(page, text) {
 await status(page).getByText(text, {exact: true}).waitFor();
 const box = await status(page).boundingBox(),
  bar = await page.locator('#locate').boundingBox(),
  {width} = page.viewportSize();
 assert.ok(
  box.x >= 0 && box.x + box.width <= width && box.y + box.height <= bar.y,
  text + ' is clipped or overlaps the buttons'
 );
 assert.ok(await status(page).evaluate(n => n.scrollWidth <= n.clientWidth && n.scrollHeight <= n.clientHeight), text);
}
async function arrive(page, x, z) {
 await page.waitForFunction(
  ([x, z]) => Math.hypot(neuchatel.controls.target.x - x, neuchatel.controls.target.z - z) < 1.5,
  [x, z]
 );
}
async function choices(page, lang) {
 const buttons = status(page).getByRole('button');
 assert.deepEqual(await buttons.allTextContents(), [
  'Place Pury',
  {en: 'Port', fr: 'Port', de: 'Hafen', it: 'Porto'}[lang],
  'Château'
 ]);
 for (const button of await buttons.all()) {
  const box = await button.boundingBox();
  assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= page.viewportSize().width);
  assert.ok(await button.evaluate(n => n.scrollWidth <= n.clientWidth && n.scrollHeight <= n.clientHeight));
 }
}
async function visit(page, index, motion = false) {
 const count = await page.evaluate(() => asked),
  storage = await stored(page);
 await status(page).getByRole('button').nth(index).click();
 if (motion) await page.evaluate(() => point(20, 90));
 const look = page.locator('#locate');
 await page.waitForSelector('#locate[aria-pressed=true]');
 const [x, z, bearing] = [
  [47, 56],
  [364.42, -72.39, 123],
  [-205.21, -144.77, 63]
 ][index];
 await page.waitForFunction(
  ([x, z, bearing]) => {
   const {camera, ground, controls} = neuchatel,
    eye = camera.position;
   const heading = (Math.atan2(controls.target.x - eye.x, eye.z - controls.target.z) * 180) / Math.PI;
   return (
    camera.near === 0.1 &&
    Math.hypot(eye.x - x, eye.z - z) < (bearing ? 0.1 : 10) &&
    Math.abs(eye.y - ground.height(eye.x, eye.z) - 1.6) < 0.001 &&
    ground.roofs.floor(eye.x, eye.z) === -Infinity &&
    (!bearing || Math.abs(heading - bearing) < 0.1)
   );
  },
  [x, z, bearing]
 );
 assert.equal(await page.evaluate(() => asked), count);
 assert.equal(await stored(page), storage);
 assert.equal(await page.evaluate(() => location.hash), '');
 if (motion) {
  await page.evaluate(() => point(50, 90));
  await page.waitForFunction(bearing => {
   const {camera, controls} = neuchatel;
   const dir = controls.target.clone().sub(camera.position);
   return Math.abs((Math.atan2(dir.x, -dir.z) * 180) / Math.PI - bearing - 30) < 0.3;
  }, bearing);
 }
 await look.click();
}
try {
 for (const lang of Object.keys(texts))
  for (const device of [phone, desktop]) {
   const [go, locating, , denied, unavailable, timeout, unsupported, outside] = texts[lang];
   const page = await open(lang, device, {stub: true});
   const button = page.locator('#locate');
   assert.equal(await button.getAttribute('aria-label'), go);
   assert.equal(await button.getAttribute('title'), go);
   const box = await button.boundingBox(),
    {width, height} = page.viewportSize();
   assert.ok(
    box.width >= 44 && box.height >= 44 && box.x >= 0 && box.x + box.width <= width,
    'button too small or off screen'
   );
   if (device === phone) assert.ok(box.y > height * 0.6, 'button is out of thumb reach');
   assert.ok(await status(page).isHidden());
   assert.ok(await page.locator('.hint').isHidden(), 'the control bar gained a line');
   // Nothing is asked before the click.
   assert.equal(await page.evaluate(() => asked), 0);
   const start = await pose(page),
    storage = await stored(page);
   for (const [kind, coords, text] of [
    ['denied', , denied],
    ['unavailable', , unavailable],
    ['timeout', , timeout],
    ['fix', bern, outside],
    ['fix', {latitude: 47.0117, longitude: 6.9727}, outside]
   ]) {
    await button.click();
    await fits(page, locating);
    assert.equal(await button.getAttribute('aria-busy'), 'true');
    for (const colorScheme of ['light', 'dark']) {
     await page.emulateMedia({colorScheme});
     await fits(page, locating);
    }
    await page.evaluate(([kind, coords]) => answer(kind, coords), [kind, coords]);
    await fits(page, text);
    if (text === outside) await choices(page, lang);
    assert.equal(await button.getAttribute('aria-busy'), 'false');
    await page.waitForTimeout(300);
    assert.equal(await pose(page), start, text + ' moved the view');
   }
   // A late answer after another choice, or after a drag, changes nothing.
   await button.click();
   await page.evaluate(() => neuchatel.goTo('port'));
   assert.ok(await status(page).isHidden());
   await page.evaluate(coords => answer('fix', coords), inside);
   await page.waitForTimeout(2600);
   const port = await pose(page);
   assert.notEqual(port, start);
   await page.waitForTimeout(300);
   assert.equal(await pose(page), port);
   await button.click();
   await page.mouse.move(width / 2, height * 0.3);
   await page.mouse.down();
   await page.mouse.up();
   assert.ok(await status(page).isHidden());
   await page.evaluate(coords => answer('fix', coords), inside);
   await page.waitForTimeout(300);
   assert.equal(await pose(page), port);
   // Inside: a neighbourhood view centred on the position, above the ground.
   await button.click();
   await page.evaluate(coords => answer('fix', coords), inside);
   await fits(page, raised[lang]);
   await arrive(page, -175.07, -175.02);
   await page.waitForTimeout(400);
   const view = await page.evaluate(() => ({
    eye: neuchatel.camera.position.toArray(),
    target: neuchatel.controls.target.toArray(),
    href: location.href
   }));
   const distance = Math.hypot(...view.eye.map((v, i) => v - view.target[i]));
   assert.ok(distance > 300 && distance < 600, 'not a neighbourhood view: ' + distance);
   assert.ok(
    view.target[1] > 30 && view.target[1] < 80 && view.eye[1] > view.target[1] + 200,
    'the view ignores the terrain'
   );
   assert.equal(view.href, origin + '/', 'the position reached the address bar');
   assert.equal(await page.evaluate(() => asked), 8);
   assert.equal(await page.evaluate(() => window.watched), undefined);
   assert.equal(await stored(page), storage);
   await choices(page, lang);
   await page.mouse.click(150, 300);
   await status(page).waitFor({state: 'hidden'});
   // Sharing stays the visitor's choice, and still works.
   await page.click('#more');
   await page.click('#copy-link');
   const link = await page.evaluate(() => copied);
   assert.match(link, /#v1\//);
   assert.equal(await page.evaluate(() => location.hash), '');
   if (device === phone) {
    await page.keyboard.press('Escape');
    // A public point on Place des Halles. No location or sensor data from the host.
    const square = {latitude: 46.99043, longitude: 6.92834, accuracy: 15};
    const ios = lang === 'fr' || lang === 'it';
    await page.evaluate(ios => {
     if (ios)
      DeviceOrientationEvent.requestPermission = async () => {
       window.prompted = navigator.userActivation.isActive;
       return 'granted';
      };
     else DeviceOrientationEvent.requestPermission = undefined;
     window.point = (heading, beta) => {
      const event = new Event(ios ? 'deviceorientation' : 'deviceorientationabsolute');
      window.dispatchEvent(
       Object.assign(event, {
        beta,
        gamma: 0,
        absolute: !ios,
        alpha: 360 - heading,
        webkitCompassHeading: ios ? heading : undefined
       })
      );
     };
    }, ios);
    await button.click();
    if (ios) assert.equal(await page.evaluate(() => prompted), true);
    await page.evaluate(coords => {
     answer('fix', coords);
     point(0, 90);
    }, square);
    await page.waitForFunction(() => {
     const {camera, ground} = neuchatel,
      {x, y, z} = camera.position;
     return camera.near === 0.1 && Math.abs(y - ground.height(x, z) - 1.6) < 0.001;
    });
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    for (const colorScheme of ['light', 'dark']) {
     await page.emulateMedia({colorScheme});
     await fits(page, await status(page).textContent());
    }
    await page.evaluate(() => point(90, 120));
    await page.waitForFunction(() => {
     const {camera, controls} = neuchatel;
     const aim = controls.target.clone().sub(camera.position).normalize();
     return Math.abs(aim.y - 0.5) < 0.01 && aim.x > 0.85;
    });
    assert.equal(await stored(page), storage);
    assert.equal(await page.evaluate(() => location.hash), '');
    await page.touchscreen.tap(150, 300);
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => neuchatel.camera.near), 1);
    assert.equal(await page.evaluate(() => asked), 9);
    if (lang === 'en') {
     // Accurate fixes work immediately, even before a sensor reading.
     await button.click();
     await page.evaluate(coords => answer('fix', coords), square);
     assert.equal(await button.getAttribute('aria-pressed'), 'true');
     await page.evaluate(() => point(90, 90));
     await button.click();
     await button.click();
     await page.evaluate(coords => {
      point(0, 90);
      answer('fix', {...coords, accuracy: 80});
     }, square);
     await fits(page, raised.en);
     await visit(page, 1, true);
     await button.click();
     await page.evaluate(coords => {
      point(0, 90);
      answer('fix', coords);
      neuchatel.goTo('port');
      point(90, 120);
     }, square);
     assert.equal(await button.getAttribute('aria-pressed'), 'false');
     assert.equal(await page.evaluate(() => neuchatel.camera.near), 1);
    }
    await page.evaluate(() => {
     DeviceOrientationEvent.requestPermission = async () => 'denied';
    });
    await button.click();
    await page.evaluate(coords => answer('fix', coords), square);
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => neuchatel.camera.near), 0.1);
    await button.click();
    if (lang === 'en') {
     await button.click();
     await page.evaluate(coords => answer('fix', coords), bern);
     await visit(page, 2);
    }
   } else if (lang === 'en') {
    await page.keyboard.press('Escape');
    for (const index of [0, 1, 2]) {
     await button.click();
     await page.evaluate(coords => answer('fix', coords), bern);
     await visit(page, index);
    }
   }
   await page.context().close();
   const bare = await open(lang, device, {stub: 'none'});
   const before = await pose(bare);
   await bare.click('#locate');
   await fits(bare, unsupported);
   assert.equal(await pose(bare), before);
   await bare.context().close();
  }
 // The browser's own API with Playwright's emulated position and permission.
 let page = await open('fr', phone, {geolocation: inside, permissions: ['geolocation']});
 await page.click('#locate');
 await arrive(page, -175.07, -175.02);
 await page.context().close();
 page = await open('fr', phone, {geolocation: bern, permissions: ['geolocation']});
 let before = await pose(page);
 await page.click('#locate');
 await fits(page, texts.fr[7]);
 assert.equal(await pose(page), before);
 await page.context().close();
 page = await open('fr', phone, {geolocation: inside});
 before = await pose(page);
 await page.click('#locate');
 await fits(page, texts.fr[3]);
 assert.equal(await pose(page), before);
 await page.context().close();
 assert.deepEqual(leaks, []);
 console.log('PASS: location control, four languages, phone and desktop, every outcome, no leak');
} finally {
 await browser.close();
 await new Promise(resolve => server.httpServer.close(resolve));
}
