import {chromium} from 'playwright';
import {RedFormat, RGFormat, UnsignedByteType} from 'three';
import {serve} from './server.mjs';
import {readFileSync, statSync, mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {
 budgets,
 gate,
 fail,
 report,
 stable,
 update,
 phoneSkies,
 phoneSkyStartup,
 unexpectedDownloads
} from '../../scripts/budgets.mjs';

// Clean startups on a desktop and a phone. Counts that depend only on the
// code and data are gated. Timings and heap vary by machine and are printed.
const devices = {
 desktop: {viewport: {width: 1440, height: 900}, deviceScaleFactor: 1},
 phone: {hasTouch: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2}
};
// Place Pury stands for the centre: the camera is inside a patch of planted
// street trees and among the landmarks, which the two distant views are not.
const views = ['lake', 'panorama', 'pury'];
const server = await serve();
const {origin} = server;
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu', '--enable-precise-memory-info']});
mkdirSync('test-results', {recursive: true});
const startup = (budgets.startup ??= {}),
 render = (budgets.render ??= {});
try {
 for (const [device, options] of Object.entries(devices)) {
  const page = await browser.newPage(options);
  const errors = [],
   requested = new Set();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
   if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', r => {
   if (r.status() >= 400) errors.push(r.url());
   else if (r.url().startsWith(origin)) requested.add(new URL(r.url()).pathname.slice(1) || 'index.html');
  });
  // At rest with no request in flight and no further frame for half a second.
  const settle = async () => {
   for (let quiet = 0; quiet < 2; ) {
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(
     () => neuchatel.ready && document.querySelector('#status').textContent.includes('At rest')
    );
    const frame = () => page.evaluate(() => neuchatel.renderer.info.render.frame);
    const before = await frame();
    await page.waitForTimeout(500);
    quiet = (await frame()) === before ? quiet + 1 : 0;
   }
  };
  // Arrive at a view at once. The frames of a flight fall where the clock puts
  // them, so what they glimpse in passing, and upload for good, differs from
  // run to run. A flight that began a minute ago ends on its first frame.
  const arrive = view =>
   page.evaluate(name => {
    const now = performance.now;
    performance.now = () => now.call(performance) - 60000;
    try {
     neuchatel.goTo(name);
    } finally {
     delete performance.now;
    }
   }, view);
  await page.goto(origin + '/');
  await page.waitForSelector('#startup', {state: 'detached'});
  assert.equal(await page.inputValue('#quality'), 'balanced');
  await settle();

  // Every file fetched before the city is complete, at its size on disk.
  const files = [...requested].sort(),
   names = files.map(stable);
  assert.ok(names.includes('assets/distant-heights.bin.pack') && names.includes('assets/distant-water-mask.bin.pack'));
  if (device === 'phone') {
   assert.ok(names.includes('assets/ground.pack') && !names.includes('assets/ground.bin'));
   assert.ok(names.includes('phone/data/centre.webp') && names.includes('phone/data/serrieres.webp'));
   // The opening view shows pedestrians, whose one small atlas has no phone copy.
   assert.ok(!names.some(name => /^(assets|data)\/.*\.(jpg|webp)$/.test(name) && name !== 'assets/residents.webp'));
  } else {
   assert.ok(!names.some(name => name.startsWith('phone/')));
  }
  const bytes = files.reduce((sum, file) => sum + statSync('dist/' + file).size, 0);
  const compact = device === 'phone' && phoneSkies;
  const known = compact ? phoneSkyStartup(startup.phone) : (startup[device] ??= {});
  if (update) known.files = names;
  else {
   for (const problem of unexpectedDownloads(names, known.files ?? [], compact))
    fail(`Startup files · ${device}: ${problem}`);
   if (!compact)
    for (const name of known.files ?? [])
     if (!names.includes(name)) console.log(`Can tighten · Startup files · ${device}: ${name} is no longer downloaded`);
  }
  known.limits = gate(`Startup · ${device}`, {files: files.length, bytes}, 0.02, known.limits);

  const timing = await page.evaluate(() => {
   const at = name => Math.round(performance.getEntriesByName(name)[0]?.startTime);
   return [at('city-first-frame'), at('city-visible'), Math.round(performance.memory.usedJSHeapSize / 1e6)];
  });
  const pilot = await page.evaluate(() => {
   const {roads, terrain, water} = neuchatel.layers;
   const hill = terrain.getObjectByName('Hill relief').material.map;
   // At the distant lake view the Collège Latin lawn must already be resident.
   const {data, width} = terrain.userData.groundCover.image;
   const lawn = 2 * (481 * width + 497) + 1;
   const junction = roads.getObjectByName('Pierre-à-Mazel').material;
   return [
    water.getRenderTarget().samples,
    [data[lawn], data[lawn + 2 * 600 * width]],
    ...[terrain.userData.groundCover, hill, junction.map, junction.roadTint].map(t => [
     t.format,
     t.type,
     t.generateMipmaps,
     t.image.width,
     t.image.height
    ])
   ];
  });
  const scale = device === 'phone' ? 0.5 : 1;
  assert.deepEqual(pilot, [
   0,
   [255, 128],
   [RGFormat, UnsignedByteType, false, 2000, 1340],
   [RedFormat, UnsignedByteType, false, 3136, 2176],
   [RGFormat, UnsignedByteType, true, 2400 * scale, 1920 * scale],
   [RGFormat, UnsignedByteType, true, 1200 * scale, 960 * scale]
  ]);
  const sizes = {
   Bellevaux: [1900, 1400],
   roulant: [1064, 784],
   serrieres: [760, 560],
   vauseyon: [760, 560],
   'Charles-Knapp': [648, 420],
   'Vieux-Châtel': [324, 240]
  };
  const masks = await page.evaluate(names => {
   const {roads, terrain} = neuchatel.layers;
   return names.map(name => {
    const sheet = roads.getObjectByName(name + ' streets'),
     t = sheet.material.map;
    const shared = terrain.children.some(o => o.geometry?.attributes.position === sheet.geometry.attributes.position);
    const walks = sheet.getObjectByName(name + ' pavements').geometry;
    return [
     t.format,
     t.type,
     t.generateMipmaps,
     t.image.width,
     t.image.height,
     shared,
     walks.isInstancedBufferGeometry && Number.isFinite(walks.instanceCount) && walks.instanceCount > 0
    ];
   });
  }, Object.keys(sizes));
  for (const [i, [name, size]] of Object.entries(sizes).entries()) {
   assert.deepEqual(
    masks[i],
    [RedFormat, UnsignedByteType, true, ...size.map(n => (device === 'phone' ? n / 2 : n)), true, true],
    name + ' needs a single-channel road mask, shared ground and instanced pavements'
   );
  }
  console.log(
   `${device}: ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB · not gated: first frame ${timing[0]} ms, visible ${timing[1]} ms, heap ${timing[2]} MB`
  );

  for (const view of views) {
   await arrive(view);
   await page.waitForTimeout(200);
   await settle();
   const counts = await page.evaluate(() => {
    const {scene, renderer, pipeline} = neuchatel;
    // One complete settled frame: scene, lake reflection and effects.
    pipeline.render();
    // Uploaded size: a released array keeps its type and count, not its data.
    const buffers = new Set(),
     textures = new Set();
    const keep = value => {
     if (value?.isTexture && value.image?.width) textures.add(value);
    };
    scene.traverse(object => {
     const geometry = object.geometry;
     if (geometry) {
      for (const attribute of [
       ...Object.values(geometry.attributes),
       geometry.index,
       ...(object.userData.indexLists?.values() ?? [])
      ])
       if (attribute) buffers.add(attribute.data ?? attribute);
     }
     for (const material of [object.material].flat()) {
      if (!material) continue;
      Object.values(material).forEach(keep);
      for (const uniform of Object.values(material.uniforms ?? {})) keep(uniform?.value);
     }
    });
    keep(scene.environment);
    keep(scene.background);
    keep(neuchatel.layers.terrain.userData.groundCover);
    let geometryBytes = 0,
     texturePixels = 0;
    for (const buffer of buffers)
     geometryBytes += buffer.count * (buffer.stride ?? buffer.itemSize) * buffer.array.BYTES_PER_ELEMENT;
    for (const texture of textures) texturePixels += texture.image.width * texture.image.height;
    const {calls, triangles} = renderer.info.render;
    return {
     drawCalls: calls,
     triangles,
     geometries: renderer.info.memory.geometries,
     textures: renderer.info.memory.textures,
     programs: renderer.info.programs.length,
     geometryBytes,
     texturePixels
    };
   });
   (render[device] ??= {})[view] = gate(`Render · ${device} · ${view}`, counts, 0.05, render[device][view]);
   console.log(
    `${device} ${view}:`,
    Object.entries(counts)
     .map(([key, value]) => key + ' ' + value.toLocaleString('en'))
     .join(' · ')
   );
   await page.screenshot({path: `test-results/performance-${device}-${view}.png`});
  }

  // The saved photo must contain the rendered city, not an empty canvas.
  await arrive('lake');
  await page.waitForTimeout(200);
  await settle();
  const download = page.waitForEvent('download');
  // Observe actual canvas text, including rows wrapped on portrait exports.
  const rows = await page.evaluate(() => {
   const draw = CanvasRenderingContext2D.prototype.fillText;
   const lines = [];
   CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...args) {
    lines.push({text, x, y, end: x + this.measureText(text).width, width: this.canvas.width});
    return draw.call(this, text, x, y, ...args);
   };
   try {
    document.querySelector('#capture').click();
    return lines;
   } finally {
    CanvasRenderingContext2D.prototype.fillText = draw;
   }
  });
  const file = `test-results/export-${device}.png`;
  await (await download).saveAs(file);
  const credits = rows.map(row => row.text).join(' ');
  assert.ok(credits.includes('Bus timetable processed by Neuchâtel 3D · https://opentransportdata.swiss'));
  assert.ok(credits.includes('https://www.openstreetmap.org/copyright'));
  assert.ok(rows.every(row => row.x >= 0 && row.end <= row.width && row.y > 0));
  const spread = await page.evaluate(
   async data => {
    const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
    const canvas = new OffscreenCanvas(64, 64),
     context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, 64, 64);
    const {data: pixel} = context.getImageData(0, 0, 64, 64);
    // Sky above, land in the middle, lake below.
    const light = row => {
     let sum = 0;
     for (let x = 0; x < 64; x++)
      sum += pixel[(row * 64 + x) * 4] + pixel[(row * 64 + x) * 4 + 1] + pixel[(row * 64 + x) * 4 + 2];
     return sum / 192;
    };
    const rows = Array.from({length: 64}, (_, row) => light(row));
    return [Math.min(...rows), Math.max(...rows)];
   },
   readFileSync(file, 'base64')
  );
  assert.ok(spread[1] - spread[0] > 12 && spread[1] > 30, `${device} photo export is blank: ${spread}`);
  assert.deepEqual(errors, [], device);
  await page.close();
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
report('check-performance');
