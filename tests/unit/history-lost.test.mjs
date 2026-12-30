import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import {lost} from '../../src/history/blocks/lost.ts';
import {coastline} from '../../src/history/shore/coast.ts';

const {formed} = coastline(JSON.parse(readFileSync('public/data/geography.json')).water);
const height = (x, z) => (x + 0.3 * z) / 10;
const walls = lost(height, formed, false);
const roofs = lost(height, formed, true);

test('lost walls and roofs use the same pivots, times and seams on a slope', () => {
 const shared = new Set();
 for (const geometry of [walls, roofs]) {
  const {position, color, timeline, facadeKind} = geometry.attributes;
  assert.equal(timeline.itemSize, 4);
  assert.equal(timeline.count, position.count);
  assert.equal(color.count, position.count);
  assert.ok(color.array.every(v => v > 0 && v <= 1));
  if (geometry === walls) {
   assert.equal(facadeKind.count, position.count);
   assert.deepEqual(new Set(facadeKind.array), new Set([0, 1]));
  } else assert.equal(facadeKind, undefined);
  geometry.computeVertexNormals();
  for (let i = 0; i < position.count; i++) {
   const vertex = new THREE.Vector3().fromBufferAttribute(position, i);
   const span = new THREE.Vector4().fromBufferAttribute(timeline, i);
   assert.ok(Number.isFinite(vertex.length()));
   assert.equal(span.z - span.y, 1);
   assert.ok(span.w > span.z && span.w < 2023);
   assert.deepEqual(span, new THREE.Vector4().fromBufferAttribute(timeline, i - (i % 3)));
   const normal = new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal, i);
   assert.ok(normal.length() > 0.99);
   const seam = [...vertex, ...span].join(',');
   if (geometry === walls) shared.add(seam);
   else {
    assert.ok(normal.y > 0);
    if (i % 3 === 0) assert.ok(shared.has(seam));
   }
  }
 }
});

test('the market rows clear before the gate and the old council rooms survive both', () => {
 for (const roof of [false, true]) {
  const early = lost(height, () => 1700, roof).attributes;
  const later = lost(height, () => 1800, roof).attributes;
  assert.ok(later.timeline.count < early.timeline.count);
  const {timeline, position} = early;
  const spans = new Map();
  for (let i = 0; i < timeline.count; i++) {
   if (timeline.getZ(i) > 1776) continue;
   spans.set(timeline.getX(i), timeline.getW(i));
   if (roof || timeline.getW(i) === 1843) continue;
   const gate = timeline.getW(i) === 1854;
   const angle = ((gate ? 70 : -4) * Math.PI) / 180;
   const x = position.getX(i) - (gate ? -237 : 37);
   const z = position.getZ(i) - (gate ? -94 : -79);
   if (Math.abs(x * Math.cos(angle) - z * Math.sin(angle)) < 1) assert.ok(position.getY(i) - timeline.getX(i) > 3);
  }
  assert.deepEqual([...spans.values()].sort(), [1843, 1843, 1843, 1843, 1854, 1860]);
 }
});

test('the estate precedes the hall, tank pairs give way to singles and the school clears before Microcity', () => {
 const {timeline} = roofs.attributes;
 function active(year) {
  const pivots = new Set();
  for (let i = 0; i < timeline.count; i++) {
   if (timeline.getZ(i) >= 1817 && timeline.getZ(i) <= year && year < timeline.getW(i)) pivots.add(timeline.getX(i));
  }
  return [...pivots].sort((a, b) => a - b);
 }
 const counts = [1816, 1817, 1850, 1859, 1905, 1914, 1918, 1928, 1930, 1946, 1967, 2010, 2023];
 assert.deepEqual(
  counts.map(y => active(y).length),
  [0, 2, 2, 3, 7, 8, 8, 7, 4, 4, 1, 0, 0]
 );
 assert.deepEqual(active(1850), [Math.fround(height(923, -525)), Math.fround(height(937, -514))]);
 assert.deepEqual(active(2009), [Math.fround(height(1363, -851))]);
 for (const roof of [false, true]) {
  assert.equal(lost(height, () => 1946, roof).attributes.position.count, 0);
 }
});
