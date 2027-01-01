import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNetwork} from '../../src/moving/network/index.ts';
import {simulation} from '../../src/moving/roadUsers/simulation.ts';

test('cyclists on Quai Osterwald stay on the raised strip and move continuously', () => {
 const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'));
 const network = createNetwork(read('traffic-network'));
 const roads = new Map(read('geography').roads.map(r => [r.id, r]));
 const update = simulation(network, roads, () => 5, false);
 const last = new WeakMap();
 let samples = 0;
 for (let i = 0; i < 900; i++) {
  for (const rider of update(i / 30, {x: 221, z: 117}, [])) {
   if (rider.mode !== 'bicycle' || rider.hidden) continue;
   const previous = last.get(rider);
   last.set(rider, {x: rider.x, z: rider.z, frame: i});
   if (rider.edge.way !== 39750461 || previous?.frame !== i - 1) continue;
   const along = (rider.x - 116) * 0.83945 - (rider.z - 194) * 0.54346;
   if (along < 5 || along > 201) continue;
   const across = (rider.x - 116) * 0.54346 + (rider.z - 194) * 0.83945;
   assert.ok(Math.abs(across + 14.94) < 1.43);
   const step = Math.hypot(rider.x - previous.x, rider.z - previous.z);
   assert.ok(step < 0.35);
   if (step > 0.01) samples++;
  }
 }
 assert.ok(samples > 30, 'expected at least a second of cycling on the quay');
});
