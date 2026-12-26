import assert from 'node:assert/strict';
import test from 'node:test';
import {close, decide, serve, withoutPublic} from '../../feedback-server/brake/brake.mjs';

const names = {budget: 'Neuchatel 3D feedback', policy: 'projects/p/alertPolicies/1'};
const push = data =>
 Buffer.from(JSON.stringify({message: {data: Buffer.from(JSON.stringify(data)).toString('base64')}}));
const budget = (costAmount, extra = {}) =>
 push({budgetDisplayName: names.budget, costAmount, budgetAmount: 5, currencyCode: 'USD', ...extra});
const alert = (state, policy_name = names.policy) => push({incident: {state, policy_name}, version: '1.2'});

test('the door closes when the budget is spent, and only then', () => {
 assert.deepEqual(decide(budget(1.2), names), {close: false, reason: 'under budget'});
 assert.deepEqual(decide(budget(5), names), {close: true, reason: 'budget spent'});
 assert.deepEqual(decide(budget(80), names), {close: true, reason: 'budget spent'});
 assert.equal(decide(budget(80, {budgetDisplayName: 'Another'}), names).close, false);
 assert.equal(decide(budget('80'), names).close, false);
 assert.equal(decide(budget(80, {budgetAmount: 0}), names).close, false);
 assert.equal(decide(budget(Number.NaN), names).close, false);
});

test('the door closes when the request alert opens, not when it ends', () => {
 assert.deepEqual(decide(alert('open'), names), {close: true, reason: 'too many requests'});
 assert.deepEqual(decide(alert('closed'), names), {close: false, reason: 'alert ended'});
 assert.equal(decide(alert('open', 'projects/p/alertPolicies/2'), names).close, false);
});

test('anything else leaves the door as it is', () => {
 for (const body of [Buffer.from(''), Buffer.from('{'), Buffer.from('{"message":{}}'), push(null), push('x'), push({})])
  assert.equal(decide(body, names).close, false);
 assert.equal(decide(Buffer.from(JSON.stringify({message: {data: '%%%'}})), names).close, false);
});

test('closing removes public access and nothing else', async () => {
 const policy = {
  etag: 'abc',
  bindings: [
   {role: 'roles/run.invoker', members: ['allUsers', 'serviceAccount:push@p.iam.gserviceaccount.com']},
   {role: 'roles/run.viewer', members: ['allAuthenticatedUsers']},
   {role: 'roles/run.developer', members: ['user:owner@example.com']}
  ]
 };
 assert.deepEqual(withoutPublic(policy), [
  {role: 'roles/run.invoker', members: ['serviceAccount:push@p.iam.gserviceaccount.com']},
  {role: 'roles/run.developer', members: ['user:owner@example.com']}
 ]);
 assert.equal(
  withoutPublic({etag: 'x', bindings: [{role: 'roles/run.invoker', members: ['user:a@example.com']}]}),
  undefined
 );
 assert.equal(withoutPublic({etag: 'x'}), undefined);

 const calls = [];
 const call = async (method, url, body) => {
  calls.push([method, url, body]);
  return policy;
 };
 assert.equal(await close('projects/p/locations/r/services/feedback', call), 'closed');
 assert.deepEqual(calls[1], [
  'POST',
  'https://run.googleapis.com/v2/projects/p/locations/r/services/feedback:setIamPolicy',
  {policy: {bindings: withoutPublic(policy), etag: 'abc'}}
 ]);
 calls.length = 0;
 assert.equal(await close('s', async () => ({etag: 'x', bindings: []})), 'already closed');
});

test('over HTTP: a handled message is not sent again, a failed closing is', async () => {
 const log = [];
 let fail = false;
 const server = serve({
  service: 's',
  ...names,
  shut: async () => {
   if (fail) throw new Error('POST 403');
   return 'closed';
  },
  log: line => log.push(line)
 });
 await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
 const url = 'http://127.0.0.1:' + server.address().port;
 const post = body => fetch(url, {method: 'POST', body}).then(reply => reply.status);
 try {
  assert.equal(await post(budget(1)), 204);
  assert.equal(await post(budget(6)), 204);
  assert.equal(await post(alert('open')), 204);
  assert.equal(await post('visitor text \u001b[31m'), 204);
  assert.equal(await fetch(url).then(reply => reply.status), 204);
  fail = true;
  assert.equal(await post(budget(6)), 500);
  assert.deepEqual(log, [
   'left open: under budget',
   'door closed: budget spent',
   'door closed: too many requests',
   'left open: unreadable',
   'left open: not a message',
   'closing failed: POST 403'
  ]);
 } finally {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
 }
});
