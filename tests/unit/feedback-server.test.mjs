import assert from 'node:assert/strict';
import {request as httpRequest} from 'node:http';
import test from 'node:test';
import sharp from 'sharp';
import {createHandler, network, serve} from '../../feedback-server/server.mjs';

const origin = 'https://neuchatel-3d.ch';
// A real picture, as the form sends one.
const jpeg = await sharp({create: {width: 96, height: 64, channels: 3, background: '#3a6f7a'}})
 .jpeg()
 .toBuffer();
const good = {
 message: 'The steps are missing here',
 view: '#v1/10,20.5,-30,1,2,3,45,17,2026-06-21,clear',
 picture: jpeg.toString('base64'),
 language: 'fr',
 device: 'phone'
};

function relay(options = {}) {
 const files = new Map();
 let time = Date.parse('2026-12-27T10:00:00Z');
 const handler = createHandler({
  origins: [origin],
  store: async (name, bytes, type) => {
   if (options.broken) throw new Error('down: ' + good.message);
   files.set(name, {bytes, type});
  },
  now: () => time,
  log: line => options.log?.push(line)
 });
 const send = (data, extra = {}) =>
  handler({
   method: 'POST',
   headers: {origin, 'content-type': 'application/json'},
   address: '192.0.2.1',
   body: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)),
   ...extra
  });
 return {
  files,
  send,
  handler,
  wait: ms => {
   time += ms;
  }
 };
}

test('a message and its picture are stored in one dated folder', async () => {
 const {files, send} = relay();
 const reply = await send(good);
 assert.equal(reply.status, 200);
 assert.equal(reply.headers['access-control-allow-origin'], origin);
 const names = [...files.keys()];
 assert.equal(names.length, 2);
 // The picture first: feedback.json marks a complete message.
 assert.match(names[0], /^inbox\/2026-12-27\/100000-[0-9a-f]{12}\/picture\.jpg$/);
 assert.equal(names[1], names[0].replace('picture.jpg', 'feedback.json'));
 assert.equal(files.get(names[0]).type, 'image/jpeg');
 assert.deepEqual(files.get(names[0]).bytes, jpeg);
 assert.deepEqual(JSON.parse(files.get(names[1]).bytes), {
  received: '2026-12-27T10:00:00.000Z',
  language: 'fr',
  device: 'phone',
  view: origin + '/' + good.view,
  picture: 'picture.jpg',
  message: good.message
 });
});

test('a message alone is accepted', async () => {
 const {files, send} = relay();
 assert.equal((await send({message: 'Lovely', language: 'en', device: 'desktop'})).status, 200);
 assert.equal(files.size, 1);
});

test('anything else than the form’s fields is refused', async () => {
 const {files, send, handler} = relay();
 const refused = async (data, extra) => (await send(data, extra)).status;
 assert.equal(await refused(good, {headers: {origin: 'https://example.com', 'content-type': 'application/json'}}), 403);
 assert.equal(await refused(good, {headers: {'content-type': 'application/json'}}), 403);
 assert.equal(await refused(good, {method: 'GET'}), 405);
 assert.equal(await refused(good, {headers: {origin, 'content-type': 'text/plain'}}), 415);
 assert.equal(await refused(good, {headers: {origin, 'content-type': 'application/jsonp'}}), 415);
 assert.equal(await refused(good, {headers: {origin, 'content-type': 'application/json; charset=utf-8'}}), 200);
 assert.equal(await refused(good, {body: null}), 413);
 assert.equal(await refused(good, {body: Buffer.alloc(1_500_001, 32)}), 413);
 assert.equal(
  await refused(good, {headers: {origin, 'content-type': 'application/json', 'content-length': '1500001'}}),
  413
 );
 assert.equal(await refused('{'), 400);
 assert.equal(await refused('[]'), 400);
 assert.equal(await refused({...good, message: '  a '}), 400);
 assert.equal(await refused({...good, message: 'a'.repeat(2001)}), 400);
 assert.equal(await refused({...good, message: 7}), 400);
 assert.equal(await refused({...good, view: 'https://example.com/#v1/1'}), 400);
 assert.equal(await refused({...good, view: '#v1/<script>'}), 400);
 assert.equal(await refused({...good, view: '#v1/1,2,3,4,5,6,7,2026-06-21,clear'}), 400);
 assert.equal(await refused({...good, view: '#v1/1,2,3,4,5,6,7,8,2026-06-21,sunny'}), 400);
 assert.equal(await refused({...good, language: 'es'}), 400);
 assert.equal(await refused({...good, device: 'phone 390×844'}), 400);
 assert.equal(await refused({...good, device: undefined}), 400);
 assert.equal(await refused({...good, picture: 'not base64!'}), 400);
 assert.equal(await refused({...good, picture: good.picture.slice(0, -3)}), 400);
 assert.equal(
  await refused({...good, picture: Buffer.from('<svg onload=alert(1)>'.repeat(20)).toString('base64')}),
  400
 );
 assert.equal(await refused({...good, picture: Buffer.alloc(1_000_002, 0xff).toString('base64')}), 400);
 assert.equal(files.size, 2);
 const preflight = await handler({method: 'OPTIONS', headers: {origin}, address: '', body: null});
 assert.equal(preflight.status, 204);
 assert.equal(preflight.headers['access-control-allow-methods'], 'POST');
});

