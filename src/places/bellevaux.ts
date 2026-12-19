import {ORIGIN,sampleGrid,type Geography,type TerrainGrid} from '../geography';
import {roadCanvas} from '../phone';
import {mappedSheet} from './streets';

type Street={points:number[][],width:number,walk:number};

// Sample the original centreline before adjusting any heights. A two-metre
// survey cell can include both a lane and the steep bank beside it.
function grade(t:TerrainGrid,streets:Street[]){
 const original={...t,heights:t.heights.slice()};
 const nearest=new Float32Array(t.heights.length).fill(Infinity);
 for(const {points,width,walk} of streets){
  const radius=width/2+walk;
  for(let n=1;n<points.length;n++){
   const [a,b]=points[n-1],[c,d]=points[n],dx=c-a,dz=d-b;
   const length2=dx*dx+dz*dz;
   if(!length2)continue;
   // Interpolate the grade between short survey sections, avoiding
   // individual bumps in the centreline as well as cross-slope distortion.
   const count=Math.ceil(Math.sqrt(length2)/9);
   const levels=Array.from({length:count+1},(_,i)=>
    sampleGrid(original,a+dx*i/count,b+dz*i/count)+ORIGIN[2]);
   const margin=radius+3;
   const x0=Math.max(0,Math.floor((Math.min(a,c)-margin-t.minX)/2));
   const z0=Math.max(0,Math.floor((Math.min(b,d)-margin-t.minZ)/2));
   for(let j=z0;j<t.rows&&t.minZ+j*2<=Math.max(b,d)+margin;j++){
    for(let i=x0;i<t.columns&&t.minX+i*2<=Math.max(a,c)+margin;i++){
     const x=t.minX+i*2,z=t.minZ+j*2,k=j*t.columns+i;
     const u=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/length2));
     const px=a+u*dx,pz=b+u*dz,dist=Math.hypot(x-px,z-pz);
     if(dist>=margin||dist>=nearest[k])continue;
     nearest[k]=dist;
     const edge=2*Math.min(i,j,t.columns-1-i,t.rows-1-j);
     const blend=Math.min(1,(margin-dist)/3,edge/10);
     const h=original.heights[k];
     const m=Math.min(count-1,Math.floor(u*count));
     const level=levels[m]+(levels[m+1]-levels[m])*(u*count-m);
     t.heights[k]=h+blend*(level-h);
    }
   }
  }
 }
}

export function gradeBellevaux(g:Geography){
 const tile=g.districts!.find(t=>t.name==='bellevaux')!;
 const {minX:x,minZ:z,width:w,depth:h}=tile;
 const streets:Street[]=[];
 for(const r of g.roads){
  if(r.kind!=='residential'&&r.kind!=='service')continue;
  if((r.bridge&&r.bridge!=='no')||(r.tunnel&&r.tunnel!=='no')||g.surfaceAreaIds?.has(r.id!))continue;
  if(!r.points.some(([a,b],i)=>{
   if(!i)return false;
   const [c,d]=r.points[i-1];
   return Math.max(a,c)>x-10&&Math.min(a,c)<x+w+10&&Math.max(b,d)>z-10&&Math.min(b,d)<z+h+10;
  }))continue;
  // Approximate carriageway and footway widths from SWISSIMAGE. Keep
  // service drives narrower and leave them without invented sidewalks.
  const avenue=r.id===39727171||r.id===974776889;
  const service=r.kind==='service';
  streets.push({points:r.points,width:service?3.4:avenue?6.2:5.26,walk:service?0:avenue?1.45:1.12});
 }
 grade(tile,streets);
 return {streets,tile};
}

export function bellevauxStreets(g:Geography,{streets,tile}:ReturnType<typeof gradeBellevaux>){
 const {minX:x,minZ:z,width:w,depth:h}=tile;
 const {canvas,ctx}=roadCanvas(w*5,h*5,5,-x*5,-z*5);
 ctx.lineJoin='round';
 // Complete each pass across the network so a kerb never cuts a junction.
 function pass(color:string,extra:number|'walk',slabs=false){
  ctx.strokeStyle=color;
  ctx.lineCap=slabs?'butt':'round';
  ctx.setLineDash(slabs?[.77,.035]:[]);
  for(const {points,width,walk} of streets){
   if(!walk&&(extra==='walk'||extra>0))continue;
   ctx.lineWidth=width+2*(extra==='walk'?walk:extra);
   ctx.beginPath();
   for(const [a,b] of points)ctx.lineTo(a,b);
   ctx.stroke();
  }
 }
 pass('#5e5952','walk');
 pass('#969083','walk',true);
 pass('#575550',.31);
 pass('#b8b2a3',.23);
 pass('#414344',0);
 pass('#626563',-.26);
 // Faded transverse markings visible in SWISSIMAGE. Their purpose
 // is uncertain, so preserve the pale paint and approximate spacing.
 ctx.translate(1469.5,-946.05);
 ctx.rotate(-.144);
 ctx.fillStyle='rgba(228,221,193,.66)';
 for(let i=0;i<8;i++)ctx.fillRect((i-3.5)*1.65-.12,-2.85,.24,5.7);
 return mappedSheet(g,canvas,'Bellevaux streets',x,z,w,h,2);
}
