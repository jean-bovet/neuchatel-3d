import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';

// One committed file holds every limit. A check fails above its limit and
// reports when a limit has become loose enough to tighten.
const path = 'perf-budgets.json';
export const budgets = JSON.parse(readFileSync(path, 'utf8'));
export const update = process.argv.includes('--update');
const feature = process.env.FEATURE_BRANCH === '1' && !process.env.CI;
if (feature && update) throw Error('Record budgets on the combined build, without FEATURE_BRANCH');
export const phoneSkies = process.env.VITE_PHONE_SKIES === '1';
export const phoneDetail = process.env.VITE_PHONE_DETAIL === '1';
export const detailScript = 'assets/phoneWorker.js';
if (update && (phoneSkies || Object.keys(budgets.phoneSkies.bytes).some(path => existsSync('dist/' + path))))
 throw Error('Rebuild without VITE_PHONE_SKIES before updating default budgets');
export const save = () => writeFileSync(path, JSON.stringify(budgets, null, 1) + '\n');
// A round number, rounded down but never below half the headroom.
export function withHeadroom(value, share) {
 const top = Math.ceil(value * (1 + share)),
  room = (top - value) / 2;
 if (room < 1) return top;
 const power = 10 ** Math.floor(Math.log10(room)),
  step = [5, 2, 1].find(n => n * power <= room) * power;
 return Math.floor(top / step) * step;
}
/** The limit an update records. One that still holds stays, so only failing lines change.
 * One that fails grows from the old limit, not from the measurement: two branches that
 * grow the same file a little then record the same line, and Git merges them.
 * One that became 6 % too high for a size, or 10 % for a frame count, is tightened. */
export function nextLimit(value, share, limit, cap = Infinity) {
 if (value <= limit && limit <= value * (1 + Math.min(3 * share, 0.1))) return Math.min(limit, cap);
 const next = withHeadroom(limit, share);
 return Math.min(value > limit && value <= next ? next : withHeadroom(value, share), cap);
}
// Vite adds a content hash to the files it emits under assets/.
export const stable = name => (name.startsWith('assets/') ? name.replace(/-[\w-]{8}(?=\.\w+$)/, '') : name);
if (
 update &&
 (phoneDetail ||
  (existsSync('dist/assets') && readdirSync('dist/assets').some(name => stable('assets/' + name) === detailScript)))
)
 throw Error('Rebuild without VITE_PHONE_DETAIL before updating default budgets');

const pending = [],
 failures = [],
 loose = [];
// Only the two daytime panoramas change on first load. Night stays on demand.
export function phoneSkyStartup(standard) {
 const replace = new Set(['assets/belfast_sunset_puresky_2k.hdr', 'assets/kloppenheim_06_puresky_2k.hdr']);
 const files = standard.files.map(name => (replace.has(name) ? 'phone/' + name.replace(/\.hdr$/, '.webp') : name));
 return {files, limits: {...standard.limits, bytes: Math.min(standard.limits.bytes, budgets.phoneSkies.startupBytes)}};
}

