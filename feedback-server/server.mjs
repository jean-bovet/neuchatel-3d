// The feedback relay: it receives a visitor's message, the link to the view
// and an annotated picture, and adds them to a private bucket. It holds no
// key, cannot read or delete what it stored, and publishes nothing.
// Everything it receives is anonymous and untrusted, and stays so in the
// bucket: README.md explains how the owner reads it, and how this is deployed.
// Plain Node.js, no dependencies.
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:http';

const limits = {
 body: 1_500_000,
 picture: 1_000_000,
 message: 2000,
 // One visitor, then everyone together. Best effort: the counters live in
 // this copy's memory and start again with it. The cost is bounded elsewhere.
 perVisitor: [5, 10 * 60_000],
 perHour: [60, 3_600_000],
 // One request, body included, and each call to Google.
 request: 20_000,
 upstream: 5000
};

// One home or one phone holds a whole block of IPv6 addresses (a /64): count
// the block as one visitor. An IPv4 address written the IPv6 way is IPv4.
// Anything that is not an address shares one counter.
export function network(address) {
 const text = address.trim().toLowerCase().replace(/%.*$/, '');
 const mapped = text.match(/^::(?:ffff:)?(\d+\.\d+\.\d+\.\d+)$/);
 if (mapped) return mapped[1];
 if (/^\d{1,3}(\.\d{1,3}){3}$/.test(text)) return text;
 if (!/^[0-9a-f:]{2,39}$/.test(text) || !text.includes(':')) return 'unknown';
 const [head, tail = ''] = text.split('::');
 const left = head ? head.split(':') : [],
  right = tail ? tail.split(':') : [];
 const groups = text.includes('::')
  ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
  : left;
 return (
  groups
   .slice(0, 4)
   .map(group => group.replace(/^0+(?=.)/, ''))
   .join(':') + '::/64'
 );
}
const languages = ['en', 'fr', 'de', 'it'];
// A link made by the viewer (src/app/shareView.ts): eight numbers, a date and
// the weather after #v1/.
const viewShape = /^#v1\/(-?\d{1,6}(\.\d{1,10})?,){8}\d{4}-\d\d-\d\d,(clear|haze|overcast)$/;
const base64Shape = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const jsonType = /^application\/json\s*(;\s*charset=utf-8\s*)?$/i;

