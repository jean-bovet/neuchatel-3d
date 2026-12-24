// Run with node --test tests/unit/phone-detail.test.mjs. No browser or network.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {phoneDetail} = await server.ssrLoadModule('/src/places/shared/phoneDetail.ts').finally(() => server.close());

function setup(t) {
 const tasks = [];
 const state = {updates: 0};
 const previous = Object.getOwnPropertyDescriptors(globalThis);
 t.after(() => {
  for (const name of ['Worker', 'window', 'clearTimeout']) {
   if (previous[name]) Object.defineProperty(globalThis, name, previous[name]);
   else delete globalThis[name];
  }
 });
 globalThis.Worker = class {
  constructor(url, {name}) {
   this.name = name;
   tasks.push(this);
  }
  terminate() {
   this.stopped = true;
  }
  finish(data) {
   this.onmessage({data});
  }
 };
 globalThis.window = {
  setTimeout(callback) {
   state.expire = callback;
   return 1;
  }
 };
 globalThis.clearTimeout = () => {
  state.expire = undefined;
 };
 const detail = phoneDetail(() => state.updates++);
 return {detail, tasks, state};
}

test('a nearby pan keeps one job and a completed result until attachment', t => {
 const {detail, tasks, state} = setup(t);
 assert.equal(detail.take('osterwald'), null);
 const nearby = () => [{id: 'osterwald'}];
 detail.retain(nearby);
 assert.equal(detail.take('osterwald'), null);
 assert.equal(detail.take('esplanade'), null);
 assert.equal(detail.take('harbour'), undefined);
 assert.equal(tasks.length, 1);
 const place = {batches: {}};
 tasks[0].finish(place);
 detail.retain(nearby);
 assert.ok(tasks[0].stopped);
 assert.equal(state.expire, undefined);
 assert.equal(state.updates, 1);
 assert.equal(detail.take('osterwald'), place);
 assert.equal(detail.take('esplanade'), null);
 assert.equal(tasks[1].name, 'esplanade');
});

test('reversal rejects obsolete replies and drops unattached buffers', t => {
 const {detail, tasks, state} = setup(t);
 detail.take('esplanade');
 const expired = state.expire;
 detail.retain(() => []);
 assert.ok(tasks[0].stopped);
 detail.take('esplanade');
 expired();
 tasks[0].finish({batches: {}});
 assert.equal(state.updates, 0);
 tasks[1].finish({batches: {}});
 detail.retain(() => [{id: 'gare'}]);
 assert.equal(detail.take('esplanade'), null);
 assert.equal(tasks.length, 3);
});

test('a blocked worker constructor immediately selects live construction', t => {
 const {detail, state} = setup(t);
 globalThis.Worker = class {
  constructor() {
   throw Error('Workers blocked');
  }
 };
 assert.equal(detail.take('osterwald'), undefined);
 assert.equal(state.expire, undefined);
 assert.equal(state.updates, 0);
});

for (const failure of ['timeout', 'error', 'messageerror', 'empty']) {
 test(failure + ' falls back to the live builders for this page', t => {
  const {detail, tasks, state} = setup(t);
  detail.take('osterwald');
  if (failure === 'timeout') state.expire();
  else if (failure === 'empty') tasks[0].finish(null);
  else tasks[0]['on' + failure](new Event(failure));
  assert.ok(tasks[0].stopped);
  assert.equal(state.updates, 1);
  assert.equal(detail.take('osterwald'), undefined);
  assert.equal(detail.take('esplanade'), undefined);
  assert.equal(tasks.length, 1);
 });
}
