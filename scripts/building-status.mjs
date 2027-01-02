// npm run buildings: joins the hand-kept lists (docs/notes/buildings.json, building-dates.json
// and demolished.json) to the survey, its register dates and the official addresses, and writes public/data/building-status.json
// for the coverage map (buildings.html). See docs/buildings.md.
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = name => JSON.parse(readFileSync(join(root, name), 'utf8'));
export const target = join(root, 'public/data/building-status.json');

/** The order is the number stored in each row. */
export const states = ['todo', 'done', 'progress', 'partly', 'waiting'];

// An address point can stand on the doorstep, up to this many decimetres outside the roof.
const doorstep = 30;

function outline(path) {
 return [...path.matchAll(/M(-?\d+) ?(-?\d+)l([^Z]*)Z/g)].map(([, x, y, steps]) => {
  const ring = [[+x, +y]];
  const values = steps.match(/-?\d+/g).map(Number);
  for (let i = 0; i < values.length; i += 2) {
   const [a, b] = ring.at(-1);
   ring.push([a + values[i], b + values[i + 1]]);
  }
  return ring;
 });
}

/** Zero inside the roof, otherwise the distance to its edge. */
function distance(rings, x, y) {
 let inside = false;
 let nearest = Infinity;
 for (const ring of rings)
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
   const [a, b] = ring[i];
   const [c, d] = ring[j];
   if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
   const length = (c - a) ** 2 + (d - b) ** 2 || 1;
   const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / length));
   nearest = Math.min(nearest, Math.hypot(x - a - t * (c - a), y - b - t * (d - b)));
  }
 return inside ? 0 : nearest;
}

// The register gives 105 buildings the year 1902 and 29 the year 1900, among them
// some known to be far older. Keep only the period. See docs/buildings.md.
const fillers = [1900, 1902];
const beforeRegister = 1;

/** "1835", "1784–1790", "≤1769" for that year or earlier, ">1946" for later. */
const dated = /^(?:[≤>]?\d{4}|\d{4}–\d{4})$/;
function checkDate(date, where) {
 if (!dated.test(date)) throw Error(`${where}: cannot read the date ${date}`);
 const [from, to] = date.split('–').map(Number);
 if (to !== undefined && to <= from) throw Error(`${where}: ${date} runs backwards`);
}