// createHandler(…) → handler(request) → {status, headers, body}.
// handler.early(method, headers) answers what can be refused before the body
// is read. store(name, bytes, type) writes one file. now() is passed in so
// that tests can drive the clock.
export function createHandler({origins, store, now = Date.now, log = console.log}) {
 const visitors = new Map();
 let hour = {start: now(), count: 0};

 // Addresses are needed for ten minutes and dropped after that.
 function forget() {
  const time = now();
  for (const [key, times] of visitors) if (time - times.at(-1) > limits.perVisitor[1]) visitors.delete(key);
 }
 function allowed(address) {
  const time = now(),
   visitor = network(address);
  forget();
  // By the hour, so that a flood closes the door for an hour, not a day.
  if (time - hour.start > limits.perHour[1]) hour = {start: time, count: 0};
  if (hour.count >= limits.perHour[0]) return false;
  const times = (visitors.get(visitor) || []).filter(t => time - t <= limits.perVisitor[1]);
  if (times.length >= limits.perVisitor[0]) return false;
  visitors.set(visitor, [...times, time]);
  hour.count++;
  return true;
 }

 // The origin is what a browser says about the page that sends. It keeps
 // other sites' pages out; it does not prove who sends.
 function cors(origin) {
  return origins.includes(origin)
   ? {
      'access-control-allow-origin': origin,
      'access-control-allow-methods': 'POST',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '86400',
      vary: 'origin'
     }
   : {};
 }
 const answer = (origin, status, error) => ({
  status,
  headers: {...cors(origin), 'content-type': 'application/json', 'cache-control': 'no-store'},
  body: JSON.stringify(error ? {error} : {ok: true})
 });

 function early(method, headers) {
  const origin = headers.origin;
  if (!origins.includes(origin)) return answer(origin, 403, 'origin');
  if (method === 'OPTIONS') return {status: 204, headers: cors(origin), body: ''};
  if (method !== 'POST') return answer(origin, 405, 'method');
  if (!jsonType.test(headers['content-type'] || '')) return answer(origin, 415, 'type');
  if (Number(headers['content-length']) > limits.body) return answer(origin, 413, 'size');
 }

 async function handler({method, headers, address, body}) {
  const refused = early(method, headers);
  if (refused) return refused;
  const origin = headers.origin;
  if (!body || body.length > limits.body) return answer(origin, 413, 'size');

  let data;
  try {
   data = JSON.parse(body.toString('utf8'));
  } catch {
   return answer(origin, 400, 'json');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return answer(origin, 400, 'json');
  // The view and the picture are optional; the rest is required.
  const {message, view = '', picture = '', language, device, filled = false} = data;
  if (typeof message !== 'string' || message.trim().length < 3 || message.length > limits.message)
   return answer(origin, 400, 'message');
  if (typeof view !== 'string' || (view && !viewShape.test(view))) return answer(origin, 400, 'view');
  if (!languages.includes(language)) return answer(origin, 400, 'language');
  if (device !== 'phone' && device !== 'desktop') return answer(origin, 400, 'device');
  if (typeof picture !== 'string' || !base64Shape.test(picture)) return answer(origin, 400, 'picture');
  const image = Buffer.from(picture, 'base64');
  // The first and last bytes of a JPEG. This keeps other kinds of file out; it
  // does not make the picture safe to open: the owner's import does that.
  if (
   image.length &&
   (image.length > limits.picture ||
    image.length < 200 ||
    image[0] !== 0xff ||
    image[1] !== 0xd8 ||
    image[2] !== 0xff ||
    image.at(-2) !== 0xff ||
    image.at(-1) !== 0xd9)
  )
   return answer(origin, 400, 'picture');
  // A field no person sees or fills. A program that does is told all went well.
  if (filled) return answer(origin, 200);
  if (!allowed(address)) return answer(origin, 429, 'rate');

  const time = new Date(now()).toISOString();
  const folder = `inbox/${time.slice(0, 10)}/${time.slice(11, 19).replaceAll(':', '')}-${randomBytes(6).toString('hex')}`;
  const record = {
   received: time,
   language,
   device,
   view: view && origin + '/' + view,
   picture: image.length ? 'picture.jpg' : null,
   message: message.trim()
  };
  try {
   // feedback.json last: a folder without it is an interrupted message.
   if (image.length) await store(folder + '/picture.jpg', image, 'image/jpeg');
   await store(folder + '/feedback.json', Buffer.from(JSON.stringify(record, null, 1) + '\n'), 'application/json');
  } catch (e) {
   // A fixed word and a status code: nothing a visitor sent reaches the log.
   log('store failed: ' + (e instanceof StoreError ? e.message : 'error'));
   return answer(origin, 502, 'store');
  }
  return answer(origin, 200);
 }
 handler.early = early;
 handler.forget = forget;
 handler.failed = origin => answer(origin, 500, 'server');
 handler.late = origin => answer(origin, 408, 'time');
 handler.large = origin => answer(origin, 413, 'size');
 return handler;
}

class StoreError extends Error {}

// Add one file to the bucket as the service's own identity. ifGenerationMatch=0
// refuses to replace a file, which this identity could not do anyway.
export function bucketStore(bucket) {
 let token = {value: '', until: 0};
 const call = async (step, url, options) => {
  let reply;
  try {
   reply = await fetch(url, {...options, signal: AbortSignal.timeout(limits.upstream)});
  } catch {
   throw new StoreError(step + ' unreachable');
  }
  if (!reply.ok) {
   await reply.body?.cancel();
   throw new StoreError(step + ' ' + reply.status);
  }
  return reply;
 };
 return async (name, bytes, type) => {
  if (Date.now() > token.until) {
   const reply = await call(
    'token',
    'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
    {headers: {'metadata-flavor': 'Google'}}
   );
   const {access_token, expires_in} = await reply.json();
   token = {value: access_token, until: Date.now() + (expires_in - 120) * 1000};
  }
  const reply = await call(
   'upload',
   `https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=media&ifGenerationMatch=0&name=${encodeURIComponent(name)}`,
   {method: 'POST', headers: {authorization: 'Bearer ' + token.value, 'content-type': type}, body: bytes}
  );
  await reply.body?.cancel();
 };
}

// The HTTP side: refuse early, read at most the allowed bytes, answer within
// the deadline, and never let an error escape.
export function serve(handler) {
 const server = createServer((request, response) => {
  const origin = request.headers.origin;
  let done = false;
  const send = (result, close = false) => {
   if (done) return;
   done = true;
   clearTimeout(deadline);
   // Once a refusal is sent, stop reading what is left of the upload.
   response
    .writeHead(result.status, {...result.headers, ...(close ? {connection: 'close'} : {})})
    .end(result.body, () => close && request.destroy());
  };
  const deadline = setTimeout(() => send(handler.late(origin), true), limits.request);
  const refused = handler.early(request.method, request.headers);
  if (refused) return send(refused, request.method !== 'OPTIONS');
  const parts = [];
  let size = 0;
  request.on('data', part => {
   size += part.length;
   if (size > limits.body) send(handler.large(origin), true);
   else if (!done) parts.push(part);
  });
  request.on('end', async () => {
   if (done) return;
   // Google's front end adds the visitor's address last. It is used for the
   // rate limit only, held in memory for ten minutes and never stored.
   const address = String(request.headers['x-forwarded-for'] || '')
    .split(',')
    .at(-1);
   try {
    send(await handler({method: request.method, headers: request.headers, address, body: Buffer.concat(parts)}));
   } catch {
    send(handler.failed(origin));
   }
  });
  request.on('error', () => {
   done = true;
   clearTimeout(deadline);
   response.destroy();
  });
 });
 server.headersTimeout = 10_000;
 server.requestTimeout = limits.request;
 setInterval(handler.forget, 60_000).unref();
 return server;
}

if (process.env.FEEDBACK_BUCKET)
 serve(
  createHandler({
   origins: (process.env.FEEDBACK_ORIGINS || '').split(',').filter(Boolean),
   store: bucketStore(process.env.FEEDBACK_BUCKET)
  })
 ).listen(Number(process.env.PORT) || 8080);
