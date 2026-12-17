import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {encodeGrid,encodeBuildings} from './map-encoding.mjs';

// Static preview hosts do not have to set Content-Encoding. The viewer
// streams the compressed payload and retains the original files as fallback.
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}});
const {grids,unpackGrid,unpackBuildings}=await server.ssrLoadModule('/src/transport.ts');
await server.close();
const verify=process.argv.includes('--verify');
const manifest=JSON.parse(readFileSync('dist/data/buildings-manifest.json'));
let total=0,transferred=0;
for(const name of JSON.parse(readFileSync('src/packed.json','utf8'))){
 const path='dist/data/'+name;
 const source=readFileSync(path);
 if(!verify){
  const data=grids.includes(name)?encodeGrid(source):name==='buildings.bin'?encodeBuildings(source,manifest):source;
  writeFileSync(path+'.pack',gzipSync(data,{level:9}));
 }
 const packed=readFileSync(path+'.pack'),decoded=gunzipSync(packed);
 if(grids.includes(name))assert.deepEqual(unpackGrid(name,decoded),JSON.parse(source),name);
 else if(name==='buildings.bin')assert.ok(Buffer.from(unpackBuildings(decoded)).equals(source),name);
 else assert.ok(decoded.equals(source),name);
 total+=source.length;transferred+=packed.length;
}
console.log('Lossless city data',total,'→',transferred,'bytes');
if(verify)process.exit(0);

// Match cityPhoto's maximum phone texture size. Keep all original URLs intact.
const aerials=readdirSync('dist/data').filter(name=>/\.(jpg|webp)$/.test(name));
for(const path of [...aerials.map(name=>'data/'+name),'assets/hochberg-gabd.jpg']){
 mkdirSync('dist/phone/'+path.split('/')[0],{recursive:true});
 const {width,height}=await sharp('dist/'+path).autoOrient()
  .resize(1024,1024,{fit:'inside',withoutEnlargement:true})
  .webp({quality:92}).toFile('dist/phone/'+path.replace(/\.jpg$/,'.webp'));
 assert.ok(Math.max(width,height)<=1024,path);
}