/** Rectangles and circles in local decimetres, as an SVG path. Angles are degrees north of east. */
function footprint(parts) {
 return parts
  .map(([x, z, length, depth, angle]) => {
   const n = value => Math.round(value * 10);
   if (!depth) {
    const r = n(length / 2);
    return `M${n(x) - r} ${n(z)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
   }
   const c = Math.cos((angle * Math.PI) / 180) / 2;
   const s = Math.sin((angle * Math.PI) / 180) / 2;
   const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
   ].map(([u, v]) => [n(x + u * length * c + v * depth * s), n(z - u * length * s + v * depth * c)].join(' '));
   return `M${corners.join('L')}Z`;
  })
  .join('');
}

/** Every surveyed building, in the order of the roofs in history-ages.json. */
export function joinBuildings() {
 const roofs = read('public/data/history-ages.json').roofs;
 const survey = read('public/data/buildings-manifest.json').buildings.filter(b => !b.id.endsWith('-posts'));
 if (survey.length !== roofs.length) throw Error('The roof outlines and the survey differ');
 const buildings = survey.map((b, i) => {
  const rings = outline(roofs[i][1]);
  const xs = rings.flat().map(p => p[0]);
  const ys = rings.flat().map(p => p[1]);
  return {
   id: b.id.slice(3, 11),
   rings,
   box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
   addresses: [],
   state: 'todo'
  };
 });
 const byId = new Map(buildings.map(b => [b.id, b]));
 if (byId.size !== buildings.length) throw Error('Two buildings share the first eight characters of their id');

 const streets = read('public/data/addresses.json');
 const unmatched = [];
 for (const [street, entries] of Object.entries(streets))
  for (const [number, east, south] of entries) {
   const x = east * 10;
   const y = south * 10;
   const near = buildings
    .filter(
     ({box}) => x >= box[0] - doorstep && y >= box[1] - doorstep && x <= box[2] + doorstep && y <= box[3] + doorstep
    )
    .map(b => [distance(b.rings, x, y), b])
    .filter(([d]) => d <= doorstep)
    .sort((a, b) => a[0] - b[0]);
   const inside = near.filter(([d]) => d === 0);
   const matches = inside.length ? inside : near.slice(0, 1);
   if (!matches.length) unmatched.push(`${street} ${number}`);
   for (const [, b] of matches) b.addresses.push([street, number]);
  }
 const byNumber = new Intl.Collator('fr', {numeric: true});
 for (const b of buildings) b.addresses.sort((p, q) => byNumber.compare(p[0], q[0]) || byNumber.compare(p[1], q[1]));

 const seen = new Set();
 for (const {id, address, state, issue} of read('docs/notes/buildings.json')) {
  const b = byId.get(id);
  if (!b) throw Error(`docs/notes/buildings.json: no surveyed building ${id} (${address})`);
  if (seen.has(id)) throw Error(`docs/notes/buildings.json: ${id} (${address}) is listed twice`);
  if (!states.includes(state) || state === 'todo') throw Error(`docs/notes/buildings.json: unknown state ${state}`);
  if (issue !== undefined && !Number.isInteger(issue)) throw Error(`docs/notes/buildings.json: bad issue for ${id}`);
  seen.add(id);
  Object.assign(b, {state, issue});
  if (!b.addresses.length) b.name = address;
 }

 // The register's year or period, unless a documented date corrects it.
 read('public/data/time-blocks.json').forEach((date, i) => {
  buildings[i].built = fillers.includes(date) ? beforeRegister : date;
 });
 const corrected = new Set();
 for (const {id, address, built, source} of read('docs/notes/building-dates.json')) {
  const where = `docs/notes/building-dates.json: ${id} (${address})`;
  const b = byId.get(id);
  if (!b || !source || corrected.has(id)) throw Error(`${where} is unknown, listed twice or has no source`);
  checkDate(built, where);
  corrected.add(id);
  Object.assign(b, {built, source});
 }
 const demolished = read('docs/notes/demolished.json');
 for (const {name, built, demolished: gone, source} of demolished) {
  const where = `docs/notes/demolished.json: ${name}`;
  if (!source) throw Error(`${where} has no source`);
  for (const date of [built, gone]) if (date) checkDate(date, where);
 }
 return {buildings, unmatched, demolished};
}

/**
 * Compact rows: state, issue (0 for none), then street index and number pairs, or a name.
 * `built` follows the same order: a register period up to 13, a year, or a documented date as text.
 */
export function statusFile({buildings, demolished}) {
 const streets = [...new Set(buildings.flatMap(b => b.addresses.map(a => a[0])))].sort((a, b) =>
  a.localeCompare(b, 'fr')
 );
 const index = new Map(streets.map((name, i) => [name, i]));
 const rows = buildings.map(b => [
  states.indexOf(b.state),
  b.issue ?? 0,
  ...(b.name ? [b.name] : b.addresses.flatMap(([street, number]) => [index.get(street), number]))
 ]);
 const {survey} = read('public/data/history-ages.json');
 return (
  JSON.stringify({
   source:
    '© swisstopo, official directory of building addresses. Federal Statistical Office, Federal Register of Buildings and Dwellings',
   survey,
   streets,
   rows,
   built: buildings.map(b => b.built),
   sources: Object.fromEntries(buildings.flatMap((b, i) => (b.source ? [[i, b.source]] : []))),
   demolished: demolished.map(d => [
    d.name,
    d.built ?? '',
    d.demolished ?? '',
    d.moved ? 1 : 0,
    d.source,
    footprint(d.at)
   ])
  }) + '\n'
 );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
 const joined = joinBuildings();
 writeFileSync(target, statusFile(joined));
 const addressed = joined.buildings.filter(b => b.addresses.length || b.name);
 for (const state of states) console.log(state.padEnd(9), addressed.filter(b => b.state === state).length);
 const dates = joined.buildings.filter(b => b.addresses.length).map(b => b.built);
 console.log(
  `dates: ${dates.filter(d => typeof d === 'string').length} documented, ${dates.filter(d => d > 13).length} years,`,
  `${dates.filter(d => d > 0 && d <= 13).length} periods, ${dates.filter(d => d === 0).length} unknown`
 );
 console.log('demolished', joined.demolished.length);
 console.log('no address', joined.buildings.length - addressed.length);
 console.log('addresses without a building', joined.unmatched.length);
}
