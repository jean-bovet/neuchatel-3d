import type {Geography} from './geography';
import type {CameraGround} from './cameraGround';

type Track={points:number[][],id:number,layer?:string,tunnel?:string,bridge?:string,covered?:string};
type Batch={positions:number[],indices:number[],edges:number[],colors:number[]};
type Section={x:number,z:number,d:number,left:number,right:number,nx:number,nz:number,y:number,top?:number[]};
const tagged=(s?:string)=>s&&s!=='no'&&s!=='0';

// Join degree-two OSM endpoints before computing mitres and sleeper phase.
// Leave turnouts separate so a branch cannot pull the main line sideways.
function routes(tracks:Track[]){
 const ends=new Map<string,Track[]>(),remaining=new Set(tracks);
 for(const t of tracks)for(const p of [t.points[0],t.points.at(-1)!]){
  const key=String(p);
  ends.set(key,[...ends.get(key)??[],t]);
 }
 const lines:number[][][]=[];
 for(const t of remaining){
  remaining.delete(t);
  const line=t.points.slice();
  for(let side=0;side<2;side++){
   line.reverse();
   while(true){
    const key=String(line.at(-1)),options=ends.get(key)!;
    const next=options.length===2&&options.find(r=>remaining.has(r));
    if(!next)break;
    remaining.delete(next);
    const p=next.points.slice();
    if(String(p[0])!==key)p.reverse();
    line.push(...p.slice(1));
   }
  }
  lines.push(line);
 }
 return lines;
}

// Local metre coordinates from geography.json. Widths and clearance margins
// are inferred. Index streets and already accepted beds in 32 m cells.
function clearance(){
 const cells=new Map<number,number[][]>();
 const key=(x:number,z:number)=>Math.floor(x/32)*1024+Math.floor(z/32);
 function add(a:number[],b:number[],radius:number){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
  if(!l)return;
  const segment=[a[0],a[1],dx,dz,l,radius*radius];
  for(let i=Math.floor((Math.min(a[0],b[0])-radius)/32);i<=Math.floor((Math.max(a[0],b[0])+radius)/32);i++)
   for(let j=Math.floor((Math.min(a[1],b[1])-radius)/32);j<=Math.floor((Math.max(a[1],b[1])+radius)/32);j++){
    const k=i*1024+j;
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k)!.push(segment);
   }
 }
 function blocked(x:number,z:number){
  return cells.get(key(x,z))?.some(([a,b,dx,dz,l,r])=>{
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l));
   return (x-a-t*dx)**2+(z-b-t*dz)**2<r;
  });
 }
 return {add,blocked};
}

