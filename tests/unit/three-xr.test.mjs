import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {parseAst} from 'vite';
import config from '../../vite.config.mjs';

const plugin = config.plugins.find(p => p.name === 'unused-three-xr');
const id = fileURLToPath(import.meta.resolve('three')).replaceAll('\\', '/');
const source = readFileSync(id, 'utf8');
const manager = code => parseAst(code).body.find(node => node.id?.name === 'WebXRManager');

test('only the manager body changes and the inactive renderer contract survives', async () => {
 assert.equal(plugin.apply, 'build');
 assert.equal(plugin.transform(source, 'src/model.ts'), undefined);
 const result = plugin.transform(source, id);
 const before = manager(source),
  after = manager(result);
 assert.equal(result.slice(0, after.body.start), source.slice(0, before.body.start));
 assert.equal(result.slice(after.end), source.slice(before.end));
 const code = `import {ArrayCamera, EventDispatcher, PerspectiveCamera} from '${import.meta.resolve('three')}'; export default ${result.slice(after.start, after.end)}`;
 const {default: Manager} = await import('data:text/javascript,' + encodeURIComponent(code));
 const random = globalThis.Math.random;
 let draws = 0;
 let xr;
 try {
  Math.random = () => {
   draws++;
   return random();
  };
  xr = new Manager();
 } finally {
  Math.random = random;
 }
 assert.equal(draws, 12);
 assert.ok(xr.getCamera().isArrayCamera);
 assert.equal(xr.enabled, false);
 assert.equal(xr.isPresenting, false);
 assert.equal(xr.cameraAutoUpdate, true);
 assert.equal(xr.getEnvironmentBlendMode(), undefined);
 assert.equal(xr.setSession, undefined);
 for (const type of ['sessionstart', 'sessionend']) {
  const listener = () => {};
  xr.addEventListener(type, listener);
  assert.ok(xr.hasEventListener(type, listener));
  xr.removeEventListener(type, listener);
  assert.ok(!xr.hasEventListener(type, listener));
 }
 xr.setAnimationLoop(null);
 xr.dispose();
});

test('an absent, upgraded or changed Three XR implementation requires a fresh audit', t => {
 assert.throws(() => plugin.buildEnd.call({getModuleIds: () => []}), /could not find three.module.js/);
 const root = mkdtempSync(join(tmpdir(), 'three-xr-'));
 t.after(() => rmSync(root, {recursive: true, force: true}));
 mkdirSync(join(root, 'three'));
 writeFileSync(join(root, 'three/package.json'), JSON.stringify({version: '0.183.0'}));
 assert.throws(
  () => plugin.transform(source, root.replaceAll('\\', '/') + '/three/build/three.module.js'),
  /requires 0.182.0/
 );
 for (const name of ['this.getController', 'xr.dispose']) {
  assert.throws(() => plugin.transform(source.replace(name, 'changed'), id), /source changed/);
 }
});
