// npm test: the unit tests, the size budgets and every browser test of the
// normal build. Run npm run build first. The browser tests need a graphics
// chip. Name some to run only those: npm test -- check-find check-walks
import {spawn} from 'node:child_process';
import {readdirSync} from 'node:fs';

// These need a special build. npm run test:options makes it and runs them.
const options = ['check-harbour', 'check-harbour-motion', 'check-phone-skies', 'check-phone-detail-recovery'];
// These measure or time gestures, so nothing else may run beside them.
const alone = ['check-map', 'check-performance', 'check-movement-test', 'check-history-cost'];
// server.mjs, beside them, starts the server of each test on a free port.
const browser = readdirSync('tests/browser')
 .map(name => name.slice(0, -4))
 .filter(name => name.startsWith('check-') && !options.includes(name));
const file = name => ['tests/browser/' + name + '.mjs'];
const all = [
 ['unit', ['--experimental-strip-types', '--test', ...readdirSync('tests/unit').map(name => 'tests/unit/' + name)]],
 ['check-budgets', ['scripts/check-budgets.mjs']],
 // Pedestrians and swimmers, without a browser: clearances, outfits, feet.
 ['check-residents', ['scripts/check-residents.mjs']],
 // The longest first, so that it does not finish alone.
 ...browser
  .filter(name => !alone.includes(name))
  .sort((a, b) => (b === 'check-packed') - (a === 'check-packed'))
  .map(name => [name, file(name)])
];
const chosen = process.argv.slice(2);
const unknown = chosen.filter(name => !all.some(([n]) => n === name) && !alone.includes(name));
if (unknown.length) {
 console.error('Unknown test: ' + unknown.join(', '));
 process.exit(1);
}
const wanted = ([name]) => !chosen.length || chosen.includes(name);

const results = [];
// TEST_PORT, for debugging, is the first of a range: each test takes the next number.
let port = Number(process.env.TEST_PORT);
function run([name, args]) {
 const start = Date.now();
 return new Promise(resolve => {
  const child = spawn(process.execPath, args, port ? {env: {...process.env, TEST_PORT: String(port++)}} : {});
  let text = '';
  for (const stream of [child.stdout, child.stderr])
   stream.setEncoding('utf8').on('data', part => {
    text += part;
   });
  child.on('close', code => {
   console.log('\n=== ' + name + '\n\n' + text.trimEnd());
   results.push([code === 0 ? 'ok' : 'FAILED', name, ((Date.now() - start) / 1000).toFixed(1) + ' s']);
   resolve();
  });
 });
}
const queue = all.filter(wanted);
const next = async () => {
 while (queue.length) await run(queue.shift());
};
await Promise.all([next(), next(), next()]);
for (const test of alone.map(name => [name, file(name)]).filter(wanted)) await run(test);

console.log('\n=== Summary\n');
for (const [state, name, time] of results) console.log(state.padEnd(8) + name + ' · ' + time);
process.exitCode = results.some(([state]) => state !== 'ok') ? 1 : 0;
