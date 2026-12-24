import {unpackArchitecture} from './architecture';

// The page started without the pack: finish the download for the next visit only.
let wanted = true;
self.onmessage = () => {
 wanted = false;
};

async function prepare() {
 const url =
  import.meta.env.VITE_PORT_PILOT === '1' && self.name === 'harbour'
   ? new URL('../../../.generated/harbour.pack', import.meta.url)
   : new URL('../../../.generated/architecture.pack', import.meta.url);
 const response = await fetch(url, {cache: 'force-cache'});
 if (!response.ok || !response.body) throw Error('Missing architecture');
 // Report progress so the page can tell how soon the pack will arrive.
 const total = Number(response.headers.get('content-length')) || 0;
 let received = 0,
  reported = 0;
 const counted = response.body.pipeThrough(
  new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
   transform(chunk, out) {
    received += chunk.byteLength;
    const time = performance.now();
    if (self.name !== 'harbour' && (time - reported >= 50 || received === total)) {
     reported = time;
     self.postMessage({received, total, time});
    }
    out.enqueue(chunk);
   }
  })
 );
 const raw = await new Response(counted.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if (!wanted) return self.close();
 const transfer: ArrayBuffer[] = [];
 const places = unpackArchitecture(raw, transfer);
 if (
  import.meta.env.VITE_PORT_PILOT === '1' &&
  self.name === 'harbour' &&
  transfer.reduce((sum, b) => sum + b.byteLength, 0) > 20_000_000
 )
  throw Error('Harbour buffer limit');
 const request = performance.getEntriesByName(response.url, 'resource')[0] as PerformanceResourceTiming | undefined;
 self.postMessage({places, bytes: request?.transferSize ?? 0}, {transfer});
}
prepare().catch(() => self.postMessage(null));
