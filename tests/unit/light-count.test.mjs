import assert from 'node:assert/strict';
import test from 'node:test';
import {landmarkTriangles} from '../../scripts/budgets.mjs';

test('a front with a light version counts that version as drawn at every distance', () => {
 const batch = triangles => ({batches: {solid: {indices: triangles * 3}}});
 const header = Buffer.from(
  JSON.stringify({places: {front: {...batch(500), close: batch(900), light: batch(120)}, tower: batch(70)}})
 );
 const pack = Buffer.concat([Buffer.alloc(4), header]);
 pack.writeUInt32LE(header.length);
 assert.deepEqual(landmarkTriangles(pack), {front: [120, 1400], tower: [70, 0]});
});
