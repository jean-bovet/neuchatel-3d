// What is left of the weekly Claude and Codex allowances, for a long building run.
//   node scripts/agent-credits.mjs                         both, as a table
//   node scripts/agent-credits.mjs --json
//   node scripts/agent-credits.mjs --may claude --stop 80  exit 0 while Claude may go on, 1 when not
// Claude reports its use with every answer, so this asks for one word. Codex
// writes its own into its session files. Neither number is an estimate.
import {spawnSync} from 'node:child_process';
import {closeSync, fstatSync, openSync, readdirSync, readSync, statSync} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import {join} from 'node:path';

const option = name => {
 const at = process.argv.indexOf('--' + name);
 return at < 0 ? undefined : process.argv[at + 1];
};
const now = Date.now();
const unknown = why => ({used: null, why});

/** The JSON objects in some lines. A line cut short is left out. */
function* objects(text) {
 for (const line of text.split('\n')) {
  try {
   yield JSON.parse(line);
  } catch {}
 }
}

function claude() {
 const {stdout, error} = spawnSync(
  'claude',
  ['-p', '--model', 'haiku', '--max-turns', '1', '--output-format', 'stream-json', '--verbose'],
  {input: 'Reply with the single word ok.', encoding: 'utf8', timeout: 50_000, cwd: tmpdir()}
 );
 if (error) return unknown(error.message);
 let info;
 for (const o of objects(stdout)) if (o.type === 'rate_limit_event') info = o.rate_limit_info;
 // The fullest window decides, whether it is the week or a shorter one.
 const [window] = Object.values(info?.unifiedWindows ?? {}).sort((a, b) => b.utilization - a.utilization);
 if (!window) return unknown('no usage in the answer');
 return {
  used: Math.round(window.utilization * 100),
  resets: window.resetsAt * 1000,
  read: now,
  paid: !!info.isUsingOverage,
  refused: info.status === 'rejected'
 };
}

function codex() {
 const root = join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'sessions');
 let files;
 try {
  files = readdirSync(root, {recursive: true})
   .filter(name => name.endsWith('.jsonl'))
   .map(name => join(root, name))
   .map(path => ({path, time: statSync(path).mtimeMs}))
   .sort((a, b) => b.time - a.time)
   .slice(0, 20);
 } catch (e) {
  return unknown(e.message);
 }
 let last;
 for (const {path} of files) {
  const file = openSync(path, 'r'),
   {size} = fstatSync(file),
   tail = Buffer.alloc(Math.min(size, 1 << 20));
  readSync(file, tail, 0, tail.length, size - tail.length);
  closeSync(file);
  for (const {timestamp, payload} of objects(tail.toString())) {
   const limits = payload?.rate_limits;
   if (limits?.primary && (!last || timestamp > last.timestamp)) last = {timestamp, limits};
  }
 }
 if (!last) return unknown('no usage in the last sessions');
 const windows = [last.limits.primary, last.limits.secondary]
  .filter(Boolean)
  // A window that has started again since is empty.
  .map(w => ({used: w.resets_at * 1000 < now ? 0 : w.used_percent, resets: w.resets_at * 1000}))
  .sort((a, b) => b.used - a.used);
 return {
  ...windows[0],
  read: Date.parse(last.timestamp),
  paid: false,
  refused: !!last.limits.rate_limit_reached_type && windows[0].used > 0
 };
}

const meters = {claude, codex};
const asked = option('may');
if (asked) {
 const stop = Number(option('stop'));
 if (!meters[asked] || !(stop > 0 && stop <= 100)) {
  console.error('Use --may claude|codex --stop PERCENT');
  process.exit(2);
 }
 const {used, paid, refused, why} = meters[asked]();
 // An unreadable meter stops the work: never guess that there is room.
 const go = used !== null && used < stop && !paid && !refused;
 console.log(
  `${asked}: ${used === null ? 'unreadable, ' + why : used + ' % used'} · ${go ? 'go' : 'stop'} at ${stop} %`
 );
 process.exitCode = go ? 0 : 1;
} else {
 const both = Object.fromEntries(Object.entries(meters).map(([name, read]) => [name, read()]));
 if (process.argv.includes('--json')) console.log(JSON.stringify(both));
 else
  for (const [name, {used, resets, read, paid, why}] of Object.entries(both))
   console.log(
    name.padEnd(8) +
     (used === null
      ? 'unreadable: ' + why
      : `${used} % used · starts again ${new Date(resets).toLocaleString('en-GB')} · read ${Math.round((now - read) / 60000)} min ago${paid ? ' · PAID USE' : ''}`)
   );
}
