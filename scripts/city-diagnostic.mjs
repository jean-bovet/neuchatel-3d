// Local review only. Prepared coordinates are metres east and south of the LV95 origin.
import {existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(import.meta.url);
const root = dirname(dirname(here));
const round = n => Math.round(n * 100) / 100;
const contains = (g, x, z) => x >= g.minX && x <= g.minX + g.width && z >= g.minZ && z <= g.minZ + g.depth;
const validGrid = g =>
 g?.columns > 1 &&
 g.rows > 1 &&
 g.width > 0 &&
 g.depth > 0 &&
 g.heights?.length === g.columns * g.rows &&
 g.heights.every(Number.isFinite);

export function missing({geo, core, manifest, binary, vegetation, district}) {
 const layers = {
  terrain: validGrid(geo?.terrain),
  core: validGrid(core),
  roads: geo?.roads?.some(r => r.points?.length >= 2),
  water: geo?.water?.some(r => r.length >= 3),
  buildings: manifest?.buildings?.some(b => b.meshes.roofs.vertexCount),
  roofs:
   manifest?.meshes?.roofs?.positions?.count > 0 &&
   binary?.length >= manifest.meshes.roofs.positions.offset + manifest.meshes.roofs.positions.count * 4,
  trees: vegetation?.trees?.length,
  survey: vegetation?.survey?.length,
  district: district?.trees?.length
 };
 return Object.keys(layers).filter(name => !layers[name]);
}

function elevation(g, x, z) {
 const u = ((x - g.minX) / g.width) * (g.columns - 1);
 const v = ((z - g.minZ) / g.depth) * (g.rows - 1);
 const i = Math.min(g.columns - 2, Math.floor(u)),
  j = Math.min(g.rows - 2, Math.floor(v));
 const row = k => g.heights[k * g.columns + i] * (1 - (u - i)) + g.heights[k * g.columns + i + 1] * (u - i);
 return row(j) * (1 - (v - j)) + row(j + 1) * (v - j);
}

// Bucket nearby segments and triangles, and water edges by scan line for even-odd crossings.
const cell = n => Math.floor(n / 32);
function index() {
 const cells = new Map();
 return {
  add(points, margin, item) {
   const xs = points.map(p => p[0]),
    zs = points.map(p => p[1]);
   for (let i = cell(Math.min(...xs) - margin); i <= cell(Math.max(...xs) + margin); i++)
    for (let j = cell(Math.min(...zs) - margin); j <= cell(Math.max(...zs) + margin); j++) {
     const key = i + ',' + j;
     if (!cells.has(key)) cells.set(key, []);
     cells.get(key).push(item);
    }
  },
  at: (x, z) => cells.get(cell(x) + ',' + cell(z)) ?? []
 };
}

function waterTest(ring) {
 const edges = index();
 ring.forEach(([x, z], i) => {
  const [u, v] = ring[(i + 1) % ring.length];
  if (v !== z)
   edges.add(
    [
     [0, z],
     [0, v]
    ],
    0,
    {x, z, u, v}
   );
 });
 return (a, b) => {
  let wet = false;
  for (const {x, z, u, v} of edges.at(0, b)) if (z > b !== v > b && a < x + ((b - z) * (u - x)) / (v - z)) wet = !wet;
  return wet;
 };
}

// Nominal half widths as in clear-trunks.py, in metres.
const widths = {
 motorway: 3.5,
 primary: 3.5,
 secondary: 3.5,
 tertiary: 3,
 residential: 2.63,
 service: 1.7,
 cycleway: 1.5,
 path: 0.83,
 footway: 1,
 pedestrian: 1,
 steps: 1
};
function roadRadius(road) {
 return road.id === 43141407 ? 2.1 : (widths[road.kind.split('_link')[0]] ?? 2.1);
}
function distance(x, z, [[a, b], [u, v]]) {
 const dx = u - a,
  dz = v - b;
 const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
 return Math.hypot(x - a - t * dx, z - b - t * dz);
}
function side([a, b], [u, v], x, z) {
 return (u - a) * (z - b) - (v - b) * (x - a);
}
function under(x, z, [a, b, c]) {
 const signs = [side(a, b, x, z), side(b, c, x, z), side(c, a, x, z)];
 return Math.min(...signs) >= 0 || Math.max(...signs) <= 0;
}

export function diagnose({geo, core, manifest, binary, vegetation, district}) {
 const {
  terrain,
  origin: [east, north, datum]
 } = geo;
 const findings = [],
  buildings = [],
  trees = [],
  roads = [];
 const location = (x, z) => ({x: round(x), z: round(z), east: round(east + x), north: round(north - z)});
 const roofs = index(),
  segments = index(),
  water = geo.water.map(waterTest);
 const {offset, count} = manifest.meshes.roofs.positions;
 const positions = new Float32Array(binary.buffer, binary.byteOffset + offset, count);
 for (const {id, meshes, bounds} of manifest.buildings) {
  if (id.endsWith('-posts')) continue;
  const {firstVertex, vertexCount} = meshes.roofs;
  let peak = null;
  const triangles = [];
  for (let i = 3 * firstVertex; i < 3 * (firstVertex + vertexCount); i += 9) {
   const triangle = [];
   for (let k = i; k < i + 9; k += 3) {
    const x = positions[k],
     z = positions[k + 2],
     roof = positions[k + 1] + datum;
    triangle.push([x, z]);
    if (!contains(terrain, x, z)) continue;
    const ground = elevation(contains(core, x, z) ? core : terrain, x, z);
    const height = roof - ground;
    if (!peak || height > peak.height) peak = {...location(x, z), height, roof: round(roof), ground: round(ground)};
   }
   if (side(triangle[0], triangle[1], ...triangle[2]) === 0) continue;
   triangles.push(triangle);
   roofs.add(triangle, 0, {id, triangle});
  }
  if (!peak) {
   const [x, , z] = bounds;
   findings.push({kind: 'unmeasured', id, ...location(x, z)});
   continue;
  }
  const height = round(peak.height);
  if (peak.height < 2 || peak.height > 45) findings.push({kind: peak.height < 2 ? 'low' : 'high', id, ...peak, height});
  buildings.push({id, height, triangles});
 }
 for (const road of geo.roads) {
  if ([road.tunnel, road.bridge].some(value => value && value !== 'no')) continue;
  const radius = roadRadius(road);
  roads.push({...road, radius});
  for (let i = 1; i < road.points.length; i++) {
   const points = road.points.slice(i - 1, i + 1);
   segments.add(points, radius, {id: road.id, points, radius});
  }
 }
 function tree(x, z, source, node) {
  if (!contains(terrain, x, z)) return;
  const hits = new Set();
  const hit = (kind, id) => {
   const key = kind + id;
   if (hits.has(key)) return;
   hits.add(key);
   findings.push({kind, id, source, node, ...location(x, z)});
  };
  for (const {id, points, radius} of segments.at(x, z)) if (distance(x, z, points) <= radius) hit('road', id);
  for (const {id, triangle} of roofs.at(x, z)) if (under(x, z, triangle)) hit('building', id);
  water.forEach((inside, i) => {
   if (inside(x, z)) hit('water', i);
  });
  trees.push({x, z, flagged: hits.size > 0});
 }
 const nodes = vegetation.features.filter(f => f.kind === 'tree');
 const linked = new Set();
 vegetation.survey.forEach((row, i) => {
  if (row.length === 4) tree(row[0], row[1], 'survey/' + i);
  else {
   const j = row[0];
   linked.add(j);
   // Single-index rows reserve space for hand-placed trees.
   if (row.length === 3) tree(...vegetation.trees[j], 'survey/' + i, nodes[j]?.id);
  }
 });
 vegetation.trees.forEach(([x, z], i) => {
  if (!linked.has(i)) tree(x, z, 'trees/' + i, nodes[i]?.id);
 });
 district.trees.forEach(([x, z], i) => tree(x, z, 'district/' + i));
 return {terrain, core, water: geo.water, roads, buildings, trees, findings};
}

const palette = ['#f9c74f', '#f4a261', '#d6604d', '#8d3957', '#54224f'];
export function render({terrain, core, water, roads, buildings, trees, findings}) {
 const {minX, minZ, width, depth} = terrain;
 const path = points => 'M' + points.map(([x, z]) => round(x) + ',' + round(z)).join(' ');
 const rect = g => `<rect x="${g.minX}" y="${g.minZ}" width="${g.width}" height="${g.depth}"/>`;
 const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width + 160} ${depth + 740}" width="${width + 160}" height="${depth + 740}" font-family="Helvetica,Arial,sans-serif" fill="#163749" font-size="64">
 <rect width="100%" height="100%" fill="#fff"/>
 <text x="80" y="126" font-size="96" font-weight="bold">Neuchâtel · Roof height above ground</text>
 <text x="${width + 80}" y="122" text-anchor="end">LV95   /   North ↑</text>
 <g transform="translate(${80 - minX} ${210 - minZ})">
 <clipPath id="city">${rect(terrain)}</clipPath>
 <g clip-path="url(#city)">
 <g fill="#f2f1e9">${rect(terrain)}</g>
 <path fill="#9dd5ea" fill-rule="evenodd" d="${water.map(r => path(r) + 'Z').join('')}"/>`
 ];
 for (const {points, radius} of roads)
  svg.push(
   `<path fill="none" stroke="#758391" stroke-linecap="round" stroke-linejoin="round" stroke-width="${2 * radius}" d="${path(points)}"/>`
  );
 for (const {height, triangles} of buildings) {
  const color = palette[[6, 12, 20, 30, Infinity].findIndex(h => height < h)];
  svg.push(
   `<path fill="${color}" stroke="${color}" stroke-width=".25" d="${triangles.map(t => path(t) + 'Z').join('')}"/>`
  );
 }
 for (const {x, z, flagged} of trees)
  svg.push(`<circle cx="${x}" cy="${z}" r="${flagged ? 8 : 2.2}" fill="${flagged ? '#df0075' : '#237457'}"/>`);
 for (const {kind, x, z} of findings)
  if (['high', 'low', 'unmeasured'].includes(kind))
   svg.push(`<circle cx="${x}" cy="${z}" r="19" fill="none" stroke="#321cca" stroke-width="5"/>`);
 svg.push(`</g><g fill="none" stroke="#163749" stroke-width="6">${rect(terrain)}<g stroke-dasharray="28 18">${rect(core)}</g></g></g>
 <g transform="translate(80 ${depth + 335})">`);
 const keys = [...palette, '#758391', '#9dd5ea', '#237457', '#df0075', '#321cca'];
 ['&lt; 6 m', '6–12', '12–20', '20–30', '≥ 30', 'Road', 'Water', 'Tree', 'Trunk hit', 'Height flag'].forEach(
  (label, i) => {
   svg.push(
    `<rect x="${i * 590}" y="-55" width="75" height="56" fill="${keys[i]}"/><text x="${i * 590 + 100}">${label}</text>`
   );
  }
 );
 svg.push(`<path d="M0 100v45h500v-45" fill="none" stroke="#163749" stroke-width="14"/>
 <text x="560" y="150">500 m</text><text x="1200" y="150">Solid · 20 m terrain</text><text x="2600" y="150">Dashed · 4 m core</text>
 <text x="4350" y="150">${buildings.length} roofs · ${trees.length} trunks</text>
 <text y="300">© swisstopo  ·  © OpenStreetMap contributors (ODbL)  ·  openstreetmap.org/copyright</text>
 </g></svg>`);
 return svg.join('\n');
}

function main(output) {
 if (!output) throw new Error('Supply a new directory outside the project');
 const dir = join(realpathSync(dirname(resolve(output))), basename(resolve(output)));
 if (dir === root || dir.startsWith(root + sep)) throw new Error('Keep review files outside the project');
 mkdirSync(dir);
 const read = name => {
  const path = join(root, 'public/data', name);
  if (!existsSync(path)) return null;
  return name.endsWith('.bin') ? readFileSync(path) : JSON.parse(readFileSync(path, 'utf8'));
 };
 const data = {
  geo: read('geography.json'),
  core: read('terrain-core.json')?.terrain,
  manifest: read('buildings-manifest.json'),
  binary: read('buildings.bin'),
  vegetation: read('vegetation.json'),
  district: read('district.json')
 };
 const report = {missing: missing(data)};
 if (report.missing.length) process.exitCode = 1;
 else {
  const map = diagnose(data);
  report.counts = {
   buildings: map.buildings.length,
   roads: map.roads.length,
   water: map.water.length,
   trees: map.trees.length,
   flaggedTrees: map.trees.filter(t => t.flagged).length
  };
  report.hits = {};
  for (const {kind} of map.findings) report.hits[kind] = (report.hits[kind] ?? 0) + 1;
  writeFileSync(join(dir, 'city.svg'), render(map));
  report.findings = map.findings;
 }
 writeFileSync(join(dir, 'findings.json'), JSON.stringify(report, null, 2) + '\n');
 console.log(report.missing, report.counts, report.hits);
}
if (process.argv[1] && resolve(process.argv[1]) === here) main(process.argv[2]);
