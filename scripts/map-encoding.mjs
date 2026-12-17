import assert from 'node:assert/strict';

function writer(){
 const bytes=[];
 function write(n){
  assert.ok(Number.isInteger(n)&&n>=0&&n<=0x7fffffff);
  while(n>=128){bytes.push((n&127)|128);n>>>=7;}
  bytes.push(n);
 }
 return {write,delta:n=>write(n<0?-2*n-1:2*n),finish:()=>Buffer.from(bytes)};
}

// Local heights are surveyed to centimetres. The outer grid stores the
// same precision rounded through Float32. Keep the remaining JSON intact.
export function encodeGrid(source){
 const data=JSON.parse(source),grid=data.terrain??data;
 const w=writer();
 w.write(grid.heights.length);
 let previous=0;
 for(const h of grid.heights){
  const cm=Math.round(h*100);
  w.delta(cm-previous);previous=cm;
 }
 delete grid.heights;
 return Buffer.concat([w.finish(),Buffer.from(JSON.stringify(data))]);
}

// Emit one colour per building surface. A new vertex is three millimetre
// deltas, a repeated vertex is a backward reference in the point table.
export function encodeBuildings(source,manifest){
 const w=writer();
 w.write(source.length);
 for(const kind of ['walls','roofs']){
  const {positions,colors}=manifest.meshes[kind];
  const xyz=new Float32Array(source.buffer,source.byteOffset+positions.offset,positions.count);
  const seen=new Map(),last=[0,0,0];
  w.write(positions.count/3);
  for(const building of manifest.buildings){
   const {firstVertex,vertexCount}=building.meshes[kind];
   if(!vertexCount)continue;
   w.write(vertexCount);
   const start=firstVertex*3;
   for(let axis=0;axis<3;axis++)w.write(source[colors.offset+start+axis]);
   for(let i=start;i<start+vertexCount*3;i+=3){
    const point=[Math.round(xyz[i]*1000),Math.round(xyz[i+1]*1000),Math.round(xyz[i+2]*1000)];
    const key=point.join(','),index=seen.get(key);
    if(index!==undefined){w.write(seen.size-index);continue;}
    seen.set(key,seen.size);w.write(0);
    for(let axis=0;axis<3;axis++){
     w.delta(point[axis]-last[axis]);last[axis]=point[axis];
    }
   }
  }
 }
 return w.finish();
}
