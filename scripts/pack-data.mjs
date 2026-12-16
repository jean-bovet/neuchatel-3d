import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

// Static preview hosts do not have to set Content-Encoding. The viewer
// streams the compressed payload and retains the original files as fallback.
let total=0,transferred=0;
for(const name of JSON.parse(readFileSync('src/packed.json','utf8'))){
 const path='dist/data/'+name;
 const source=readFileSync(path),packed=gzipSync(source,{level:6});
 writeFileSync(path+'.pack',packed);
 assert.ok(gunzipSync(readFileSync(path+'.pack')).equals(source),name);
 total+=source.length;transferred+=packed.length;
}
console.log('Lossless city data',total,'→',transferred,'bytes');
