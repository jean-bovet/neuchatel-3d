/// <reference types="vite/client" />
import {grids, unpackGrid, unpackBuildings, unpackPlants} from './transport';

// Vite fingerprints the compressed bytes. Only these immutable URLs can
// safely reuse an expired HTTP cache entry, including in the terrain worker.
const packs = import.meta.glob<string>('../../.generated/maps/*.pack', {
 eager: true,
 query: '?url&no-inline',
 import: 'default'
});

// Time parsing independently of network transfer and streaming decompression.
export async function cityJson<T>(path: string): Promise<T> {
 const name = path.slice(6);
 const structured = grids.includes(name) || name === 'vegetation.json';
 if (structured) {
  const grid = await readPack(path, name === 'vegetation.json' ? unpackPlants : bytes => unpackGrid(name, bytes));
  if (grid) return grid;
 }
 const response = structured ? await fetch(path) : await cityData(path);
 if (!response.ok) throw Error('Missing city data for ' + path);
 const text = await response.text();
 const start = performance.now();
 const value = JSON.parse(text);
 performance.measure('city-json-decode', {start});
 return value;
}

// The development server reads the editable originals. Built copies work
// with plain static file hosting, including the local network preview.
async function readPack<T>(path: string, decode: (bytes: Uint8Array<ArrayBuffer>) => T): Promise<T | undefined> {
 const url = packs['../../.generated/maps/' + path.slice(6) + '.pack'];
 if (import.meta.env.PROD && typeof DecompressionStream === 'function' && path.startsWith('/data/') && url) {
  try {
   const response = await fetch(url, {cache: 'force-cache'});
   if (response.ok && response.body && !response.headers.get('content-type')?.includes('text/html')) {
    // Gzip errors can surface only when the last chunk is read.
    const decoded = response.body.pipeThrough(new DecompressionStream('gzip'));
    return decode(new Uint8Array(await new Response(decoded).arrayBuffer()));
   }
  } catch {
   // A failed transfer or damaged archive can still have a usable plain copy.
  }
 }
}

export async function cityData(path: string) {
 const response = await readPack(
  path,
  bytes => new Response(path === '/data/buildings.bin' ? unpackBuildings(bytes) : bytes)
 );
 return response ?? fetch(path);
}
