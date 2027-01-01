import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {BufferGeometry, Float32BufferAttribute} from 'three';
import {grid, level, probes, span} from '../../scripts/history-audit-geometry.mjs';
import {approach, cleared, hallesCorner, quay} from '../../src/history/streets/crossings.ts';
import {links} from '../../src/history/streets/links.ts';
import {roads} from '../../src/history/waterfront/trace.ts';
import {network} from '../../src/history/streets/network.ts';

test('the last Halles plot leaves the full early Flandres approach open', () => {
 const {roads} = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const {points, width, kind} = roads.find(r => r.id === 31976948);
 const half = span({half: width / 2, edge: 0, date: 1700, opened: 1776, kind}, 1842);
 const [x, z, angle, length, depth] = hallesCorner;
 const c = Math.cos((angle * Math.PI) / 180),
  s = Math.sin((angle * Math.PI) / 180);
 // The southern corner is the nearest point to the straight market approach.
 const u = x - (c * length) / 2 + (s * depth) / 2,
  v = z + (s * length) / 2 + (c * depth) / 2;
 const [a, b] = points[1],
  dx = points[2][0] - a,
  dz = points[2][1] - b;
 const margin = ((u - a) * dz - (v - b) * dx) / Math.hypot(dx, dz) - half;
 assert.ok(margin > 0.6 && margin < 1);
 assert.ok((x - 19) * s + (z + 33) * c > (depth + 10) / 2, 'leave the next row clear');
});

test('width follows archive replacement, formation, temporary links and the modern swap', () => {
 const base = {half: 3, edge: 0, date: 1700, opened: 1776, kind: 'residential'};
 assert.ok(Math.abs(span(base, 1776) - 1.86) < 1e-6);
 assert.equal(span({...base, kind: 'rail'}, 1776), 3);
 assert.equal(span({...base, opened: 1946}, 1926), 0);
 assert.equal(span({...base, opened: 1768}, 1946), 0);
 assert.equal(span({...base, date: 1944}, 1946), 3);
 assert.ok(Math.abs(span({...base, edge: -1843}, 1842.5) - 0.93) < 1e-6);
 assert.equal(span({...base, edge: -1843}, 1843), 0);
 assert.equal(span({...base, edge: 1}, 1946), 0);
 assert.equal(span({...base, kind: 'archive'}, 1975), 0);
 assert.equal(span(base, 2022.99), 3);
 assert.equal(span(base, 2023), 0);
});

test('predecessors retire and descending port spans shrink from the aerial', () => {
 const school = {base: 5, y: 17, start: 1913, end: 1914, retire: 2010};
 assert.equal(level(school, 1913), -Infinity);
 assert.equal(level(school, 1913.5), 11);
 assert.equal(level(school, 2009.5), 11);
 assert.equal(level(school, 2010), -Infinity);
 const shed = {base: 5, y: 17, start: 1960, end: 1930};
 assert.equal(level(shed, 1930), -Infinity);
 assert.equal(level(shed, 1946), 17);
 assert.equal(level(shed, 1953), 11);
 assert.equal(level(shed, 1960), -Infinity);
});

test('roof intersections use triangles and follow moving bank vertices', () => {
 const shape = new BufferGeometry();
 const pos = new Float32BufferAttribute([0, 0, 0, 10, 10, 0, 0, 20, 10], 3);
 shape.setAttribute('position', pos);
 const points = [
  {x: 2, z: 3},
  {x: 8, z: 8}
 ];
 grid(points)(shape, (point, a, height) => {
  point.height = height;
 });
 assert.equal(points[0].height(), 8);
 assert.equal(points[1].height, undefined);
 pos.setY(0, -20);
 assert.equal(points[0].height(), -2);
});

test('centre probes count shared edges once and keep tunnels out', () => {
 const roads = [
  {
   id: 1,
   kind: 'primary',
   points: [
    [0, 0],
    [23, 0]
   ]
  }
 ];
 for (const phone of [false, true]) {
  const mesh = network(
   {roads: [...roads, {...roads[0], tunnel: 'yes'}], terrain: {minX: -5, minZ: -5, width: 30, depth: 10}},
   () => 5,
   () => 1700,
   phone,
   {value: 1946}
  );
  const samples = Array.from(probes(mesh.geometry, [{first: 0, ...roads[0]}]));
  assert.ok(Math.abs(samples.filter(p => !p.offset).reduce((s, p) => s + p.length, 0) - 23) < 0.001);
  assert.ok(samples.every(p => p.length <= 1 && p.y > 5 && p.y < 5.1));
  mesh.geometry.dispose();
  mesh.material.dispose();
 }
});

test('historical corrections preserve the standalone plan, neighbouring ways and undated extensions', () => {
 assert.deepEqual(roads[0][1], [0, 98]);
 assert.equal(quay.length, roads.length);
 assert.deepEqual(quay[0][1], [0, 59]);
 assert.deepEqual(quay[13], roads[13]);
 const [id, from, , ...points] = links.find(([key]) => key === 26198069);
 const fixed = approach(id, from, points);
 assert.equal(fixed[0], points[0]);
 assert.equal(fixed.at(-1), points.at(-1));
 assert.equal(approach(id, 1901, points), points);
 for (const [way, x, z, end] of [
  [51571978, 1363, -851, 2010],
  [1082406434, 1363, -851, 2010],
  [948721162, 1225, -701, 1967],
  [1245038653, 1256, -725, 1967],
  [995325065, 1233, -719, 1967]
 ]) {
  const p = {half: 2, edge: 0, opened: 1768, date: cleared(way, x, z)};
  assert.equal(p.date, end);
  assert.equal(span(p, end), 0);
  assert.ok(span(p, end + 0.5) > 0);
  assert.equal(cleared(way, 2000, -1300), 0);
  assert.equal(cleared(0, x, z), 0);
 }
});
