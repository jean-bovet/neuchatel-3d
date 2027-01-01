import {readFileSync} from 'node:fs';
import {createServer} from 'vite';
import {grid, level, probes, span} from './history-audit-geometry.mjs';

const phone = process.argv.includes('--phone');
const read = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
// Tag index ranges in memory. Leave the renderer, including clipping and
// triangulation of the stadium links, in charge of geometry.
const server = await createServer({
 configFile: false,
 server: {middlewareMode: true, ws: false, hmr: false, watch: null},
 optimizeDeps: {noDiscovery: true},
 plugins: [
  {
   name: 'audit',
   enforce: 'pre',
   transform(source, id) {
    if (id.endsWith('/data/cityData.ts'))
     return `import {readFileSync} from 'node:fs';
 export const cityJson=path=>JSON.parse(readFileSync('public'+path));
 export const cityData=async path=>new Response(readFileSync('public'+path));`;
    if (id.endsWith('/streets/network.ts')) {
     const code = source
      .replace('export function network(', 'export const ranges:any[]=[]; export function network(')
      .replace(
       'const size = widths[kind];',
       `ranges.push({first:indices.length,id:id??(kind+':'+points[0]+':'+observed),name:way.name,kind,bridge:!!bridge,tunnel:!!tunnel});
 const size = widths[kind];`
      )
      .replace(
       'if (ground && drape) {',
       `if (ground && drape) {
 ranges.push({first:indices.length,id:'link:'+id+':'+from,kind:'residential'});`
      )
      .replace("else draw({kind: 'residential',", "else draw({name:'link:'+id+':'+from,kind: 'residential',");
     if (code.split('ranges.push').length !== 3 || !code.includes("name:'link:'"))
      throw Error('Update audit network markers');
     return code;
    }
   }
  }
 ]
});
const load = file => server.ssrLoadModule('/src/' + file + '.ts');
try {
 const {loadDistricts} = await load('data/geography');
 const {createShore} = await load('history/shore/shore');
 const {createStreets} = await load('history/streets/streets');
 const {ranges} = await load('history/streets/network');
 const {createBlocks} = await load('history/blocks/blocks');
 const g = read('geography');
 await loadDistricts(g, read);
 g.coreTerrain = read('terrain-core').terrain;
 const shore = createShore(g, phone);
 const streets = await createStreets(g, shore.height, shore.formed, phone, undefined, {trees: []}, shore.ground);
 const geometry = streets.roads.children[0].geometry;
 const {buildings} = await createBlocks(g, shore.height, shore.formed, phone, new AbortController().signal);
 const records = read('buildings-manifest').buildings;
 const owners = [];
 for (const record of records) {
  const {firstVertex, vertexCount} = record.meshes.roofs;
  for (let i = firstVertex; i < firstVertex + vertexCount; i += 3) owners[i / 3] = record;
 }
 const {roads} = await load('history/waterfront/trace');
 let archive = 0;
 for (const way of ranges) {
  if (way.name?.startsWith('link:')) way.id = way.name;
  if (way.kind === 'archive') way.id = 'archive:' + roads[archive++][1];
 }
 const windows = {
  city: [-Infinity, -Infinity, Infinity, Infinity],
  town: [-250, -300, 250, 0],
  port: [-50, -300, 650, 200],
  maladiere: [650, -800, 1450, -200],
  station: [120, -950, 840, -500]
 };
 const inside = ({x, z}, [a, b, c, d]) => x >= a && x < c && z >= b && z < d;
 const points = Array.from(probes(geometry, ranges));
 const coverage = {};
 for (const [name, bounds] of Object.entries(windows)) {
  const subset = points.filter(p => !p.offset && inside(p, bounds) && (name !== 'port' || !inside(p, windows.town)));
  coverage[name] = {
   routes: new Set(subset.map(p => p.way.id)).size,
   rail: new Set(subset.filter(p => p.kind === 'rail').map(p => p.way.id)).size,
   metres: Math.round(subset.reduce((a, p) => a + p.length, 0))
  };
 }
 console.error('probes', points.length, coverage);
 const intersect = grid(points);
 intersect(shore.water.children[0].geometry, p => {
  p.lake = true;
 });
 for (const mesh of shore.terrain.children.slice(1, 4)) {
  intersect(mesh.geometry, (p, a, y) => {
   if (p.lake && y() > 0) (p.landings ??= []).push({mesh, top: y()});
  });
 }
 const river = shore.terrain.children.at(-1).geometry;
 intersect(river, (p, a, y) => {
  const color = river.attributes.color;
  if (color.getZ(a) > color.getX(a)) p.river = y();
  else p.deck = true;
 });
 const roofs = buildings.children.slice(3, 6);
 if (roofs[0].geometry.attributes.position.count !== owners.length * 3) throw Error('Check roof batches');
 for (const [batch, mesh] of roofs.entries()) {
  const {timeline: t} = mesh.geometry.attributes;
  intersect(mesh.geometry, (p, a, y) => {
   const record = batch === 0 ? owners[a / 3] : null;
   const base = t.getX(a),
    start = t.getY(a),
    end = t.getZ(a),
    retire = t.itemSize === 4 ? t.getW(a) : 0;
   const id = record?.id ?? [batch === 1 ? 'port' : 'lost', base.toFixed(4), start, end, retire].join(':');
   const roof = {
    id,
    base,
    start,
    end,
    retire,
    y: y(),
    open: record && !record.meshes.walls.vertexCount,
    platform: batch === 1 && end === 1924 && retire === 1936
   };
   (p.roofs ??= []).push(roof);
  });
 }
 const desor = points.filter(p => p.way.id === 'link:26198069:1850' && p.x < 956);
 const candidates = points.filter(p => p.lake || p.river || p.roofs || p.way.id === 'link:26198069:1850');
 grid(candidates)(shore.ground, (p, a, y) => {
  p.ground = y;
 });
 console.error('candidates', candidates.length);
 const cases = new Map();
 const round = x => Math.round(x * 100) / 100;
 function hit(p, target, type, year, delta, width) {
  const id = [p.way.id, target, type, p.offset ? 'side' : 'axis'].join('/');
  let row = cases.get(id);
  if (!row) {
   row = {id, name: p.way.name, kind: p.kind, ranges: [], peak: 0, maxWidth: 0};
   cases.set(id, row);
  }
  const last = row.ranges.at(-1);
  if (!last || year - last[1] > 0.501) row.ranges.push([year, year]);
  else last[1] = year;
  if (row.year !== year) {
   row.year = year;
   row.length = 0;
  }
  row.length += p.length;
  row.maxWidth = Math.max(row.maxWidth, round(width));
  if (row.length > row.peak)
   Object.assign(row, {
    peak: row.length,
    at: year,
    x: round(p.x),
    z: round(p.z),
    chain: round(p.d),
    height: round(p.y),
    delta: round(delta),
    width: round(width)
   });
 }
 const years = Array.from({length: 508}, (_, i) => 1769 + i / 2).concat(2022.99, 2023);
 for (const year of years) {
  shore.update(year);
  if (year === 1850 && process.argv.includes('--check')) {
   const gap = desor.map(p => p.y - p.ground?.());
   if (!gap.length || !gap.every(h => h > 0.06 && h < 0.07))
    throw Error('Desor road clearance in metres: ' + Math.min(...gap) + ' to ' + Math.max(...gap));
   console.error('Desor clearance', gap.length, Math.min(...gap), Math.max(...gap));
  }
  for (const p of candidates) {
   const width = 2 * span(p, year);
   if (width <= 2 * p.offset) continue;
   const ground = p.ground?.() ?? -Infinity;
   if (p.lake && ground < 0.05 && p.y > 0.05) {
    const landing = p.landings?.some(({mesh, top}) => mesh.position.y + top > 0.05);
    hit(p, 'lake', p.way.bridge ? 'bridge' : landing ? 'landing' : 'water', year, p.y - 0.05, width);
   }
   if (p.river && year < 1843)
    hit(p, 'seyon', p.deck ? 'deck' : p.y < p.river ? 'submerged' : 'river', year, p.y - p.river, width);
   if (!p.roofs) continue;
   const seen = new Set();
   for (const roof of p.roofs) {
    const top = level(roof, year);
    if (top === -Infinity) continue;
    const delta = top - p.y;
    const type = roof.platform
     ? 'platform'
     : roof.open
       ? 'canopy'
       : p.way.bridge
         ? 'bridge'
         : p.y < ground - 0.1
           ? 'buried'
           : delta < 0
             ? 'above'
             : delta < 2
               ? 'low'
               : 'roof';
    const key = roof.id + type;
    if (!seen.has(key)) hit(p, roof.id, type, year, delta, width);
    seen.add(key);
   }
  }
 }
 const rows = [...cases.values()]
  .map(({year, length, ...row}) => ({...row, peak: round(row.peak)}))
  .sort((a, b) => b.peak - a.peak);
 const counts = {axis: {}, side: {}};
 for (const row of rows) {
  const [, , type, line] = row.id.split('/');
  counts[line][type] = (counts[line][type] ?? 0) + 1;
 }
 console.log(
  JSON.stringify(
   {
    phone,
    coverage,
    counts,
    triangles: geometry.index.count / 3,
    probes: points.length,
    tunnels: ranges.filter(r => r.tunnel).map(r => r.id),
    rows
   },
   null,
   1
  )
 );
 if (process.argv.includes('--check')) {
  const regressions = rows.filter(({id}) =>
   /^(archive:|link:26198069:1850\/)|^(31976948|51571978|1082406434|1245038653|995325065|948721162)\/lost:/.test(id)
  );
  const sampled = new Set(points.map(p => p.way.id));
  for (const id of [
   'link:26198069:1850',
   31976948,
   51571978,
   1082406434,
   1245038653,
   995325065,
   948721162,
   ...roads.map(([, first]) => 'archive:' + first)
  ]) {
   if (!sampled.has(id)) throw Error('Missing route ' + id);
  }
  if (regressions.length) throw Error('Check corrected routes: ' + regressions.map(r => r.id).join(', '));
 }
} finally {
 await server.close();
}