test('a program that fills the hidden field is thanked and ignored', async () => {
 const {files, send} = relay();
 assert.equal((await send({...good, filled: true})).status, 200);
 assert.equal(files.size, 0);
});

test('one visitor sends five messages in ten minutes, everyone 60 an hour', async () => {
 const {send, wait} = relay();
 for (let i = 0; i < 5; i++) assert.equal((await send(good)).status, 200);
 assert.equal((await send(good)).status, 429);
 assert.equal((await send(good, {address: '::ffff:192.0.2.1'})).status, 429);
 assert.equal((await send(good, {address: '192.0.2.2'})).status, 200);
 wait(10 * 60_000 + 1);
 assert.equal((await send(good)).status, 200);
 for (let i = 7; i < 60; i++) assert.equal((await send(good, {address: '198.51.100.' + i})).status, 200);
 assert.equal((await send(good, {address: '203.0.113.9'})).status, 429);
 wait(3_600_000);
 assert.equal((await send(good, {address: '203.0.113.9'})).status, 200);
});

test('the addresses of one IPv6 block count as one visitor', async () => {
 assert.equal(network('2001:db8:1:2::1'), '2001:db8:1:2::/64');
 assert.equal(network('2001:0DB8:0001:0002:ffff:1:2:3'), '2001:db8:1:2::/64');
 assert.equal(network('2001:db8::5'), '2001:db8:0:0::/64');
 assert.equal(network('::ffff:192.0.2.1'), '192.0.2.1');
 assert.equal(network(' 192.0.2.1 '), '192.0.2.1');
 assert.equal(network(''), 'unknown');
 assert.equal(network('not an address'), 'unknown');
 const {send} = relay();
 for (let i = 0; i < 5; i++) assert.equal((await send(good, {address: '2001:db8:1:2::' + i})).status, 200);
 assert.equal((await send(good, {address: '2001:db8:1:2:aaaa:bbbb:cccc:dddd'})).status, 429);
 assert.equal((await send(good, {address: '2001:db8:1:3::1'})).status, 200);
});

test('a storage failure is reported, and the log holds nothing a visitor wrote', async () => {
 const log = [];
 const {send} = relay({broken: true, log});
 const reply = await send(good);
 assert.equal(reply.status, 502);
 assert.deepEqual(JSON.parse(reply.body), {error: 'store'});
 assert.deepEqual(log, ['store failed: error']);
});

// The same rules through a real HTTP server, as Cloud Run reaches it.
test('over HTTP: refused before the upload, counted by the last forwarded address', async () => {
 const files = new Map();
 const handler = createHandler({
  origins: [origin],
  store: async (name, bytes) => {
   if (name.includes('crash')) throw new Error('never');
   files.set(name, bytes);
  },
  log: () => {}
 });
 const server = serve(handler);
 await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
 const url = 'http://127.0.0.1:' + server.address().port;
 const post = (body, headers = {}) =>
  fetch(url, {method: 'POST', headers: {origin, 'content-type': 'application/json', ...headers}, body});
 try {
  const preflight = await fetch(url, {method: 'OPTIONS', headers: {origin}});
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
  assert.equal((await post(JSON.stringify(good), {origin: 'https://example.com'})).status, 403);
  assert.equal((await fetch(url, {headers: {origin}})).status, 405);
  assert.equal((await post('{')).status, 400);

  // The first address is what the sender claims; the last is what Google saw.
  for (let i = 0; i < 5; i++)
   assert.equal((await post(JSON.stringify(good), {'x-forwarded-for': `10.0.0.${i}, 192.0.2.7`})).status, 200);
  assert.equal((await post(JSON.stringify(good), {'x-forwarded-for': '10.9.9.9, 192.0.2.7'})).status, 429);
  assert.equal((await post(JSON.stringify(good), {'x-forwarded-for': '192.0.2.7, 192.0.2.8'})).status, 200);
  assert.equal(files.size, 12);

  // An upload that announces too much is refused before a byte of it is read.
  const early = await new Promise((resolve, reject) => {
   const request = httpRequest(
    url,
    {method: 'POST', headers: {origin, 'content-type': 'application/json', 'content-length': 50_000_000}},
    response => resolve(response.statusCode)
   );
   request.on('error', reject);
   request.flushHeaders();
  });
  assert.equal(early, 413);
  // One that does not announce its size is cut at the limit.
  const cut = await new Promise(resolve => {
   const request = httpRequest(url, {method: 'POST', headers: {origin, 'content-type': 'application/json'}}, response =>
    resolve(response.statusCode)
   );
   request.on('error', () => resolve('closed'));
   const chunk = Buffer.alloc(256_000, 32);
   let sent = 0;
   const more = () => {
    if (sent++ < 40 && !request.destroyed) request.write(chunk, () => setTimeout(more, 2));
   };
   more();
  });
  assert.ok(cut === 413 || cut === 'closed', 'oversized upload was read: ' + cut);
  assert.equal(files.size, 12);
 } finally {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
 }
});
