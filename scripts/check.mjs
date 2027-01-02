// npm run check: everything that needs neither a browser nor a graphics chip.
// The pull request workflow runs this same command.
import {spawnSync} from 'node:child_process';
import {existsSync, readdirSync} from 'node:fs';

const tests = readdirSync('tests/unit').map(name => 'tests/unit/' + name);
const node = process.execPath;
const python = ['.venv/bin/python', '.venv/Scripts/python.exe'].find(existsSync);
// The other validate-*.py scripts compare with raw survey files that are not in the repository.
const data = ['validate-landmarks', 'validate-district', 'validate-shore-distance'];
const steps = [
 ['Lint', 'npm', ['run', 'lint']],
 ['Types and build', 'npm', ['run', 'build']],
 ['Unit tests', node, ['--experimental-strip-types', '--test', ...tests]],
 ['Size budgets', node, ['scripts/check-budgets.mjs']],
 ['Packed data', node, ['scripts/pack-data.mjs', '--verify']],
 ['Licences and credits', node, ['scripts/check-site.mjs']],
 ['Road coverage', node, ['scripts/road-coverage.mjs']],
 ['Serrières valley', node, ['scripts/check-serrieres.mjs']],
 ...data.map(name => ['Data: ' + name, python, ['scripts/' + name + '.py']])
];

const results = [];
for (const [name, command, args] of steps) {
 if (!command) {
  // The workflow always installs Python, so there a missing one is a failure.
  results.push([process.env.CI ? 'FAILED' : 'NOT RUN', name, 'needs Python, see docs/adding-to-the-city.md']);
  continue;
 }
 console.log('\n=== ' + name + '\n');
 const start = Date.now();
 // Windows can only start npm through a shell. Its arguments here are fixed words.
 const {status} = spawnSync(command, args, {
  shell: command === 'npm' && process.platform === 'win32',
  stdio: 'inherit'
 });
 results.push([status === 0 ? 'ok' : 'FAILED', name, ((Date.now() - start) / 1000).toFixed(1) + ' s']);
 // Later steps read dist/, so a failed build would only repeat its error.
 if (status !== 0 && name === 'Types and build') break;
}
console.log('\n=== Summary\n');
for (const [state, name, note] of results) console.log(state.padEnd(8) + name + ' · ' + note);
console.log('\nNot covered here: the browser tests. Run npm test on a computer with a graphics chip.');
process.exitCode = results.some(([state]) => state === 'FAILED') ? 1 : 0;
