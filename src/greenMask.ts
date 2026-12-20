import {DataTexture,LinearFilter,RedFormat} from 'three';
import type {Geography} from './geography';

type Ring=number[][];
export interface Planting {forests:Ring[];vineyards:Ring[]}

// OSM closed ways from geography.json and vegetation.json. The 20 m outer
// terrain grid misses narrow belts of trees. Use one 3 m R8 field, clipped
// south of the last mapped planting. Linear sampling feathers the edges.
// Mid-grey leaves the aerial treatment alone, white marks parks, black woods.
export function coverField(g:Geography,plants:Planting){
 const canvas=document.createElement('canvas');
 canvas.width=2000;canvas.height=1340;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#808080';
 ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.scale(1/3,1/3);
 ctx.translate(3000,2500);
 ctx.lineJoin=ctx.lineCap='round';
 function path(r:Ring){
  ctx.beginPath();
  for(const [x,z] of r)ctx.lineTo(x,z);
 }
 for(const r of g.parks??[]){
  const [x,z]=r[0];
  // First mapped corners identify the custom Jardin and waterfront
  // layouts, row garden east of the station and three small paved sites.
  // These classifications and the wooded valley come from centre.jpg
  // and orthophoto-4k.jpg. Hill beds have a separate terrain material.
  if((g.hill&&x>=g.hill.minX&&x<=g.hill.minX+g.hill.width&&z>=g.hill.minZ&&z<=g.hill.minZ+g.hill.depth)
    ||[385.89,-56.84,1045.95,80.62,741.08,306.45].includes(x))continue;
  ctx.fillStyle=x===358.62?'black':'white';
  path(r);ctx.fill();
 }
 ctx.fillStyle='black';
 for(const r of plants.forests){path(r);ctx.fill();}
 // Clear approximate corridors before filtering. Narrow paths and tracks
 // also have separate geometry. Do not clear the land above tunnels.
 ctx.fillStyle=ctx.strokeStyle='#808080';
 ctx.lineWidth=6;
 for(const r of [...plants.vineyards,...g.water]){path(r);ctx.fill();ctx.stroke();}
 for(const r of (g as Geography&{rails?:Ring[]}).rails??[]){path(r);ctx.stroke();}
 for(const {points,kind,tunnel} of g.roads){
  if(tunnel&&tunnel!=='no')continue;
  ctx.lineWidth=/foot|steps|path|cycle|pedestrian/.test(kind)?4:/primary|secondary|trunk|motorway/.test(kind)?14:9;
  path(points);ctx.stroke();
 }
 const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 const data=new Uint8Array(canvas.width*canvas.height);
 for(let i=0;i<data.length;i++)data[i]=rgba[4*i];
 return data;
}

export function greenMask(g:Geography,plants:Planting){
 const pixels=coverField(g,plants);
 const texture=new DataTexture(pixels,2000,1340,RedFormat);
 texture.minFilter=texture.magFilter=LinearFilter;
 texture.needsUpdate=true;
 return texture;
}
