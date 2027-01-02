// npm run progress: writes docs/progress.md from the project's own public records,
// the street checklist, the GitHub issues, What's new and the performance budgets.
// It needs the GitHub command line tool (gh) to read the issues.
// A path as argument writes the page there instead, to preview it.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {joinBuildings} from './building-status.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = process.argv[2] ?? join(root, 'docs/progress.md');

const number = value => value.toLocaleString('en-GB');
const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
const bar = (part, whole) => {
 const filled = whole ? Math.round((part / whole) * 10) : 0;
 return `${'█'.repeat(filled)}${'░'.repeat(10 - filled)} ${percent(part, whole)}%`;
};
const day = iso =>
 new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC'
 });

// Streets, places and areas -------------------------------------------------

function readChecklist() {
 const sections = {};
 let section = null;
 for (const line of readFileSync(join(root, 'docs/notes/street-checklist.md'), 'utf8').split('\n')) {
  const heading = line.match(/^## (.+)/);
  if (heading) {
   section = heading[1];
   sections[section] = [];
   continue;
  }
  const entry = line.match(/^- \[([ x])\] (.+)/);
  if (!entry || !section) continue;
  const [name, locality = '', mapped = '', ...note] = entry[2].split(' · ');
  sections[section].push({
   name,
   locality: locality.split(',')[0].replace(/^\d{4} /, ''),
   mapped: Number.parseInt(mapped, 10) || 0,
   note: note.join(' · '),
   done: entry[1] === 'x'
  });
 }
 return sections;
}

function streetLines(sections) {
 const lines = [];
 const all = Object.values(sections).flat();
 const split = entries => ({
  done: entries.filter(entry => entry.done).length,
  review: entries.filter(entry => !entry.done && entry.mapped > 0).length,
  absent: entries.filter(entry => !entry.done && entry.mapped === 0).length
 });

 lines.push('| Locality | Checked | Still to review | Not in the model | Progress |');
 lines.push('| --- | ---: | ---: | ---: | --- |');
 const localities = [...new Set(all.map(entry => entry.locality))].sort(
  (a, b) => all.filter(entry => entry.locality === b).length - all.filter(entry => entry.locality === a).length
 );
 const row = (label, entries) => {
  const {done, review, absent} = split(entries);
  return `| ${label} | ${done} | ${review} | ${absent} | ${bar(done, done + review)} |`;
 };
 for (const locality of localities)
  lines.push(
   row(
    locality,
    all.filter(entry => entry.locality === locality)
   )
  );
 lines.push(row('**All**', all));
 lines.push('');
 lines.push(
  '“Not in the model” means the viewer has no road of that name: the street lies outside the model or its name needs checking. The progress bar leaves those out.'
 );

 const started = all.filter(entry => !entry.done && entry.note && !/^Outside the model/.test(entry.note));
 if (started.length) {
  lines.push('', '<details>', `<summary>Started, not finished (${started.length})</summary>`, '');
  for (const entry of started) lines.push(`- **${entry.name}** (${entry.locality}): ${entry.note}`);
  lines.push('', '</details>');
 }
 return lines;
}

// Buildings --------------------------------------------------------------------

function buildingLines(buildings) {
 const labels = {
  done: 'Done',
  progress: 'In progress',
  partly: 'Partly done',
  waiting: 'Waiting for photographs',
  todo: 'To do'
 };
 const tally = (entries, state) => entries.filter(b => b.state === state).length;
 const lines = ['| State | Buildings |', '| --- | ---: |'];
 for (const [state, label] of Object.entries(labels)) lines.push(`| ${label} | ${number(tally(buildings, state))} |`);

 const streets = new Map();
 for (const b of buildings)
  for (const street of new Set(b.addresses.map(a => a[0]))) {
   if (!streets.has(street)) streets.set(street, []);
   streets.get(street).push(b);
  }
 const started = [...streets]
  .filter(([, entries]) => entries.some(b => b.state !== 'todo'))
  .sort((a, b) => a[0].localeCompare(b[0], 'fr'));
 lines.push(
  '',
  'A building on a corner counts in each of its streets.',
  '',
  '<details>',
  `<summary>Streets with work done or waiting (${started.length} of ${streets.size})</summary>`,
  '',
  '| Street | Buildings | Done | In progress | Partly done | Waiting | To do |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |'
 );
 for (const [street, entries] of started)
  lines.push(
   `| ${street} | ${entries.length} | ${Object.keys(labels)
    .map(state => tally(entries, state) || '')
    .join(' | ')} |`
  );
 lines.push('', '</details>', '', '<details>', '<summary>Fronts to photograph, street by street</summary>', '');
 for (const [street, entries] of started) {
  const numbers = entries
   .filter(b => b.state === 'waiting')
   .flatMap(b => b.addresses.filter(a => a[0] === street).map(a => a[1]))
   .sort((a, b) => a.localeCompare(b, 'fr', {numeric: true}));
  if (numbers.length) lines.push(`- **${street}**: ${numbers.join(', ')}`);
 }
 lines.push('', '</details>');
 return lines;
}

// Issues ----------------------------------------------------------------------

function readIssues() {
 const list = (state, fields, limit) =>
  JSON.parse(
   execFileSync('gh', ['issue', 'list', '--state', state, '--limit', String(limit), '--json', fields], {
    cwd: root,
    encoding: 'utf8'
   })
  );
 const open = list('open', 'number,title,url,assignees,updatedAt,body,labels', 200).map(issue => ({
  ...issue,
  ticked: (issue.body.match(/^\s*- \[x\]/gim) || []).length,
  boxes: (issue.body.match(/^\s*- \[[ x]\]/gim) || []).length
 }));
 const closed = list('closed', 'number,title,url,closedAt', 500).sort((a, b) => b.closedAt.localeCompare(a.closedAt));
 return {open, closed};
}

function issueLines({open}) {
 const groups = [
  ['Every box ticked, waiting for review or landing', issue => issue.boxes > 0 && issue.ticked === issue.boxes],
  ['Under way', issue => issue.ticked > 0 && issue.ticked < issue.boxes],
  ['Not started', issue => issue.ticked === 0]
 ];
 const lines = [];
 for (const [title, belongs] of groups) {
  const issues = open
   .filter(belongs)
   .sort((a, b) => b.ticked / (b.boxes || 1) - a.ticked / (a.boxes || 1) || b.number - a.number);
  if (!issues.length) continue;
  lines.push(`### ${title} (${issues.length})`, '');
  lines.push('| Issue | Steps done | Who | Last change |');
  lines.push('| --- | --- | --- | --- |');
  for (const issue of issues) {
   const kind = issue.labels.some(label => label.name === 'bug') ? ' 🐞' : '';
   const who = issue.assignees.map(person => `@${person.login}`).join(', ') || 'open to anyone';
   const steps = issue.boxes ? `${issue.ticked} of ${issue.boxes}` : 'no checklist';
   lines.push(
    `| [#${issue.number}](${issue.url}) ${issue.title.replaceAll('|', '\\|')}${kind} | ${steps} | ${who} | ${day(issue.updatedAt)} |`
   );
  }
  lines.push('');
 }
 lines.push('🐞 marks a bug.');
 return lines;
}

// What's new --------------------------------------------------------------------

function shippedLines(entries, closed) {
 const lines = [];
 const dates = [...new Set(entries.map(entry => entry.date))].sort().reverse();
 for (const date of dates.slice(0, 4)) {
  const names = entries.filter(entry => entry.date === date).map(entry => entry.en);
  lines.push(`- **${day(date)}**: ${names.join(', ')}.`);
 }
 lines.push(
  '',
  `The full list is on the site's What's new page (${entries.length} improvements since ${day(dates.at(-1))}).`
 );
 lines.push('', '### Issues closed lately', '');
 for (const issue of closed.slice(0, 8))
  lines.push(`- ${day(issue.closedAt)}: [#${issue.number}](${issue.url}) ${issue.title}`);
 return lines;
}

// Performance budgets -------------------------------------------------------------

function budgetLines(budgets) {
 const lines = ['| Budget | Now | Limit | Used |', '| --- | ---: | ---: | --- |'];
 const words = {
  triangles: 'triangles',
  geometryBytes: 'geometry memory',
  texturePixels: 'texture pixels',
  drawCalls: 'draw calls'
 };
 const size = (key, value) =>
  /bytes/i.test(key) || key.includes('/') ? `${(value / 1048576).toFixed(1)} MB` : number(value);
 for (const [group, caps] of Object.entries(budgets.caps ?? {})) {
  for (const [key, limit] of Object.entries(caps)) {
   let now;
   let label;
   const render = group.match(/^Render · (\w+) · (\w+)$/);
   if (render) {
    now = budgets.render?.[render[1]]?.[render[2]]?.[key];
    label = `${render[1] === 'phone' ? 'Phone' : 'Desktop'}, ${render[2]} view: ${words[key] ?? key}`;
   } else {
    const compressed = group.startsWith('Compressed');
    now = budgets.build?.[compressed ? 'gzip' : 'bytes']?.[key];
    label = `Built file \`${key}\`${compressed ? ', compressed' : ''}`;
   }
   if (now === undefined) continue;
   lines.push(
    `| ${label} | ${size(key, now)} | ${size(key, limit)} | ${bar(now, limit)}${now > limit ? ' ⚠️ over' : ''} |`
   );
  }
 }
 lines.push('', '“Now” is the value recorded in `perf-budgets.json` at the last accepted measurement.');
 return lines;
}

// Page ------------------------------------------------------------------------------

const sections = readChecklist();
const issues = readIssues();
const whatsNew = JSON.parse(readFileSync(join(root, 'public/whats-new.json'), 'utf8'));
const budgets = JSON.parse(readFileSync(join(root, 'perf-budgets.json'), 'utf8'));

const entries = Object.values(sections).flat();
const checked = entries.filter(entry => entry.done).length;
const reviewable = entries.filter(entry => entry.done || entry.mapped > 0).length;
const buildings = joinBuildings().buildings.filter(b => b.addresses.length || b.name);
const finished = buildings.filter(b => b.state === 'done').length;
const today = new Date().toISOString().slice(0, 10);

const page = [
 '# Progress',
 '',
 `Written by a script on ${day(today)} from the street checklist, the building list, the GitHub issues, What's new and the performance budgets. Do not edit it by hand: change the source, then run \`npm run progress\`.`,
 '',
 '| | |',
 '| --- | --- |',
 `| Streets, places and areas checked | **${checked} of ${reviewable}** in the model · ${bar(checked, reviewable)} |`,
 `| Buildings with their real front | **${number(finished)} of ${number(buildings.length)}** with an address · ${bar(finished, buildings.length)} |`,
 `| Issues | **${issues.open.length} open**, ${issues.closed.length} closed |`,
 `| Improvements shipped | **${whatsNew.length}** on the What's new page |`,
 '',
 '## Open work',
 '',
 ...issueLines(issues),
 '',
 '## Streets',
 '',
 'From the [street checklist](notes/street-checklist.md), which also lists every name still open.',
 '',
 ...streetLines(sections),
 '',
 '## Buildings',
 '',
 'From the [building list](notes/buildings.json). [How buildings are chosen and tracked](buildings.md).',
 '',
 ...buildingLines(buildings),
 '',
 '## Recently shipped',
 '',
 ...shippedLines(whatsNew, issues.closed),
 '',
 '## Performance budgets',
 '',
 ...budgetLines(budgets),
 ''
].join('\n');

writeFileSync(output, page);
console.log(`Wrote ${output}`);
