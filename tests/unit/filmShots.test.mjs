import assert from 'node:assert/strict';
import test from 'node:test';
import {bird} from '../../src/app/birdRoute.ts';
import {dissolve, landscape, short, shots} from '../../scripts/film-shots.mjs';

// The length of a joined film: its clips, less the dissolves, plus the card.
const joined = (clips, hold) =>
 clips.reduce((sum, c, i) => sum + c.seconds - (i < clips.length - 1 ? (c.fade ?? dissolve) : 0), 0) + hold;

test('every clip of the three films has its own name', () => {
 const ids = [...shots, ...short, ...landscape].map(s => s.id);
 assert.equal(new Set(ids).size, ids.length);
});

test('the seasons film and its Short last as long as the flight they follow', () => {
 assert.equal(shots.length, 4);
 assert.equal(short.length, 4);
 assert.ok(Math.abs(joined(shots, 0) - bird.seconds) < 0.25);
 assert.ok(Math.abs(joined(short, 0) - bird.seconds / 2) < 0.25);
 for (const s of [...shots, ...short]) assert.equal(s.flight[0].air.length, 3);
});

test('the landscape film keeps its seven shots and its length', () => {
 assert.deepEqual(
  landscape.map(s => s.id),
  ['lake', 'quay', 'harbour', 'halles', 'seyon', 'croix', 'chateau']
 );
 assert.ok(Math.abs(joined(landscape, landscape.at(-1).hold) - 88.8) < 1e-9);
 for (const s of landscape) {
  assert.ok(s.flight.length >= 3 && s.hours[0] < s.hours[1]);
  assert.ok(s.flight.every(p => p.eye.length === 3 && p.target.length === 3 && !p.air));
  assert.equal(!!s.card, s === landscape.at(-1));
 }
 assert.equal(landscape[0].title, 'Neuchâtel en 3D');
 assert.ok(landscape.slice(1).every(s => s.label));
});
