// Local only. Release candidates live outside the checkout until reviewed.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {
 copyFileSync,
 existsSync,
 mkdirSync,
 mkdtempSync,
 readFileSync,
 realpathSync,
 renameSync,
 writeFileSync
} from 'node:fs';
import {basename, dirname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {createNetwork, permits} from '../src/moving/network/index.ts';
import {movement, streetPath} from '../src/moving/transn/motion.ts';
import {callPoint} from './transn-platforms.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const official = 'https://data.opentransportdata.swiss';
const reviewedWays = 'b77f3a1c089272eaf07635796b7950c19ff76fa1ba75758c94e81c56087128cf';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const dataPath = (base, name) => join(base, 'public', 'data', name + '.json');

function requireValue(value, message) {
 if (!value) throw Error(message);
}

function editionDay(version) {
 requireValue(/^\d{8}$/.test(version), 'Unsupported edition identifier');
 const iso = version.slice(0, 4) + '-' + version.slice(4, 6) + '-' + version.slice(6);
 const day = Date.parse(iso);
 requireValue(Number.isFinite(day) && new Date(day).toISOString().startsWith(iso), 'Invalid edition date');
 return day;
}

export function checkEdition(current, url, today) {
 requireValue(
  today >= current.first && today <= current.last,
  'Unsupported service year or expired local timetable. Review the annual rollover.'
 );
 const match =
  /^https:\/\/data\.opentransportdata\.swiss\/dataset\/[\da-f-]+\/resource\/[\da-f-]+\/download\/gtfs_fp(\d{4})_(\d{8})\.zip$/i.exec(
   url
  );
 requireValue(
  match && match[1] === current.last.slice(0, 4),
  'Unsupported official catalogue response or timetable year'
 );
 const version = match[2];
 const day = editionDay(version);
 requireValue(day >= editionDay(current.version), 'Catalogue is older than the local timetable. Refusing a downgrade.');
 const age = (Date.parse(today) - day) / 86400000;
 requireValue(age >= 0, 'Future edition. Check the Swiss date and catalogue.');
 return {version, url, age, newer: version !== current.version};
}

function latest(current) {
 const year = current.last.slice(0, 4);
 const today = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Zurich'}).format(new Date());
 const url = execFileSync(
  'curl',
  [
   '-q',
   '-fsSI',
   '--max-time',
   '40',
   '-o',
   '/dev/null',
   '-w',
   '%{redirect_url}',
   official + '/dataset/timetable-' + year + '-gtfs2020/permalink'
  ],
  {encoding: 'utf8'}
 ).trim();
 return checkEdition(current, url, today);
}

// Counts and trip IDs can change twice a week. Check invariants separately
// from the edition-specific snapshot fixtures in tests/unit.
export function validateCandidate(current, edition, data, routes, network) {
 requireValue(
  data.version === edition.version && routes.version === edition.version && data.sha256 === edition.sha256,
  'Mismatched timetable, archive or route edition'
 );
 requireValue(
  data.first === current.first &&
   data.last === current.last &&
   JSON.stringify(data.bounds) === JSON.stringify(current.bounds),
  'Unsupported service period or terrain change'
 );
 const lineSet = table => [...new Set(table.patterns.map(p => p.line + '/' + p.direction))].sort().join(',');
 requireValue(
  lineSet(data) === lineSet(current),
  'Unsupported line or direction change. Review the operator and network.'
 );
 requireValue(routes.indices.length === data.patterns.length && routes.paths.length, 'Incomplete path index');
 const paths = routes.paths.map(path => {
  const edges = path.edges.map(id => network.edges[id]);
  requireValue(
   edges.length &&
    edges.every(
     (e, i) => e && permits(e, 'bus') && (!i || network.next('bus', edges[i - 1], edges[i - 2]).includes(e))
    ),
   'Disconnected or forbidden bus path'
  );
  const length = edges.reduce((n, e) => n + e.length, 0);
  requireValue(
   path.marks.every((s, i) => Number.isInteger(s) && s >= 0 && s <= length * 100 + 1 && (!i || s > path.marks[i - 1])),
   'Invalid path distances'
  );
  return streetPath(path, network);
 });
 const days = (Date.parse(data.last) - Date.parse(data.first)) / 86400000 + 1;
 const valid = new Set();
 for (const [service, mask] of Object.entries(data.calendars)) {
  requireValue(
   mask.length === days && /^[01]+$/.test(mask) && mask.includes('1'),
   'Unsupported or empty service calendar'
  );
  valid.add(service);
 }
 const trips = new Map();
 for (const [i, p] of data.patterns.entries()) {
  const path = paths[routes.indices[i]];
  requireValue(
   path && path.marks.length === p.calls.length && p.calls.length >= 2 && p.destination && p.runs.length,
   'Missing pattern, calls, headsign or journeys'
  );
  let last = 0,
   inside = 0;
  for (const [j, [id, arrival, departure]] of p.calls.entries()) {
   const stop = data.stops[id];
   requireValue(
    stop?.name &&
     Number.isInteger(arrival) &&
     Number.isInteger(departure) &&
     arrival >= last &&
     departure >= arrival &&
     (j || arrival === 0),
    'Invalid stop or non-monotonic calls'
   );
   last = departure;
   if (!stop.inside) {
    requireValue(!j || j === p.calls.length - 1, 'Exterior call inside segment');
    continue;
   }
   inside++;
   const s = path.marks[j],
    point = path.point(s),
    target = callPoint(id, stop);
   requireValue(
    s >= path.from && s <= path.to && Math.hypot(point.x - target.x, point.z - target.z) < 25,
    'Unmatched core stop ' + id
   );
  }
  requireValue(
   inside && last > 0 && Number.isFinite(movement(path, p, data).end),
   'Unsupported journey duration or empty core'
  );
  for (const [start, service, id] of p.runs) {
   requireValue(
    id && valid.has(service) && Number.isInteger(start) && start >= 0 && start + last < 172800,
    'Unsupported calendar or journey time'
   );
   const end = start + p.calls.at(-1)[data.stops[p.calls.at(-1)[0]].inside ? 2 : 1];
   const segments = trips.get(id) ?? [];
   requireValue(
    segments.every(([a, b]) => end <= a || start >= b),
    'Overlapping split journey ' + id
   );
   segments.push([start, end]);
   trips.set(id, segments);
  }
 }
 requireValue(
  trips.size >= 0.9 * new Set(current.patterns.flatMap(p => p.runs.map(r => r[2]))).size,
  'Journey coverage dropped by more than 10%. Review before refreshing.'
 );
 return {trips: trips.size, patterns: data.patterns.length, paths: paths.length};
}

// Pin the actual matching inputs, ignoring the changing Overpass timestamp
// and incidental tags. Keep the full raw response hash in the manifest.
export function wayDigest(current, relations) {
 const rows = relations.elements
  .filter(r => current.patterns.some(p => p.line === r.tags.ref))
  .map(r => [r.id, r.tags.ref, r.members.filter(m => m.type === 'way' && !m.role.includes('platform')).map(m => m.ref)])
  .sort((a, b) => a[0] - b[0]);
 return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
}

export function stage(current, edition, options) {
 const target = resolve(options.stage);
 requireValue(!existsSync(target), 'Stage destination already exists. Choose a new directory.');
 const parent = realpathSync(dirname(target));
 requireValue(!(parent + sep).startsWith(root), 'Stage outside the checkout');
 const relations = resolve(options.relations);
 const relationHash = digest(relations);
 requireValue(
  wayDigest(current, read(relations)) === reviewedWays,
  'Unsupported route relation snapshot. Review changes before matching.'
 );
 const work = mkdtempSync(join(parent, '.transn-'));
 console.log('External working directory', work);
 const archive = join(work, 'feed.zip');
 execFileSync('curl', [
  '-q',
  '-fsSL',
  '--proto',
  '=https',
  '--max-time',
  '600',
  '--max-redirs',
  '3',
  '-o',
  archive,
  edition.url
 ]);
 const sha256 = digest(archive);
 if (!edition.newer) requireValue(sha256 === current.sha256, 'Archive changed under the same edition. Review source.');
 const candidate = join(work, 'candidate');
 const table = dataPath(candidate, 'transn'),
  routes = dataPath(candidate, 'transn-routes');
 mkdirSync(dirname(table), {recursive: true});
 const graph = dataPath(root, 'traffic-network');
 copyFileSync(graph, dataPath(candidate, 'traffic-network'));
 execFileSync(
  options.python ?? 'python3',
  [join(root, 'scripts/transn.py'), archive, '--sha256', sha256, '--output', table],
  {stdio: 'inherit'}
 );
 const audit = execFileSync(
  process.execPath,
  ['--experimental-strip-types', join(root, 'scripts/transn-routes.mjs'), relations],
  {cwd: candidate}
 );
 writeFileSync(join(candidate, 'legs.txt'), audit);
 const counts = validateCandidate(current, {...edition, sha256}, read(table), read(routes), createNetwork(read(graph)));
 const files = Object.fromEntries(
  [table, routes, dataPath(candidate, 'traffic-network')].map(path => [basename(path), digest(path)])
 );
 requireValue(relationHash === digest(relations), 'Route relations changed during staging');
 requireValue(files['traffic-network.json'] === digest(graph), 'Traffic network changed during staging');
 if (!edition.newer)
  for (const name of ['transn', 'transn-routes'])
   requireValue(files[name + '.json'] === digest(dataPath(root, name)), 'Same-edition rebuild differs for ' + name);
 const manifest = {...edition, sha256, relationHash, files, ...counts};
 writeFileSync(join(candidate, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
 renameSync(candidate, target);
 return manifest;
}

export function run(options, current = read(dataPath(root, 'transn'))) {
 const edition = latest(current);
 console.log('Local', current.version, '· official', edition.version, '·', edition.url);
 if (edition.age > 7)
  console.warn(
   'Source edition is ' + edition.age + ' days old. Check the official publication notices for delays or holidays.'
  );
 if (!edition.newer && !options.rebuild) {
  validateCandidate(
   current,
   current,
   current,
   read(dataPath(root, 'transn-routes')),
   createNetwork(read(dataPath(root, 'traffic-network')))
  );
  console.log('Current official edition. No replacement needed.');
  return 0;
 }
 if (edition.newer) console.warn('STALE local timetable. Refresh and release both files together.');
 if (!options.stage && !options.rebuild) return 2;
 requireValue(
  options.stage && options.relations,
  'Supply --stage NEW_EXTERNAL_DIRECTORY and --relations EXTERNAL_JSON'
 );
 console.log('Verified candidate', stage(current, edition, options));
 console.log('Review staged manifest and legs before replacing the two transN JSON files. Local data unchanged.');
 return edition.newer ? 2 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 try {
  const {values} = parseArgs({
   options: {stage: {type: 'string'}, relations: {type: 'string'}, python: {type: 'string'}, rebuild: {type: 'boolean'}}
  });
  process.exitCode = run(values);
 } catch (error) {
  console.error('Refresh blocked. Freshness or candidate integrity could not be verified.', error.message);
  process.exitCode = 1;
 }
}
