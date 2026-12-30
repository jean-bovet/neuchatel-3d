import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {parseAst} from 'vite';
import config from '../../vite.config.mjs';

const plugin = config.plugins.find(p => p.name === 'unused-three-json');
const id = fileURLToPath(new URL('three.core.js', import.meta.resolve('three'))).replaceAll('\\', '/');
const source = readFileSync(id, 'utf8');

test('the production Three transform removes only the audited JSON methods', () => {
 assert.equal(plugin.apply, 'build');
 assert.equal(plugin.transform(source, 'src/model.ts'), undefined);
 const result = plugin.transform(source, id);
 const methods = code =>
  parseAst(code)
   .body.filter(n => n.type === 'ClassDeclaration')
   .flatMap(n => n.body.body.map(m => [n.id.name + '.' + m.key?.name, code.slice(m.start, m.end)]));
 const before = methods(source);
 const after = methods(result);
 const removed = before.filter(([name]) => !after.some(([key]) => key === name)).map(([name]) => name);
 assert.equal(removed.length, 70);
 assert.ok(removed.every(name => /\.(toJSON|fromJSON)$/.test(name)));
 assert.ok(removed.includes('Object3D.toJSON') && removed.includes('TubeGeometry.fromJSON'));
 assert.deepEqual(
  after,
  before.filter(([name]) => !removed.includes(name))
 );
 assert.ok(after.some(([name]) => name === 'Skeleton.toJSON'));
});

test('an unexpected Three version or changed method inventory requires a new audit', t => {
 assert.throws(() => plugin.buildEnd.call({getModuleIds: () => []}), /could not find three.core.js/);
 const root = mkdtempSync(join(tmpdir(), 'three-audit-'));
 t.after(() => rmSync(root, {recursive: true, force: true}));
 mkdirSync(join(root, 'three'));
 writeFileSync(join(root, 'three/package.json'), JSON.stringify({version: '0.183.0'}));
 assert.throws(
  () => plugin.transform(source, root.replaceAll('\\', '/') + '/three/build/three.core.js'),
  /requires 0.182.0/
 );
 assert.throws(() => plugin.transform(source + '\nclass Extra { toJSON() {} }', id), /matched 70 of 87/);
 assert.throws(
  () => plugin.transform(source.replace('class Quaternion {', 'class ChangedQuaternion {'), id),
  /matched 69 of 86/
 );
});
