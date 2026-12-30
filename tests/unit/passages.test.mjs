import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {ordered, details} = await server.ssrLoadModule('/src/roads/passages.ts');

// Original precedence. New passages may come anywhere, including between these.
const priorities = {
 floor:
  'prebarreau champCoco tunnelEst monruz monruzPass monruzSlip champCocoRamps immobiliere corbetsPass collegialePass amandiersPass meuronPass poteauxPass puryPass stationPass sablonsPass prebarreauPath universityPass favargePath casseBrasPass poudrieresPass saarsPass mailleferPass bouvierPass hippPass marvalPass ravinesPass martenetPass sourcePass usinesPass chablePass tertrePass vauseyon portRoulant tunnelOuest nidRamp falaisesWest serrieresTunnel jeanrenaud seyon hallesPass chateauEvolePass donjonPass perrierPass falaisesPassage',
 keep:
  'marvalPass meuronPass poteauxPass hallesPass donjonPass collegialePass chateauEvolePass corbetsPass amandiersPass usinesPass perrierPass tertrePass martenetPass',
 deck: 'tertrePass vauseyon nidRamp monruzPass favargePath saarsPass sablonsPass',
 minimum: 'hippPass martenetPass falaisesWest bouvierPass chablePass',
 opening:
  'railBores gibet champreveyres vauseyon portRoulant tunnelOuest monruz monruzPass monruzSlip nidRamp falaisesWest stationPass ravinesPass martenetPass sourcePass amandiersPass usinesPass tertrePass puryPass hallesPass chateauEvolePass donjonPass perrierPass universityPass',
 cut: 'jeanrenaud casseBrasPass poudrieresPass hippPass champCoco champCocoRamps immobiliere sablonsPass prebarreauPath',
 portal:
  'favargePath saarsPass mailleferPass bouvierPass chablePass tunnelEst serrieresTunnel jeanrenaud falaisesPassage',
 skip: 'immobiliere sablonsPass prebarreauPath universityPass tertrePass poudrieresPass',
 gap: 'saarsPass puryPass materHautPath hippPass casseBrasPass poudrieresPass ravinesPass martenetPass sourcePass chablePass',
 approach:
  'favargePath materHautPath tunnelEst monruz monruzSlip jeanrenaud seyon serrieresTunnel portRoulant tunnelOuest nidRamp falaisesWest vauseyon champCoco champCocoRamps',
 draw:
  'tunnelEst tunnelOuest monruz monruzPass monruzSlip champCocoRamps immobiliere poteauxPass amandiersPass puryPass stationPass sablonsPass prebarreauPath universityPass favargePath casseBrasPass poudrieresPass saarsPass mailleferPass bouvierPass hippPass marvalPass ravinesPass martenetPass sourcePass usinesPass chablePass tertrePass nidRamp falaisesWest serrieresTunnel seyon jeanrenaud falaisesPassage hallesPass chateauEvolePass donjonPass perrierPass',
 structure:
  'prebarreau railBores champreveyres gibet champCoco vauseyon portRoulant serrieresTunnel corbetsPass collegialePass meuronPass',
 bank: 'monruz serrieresTunnel seyon jeanrenaud tunnelEst',
 grade: 'champCoco champCocoRamps sablonsPass prebarreauPath universityPass',
 cells: 'jeanrenaud bouvierPass tunnelEst',
 join: 'sablonsPass casseBrasPass bouvierPass',
 surface: 'tunnelOuest champCoco mailleferPass puryPass'
};
test('Each passage part has an unambiguous order and preserves existing precedence', async () => {
 const existing = new Set(Object.values(priorities).join(' ').split(' '));
 const owners = new Map();
 const providers = new Set();
 for (const file of readdirSync('src/roads').filter(name => name.endsWith('.ts'))) {
  const name = file.slice(0, -3);
  if (!name.endsWith('Pass') && !existing.has(name)) continue;
  const {passage} = await server.ssrLoadModule('/src/roads/' + file);
  assert.ok(passage, name);
  for (const [key, value] of Object.entries(passage)) {
   if (key === 'details') {
    for (const [part, provider] of Object.entries(value)) {
     assert.ok(!providers.has(part), part);
     providers.add(part);
     assert.equal(details[part], provider, part);
    }
   } else {
    owners.set(value, name);
    assert.ok(ordered(key).includes(value), name + ' ' + key);
   }
  }
 }
 for (const [key, names] of Object.entries(priorities)) {
  const entries = ordered(key);
  const order = entries.map(entry => entry[0]);
  assert.ok(
   order.every((value, i) => Number.isFinite(value) && (!i || value > order[i - 1])),
   key
  );
  const expected = names.split(' ');
  assert.deepEqual(
   entries.map(entry => owners.get(entry)).filter(name => expected.includes(name)),
   expected,
   key
  );
 }
});
