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
