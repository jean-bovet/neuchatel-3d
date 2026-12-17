import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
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

// Match cityPhoto's maximum phone texture size. Keep all original URLs intact.
const aerials=readdirSync('dist/data').filter(name=>/\.(jpg|webp)$/.test(name));
for(const path of [...aerials.map(name=>'data/'+name),'assets/hochberg-gabd.jpg']){
 mkdirSync('dist/phone/'+path.split('/')[0],{recursive:true});
 const {width,height}=await sharp('dist/'+path).autoOrient()
  .resize(1024,1024,{fit:'inside',withoutEnlargement:true})
  .webp({quality:92}).toFile('dist/phone/'+path.replace(/\.jpg$/,'.webp'));
 assert.ok(Math.max(width,height)<=1024,path);
}
