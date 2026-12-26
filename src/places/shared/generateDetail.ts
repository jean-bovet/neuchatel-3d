import {Kit} from './kit';
import {place as osterwald} from '../osterwald-place';
import {esplanade} from '../utopie';
import type {Geography} from '../../data/geography';
import type {PreparedPlace} from './architecture';

export function generateDetail(id: string) {
 // These two generators have fixed elevations. Reject any new terrain
 // dependency so callers can use live construction with the real survey.
 const kit = new Kit(
  new Proxy({} as Geography, {
   get() {
    throw Error('Terrain required');
   }
  })
 );
 if (id === 'osterwald') osterwald.draw(kit);
 else if (id === 'esplanade') esplanade(kit);
 else throw Error('Unknown phone detail');
 if (kit.close || kit.details.length) throw Error('Unsupported phone detail');
 const place: PreparedPlace = {batches: {}, trees: [], lamps: []};
 const transfer: ArrayBuffer[] = [];
 for (const [kind, batch] of Object.entries(kit.batches)) {
  const geometry = batch.build();
  if (!geometry) continue;
  const {position, normal, color} = geometry.attributes;
  const arrays = {
   position: position.array as Float32Array,
   normal: normal.array as Int16Array,
   color: color.array as Uint16Array | Float32Array,
   index: geometry.index!.array as Uint16Array | Uint32Array
  };
  place.batches[kind] = arrays;
  for (const array of Object.values(arrays)) transfer.push(array.buffer as ArrayBuffer);
 }
 return {place, transfer};
}
