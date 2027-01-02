import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {joinBuildings, states, statusFile, target} from '../../scripts/building-status.mjs';

const joined = joinBuildings();
const byId = new Map(joined.buildings.map(b => [b.id, b]));
const at = address => joined.buildings.find(b => b.addresses.some(a => a.join(' ') === address));

test('the coverage map matches the hand-kept list. Run npm run buildings after editing it', () => {
 assert.equal(readFileSync(target, 'utf8'), statusFile(joined));
});

test('official addresses reach their building', () => {
 assert.equal(joined.buildings.length, 3863);
 assert.ok(joined.unmatched.length <= 13, joined.unmatched.join(', '));
 assert.equal(at('Rue du Seyon 22').id, '2EE1EFB1');
 // The entrance stands on the doorstep, outside the roof.
 assert.equal(at('Chemin de la Boine 27').id, 'F6C128E9');
});

test('every listed building says where it is', () => {
 for (const {id, address} of JSON.parse(readFileSync('docs/notes/buildings.json', 'utf8'))) {
  const b = byId.get(id);
  const expected = b.addresses.map(a => a.join(' ')).join(', ') || b.name;
  assert.equal(address, expected, id);
 }
 assert.equal(states.length, 5);
});

test('a documented date wins over the register, and filler years are not shown as facts', () => {
 const register = JSON.parse(readFileSync('public/data/time-blocks.json', 'utf8'));
 const dates = JSON.parse(readFileSync('docs/notes/building-dates.json', 'utf8'));
 assert.equal(at('Avenue DuPeyrou 1').built, '1764–1771');
 for (const {id, address} of dates) {
  const official = byId
   .get(id)
   .addresses.map(a => a.join(' '))
   .join(', ');
  if (official) assert.equal(address, official, id);
 }
 joined.buildings.forEach((b, i) => {
  if (b.source) return;
  assert.equal(b.built, [1900, 1902].includes(register[i]) ? 1 : register[i], b.id);
 });
});

test('demolished buildings have a source, a place in the city and no invented end', () => {
 const {demolished} = JSON.parse(statusFile(joined));
 assert.equal(demolished.length, joined.demolished.length);
 for (const [name, , , , source, path] of demolished) {
  assert.ok(readFileSync(source.split('#')[0], 'utf8').length, name);
  for (const [, x, z] of path.matchAll(/M(-?\d+) (-?\d+)/g))
   assert.ok(Math.abs(x) < 20000 && Math.abs(z) < 12000, name);
 }
 const ends = Object.fromEntries(demolished.map(d => [d[0], d[2]]));
 // The history scene removes these at a modelling cut-off. No demolition date is known.
 assert.equal(ends.Briqueterie, '>1946');
 assert.equal(ends['Cabane de bain du môle'], '');
});
