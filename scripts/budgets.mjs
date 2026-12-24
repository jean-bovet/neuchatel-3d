import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';

// One committed file holds every limit. A check fails above its limit and
// reports when a limit has become loose enough to tighten.
const path = 'perf-budgets.json';
export const budgets = JSON.parse(readFileSync(path, 'utf8'));
export const update = process.argv.includes('--update');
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
// Pages builds with the Node.js from nodejs.org, which carries its own zlib. A Node.js that uses
// the system zlib, such as Homebrew's, packs the same data up to 1.7 % smaller, and the whole
// site 0.06 % smaller. Such a Node.js keeps a reserve, so a check that passes here passes on Pages.
const systemZlib = !!process.config.variables.node_shared_zlib;
export const pagesReserve = name => (!systemZlib ? 0 : name === '(total)' ? 0.002 : 0.02);

// Vite adds a content hash to the files it emits under assets/.
export const stable = name => (name.startsWith('assets/') ? name.replace(/-[\w-]{8}(?=\.\w+$)/, '') : name);
if (
 update &&
 (phoneDetail ||
  (existsSync('dist/assets') && readdirSync('dist/assets').some(name => stable('assets/' + name) === detailScript)))
)
 throw Error('Rebuild without VITE_PHONE_DETAIL before updating default budgets');

const failures = [],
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
 reserve = () => 0,
 recording = update,
 problems = failures
) {
 // `--update` never raises a limit above an approved cap.
 const caps = budgets.caps?.[section] ?? {};
 const onPages = ([key, value]) => [key, Math.ceil(value * (1 + reserve(key)))];
 // Count the reserve too, or the limit it saves would fail the next check.
 if (recording)
  for (const [key, value] of Object.entries(measured))
   if (onPages([key, value])[1] > caps[key])
    problems.push(
     `${section} · ${key}: ${value}${value > caps[key] ? '' : ` with the ${100 * reserve(key)} % kept for the Pages build`} exceeds the approved cap ${caps[key]}`
    );
 if (recording)
  return Object.fromEntries(
   Object.entries(measured)
    .map(onPages)
    .map(([key, value]) => [key, nextLimit(value, headroom, limits[key], caps[key])])
  );
 for (const [key, value] of Object.entries(measured)) {
  const limit = key in caps && key in limits ? Math.min(limits[key], caps[key]) : limits[key];
  if (limit === undefined) problems.push(`${section} · ${key}: ${value} has no budget`);
  else if (value <= limit && onPages([key, value])[1] > limit)
   problems.push(
    `${section} · ${key}: ${value} is within the ${100 * reserve(key)} % kept for the Pages build of ${limit}`
   );
  else if (value > limit)
   problems.push(`${section} · ${key}: ${value} exceeds ${limit} (+${(100 * (value / limit - 1)).toFixed(1)} %)`);
  else if (value < limit * 0.9) loose.push(`${section} · ${key}: ${value} is well under ${limit}`);
 }
 for (const key of Object.keys(limits))
  if (!(key in measured)) loose.push(`${section} · ${key}: budgeted but no longer present`);
 return limits;
}
export const fail = message => failures.push(message);
export function report(name) {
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
 } else console.log(name, 'within budget');
}
