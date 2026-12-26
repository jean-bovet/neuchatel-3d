// The brake: it closes the door of the feedback relay when the month's budget
// is spent or when requests arrive far faster than visitors can send them.
//
// Closing means removing public access to the relay. Google then refuses
// requests before they reach it, and refused requests are not billed. The
// site shows "Sending failed"; nothing else stops. The brake never reopens:
// a person does, after looking (README.md).
//
// It is not public. Google Pub/Sub calls it, as an identity that alone may,
// with a budget notification or a Cloud Monitoring alert. Plain Node.js, no
// dependencies.
import {createServer} from 'node:http';

// decide(body, names) → {close, reason}. body is what Pub/Sub posts:
// {message: {data: base64 of a JSON document}}. Pure, never throws.
export function decide(body, {budget, policy}) {
 let data;
 try {
  data = JSON.parse(Buffer.from(JSON.parse(body.toString('utf8')).message.data, 'base64').toString('utf8'));
 } catch {
  return {close: false, reason: 'unreadable'};
 }
 if (!data || typeof data !== 'object') return {close: false, reason: 'unreadable'};
 // A budget notification comes several times a day, spent or not.
 if ('budgetDisplayName' in data) {
  if (data.budgetDisplayName !== budget) return {close: false, reason: 'another budget'};
  const {costAmount, budgetAmount} = data;
  if (!Number.isFinite(costAmount) || !Number.isFinite(budgetAmount) || budgetAmount <= 0)
   return {close: false, reason: 'budget without amounts'};
  return costAmount >= budgetAmount ? {close: true, reason: 'budget spent'} : {close: false, reason: 'under budget'};
 }
 // An alert opens once when its condition is met and closes when it ends.
 if (data.incident && typeof data.incident === 'object') {
  if (data.incident.policy_name !== policy) return {close: false, reason: 'another alert'};
  return data.incident.state === 'open'
   ? {close: true, reason: 'too many requests'}
   : {close: false, reason: 'alert ended'};
 }
 return {close: false, reason: 'unknown message'};
}

// Remove everyone-may-call from a policy. → the new bindings, or undefined
// when the door is closed already.
export function withoutPublic(policy) {
 const open = member => member === 'allUsers' || member === 'allAuthenticatedUsers';
 const bindings = policy.bindings || [];
 if (!bindings.some(binding => (binding.members || []).some(open))) return;
 return bindings
  .map(binding => ({...binding, members: (binding.members || []).filter(member => !open(member))}))
  .filter(binding => binding.members.length);
}

// call(method, url, body) → the parsed answer, as this service's identity.
async function google(method, url, body) {
 const signal = () => AbortSignal.timeout(8000);
 const token = await fetch(
  'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
  {headers: {'metadata-flavor': 'Google'}, signal: signal()}
 );
 if (!token.ok) throw new Error('token ' + token.status);
 const reply = await fetch(url, {
  method,
  headers: {authorization: 'Bearer ' + (await token.json()).access_token, 'content-type': 'application/json'},
  body: body && JSON.stringify(body),
  signal: signal()
 });
 if (!reply.ok) throw new Error(method + ' ' + reply.status);
 return reply.json();
}

// service: projects/…/locations/…/services/… → 'closed' or 'already closed'.
export async function close(service, call = google) {
 const url = 'https://run.googleapis.com/v2/' + service;
 const policy = await call('GET', url + ':getIamPolicy');
 const bindings = withoutPublic(policy);
 if (!bindings) return 'already closed';
 // The etag makes Google refuse this if the policy changed in between.
 await call('POST', url + ':setIamPolicy', {policy: {bindings, etag: policy.etag}});
 return 'closed';
}

export function serve({service, budget, policy, shut = close, log = console.log}) {
 return createServer((request, response) => {
  const parts = [];
  let size = 0;
  request.on('data', part => {
   size += part.length;
   if (size <= 100_000) parts.push(part);
  });
  request.on('end', async () => {
   const {close: closing, reason} =
    request.method === 'POST' && size <= 100_000
     ? decide(Buffer.concat(parts), {budget, policy})
     : {close: false, reason: 'not a message'};
   try {
    // Fixed words only: nothing from a message reaches the log.
    log(closing ? `door ${await shut(service)}: ${reason}` : 'left open: ' + reason);
    // Done, whatever it was: Pub/Sub must not send it again.
    response.writeHead(204).end();
   } catch (e) {
    log('closing failed: ' + (e instanceof Error ? e.message : 'error'));
    // Pub/Sub sends it again.
    response.writeHead(500).end();
   }
  });
  request.on('error', () => response.destroy());
 });
}

if (process.env.BRAKE_SERVICE)
 serve({
  service: process.env.BRAKE_SERVICE,
  budget: process.env.BRAKE_BUDGET,
  policy: process.env.BRAKE_POLICY
 }).listen(Number(process.env.PORT) || 8080);
