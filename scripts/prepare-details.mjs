import {createServer} from 'vite';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {Matrix3,Color} from 'three';
import assert from 'node:assert/strict';

// Keep live signs, flags, fountains and other custom objects in the viewer.
const staticPlaces=[
 'terreaux','nature','caves','ruechateau','puryest',
 'latin','cadran',
 'beaulac','casino','duerrenmatt','observatoire',
 'canons','cercle','tourelle','passage','justice',
 'harbour','osterwald','esplanade','seyon','rochette','balcons','rouge',
 'borel','avenue','halles','poste','littorail','treille','vauseyon','hopital','pavillon',
 'evole','pury','gare','temple','mah','montee','faubourglac','quais','marche',
 'rivage','portplace','uni','cafebain','ofs','numa','utopie','clos','godet','hotelrue'
];
const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json','utf8'));
const server=await createServer({configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}});
try{
 const {loadDistricts}=await server.ssrLoadModule('/src/geography.ts');
 const {gradePlaces,makePlace}=await server.ssrLoadModule('/src/places/index.ts');
 const g=read('geography');
 await loadDistricts(g,read);
 g.coreTerrain=read('terrain-core').terrain;
 g.hill=read('hill');
 const heights=readFileSync('public/data/hill-heights.bin');
 g.hill.heights=Array.from(new Uint16Array(heights.buffer,heights.byteOffset,heights.byteLength/2),y=>429+y/1000);
 g.surfaceAreaIds=new Set();
 gradePlaces(g);

 const chunks=[],shapes=[],templates=new Map(),byIdentity=new WeakMap();
 let bytes=0;
 function store(array){
  const data=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
  const span=[bytes,array.length];
  const padding=(8-data.length%8)%8;
  chunks.push(data,Buffer.alloc(padding));bytes+=data.length+padding;
  return span;
 }
 function template(shape){
  if(byIdentity.has(shape))return byIdentity.get(shape);
  const {position,normal,color}=shape.attributes;
  const arrays=[position.array,normal.array,color?.array,shape.index&&Uint32Array.from(shape.index.array)];
  const hash=createHash('sha256');
  for(const a of arrays){
   hash.update(String(a?.length)+':');
   if(a)hash.update(a);
  }
  const key=hash.digest('hex');
  if(!templates.has(key)){
   templates.set(key,shapes.length);
   shapes.push(arrays.map(a=>a?store(a):null));
  }
  const id=templates.get(key);
  byIdentity.set(shape,id);
  return id;
 }
 const originals=new Map();
 function encode(kit){
  const batches={};
  for(const [kind,batch] of Object.entries(kit.batches)){
   if(!batch.vertexCount)continue;
   const commands=[];
   for(const {shape,matrix,color} of batch.pieces){
    const m=matrix.elements;
    commands.push(template(shape),m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10],m[12],m[13],m[14],
     ...new Matrix3().getNormalMatrix(matrix).elements,...new Color(color).toArray());
   }
   batches[kind]={vertices:batch.vertexCount,indices:batch.indices,commands:store(new Float64Array(commands))};
  }
  const result={batches,trees:kit.trees,lamps:kit.lamps};
  for(const detail of kit.details){
   assert.equal(detail.name,'Port riprap');
   result.rocks={matrices:store(detail.instanceMatrix.array.slice(0,detail.count*16)),colors:store(detail.instanceColor.array.slice(0,detail.count*3))};
  }
  if(kit.close)result.close=encode(kit.close);
  if(kit.ground)result.ground=encode(kit.ground);
  return result;
 }
 const places={};
 for(const id of staticPlaces){
  const kit=makePlace(id,g);
  places[id]=encode(kit);
  originals.set(id,kit);
 }
 const header=Buffer.from(JSON.stringify({shapes,places}));
 const prefix=Buffer.alloc(Math.ceil((4+header.length)/8)*8);
 prefix.writeUInt32LE(header.length);
 header.copy(prefix,4);
 const archive=Buffer.concat([prefix,...chunks]);
 const packed=gzipSync(archive);
 assert.ok(gunzipSync(packed).equals(archive));
 const {unpackArchitecture}=await server.ssrLoadModule('/src/places/architecture.ts');
 const decoded=unpackArchitecture(archive.buffer.slice(archive.byteOffset,archive.byteOffset+archive.length),[]);
 function verify(id,kit,prepared){
  for(const [kind,batch] of Object.entries(kit.batches)){
   const geometry=batch.build();
   if(!geometry)continue;
   for(const name of ['position','normal','color','index']){
    const expected=name==='index'?geometry.index:geometry.getAttribute(name);
    const actual=prepared.batches[kind][name];
    assert.ok(Buffer.from(actual.buffer).equals(Buffer.from(expected.array.buffer)),id+' '+kind+' '+name);
   }
  }
  if(kit.close)verify(id,kit.close,prepared.close);
  if(kit.ground)verify(id,kit.ground,prepared.ground);
 }
 for(const [id,kit] of originals)verify(id,kit,decoded[id]);
 console.log(staticPlaces.length,'places',shapes.length,'templates',archive.length,'→',packed.length,'bytes');
 mkdirSync('.generated',{recursive:true});
 writeFileSync('.generated/architecture.pack',packed);
}finally{await server.close()}