export function unexpectedDownloads(names, expected, strict) {
 const problems = [];
 for (const name of names) if (!expected.includes(name)) problems.push(name + ' is a new download');
 if (strict) for (const name of expected) if (!names.includes(name)) problems.push(name + ' was not downloaded');
 return problems;
}
/** Compare measured values with their limits, or record new limits. */
export function gate(
 section,
 measured,
 headroom,
 limits = {},
 recording = update,
 problems = failures,
 defer = feature ? pending : null
) {
 // `--update` never raises a limit above an approved cap.
 const compressed = section === 'Compressed script bytes';
 const caps = {...budgets.caps?.[section]};
 if (recording)
  for (const [key, value] of Object.entries(measured))
   if (value > caps[key]) problems.push(`${section} · ${key}: ${value} exceeds the approved cap ${caps[key]}`);
 if (recording)
  return Object.fromEntries(
   Object.entries(measured).map(([key, value]) => [key, nextLimit(value, headroom, limits[key], caps[key])])
  );
 for (const [key, value] of Object.entries(measured)) {
  const limit = key in caps && key in limits ? Math.min(limits[key], caps[key]) : limits[key];
  if (limit === undefined) problems.push(`${section} · ${key}: ${value} has no budget`);
  else if (value > limit) {
   // Only routine growth within one normal recording step can wait.
   const routine = compressed
    ? key === 'assets/index.css'
    : section === 'Built file bytes' && ['assets/index.js', 'assets/index.css', 'whats-new.json'].includes(key);
   const list = defer && routine && !(key in caps) && value <= withHeadroom(limit, headroom) ? defer : problems;
   list.push(`${section} · ${key}: ${value} exceeds ${limit} (+${(100 * (value / limit - 1)).toFixed(1)} %)`);
  } else if (value < limit * 0.9) loose.push(`${section} · ${key}: ${value} is well under ${limit}`);
 }
 for (const key of Object.keys(limits))
  if (!(key in measured)) loose.push(`${section} · ${key}: budgeted but no longer present`);
 return limits;
}
export const fail = message => failures.push(message);
const triangles = plan =>
 Object.values(plan?.batches ?? {}).reduce((sum, batch) => sum + batch.indices / 3, 0) +
 (plan?.terrace ? triangles(plan.terrace) : 0);
/** Per landmark of the unpacked architecture.pack: the triangles drawn at every distance
 * (its main parts, without paving) and the others: the near-only ones (`k.fine`) and, for a
 * front with a light version, the body that version replaces beyond 430 m. */
export function landmarkTriangles(pack) {
 const {places} = JSON.parse(pack.subarray(4, 4 + pack.readUInt32LE(0)));
 return Object.fromEntries(
  Object.entries(places).map(([id, place]) => [
   id,
   place.light
    ? [triangles(place.light), triangles(place) + triangles(place.close)]
    : [triangles(place), triangles(place.close)]
  ])
 );
}
/** The landmarks whose always-drawn triangles grew the most since the limits were recorded. */
export const grownLandmarks = (counts, recorded = {}, most = 5) =>
 Object.entries(counts)
  .map(([id, count]) => [id, count, recorded[id]])
  .filter(([, count, old = 0]) => count > old)
  .sort((a, b) => b[1] - (b[2] ?? 0) - (a[1] - (a[2] ?? 0)))
  .slice(0, most)
  .map(([id, count, old]) =>
   old === undefined ? `${id} +${count} (new)` : `${id} +${count - old} (${old} → ${count})`
  )
  .join(', ');
/** Limit the always-drawn landmark triangles, city-wide and for the heaviest landmark.
 * The counts stored beside the limits date from when the limits were recorded. */
export function gateLandmarks(triangles, old = {}, recording = update, problems = failures) {
 const counts = Object.fromEntries(Object.entries(triangles).map(([id, [always]]) => [id, always])),
  values = Object.values(counts),
  measured = {'(all)': values.reduce((a, b) => a + b, 0), '(heaviest)': Math.max(0, ...values)},
  found = [];
 const limits = gate('Always-drawn landmark triangles', measured, 0.02, old.limits, recording, found);
 if (found.length)
  problems.push(
   found.join('\n') +
    '\n Grew the most since the limit was recorded: ' +
    (grownLandmarks(counts, old.counts) || 'no landmark') +
    '.\n Put small parts inside k.fine(...), see docs/adding-to-the-city.md. Every landmark: node scripts/check-budgets.mjs --landmarks'
  );
 return JSON.stringify(limits) === JSON.stringify(old.limits) ? old : {limits, counts};
}
export function report(name) {
 for (const line of pending) console.log('to record at integration ·', line);
 if (update && !failures.length) {
  save();
  console.log(name, 'budgets recorded in', path);
  return;
 }
 for (const line of loose) console.log('Can tighten ·', line);
 if (loose.length)
  console.log(
   'Tighten with: node ' + (name === 'check-budgets' ? 'scripts/' : 'tests/browser/') + name + '.mjs --update'
  );
 if (failures.length) {
  console.error(failures.join('\n'));
  console.error(
   `${failures.length} budget failure(s). Fix the regression, or record a justified new limit with --update.`
  );
  process.exitCode = 1;
 } else if (!pending.length) console.log(name, 'within budget');
}
