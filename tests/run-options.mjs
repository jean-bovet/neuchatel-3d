// npm run test:options: build each optional version, run its tests, then
// build the normal version again. Needs a graphics chip.
import {spawnSync} from 'node:child_process';

const options = [
 ['VITE_PORT_PILOT', 'check-harbour', 'check-harbour-motion'],
 ['VITE_PHONE_SKIES', 'check-phone-skies'],
 ['VITE_PHONE_DETAIL', 'check-phone-detail-recovery']
];
const build = env =>
 spawnSync('npm', ['run', 'build'], {
  env: {...process.env, ...env},
  shell: process.platform === 'win32',
  stdio: ['ignore', 'ignore', 'inherit']
 }).status === 0;
const results = [];
for (const [option, ...tests] of options) {
 console.log('\n=== Build with ' + option + '=1');
 const built = build({[option]: '1'});
 for (const name of tests) {
  console.log('\n=== ' + name + '\n');
  results.push([
   built && spawnSync(process.execPath, ['tests/browser/' + name + '.mjs'], {stdio: 'inherit'}).status === 0,
   name
  ]);
 }
}
console.log('\n=== Build the normal version again');
results.push([build({}), 'normal build']);
console.log('\n=== Summary\n');
for (const [ok, name] of results) console.log((ok ? 'ok' : 'FAILED').padEnd(8) + name);
process.exitCode = results.every(([ok]) => ok) ? 0 : 1;
