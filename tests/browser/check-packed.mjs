import {chromium} from 'playwright';
import {Vector3} from 'three';
import {createServer} from 'vite';
import {serve} from './server.mjs';
import {readFileSync, readdirSync} from 'node:fs';
import {stable} from '../../scripts/budgets.mjs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

function lakeDepths() {
 const {shoreMap, depthMax} = neuchatel.layers.water.material.uniforms;
 const {data} = shoreMap.value.image;
 return [depthMax.value, data.length, data[2 * (202 * 1024 + 989) + 1], data[2 * (749 * 1024 + 197) + 1]];
}

function countConifers() {
 const trees = neuchatel.layers.vegetation;
 const crowns = trees.children.filter(o => o.name === 'Deciduous trees' || o.name === 'Conifers');
 const drawn = crowns.reduce((n, o) => n + (o.visible ? o.count : 0), 0);
 if (drawn !== trees.userData.count) throw Error('Distant and near batches must draw each tree once');
 return crowns.filter(o => o.name === 'Conifers').reduce((n, o) => n + o.count, 0);
}

// The build bakes every place of this list. Read it, so a new place needs no edit here.
const loader = await createServer({
 configFile: false,
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {preparedPlaces} = await loader.ssrLoadModule('/src/places/index.ts').finally(() => loader.close());
assert.ok(preparedPlaces.length >= 80, 'A baked place is gone. Lower this number only when that is intended');
const paths = JSON.parse(readFileSync('src/data/packed.json', 'utf8'));
const trafficData = ['traffic-network.json', 'transn.json', 'transn-routes.json'];
const assets = readdirSync('dist/assets');
const packPath = name => '/assets/' + assets.find(f => stable('assets/' + f) === 'assets/' + name + '.pack');
const server = await serve();
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 const notices = readFileSync('dist/NOTICES.txt', 'utf8');
 for (const file of ['node_modules/three/LICENSE', 'node_modules/suncalc/LICENSE', 'public/data/REGIONAL_CREDITS.txt'])
  assert.ok(notices.includes(readFileSync(file, 'utf8').trim()), file);
 const {files} = JSON.parse(readFileSync('dist/map-source.json', 'utf8'));
 assert.ok(files['public/data/geography.json'].roads.length);
 assert.equal(files['src/places/jardinData.ts'], readFileSync('src/places/jardinData.ts', 'utf8'));
 for (const [path, entry] of Object.entries(files))
  if (entry.base64) assert.deepEqual(Buffer.from(entry.base64, 'base64'), readFileSync(path));
 mkdirSync('test-results', {recursive: true});
 const cases = [];
 const meshes = [];
 for (const pack of [true, false]) {
  const colorScheme = pack ? 'light' : 'dark';
  const page = await browser.newPage({colorScheme, viewport: {width: 1000, height: 650}});
  const errors = [],
   requested = new Set();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
   if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', r => {
   if (r.status() >= 400) errors.push(r.url());
   requested.add(new URL(r.url()).pathname);
  });
  if (!pack) await page.addInitScript(() => Object.defineProperty(window, 'DecompressionStream', {value: undefined}));
  await page.goto(server.origin + '/' + (pack ? '' : '?performance=1') + '#chateau');
  await page.waitForSelector('#startup', {state: 'detached'});
  assert.equal(await page.inputValue('#quality'), 'balanced', 'desktop keeps its full default rendering');
  assert.ok(
   await page.evaluate(() => {
    const buildings = neuchatel.layers.buildings;
    return ['latin', 'halles', 'cadran', 'duerrenmatt', 'observatoire'].every(
     id => buildings.getObjectByName(id + ' solid') && !buildings.getObjectByName(id + ' distant')
    );
   }),
   'Desktop keeps the detailed landmarks at every distance'
  );
  assert.equal(await page.locator('#app').evaluate(app => app.inert), false);
  assert.equal(await page.locator('#network-warning').count(), 0, 'localhost is a secure context');
  assert.equal(await page.locator('#continuous').count(), 0);
  assert.equal(await page.isChecked('#live-activity'), false);
  assert.ok(await page.isVisible('#fly-city'));
  assert.ok(
   await page.evaluate(() => {
    let complete = true;
    neuchatel.layers.terrain.traverse(o => {
     if (o.geometry && (o.geometry.drawRange.start !== 0 || o.geometry.drawRange.count !== Infinity)) complete = false;
    });
    return complete;
   }),
   'Terrain must remain complete for picking after rendering'
  );
  assert.ok(
   await page.evaluate(() => {
    const {roads, terrain} = neuchatel.layers;
    const sheet = roads.getObjectByName('Bellevaux streets');
    const mesh = sheet?.getObjectByName('Bellevaux pavements');
    if (!mesh || !terrain.children.some(t => t.geometry === sheet.geometry)) return false;
    const g = mesh.geometry;
    if (!g.isInstancedBufferGeometry || !Number.isFinite(g.instanceCount) || g.instanceCount < 1) return false;
    const buffers = [g.index, ...Object.values(g.attributes)];
    const bytes = buffers.reduce((size, a) => size + a.count * a.itemSize * a.array.BYTES_PER_ELEMENT, 0);
    return (
     bytes < 500000 &&
     g.attributes.startPoint.count === g.instanceCount &&
     g.attributes.endPoint.count === g.instanceCount &&
     mesh.material.isMeshStandardMaterial
    );
   }),
   'Bellevaux shares the terrain and keeps the complete instanced pavement under 0.5 MB'
  );
  assert.ok(
   await page.evaluate(
    () => neuchatel.layers.buildings.getObjectByName('bcn solid')?.geometry.attributes.position.count > 0
   )
  );
  assert.ok(
   await page.evaluate(() => {
    const buildings = neuchatel.layers.buildings;
    const {position, normal, color} = buildings.getObjectByName('bcn solid').geometry.attributes;
    const walls = buildings.getObjectByName('city-walls').geometry.attributes;
    return (
     position.array instanceof Float32Array &&
     normal.array instanceof Int16Array &&
     normal.normalized &&
     color.array instanceof Uint16Array &&
     color.normalized &&
     walls.normal.array instanceof Float32Array &&
     walls.color.array instanceof Uint8Array &&
     walls.color.normalized
    );
   }),
   'Keep measured wall attributes intact and normalize compact landmark data'
  );
  assert.ok(
   await page.evaluate(() => {
    const finish = id => neuchatel.layers.buildings.getObjectByName(id + ' solid').material;
    return (
     finish('halles') === finish('latin') && finish('bcn') !== finish('latin') && finish('gare') !== finish('latin')
    );
   }),
   'Only matching landmark finishes should share a material'
  );
  assert.ok(
   await page.evaluate(() => {
    const group = neuchatel.layers.buildings;
    return (
     group.getObjectByName('Tour de Diesse · dials')?.count === 4 &&
     group.getObjectByName('Musée · lunette')?.material.map.isCanvasTexture
    );
   }),
   'Missing clock or painted detail'
  );
  const own = readdirSync('src/places')
   .filter(f => f.endsWith('-place.ts'))
   .map(f => f.slice(0, -9));
  // Four more are drawn in the viewer, not baked: the town hall, the Hôtel
  // DuPeyrou, the prison tower and the stadium. The harbour trial builds its
  // port only when the camera comes near.
  const central = [...preparedPlaces, 'ville', 'dupeyrou', 'prison', 'stade'].filter(
   id => id !== 'harbour' || process.env.VITE_PORT_PILOT !== '1'
  );
  const bare = await page.evaluate(
   ids =>
    ids.filter(
     id =>
      !neuchatel.layers.buildings.getObjectByName(id + ' solid')?.geometry.attributes.position.count &&
      !neuchatel.layers.buildings.children.some(mesh => mesh.userData.fronts?.includes(id + ' solid'))
    ),
   central
  );
  // A new place may hold only glass or paving, so count rather than name them.
  assert.ok(
   central.length - bare.length >= (process.env.VITE_PORT_PILOT === '1' ? 83 : 84),
   'A place lost its walls. Lower this number only when that is intended. Without walls: ' + bare.join(' ')
  );
  // A place in its own file may hold only glass, paving or meshes of its own.
  assert.deepEqual(
   await page.evaluate(
    ids =>
     ids.filter(id => {
      let drawn = neuchatel.layers.buildings.children.some(mesh =>
       mesh.userData.fronts?.some(name => name.startsWith(id + ' ') && mesh.geometry.index.count > 0)
      );
      for (const layer of [neuchatel.layers.buildings, neuchatel.layers.roads])
       for (const part of ['', ' fittings', ' paving'])
        layer.getObjectByName(id + part)?.traverse(o => {
         if (o.geometry?.attributes.position.count > 0) drawn = true;
        });
      return !drawn;
     }),
    own
   ),
   [],
   'Places in their own file without geometry'
  );
  assert.equal(await page.locator('a[href^="/review/"]').count(), 0);
  await page.waitForFunction(
   () =>
    window.neuchatel?.layers.distant &&
    neuchatel.layers.water.userData.shorelineReady &&
    document.querySelector('#status').textContent.includes('At rest')
  );
  assert.deepEqual(await page.evaluate(lakeDepths), [12, 2097152, 28, 203], 'Monruz and Serrières lake depths');
  // The worker has its own global scope and may support decoding independently.
  for (const name of paths.filter(s => !s.startsWith('distant-'))) {
   const path = '/data/' + name;
   if (trafficData.includes(name)) {
    assert.ok(!requested.has(path) && !requested.has(packPath(name)), 'Live off should defer ' + name);
    continue;
   }
   assert.ok(requested.has(pack ? packPath(name) : path), path);
   assert.ok(!requested.has(pack ? path : packPath(name)), path);
  }
  const result = await page.evaluate(() => {
   const n = neuchatel;
   return [
    n.layers.buildings.userData.count,
    n.layers.vegetation.userData.districtTrees,
    n.layers.distant.children.length,
    n.layers.vegetation.userData.count
   ];
  });
  assert.ok(result[3] > 57000, 'City survey should populate the full terrain');
  assert.ok((await page.evaluate(countConifers)) > 13000, 'Surveyed conifer stands should be visible');
  cases.push(result);
  // Check the complete viewer too. Some generators add extra pieces after
  // construction, outside the build-time geometry verification.
  meshes.push(
   await page.evaluate(() => {
    const counts = [];
    for (const layer of [neuchatel.layers.buildings, neuchatel.layers.roads]) {
     layer.traverse(o => {
      if (!o.geometry) return;
      counts.push([o.name, o.geometry.attributes.position.count, o.geometry.index?.count, o.count]);
     });
    }
    return counts;
   })
  );
  assert.ok(!requested.has('/map-source.json'));
  const nightSky = '/assets/qwantani_night_puresky_2k.hdr';
  assert.ok(!requested.has(nightSky), 'daytime startup downloaded the night sky');
  await page.screenshot({path: 'test-results/city-' + colorScheme + '.png'});
  const markers = await page.evaluate(() => performance.getEntriesByType('mark').map(e => e.name));
  assert.ok(markers.includes('city-first-frame') && markers.includes('city-visible'));
  if (pack) {
   await page.click('#more');
   await page.click('#settings');
   assert.ok(await page.isHidden('#hide'));
   assert.ok(await page.isHidden('#performance'));
   await page.click('#tab-graphics');
   assert.ok((await page.isVisible('#quality')) && (await page.isHidden('#landmark')));
   await page.screenshot({path: 'test-results/settings-graphics.png'});
   await page.click('#tab-performance');
  }
  assert.equal(await page.getAttribute('#settings', 'aria-expanded'), 'true');
  assert.equal(await page.locator('#tab-performance').getAttribute('aria-selected'), 'true');
  assert.ok((await page.isHidden('#pane-scene')) && (await page.isHidden('#pane-graphics')));
  assert.ok(await page.locator('#copy-report').isVisible());
  assert.ok(
   await page
    .locator('#copy-report')
    .evaluate(button => button.getBoundingClientRect().bottom <= button.closest('aside').getBoundingClientRect().bottom)
  );
  assert.match(await page.innerText('#performance .tiles'), /\d\s*(ms|s)\b/);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: undefined}));
  await page.click('#copy-report');
  const report = await page.locator('#performance textarea').inputValue();
  assert.match(report, pack ? /Prebuilt areas\s+[1-9]\d*/ : /Prebuilt areas\s+0/);
  assert.match(report, /Local details\s+\d/);
  // The first draw is split into its parts, and programs were prepared in it.
  assert.match(report, /First draw · Shaders\s+\d[\d.]* m?s · [1-9]/);
  assert.match(report, /First draw · Longest call\s+\S/);
  for (const label of [
   'First frame',
   'Resource loading',
   'JSON decoding',
   'Buildings',
   'Last active FPS',
   'Draw calls',
   'Triangles'
  ])
   assert.ok(report.includes(label), label);
  assert.doesNotMatch(report, /https?:|NaN|undefined/);
  // The temporary start-up switches are gone from the report.
  assert.doesNotMatch(report, /Use less memory|Wait for the building pack/);
  assert.match(report, /Graphics lost\s+0/);
  if (pack) assert.match(report, /Building pack\s+Used · \d/);
  await page.click('#more');
  assert.ok(await page.isHidden('#settings-panel'), 'the More button closes Settings');
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
  if (pack) {
   const capture = () =>
    page.evaluate(() => {
     const actors = [];
     neuchatel.layers.activity.traverse(o => {
      if (['Promenade walkers', 'Market walkers', 'Bicycle pedals and legs', 'Bus wheels'].includes(o.name))
       actors.push([o.name, o.matrixWorld.toArray(), o.instanceMatrix.version]);
     });
     return {actors, frame: neuchatel.renderer.info.render.frame};
    });
   const still = await capture();
   assert.deepEqual(
    still.actors.map(([name]) => name).sort(),
    ['Market walkers', 'Promenade walkers'],
    'street vehicles load only on first Live use'
   );
   await page.waitForTimeout(400);
   assert.equal((await capture()).frame, still.frame, 'idle renderer should sleep');
   await page.click('#more');
   await page.click('#settings');
   await page.click('#more');
   await page.waitForTimeout(120);
   assert.equal((await capture()).frame, still.frame, 'opening Settings woke the scene');
   const lakeTime = () => page.evaluate(() => neuchatel.layers.water.material.uniforms.time.value);
   const paused = await lakeTime();
   await page.setViewportSize({width: 1800, height: 1400});
   await page.evaluate(() => neuchatel.goTo('regate'));
   await page.waitForFunction(() => neuchatel.pipeline.renderScale < 1);
   await page.waitForFunction(frame => neuchatel.renderer.info.render.frame > frame + 10, still.frame);
   assert.equal(await lakeTime(), paused, 'navigation advanced ambient motion');
   await page.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
   assert.equal(await page.evaluate(() => neuchatel.pipeline.renderScale), 1);
   // The moving resolution follows late frames, judged on given frame times.
   const governor = await page.evaluate(() => {
    const {pipeline} = neuchatel;
    let t = performance.now() + 1e4;
    const gesture = (gaps, frames = 60) => {
     for (let i = 0; i < frames; i++) pipeline.render(true, (t += gaps[i % gaps.length]));
     const scale = pipeline.renderScale;
     pipeline.render(false);
     t += 1000;
     return scale;
    };
    const fresh = () => pipeline.resize(innerWidth, innerHeight);
    const smooth = [1000 / 60],
     result = {};
    fresh();
    result.steady = gesture(smooth);
    fresh();
    result.capped = gesture([1000 / 30]);
    result.easy = pipeline.strained;
    fresh();
    result.late = gesture([1000 / 60, 1000 / 60, 1000 / 30]);
    result.strained = pipeline.strained;
    for (let i = 0; i < 5; i++) result.held = gesture(smooth);
    for (let i = 0; i < 10; i++) result.recovered = gesture(smooth);
    fresh();
    return result;
   });
   assert.ok(governor.steady < 1, 'test window too small to lower the moving resolution');
   assert.equal(governor.capped, governor.steady, 'a 30 Hz display lowered the resolution');
   assert.ok(governor.late < governor.steady * 0.9, 'late frames kept the resolution');
   assert.deepEqual([governor.easy, governor.strained], [false, true], 'the lake hold follows late frames');
   assert.equal(governor.held, governor.late, 'resolution rose again at once');
   assert.ok(governor.recovered > governor.late, 'resolution never recovered');
   assert.ok(
    await page.evaluate(() => {
     const {
      camera,
      layers: {vegetation}
     } = neuchatel;
     const crowns = vegetation.children.filter(o => o.name === 'Deciduous trees' || o.name === 'Conifers');
     const settled = crowns.map(o => o.geometry);
     vegetation.updateCrowns(camera, false);
     return crowns.some(o => o.geometry.index.count === 24) && crowns.every((o, i) => o.geometry === settled[i]);
    }),
    'canopy detail restored by distance at rest'
   );
   const settled = await capture();
   await page.waitForTimeout(300);
   assert.equal((await capture()).frame, settled.frame, 'flight stopped rendering at full quality');
   await page.setViewportSize({width: 1000, height: 650});
   const optInFrame = await page.evaluate(() => {
    document.querySelector('#live-activity').click();
    return neuchatel.renderer.info.render.frame;
   });
   // One animation frame can contain many renderer passes and its first
   // timestamp can precede the click. Wait for simulation time as well.
   await page.waitForFunction(
    ([frame, time]) =>
     neuchatel.renderer.info.render.frame > frame + 10 && neuchatel.layers.water.material.uniforms.time.value > time,
    [optInFrame, paused]
   );
   assert.ok((await lakeTime()) > paused, 'Live activity advances the water');
   await page.waitForFunction(() => !!neuchatel.layers.activity.getObjectByName('Scheduled buses'));
   assert.ok((await capture()).actors.some(([name]) => name === 'Bicycle pedals and legs'));
   for (const name of trafficData) {
    assert.ok(requested.has(packPath(name)), 'Live should load ' + name);
    assert.ok(!requested.has('/data/' + name), 'unexpected plain fallback for ' + name);
   }
   await page.waitForFunction(() => neuchatel.layers.activity.getObjectByName('Passenger trains')?.visible);
   // A window left in view behind another one rests the moving city, and
   // carries on when it is the active window again.
   await page.evaluate(() => {
    document.hasFocus = () => false;
    window.dispatchEvent(new Event('blur'));
   });
   await page.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
   const held = await lakeTime();
   await page.waitForTimeout(300);
   assert.equal(await lakeTime(), held, 'Live activity ran in an inactive window');
   await page.evaluate(() => {
    delete document.hasFocus;
    window.dispatchEvent(new Event('focus'));
   });
   await page.waitForFunction(time => neuchatel.layers.water.material.uniforms.time.value > time, held);
   await page.evaluate(() => document.querySelector('#live-activity').click());
   await page.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
   const idle = await capture();
   await page.waitForTimeout(500);
   assert.deepEqual(await capture(), idle, 'renderer and street animation should both sleep after Live activity');
   // Snow and falling leaves follow Live activity as well. With it off they
   // hang in the air and the viewer rests, lake reflection included.
   const calendar = await page.evaluate(() =>
    ['#date', '#time', '#weather'].map(id => document.querySelector(id).value)
   );
   for (const [season, name] of [
    ['winter', 'Winter snowfall'],
    ['autumn', 'Citywide autumn falling leaves']
   ]) {
    // Settings are closed: drive the controls directly.
    await page.evaluate(season => {
     const select = document.querySelector('#season');
     select.value = season;
     select.dispatchEvent(new Event('change', {bubbles: true}));
    }, season);
    await page.waitForFunction(
     name =>
      neuchatel.scene.getObjectByName(name)?.visible &&
      document.querySelector('#status').textContent.includes('At rest'),
     name
    );
    const flakes = () =>
     page.evaluate(() => {
      const snow = neuchatel.scene.getObjectByName('Winter snowfall');
      return [neuchatel.renderer.info.render.frame, snow.geometry.attributes.position.version];
     });
    const resting = await flakes();
    await page.waitForTimeout(500);
    assert.deepEqual(await flakes(), resting, season + ' should rest with Live activity off');
    assert.equal(await page.inputValue('#season'), season);
    assert.equal(await page.inputValue('#time'), calendar[1], season + ' should keep the time of day');
   }
   // Hidden vegetation hides the leaves that fall from it.
   const leaves = () => page.evaluate(() => neuchatel.scene.getObjectByName('Citywide autumn falling leaves').visible);
   const toggleVegetation = () => page.evaluate(() => document.querySelector('[data-layer="vegetation"]').click());
   // The change is drawn on the next frame: wait for that frame, then rest.
   const redrawn = async change => {
    const frame = await page.evaluate(() => neuchatel.renderer.info.render.frame);
    await change();
    await page.waitForFunction(
     frame =>
      neuchatel.renderer.info.render.frame > frame && document.querySelector('#status').textContent.includes('At rest'),
     frame
    );
   };
   await redrawn(toggleVegetation);
   assert.equal(await leaves(), false, 'falling leaves stayed without the vegetation layer');
   await redrawn(toggleVegetation);
   assert.equal(await leaves(), true);
   await page.evaluate(values => {
    for (const [i, id] of ['#date', '#time', '#weather'].entries()) document.querySelector(id).value = values[i];
    document.querySelector('#date').dispatchEvent(new Event('change', {bubbles: true}));
   }, calendar);
   await page.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
   const stopped = await lakeTime();
   for (const view of ['nuit', 'baignade']) {
    await page.evaluate(name => {
     location.hash = name;
    }, view);
    await page.waitForFunction(
     night =>
      neuchatel.scene.children.some(o => o.visible && o.material?.uniforms?.nightB?.value === night) &&
      document.querySelector('#status').textContent.includes('At rest'),
     view === 'nuit'
    );
    assert.ok(requested.has(nightSky));
    assert.equal(await lakeTime(), stopped, 'sky change restarted ambient motion');
   }
   assert.deepEqual(
    await page.locator('.top-actions > :is(button, label):visible').evaluateAll(buttons => buttons.map(b => b.id)),
    ['season-toggle', 'live-toggle', 'more']
   );
   await page.keyboard.press('h');
   assert.ok(await page.isVisible('#restore-hint'));
   await page.mouse.move(400, 300);
   await page.mouse.down();
   await page.mouse.move(490, 300, {steps: 5});
   await page.mouse.move(400, 300, {steps: 5});
   await page.mouse.up();
   await page.mouse.wheel(0, 150);
   assert.ok(await page.isHidden('#more'), 'drag and zoom should keep controls hidden');
   await page.mouse.click(450, 300);
   assert.ok(await page.isVisible('#more'));
   assert.ok(await page.isHidden('#restore-hint'));
   await page.keyboard.press('h');
   assert.ok(await page.isHidden('#more'));
   await page.keyboard.press('h');
   assert.ok(await page.getByRole('button', {name: 'More', exact: true}).isVisible());
   assert.ok(await page.getByRole('switch', {name: 'Live activity'}).isVisible());
   assert.ok(await page.isHidden('#capture'));
   await page.click('#more');
   assert.ok(await page.getByRole('button', {name: 'Save photo'}).isVisible());
   assert.ok(await page.getByRole('button', {name: 'Send feedback'}).isVisible());
   await page.click('#settings');
   assert.ok(await page.isHidden('#more-menu'));
   assert.ok(await page.isVisible('#settings-panel'));
   // With Settings open the same button is its Close button, not the menu.
   assert.ok(await page.getByRole('button', {name: 'Close', exact: true}).isVisible());
   await page.click('#more');
   assert.ok((await page.isHidden('#settings-panel')) && (await page.isHidden('#more-menu')));
   await page.click('#more');
   assert.ok(await page.isVisible('#more-menu'));
   await page.keyboard.press('Escape');
   assert.ok(await page.isHidden('#more-menu'));
   assert.ok(await page.locator('#more').evaluate(b => document.activeElement === b));
   // Places is the one way to a place: no bar of places beside it.
   assert.equal(await page.locator('.views, [data-view]').count(), 0);
   assert.ok(await page.locator('#time').isHidden());
   await page.click('#sun-toggle');
   assert.ok(await page.locator('#time').isVisible());
   await page.keyboard.press('Escape');
   assert.ok(await page.locator('#time').isHidden());
   assert.ok(await page.locator('#sun-toggle').evaluate(b => document.activeElement === b));
   assert.ok(
    !(await page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('/places/'))))
   );
   await page.click('#browse-places');
   const places = page.locator('#options');
   // Fourteen pictures, all in sight, each one tap from its place.
   assert.equal(await places.locator('button').count(), 14);
   assert.equal(await places.locator('.place-tile img').count(), 14);
   assert.ok(await places.evaluate(list => list.scrollHeight <= list.clientHeight));
   await places.getByText('Château', {exact: true}).click();
   assert.ok(await page.isHidden('#destinations'));
   assert.equal(new URL(page.url()).hash, '#chateau');
   await page.click('#browse-places');
   assert.equal(await places.locator('[aria-current]').getAttribute('data-place'), 'chateau');
   // Search reaches every view.
   const registered = await page.evaluate(() =>
    [
     ...new Set([
      ...Array.from(document.querySelectorAll('#landmark option'), o => o.value).filter(Boolean),
      'lake',
      'roofs',
      'port'
     ])
    ].sort()
   );
   assert.ok(registered.length > 200);
   assert.deepEqual(
    await page.evaluate(
     ids =>
      ids.filter(id => {
       const search = document.querySelector('#destinations input');
       search.value = id;
       search.dispatchEvent(new Event('input'));
       return !document.querySelector('#options [data-place="' + id + '"]');
      }),
     registered
    ),
    []
   );
   await page.getByRole('searchbox').fill('Banque Cantonale');
   await page.click('[data-place="bcn"]');
   assert.equal(new URL(page.url()).hash, '#bcn');
   await page.waitForFunction(
    () =>
     document.querySelector('#status').textContent.includes('At rest') &&
     Math.abs(neuchatel.camera.position.x - 51.945) < 0.1
   );
   await page.screenshot({path: 'test-results/bank.png'});
   await page.click('#browse-places');
   await page.getByRole('searchbox').fill('Tour de Diesse');
   await page.click('[data-place="cadran"]');
   assert.equal(new URL(page.url()).hash, '#cadran');
   await page.waitForFunction(
    () =>
     document.querySelector('#status').textContent.includes('At rest') &&
     Math.abs(neuchatel.camera.position.x + 1) < 0.1
   );
   assert.ok(
    await page.evaluate(() => {
     const time = document.querySelector('#time');
     time.value = '9.5';
     time.dispatchEvent(new Event('input'));
     // The local Y axis of each hand points along its length on every face.
     const hands = neuchatel.layers.buildings.getObjectByName('Tour de Diesse · hands');
     return (
      hands.count === 8 &&
      [0, 1, 2, 3].every(i => {
       const matrices = hands.instanceMatrix.array;
       return (
        Math.abs(matrices[i * 32 + 5] + 1.85) < 0.001 &&
        Math.abs(matrices[i * 32 + 21] - 1.32 * Math.cos((9.5 * Math.PI) / 6)) < 0.001
       );
      })
     );
    }),
    'Tower hands must follow the Sun slider'
   );
   await page.click('#browse-places');
   assert.equal(await page.getByRole('searchbox').inputValue(), '', 'Places must open on its pictures');
   await page.click('.place-tile[data-place="tourchaumont"]');
   assert.equal(new URL(page.url()).hash, '#tourchaumont');
   await page.click('#browse-places');
   await page.click('.place-tile[data-place="roofs"]');
   assert.equal(new URL(page.url()).hash, '');
   await page.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
   assert.ok(await page.evaluate(() => neuchatel.camera.position.x > 300 && neuchatel.controls.target.x < 0));
  }
  await page.setViewportSize({width: pack ? 950 : 390, height: 820});
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
  assert.equal(await page.locator('.controls').getByText(/LV95/).count(), 0);
  const currentView = () =>
   page.evaluate(() => [
    performance.timeOrigin,
    location.href,
    neuchatel.camera.position.toArray(),
    neuchatel.controls.target.toArray(),
    document.querySelector('#time').value
   ]);
  const beforeCredits = await currentView();
  const credits = page.frameLocator('#credits-dialog iframe');
  const source = 'https://github.com/jean-bovet/neuchatel-3d';
  assert.equal(await page.getByRole('link', {name: 'Source code'}).getAttribute('href'), source);
  await page.getByRole('link', {name: 'Data credits'}).click();
  await credits.getByText(/Local · LV95/).waitFor();
  assert.equal(await credits.getByRole('link', {name: 'Source code'}).getAttribute('href'), source);
  await credits.locator('#regional').filter({hasText: 'TINITALY'}).waitFor();
  assert.ok(await credits.locator('body').evaluate(body => body.scrollWidth <= body.clientWidth));
  await page.screenshot({path: 'test-results/credits-frame-' + colorScheme + '.png'});
  if (pack) {
   await credits.locator('h2').first().click();
   await page.keyboard.press('Escape');
  } else await page.getByRole('button', {name: 'Close credits'}).click();
  await page.waitForSelector('#credits-dialog', {state: 'hidden'});
  const afterCredits = await currentView();
  // Orbit damping can still move the camera by a few millimetres after a gesture.
  for (const index of [2, 3]) {
   assert.ok(Math.hypot(...afterCredits[index].map((v, i) => v - beforeCredits[index][i])) < 0.01);
  }
  for (const index of [0, 1, 4]) assert.equal(afterCredits[index], beforeCredits[index]);
  // Force a low orbit on Castle Hill. Read the actual mesh vertex so a
  // change to the height survey won't make the expected elevation stale.
  const floor = await page.evaluate(() => {
   const {camera, controls, layers} = neuchatel;
   const positions = layers.terrain.getObjectByName('Hill relief').geometry.attributes.position;
   // Include a row shifted to the face of the surveyed retaining wall.
   let i = 0;
   while (i < positions.count && (positions.getX(i) !== -182 || Math.abs(positions.getZ(i) + 136.6) > 0.05)) i++;
   if (i === positions.count) throw Error('Missing Castle Hill wall sample');
   const x = positions.getX(i),
    y = positions.getY(i),
    z = positions.getZ(i);
   camera.position.set(x, y - 5, z);
   // Aim out over the lower street. A buried pivot is intentionally
   // repositioned by the desktop pan controls.
   controls.target.set(x, y + 2, z + 24);
   controls.dispatchEvent({type: 'change'});
   return {y: y + 1.8, target: controls.target.toArray()};
  });
  await page.waitForFunction(
   y => neuchatel.camera.position.y >= y - 1e-5 && document.querySelector('#status').textContent.includes('At rest'),
   floor.y
  );
  const resting = await page.evaluate(() => neuchatel.renderer.info.render.frame);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => neuchatel.renderer.info.render.frame), resting, 'contact kept rendering');
  const pivot = await page.evaluate(() => neuchatel.controls.target.toArray());
  assert.ok(new Vector3(...pivot).distanceTo(new Vector3(...floor.target)) < 1e-6, 'contact moved the orbit pivot');
  await page.evaluate(() => neuchatel.goTo('justice'));
  await page.waitForFunction(
   () =>
    document.querySelector('#status').textContent.includes('At rest') &&
    Math.abs(neuchatel.camera.position.x + 79) < 0.01
  );
  assert.ok(await page.evaluate(() => neuchatel.camera.position.y > 21.39), 'street view cleared the hill');
  const zoom = await page.evaluate(() => {
   const {camera, renderer} = neuchatel;
   const before = camera.quaternion.clone(),
    eye = camera.position.clone();
   renderer.domElement.dispatchEvent(
    new WheelEvent('wheel', {deltaY: 500, clientX: innerWidth / 2, clientY: 0, bubbles: true})
   );
   return [eye.distanceTo(camera.position), before.angleTo(camera.quaternion), camera.position.y];
  });
  assert.ok(zoom[0] > 0 && zoom[1] < 1e-6 && zoom[2] >= 2, 'wheel zoom preserves heading and surface clearance');
  // A free-flight descent must keep its heading even at the lake surface.
  const heading = await page.evaluate(() => {
   const {camera} = neuchatel,
    mode = document.querySelector('#navigation');
   mode.value = 'fly';
   mode.dispatchEvent(new Event('change'));
   camera.position.set(80, -4, 400);
   return camera.quaternion.toArray();
  });
  await page.waitForFunction(
   () => neuchatel.camera.position.y >= 2 && document.querySelector('#status').textContent.includes('At rest')
  );
  assert.deepEqual(await page.evaluate(() => neuchatel.camera.quaternion.toArray()), heading);
  await page.goto(server.origin + '/credits.html');
  await page.waitForFunction(() => document.querySelector('#regional').textContent.includes('TINITALY'));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({path: 'test-results/credits-' + colorScheme + '.png', fullPage: true});
  console.log(pack, result);
  assert.deepEqual(errors, []);
  await page.close();
 }
 assert.deepEqual(cases[0], cases[1]);
 assert.deepEqual(meshes[0], meshes[1]);
 // Exercise both fetch rejection and late stream errors in the same startup.
 const recovery = await browser.newPage({hasTouch: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2});
 const phoneAssets = [],
  phoneErrors = [];
 recovery.on('pageerror', error => phoneErrors.push(error.message));
 const retries = [];
 recovery.on('request', request => {
  const path = new URL(request.url()).pathname;
  phoneAssets.push(path);
  if (
   ['/data/geography.json', '/data/terrain-core.json', '/data/buildings.bin', '/data/vegetation.json'].includes(path)
  )
   retries.push(path);
 });
 await recovery.route('**/phone/data/centre.webp', route => route.fulfill({body: 'invalid image'}));
 await recovery.route('**/ground-*.pack', route => route.fulfill({body: 'invalid gzip'}));
 await recovery.route('**' + packPath('geography.json'), route => route.abort());
 await recovery.route('**' + packPath('shore-distance.bin'), route => route.abort());
 await recovery.route('**' + packPath('vegetation.json'), route => route.fulfill({body: gzipSync('bad')}));
 await recovery.route('**' + packPath('terrain-core.json'), route => route.fulfill({body: gzipSync('invalid grid')}));
 await recovery.route('**' + packPath('buildings.bin'), route =>
  route.fulfill({
   body: readFileSync('dist' + packPath('buildings.bin')).subarray(0, -8)
  })
 );
 await recovery.goto(server.origin + '/');
 await recovery.waitForSelector('#startup', {state: 'detached'});
 assert.equal(await recovery.inputValue('#quality'), 'balanced');
 assert.ok(phoneAssets.some(path => /\/ground-.*\.pack$/.test(path)));
 assert.ok(phoneAssets.some(path => /\/ground-.*\.bin$/.test(path)));
 await recovery.waitForLoadState('networkidle');
 assert.ok(phoneAssets.includes('/phone/data/centre.webp') && phoneAssets.includes('/data/centre.jpg'));
 assert.ok(!phoneAssets.some(path => path.includes('/architecture-')));
 assert.equal(await recovery.evaluate(() => !!neuchatel.layers.buildings.getObjectByName('caves solid')), false);
 assert.deepEqual(retries.sort(), [
  '/data/buildings.bin',
  '/data/geography.json',
  '/data/terrain-core.json',
  '/data/vegetation.json'
 ]);
 assert.equal(await recovery.evaluate(() => neuchatel.layers.vegetation.userData.count), cases[0][3]);
 assert.ok((await recovery.evaluate(countConifers)) > 13000, 'Fallback retains inferred conifer crowns');
 assert.ok(phoneAssets.includes('/data/shore-distance.bin'));
 await recovery.waitForFunction(() => neuchatel.layers.water.userData.shorelineReady);
 assert.deepEqual(await recovery.evaluate(lakeDepths), [12, 2097152, 28, 203], 'Fallback retains surveyed depths');
 assert.equal(await recovery.evaluate(() => neuchatel.layers.buildings.userData.count), cases[0][0]);
 await recovery.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
 for (const colorScheme of ['light', 'dark']) {
  await recovery.emulateMedia({colorScheme});
  await recovery.screenshot({path: `test-results/phone-${colorScheme}.png`});
  assert.ok(await recovery.locator('#time').isHidden());
  await recovery.tap('#sun-toggle');
  await recovery.locator('#time').press('ArrowRight');
  assert.equal(await recovery.textContent('#sun-toggle'), await recovery.textContent('#clock'));
  await recovery.screenshot({path: `test-results/phone-sun-${colorScheme}.png`});
  await recovery.tap('#browse-places');
  assert.ok(await recovery.locator('#time').isHidden());
  await recovery.screenshot({path: `test-results/phone-places-${colorScheme}.png`});
  await recovery.tap('[aria-label="Close places"]');
  await recovery.tap('#more');
  await recovery.screenshot({path: `test-results/phone-more-${colorScheme}.png`});
  await recovery.tap('#settings');
  await recovery.selectOption('#navigation', 'fly');
  await recovery.screenshot({path: `test-results/phone-settings-${colorScheme}.png`});
  await recovery.tap('#more');
 }
 const session = await recovery.context().newCDPSession(recovery);
 const gesture = (type, ...points) =>
  session.send('Input.dispatchTouchEvent', {
   type,
   touchPoints: points.map(([x, y], id) => ({x, y, id}))
  });
 const pose = () =>
  recovery.evaluate(() => [neuchatel.camera.position.toArray(), neuchatel.camera.quaternion.toArray()]);
 const before = await pose();
 await gesture('touchStart', [150, 300]);
 await gesture('touchMove', [200, 300]);
 await recovery.waitForSelector('#sun-toggle', {state: 'hidden'});
 await gesture('touchEnd');
 await recovery.waitForSelector('#sun-toggle', {state: 'visible'});
 assert.notDeepEqual((await pose())[1], before[1]);
 await gesture('touchStart', [130, 300], [230, 300]);
 await gesture('touchMove', [90, 300], [270, 300]);
 const spread = await pose();
 assert.ok(Math.abs(new Vector3(...spread[0]).distanceTo(new Vector3(...before[0])) - 80) < 1);
 await gesture('touchMove', [90, 240], [270, 240]);
 await gesture('touchEnd');
 assert.ok(Math.abs((await pose())[0][1] - spread[0][1] - 30) < 1);
 await recovery.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
 const dimensions = () =>
  recovery.evaluate(() => [neuchatel.renderer.domElement.width, neuchatel.renderer.domElement.height]);
 const original = await dimensions();
 const download = recovery.waitForEvent('download');
 await recovery.tap('#more');
 await recovery.tap('#capture');
 assert.ok(await recovery.isHidden('#more-menu'));
 await (await download).saveAs('test-results/portrait.png');
 const png = readFileSync('test-results/portrait.png');
 assert.equal(png.readUInt32BE(16), Math.floor((375 * 2560) / 812));
 assert.equal(png.readUInt32BE(20), 2560);
 assert.deepEqual(await dimensions(), original);
 await recovery.tap('#more');
 await recovery.tap('#settings');
 await recovery.selectOption('#navigation', 'orbit');
 await recovery.tap('#more');
 // Choosing a place moves the camera, so do it after the fixed-distance flight checks.
 await recovery.tap('#browse-places');
 await recovery.locator('.place-tile').getByText('Château').tap();
 assert.ok(await recovery.locator('#destinations').isHidden());
 assert.equal(new URL(recovery.url()).hash, '#chateau');
 await recovery.tap('#browse-places');
 await recovery.getByRole('searchbox').fill('collegiale');
 assert.ok(await recovery.isVisible('.place-row[data-place="collegiale"]'));
 await recovery.getByRole('searchbox').fill('');
 assert.equal(await recovery.locator('.place-tile').count(), 14);
 await recovery.getByRole('searchbox').fill('roofs');
 await recovery.tap('[data-place="roofs"]');
 assert.ok(await recovery.locator('#destinations').isHidden());
 await recovery.tap('#browse-places');
 assert.equal(await recovery.locator('.place-tile[aria-current]').getAttribute('data-place'), 'roofs');
 await recovery.tap('#places-close');
 let stone;
 for (const id of ['caves', 'gare', 'caves']) {
  await recovery.evaluate(id => neuchatel.goTo(id), id);
  await recovery.waitForFunction(id => {
   const group = neuchatel.layers.buildings;
   return (
    group.getObjectByName(id + ' solid') !== undefined &&
    !group.getObjectByName((id === 'gare' ? 'caves' : 'gare') + ' solid') &&
    document.querySelector('#status').textContent.includes('At rest')
   );
  }, id);
  if (id === 'caves') {
   if (!stone)
    stone = await recovery.evaluateHandle(() => {
     const material = neuchatel.layers.buildings.getObjectByName('caves solid').material;
     const state = {material, disposed: false};
     material.addEventListener('dispose', () => {
      state.disposed = true;
     });
     return state;
    });
   else
    assert.ok(
     await stone.evaluate(
      ({material, disposed}) =>
       !disposed && neuchatel.layers.buildings.getObjectByName('caves solid').material === material
     ),
     'Returning to a landmark should reuse the live shared material'
    );
  }
 }
 for (const view of ['latin', 'halles', 'cadran', 'duerrenmatt', 'observatoire', 'panorama']) {
  await recovery.evaluate(id => neuchatel.goTo(id), view);
  await recovery.waitForFunction(id => {
   const buildings = neuchatel.layers.buildings;
   return (
    (id === 'panorama'
     ? !buildings.getObjectByName('observatoire solid')
     : !!buildings.getObjectByName(id + ' solid')) && document.querySelector('#status').textContent.includes('At rest')
   );
  }, view);
  assert.ok(
   await recovery.evaluate(() =>
    ['latin', 'halles', 'cadran', 'duerrenmatt', 'observatoire'].every(id => {
     const buildings = neuchatel.layers.buildings,
      far = buildings.getObjectByName(id + ' distant');
     return (
      far?.children.length === 1 &&
      far.children[0].geometry.index.count > 0 &&
      far.visible === !buildings.getObjectByName(id + ' solid')
     );
    })
   ),
   view + ' should show exactly one façade per landmark'
  );
 }
 assert.deepEqual(phoneErrors, []);
 await recovery.close();
 // Check a cold arrival offshore and a street arrival with market detail
 // already retained. An empty overview can otherwise look ready.
 const narrow = await browser.newPage({hasTouch: true, viewport: {width: 320, height: 690}});
 const stages = JSON.parse(readFileSync('src/stages.json', 'utf8'));
 for (const [view, ...required] of [
  ['harbour', 'harbour'],
  ['marche', 'marche'],
  ['puryseyon', 'seyon', 'puryest']
 ]) {
  await narrow.goto(server.resolvedUrls.local[0] + '#' + view);
  await narrow.waitForSelector('#startup', {state: 'detached'});
  const {eye} = stages.find(s => s.id === view);
  await narrow.waitForFunction(
   ({eye, required}) => {
    const {camera, layers} = neuchatel;
    return (
     camera.position.distanceTo(camera.position.clone().fromArray(eye)) < 1 &&
     required.every(id => layers.buildings.getObjectByName(id + ' solid')) &&
     document.querySelector('#status').textContent.includes('At rest')
    );
   },
   {eye, required}
  );
 }
 await narrow.close();
 // A visitor's browser opens at the time on the clocks of Neuchâtel:
 // 08:30 UTC on 29 December is 09:30 there, whatever this machine's zone.
 const visitor = await browser.newPage({viewport: {width: 1000, height: 650}});
 const asVisitor = () => {
  Object.defineProperty(Navigator.prototype, 'webdriver', {get: () => false});
  // A visitor who has seen every improvement: no note opens.
  localStorage.setItem('city-welcome', '999999');
 };
 await visitor.addInitScript(asVisitor);
 // A broken timetable archive should fall back to the paired plain data.
 await visitor.route('**' + packPath('transn.json'), route => route.fulfill({body: 'invalid gzip'}));
 await visitor.clock.setFixedTime(new Date('2026-12-29T08:30:00Z'));
 await visitor.goto(server.resolvedUrls.local[0]);
 await visitor.waitForFunction(() => window.neuchatel?.ready);
 assert.equal(await visitor.inputValue('#time'), '9.5');
 assert.equal(await visitor.textContent('#clock'), '09:30');
 // The same visitor finds the city moving, and a choice to rest it is kept.
 const liveSet = () => visitor.waitForSelector('#live-activity:enabled');
 await liveSet();
 assert.ok(await visitor.isChecked('#live-activity'), 'a visitor’s city opens with Live activity on');
 await visitor.waitForFunction(() => neuchatel.layers.activity.getObjectByName('Passenger trains')?.visible);
 await visitor.evaluate(() => neuchatel.goTo('seyon'));
 await visitor.waitForFunction(() => {
  const activity = neuchatel.layers.activity;
  return (
   activity.getObjectByName('Car paint')?.count &&
   activity.getObjectByName('Cycles')?.count &&
   activity.getObjectByName('Scheduled buses')?.children.some(o => (o.isInstancedMesh ? o.count : o.visible))
  );
 });
 await visitor.waitForFunction(
  eye =>
   neuchatel.camera.position.distanceTo(neuchatel.camera.position.clone().fromArray(eye)) < 1 &&
   neuchatel.layers.activity.getObjectByName('Promenade walkers')?.count,
  stages.find(s => s.id === 'seyon').eye
 );
 const {beforePause, paused, resumed} = await visitor.evaluate(async () => {
  const {activity, water} = neuchatel.layers;
  const clock = () => water.material.uniforms.time.value;
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const toggle = () => document.querySelector('#live-activity').click();
  const trains = activity.getObjectByName('Passenger trains');
  if (!activity.getObjectByName('Bus wheels')) throw Error('No detailed scheduled bus near the centre');
  const train = trains.children.find(unit => unit.visible);
  const sails = activity.getObjectByName('Distant sails');
  const tram = activity.getObjectByName('Littorail');
  // Follow a nearby person who actually walks, excluding seated and standing groups.
  const people = new Map();
  activity.traverseVisible(o => {
   if (o.name.startsWith('Resident ') && o.layers.mask) people.set(o.name, o.position.clone());
  });
  const start = clock();
  for (let i = 0; i < 180 && clock() - start < 0.5; i++) await frame();
  const walker = activity.children.find(
   o => o.visible && o.layers.mask && people.has(o.name) && o.position.distanceTo(people.get(o.name)) > 0.2
  );
  if (!walker) throw Error('No moving walker in view');
  function snapshot() {
   if (!trains.visible || !train.visible || !sails.visible || !sails.count || !tram.visible || !walker.visible)
    throw Error('Live toggle hid an actor');
   return {
    time: clock(),
    traffic: ['Car paint', 'Cycles'].map(name => {
     const mesh = activity.getObjectByName(name);
     return Array.from(mesh.instanceMatrix.array.slice(0, mesh.count * 16));
    }),
    train: train.children[0].position.toArray(),
    boat: Array.from(sails.instanceMatrix.array.slice(12, 15)),
    tram: tram.children[1].position.toArray(),
    walker: walker.position.toArray()
   };
  }
  const beforePause = snapshot();
  toggle();
  await frame();
  await frame();
  const paused = snapshot();
  toggle();
  await frame();
  // The first animation timestamp can precede the click.
  if (clock() === paused.time) await frame();
  return {beforePause, paused, resumed: snapshot()};
 });
 assert.deepEqual(paused, beforePause, 'pausing keeps all actors in place');
 const dt = resumed.time - paused.time;
 assert.ok(dt > 0 && dt <= 0.051, 'resume advances by one foreground frame');
 for (const [actor, speed] of Object.entries({train: 20, boat: 2, tram: 12, walker: 3})) {
  const step = new Vector3(...paused[actor]).distanceTo(new Vector3(...resumed[actor]));
  assert.ok(step <= speed * dt + 0.001, actor + ' jumped on resume by ' + step + ' m');
 }
 await visitor.click('#live-activity');
 await visitor.reload();
 await liveSet();
 assert.equal(await visitor.isChecked('#live-activity'), false, 'Live activity turned off is remembered');
 await visitor.click('#more');
 await visitor.click('#settings');
 await visitor.click('#tab-graphics');
 await visitor.selectOption('#quality', 'low');
 await visitor.click('#live-activity');
 assert.ok(await visitor.isChecked('#live-activity'), 'Battery Saver leaves the Live button usable');
 await visitor.selectOption('#quality', 'balanced');
 await visitor.selectOption('#quality', 'low');
 assert.equal(await visitor.isChecked('#live-activity'), false, 'Battery Saver rests the city');
 await visitor.close();
 const calm = await browser.newPage({viewport: {width: 1000, height: 650}, reducedMotion: 'reduce'});
 await calm.addInitScript(asVisitor);
 await calm.goto(server.resolvedUrls.local[0]);
 await calm.waitForSelector('#live-activity:enabled');
 assert.equal(await calm.isChecked('#live-activity'), false, 'reduced motion opens the city at rest');
 await calm.close();
} finally {
 await browser.close();
 server.httpServer.close();
}
