import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bouvierCut, bouvierDeck, bouvierFloor, bouvierPass, bouvierPath} from '../../src/roads/bouvierPass.ts';
import {railBeds, roadOffsets} from '../../src/roads/rail.ts';

const g = JSON.parse(readFileSync('public/data/geography.json'));
const route = id => g.roads.find(r => r.id === id).points;
const [south, north] = route(146813577);
const walk = (a, b, visit) => {
 for (let i = 0; i <= 100; i++) visit(a[0] + ((b[0] - a[0]) * i) / 100, a[1] + ((b[1] - a[1]) * i) / 100);
};

test('Paul-Bouvier joins the footpaths before the switchback and stays below both rail decks', () => {
 let last = 49.5;
 walk(south, north, (x, z) => {
  const floor = bouvierFloor(x, last + 1.8, z);
  assert.ok(Math.abs(floor - last) < 0.01);
  assert.ok(bouvierDeck(x, z) - floor > 3);
  last = floor;
 });
 for (const [id, [x, z]] of [
  [146813574, south],
  [146813581, north]
 ]) {
  assert.ok(Math.abs(bouvierPath(id, x, z) - bouvierFloor(x, 51, z)) < 0.03);
 }
 for (const [x, z] of route(146813581).slice(1)) {
  assert.equal(bouvierPath(146813581, x, z), undefined);
  assert.equal(bouvierCut(x, z, 0, 0), false);
 }
 assert.equal(bouvierPath(0, ...south), undefined);
 for (const id of [1150954583, 1150954585]) {
  const [a, b] = g.railFeatures.find(r => r.id === id).points;
  walk(a, b, (x, z) => {
   assert.equal(bouvierDeck(x, z), 53.3);
   assert.equal(bouvierFloor(x, 53.3, z), undefined);
  });
 }
 const heights = [];
 railBeds(g, {height: () => 50}, null, roadOffsets, (a, b) => {
  if (a.deck && b.deck && Math.hypot(a.x - 2144, a.z + 1537) < 6) heights.push(a.y, b.y);
 });
 assert.ok(heights.length > 0);
 assert.ok(heights.every(h => h >= 53.3));
});

test('Paul-Bouvier lining clears the whole walk, returns to the graded rim and backs both walls', () => {
 const faces = [];
 const mesh = bouvierPass({height: () => 51}, (...points) => faces.push(points.slice(0, 4)));
 const pos = mesh.geometry.getAttribute('position');
 for (let i = 0; i < pos.count; i++) {
  const floor = bouvierFloor(pos.getX(i), 51, pos.getZ(i));
  if (floor !== undefined && pos.getY(i) > 52) assert.ok(pos.getY(i) - floor >= 2.54);
 }
 assert.equal(
  new Set(
   faces
    .flat()
    .filter(p => p[1] === 51)
    .map(String)
  ).size,
  24
 );
 assert.equal(bouvierCut(2130, -1550, 7, 7), true);
 assert.equal(bouvierCut(2130, -1550), false);
 assert.ok(faces.filter(points => points.some(p => p[1] === 49)).length >= 2);
});
