import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnose, missing, render} from '../../scripts/city-diagnostic.mjs';
import sharp from 'sharp';

function slope() {
 // Terrain rises 1 m per metre east. Three roofs follow that slope.
 const terrain = {minX: 0, minZ: 0, width: 100, depth: 100, columns: 2, rows: 2, heights: [600, 700, 600, 700]};
 const heights = [12, -1, 50];
 const vertices = heights.flatMap((h, i) => {
  const x = i * 30;
  return [x, 171 + x + h, 0, x + 20, 191 + x + h, 0, x, 171 + x + h, 20];
 });
 const roads = [
  {
   id: 42,
   kind: 'service',
   points: [
    [0, 40],
    [40, 40],
    [60, 40]
   ]
  },
  {
   id: 43,
   kind: 'primary',
   bridge: 'yes',
   points: [
    [0, 60],
    [60, 60]
   ]
  }
 ];
 return {
  geo: {
   origin: [2561200, 1204500, 429],
   terrain,
   roads,
   water: [
    [
     [60, 60],
     [80, 60],
     [80, 80],
     [60, 80]
    ]
   ]
  },
  core: terrain,
  manifest: {
   meshes: {roofs: {positions: {offset: 0, count: vertices.length}}},
   buildings: heights.map((_, i) => ({id: 'house' + i, meshes: {roofs: {firstVertex: i * 3, vertexCount: 3}}}))
  },
  binary: Buffer.from(new Float32Array(vertices).buffer),
  vegetation: {
   trees: [[40, 41]],
   features: [{kind: 'tree', id: 77}],
   survey: [
    [0, 8, 2],
    [5, 5, 10, 2],
    [19, 19, 6, 1],
    [30, 60, 8, 2]
   ]
  },
  district: {trees: [[70, 70, 2]]}
 };
}

test('hillside roofs use ground at each vertex, including the high end of the block', () => {
 const data = slope();
 data.geo.terrain = {...data.core, heights: [0, 0, 0, 0]};
 const map = diagnose(data);
 assert.deepEqual(
  map.buildings.map(b => b.height),
  [12, -1, 50]
 );
 assert.deepEqual(
  map.findings.filter(f => f.height !== undefined).map(f => [f.kind, f.id]),
  [
   ['low', 'house1'],
   ['high', 'house2']
  ]
 );
});

test('trunks hit a way once at a bend, a projected triangle and water, excluding a bridge and empty roof bounds', () => {
 const data = slope();
 data.vegetation.trees.push([1, 1]);
 data.vegetation.survey.push([1]);
 const map = diagnose(data);
 assert.equal(map.trees.length, 5);
 assert.deepEqual(
  map.findings.filter(f => f.source).map(f => [f.kind, f.id, f.node, f.east, f.north]),
  [
   ['road', 42, 77, 2561240, 1204459],
   ['building', 'house0', undefined, 2561205, 1204495],
   ['water', 0, undefined, 2561270, 1204430]
  ]
 );
});

test('missing or empty inputs and a truncated roof buffer identify unavailable checks', () => {
 const data = slope();
 assert.deepEqual(missing(data), []);
 data.geo.water = [];
 data.binary = Buffer.alloc(2);
 delete data.vegetation;
 assert.deepEqual(missing(data), ['water', 'roofs', 'trees', 'survey']);
});

test('map is readable SVG with a scale and credits', async () => {
 const svg = render(diagnose(slope()));
 assert.match(svg, /500 m/);
 assert.match(svg, /OpenStreetMap contributors/);
 assert.equal((await sharp(Buffer.from(svg)).metadata()).format, 'svg');
});
