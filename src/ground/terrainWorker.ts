import {buildRegionalMesh} from './regionalMesh';
import type {Geography} from '../data/geography';

self.onmessage = async ({data}: MessageEvent<Geography>) => {
 try {
  const mesh = await buildRegionalMesh(data);
  const arrays = [mesh.position, ...mesh.chunks.flatMap(c => [c.index, ...c.attributes.map(a => a[1])])];
  const transfer = performance
   .getEntriesByType('resource')
   .reduce((sum, r) => sum + (r as PerformanceResourceTiming).transferSize, 0);
  self.postMessage({mesh, transfer}, {transfer: arrays.map(a => a.buffer)});
 } catch (error) {
  self.postMessage({error: String(error)});
 }
};