export function railBeds(g:Geography&{railFeatures?:Track[]},ground:Pick<CameraGround,'height'>,
 batch:Batch,offsets:(p:number[][],w:number)=>number[][]){
 const {positions,indices,colors,edges}=batch;
 const {add,blocked}=clearance(),tile=g.terrain;
 for(const {kind,points,tunnel} of g.roads){
  if(tagged(tunnel))continue;
  const radius=/foot|steps|path|pedestrian/.test(kind)?3:/primary|secondary|tertiary|motorway/.test(kind)?7:5;
  for(let i=1;i<points.length;i++)add(points[i-1],points[i],radius);
 }
 // The extract omits covered tags. These four ways intersect surveyed
 // swissBUILDINGS3D roof triangles at their centreline (1 m sampling).
 const tracks=(g.railFeatures??[]).filter(t=>t.points.length>1&&!tagged(t.bridge)&&!tagged(t.tunnel)&&
  !tagged(t.layer)&&!tagged(t.covered)&&![35567691,339995837,683905515,683905516].includes(t.id));
 const lines=routes(tracks).map(p=>{
  const d=[0];
  for(let i=1;i<p.length;i++)d.push(d[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  return {p,d,length:d.at(-1)!};
 }).sort((a,b)=>b.length-a.length);
 for(const {p,d} of lines){
  const normal=offsets(p,1.78);
  let run:Section[]=[];
  function flush(){
   if(run.length&&run.at(-1)!.d-run[0].d>=15){
    let last=0;
    for(let i=0;i<run.length;i++){
     const {x,z,nx,nz,left,right,d,top}=run[i],k=positions.length/3;
     // Both colours store the same distance fade in the red channel.
     const fade=Math.min(1,(d-run[0].d)/6,(run.at(-1)!.d-d)/6);
     const vertex=(s:number,h:number)=>{
      positions.push(x+nx*s,h,z+nz*s);
      colors.push(fade,0,0);
      edges.push(31.78-s*1.78,d);
     };
     vertex(1,left+.065);
     if(top||run[i-1]?.top||run[i+1]?.top||Math.abs(left-right)>.22){
      // Split the adjacent flat row too, so a diagonal never cuts
      // through the raised track from the downhill ballast shoulder.
      vertex(.56,(top?.[0]??(.78*left+.22*right+.065))+.025);
      vertex(-.56,(top?.[1]??(.22*left+.78*right+.065))+.025);
     }
     vertex(-1,right+.065);
     if(i){
      // Connect two or four vertices per row. Fan out from the opposite
      // shoulder at transitions, sharing the same outer edge throughout.
      const end=positions.length/3-1;
      let a=last,b=k;
      while(a<k-1||b<end){
       if(b===end||a<k-1&&edges[2*(a+1)]<=edges[2*(b+1)]){
        indices.push(a,a+1,b);a++;
       }else{
        indices.push(b,a,b+1);b++;
       }
      }
      add([run[i-1].x,run[i-1].z],[x,z],3.58);
     }
     last=k;
    }
   }
   run=[];
  }
  for(let i=1;i<p.length;i++){
   // Sample the crest beside Rue des Cèdres at metre intervals.
   const crest=Math.abs(p[i][0]-2010)<75&&Math.abs(p[i][1]+1428)<50;
   const length=d[i]-d[i-1];
   const inset=g.districts?.some(t=>p[i][0]>t.minX-length&&p[i][0]<t.minX+t.width+length&&
    p[i][1]>t.minZ-length&&p[i][1]<t.minZ+t.depth+length);
   const steps=Math.ceil(length/(crest?1:inset?1.5:3));
   for(let j=i===1?0:1;j<=steps;j++){
    const t=j/steps;
    const mix=(a:number[][],k:number)=>a[i-1][k]*(1-t)+a[i][k]*t;
    const x=mix(p,0),z=mix(p,1),nx=mix(normal,0),nz=mix(normal,1);
    const u=x-tile.minX,v=z-tile.minZ;
    // Keep the authored Gare bed, platforms and approaches clear.
    if(Math.min(u,v,tile.width-u,tile.depth-v)<3||
      (Math.abs(.896*(x-540)-.444*(z+694))<109&&Math.abs(.444*(x-540)+.896*(z+694)+26)<28)||
      blocked(x,z)){flush();continue;}
    const left=ground.height(x+nx,z+nz),right=ground.height(x-nx,z-nz);
    const y=ground.height(x,z),previous=run.at(-1),distance=d[i-1]+length*t;
    let top:number[]|undefined;
    if(Math.min(left,right,y)<1){flush();continue;}
    if(crest||Math.abs(left-right)>.32||Math.abs((left+right)/2-y)>.025||
      previous&&Math.abs(left-right-previous.left+previous.right)>.12){
     // Where the terrain grid straddles a bank, support the gauge on a
     // narrower bench. Limit cant to ~9 cm between rails and tie both
     // shoulders back to measured ground within a 0.78 m horizontal run.
     const l=ground.height(x+.56*nx,z+.56*nz),r=ground.height(x-.56*nx,z-.56*nz);
     top=[Math.max(l,r-.126,y-.025)+.075,Math.max(r,l-.126,y-.025)+.075];
     if(Math.abs(left-right)>.72||Math.max(top[0]-left,top[1]-right)>.52||
       Math.max(left-top[0],right-top[1])>.12||Math.abs((l+r)/2-y)>.13){
      flush();continue;
     }
    }
    if(previous){
     const a=previous.top?(previous.top[0]+previous.top[1])/2:(previous.left+previous.right)/2+.065;
     const b=top?(top[0]+top[1])/2:(left+right)/2+.065;
     const mid=ground.height((x+previous.x)/2,(z+previous.z)/2);
     if(Math.max(Math.abs(b-a),Math.abs(y-previous.y))>.085*(distance-previous.d)||
      Math.abs(mid-(y+previous.y)/2)>.045||mid>(a+b)/2-.02||
      blocked((x+previous.x)/2,(z+previous.z)/2))flush();
    }
    run.push({x,z,nx,nz,left,right,d:distance,top,y});
   }
  }
  flush();
 }
}
