import {ORIGIN,sampleGrid,type Geography,type TerrainGrid} from '../geography';
import {phone,roadCanvas} from '../phone';
import * as T from 'three';
import {sheetMaterial} from './streets';
import {Pavements} from './pavements';

type Street={points:number[][],width:number,walk:number};
type Bounds=Pick<TerrainGrid,'minX'|'minZ'|'width'|'depth'>;
type Plan={name:string,tile:TerrainGrid,bounds:Bounds,streets:Street[],openings:number[][]};

// Sample the original centreline before adjusting any heights. A survey
// survey cell can include both a lane and the steep bank beside it.
function grade(t:TerrainGrid,streets:Street[]){
 const step=t.width/(t.columns-1);
 const original={...t,heights:t.heights.slice()};
 const nearest=new Float32Array(t.heights.length).fill(Infinity);
 for(const {points,width,walk} of streets){
  // Leave room for the terrain triangles straddling the outside edge.
  // Otherwise a steep bank can pierce the new pavement between samples.
  const radius=width/2+walk+(walk?step*.85:0);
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
   const x0=Math.max(0,Math.floor((Math.min(a,c)-margin-t.minX)/step));
   const z0=Math.max(0,Math.floor((Math.min(b,d)-margin-t.minZ)/step));
   for(let j=z0;j<t.rows&&t.minZ+j*step<=Math.max(b,d)+margin;j++){
    for(let i=x0;i<t.columns&&t.minX+i*step<=Math.max(a,c)+margin;i++){
     const x=t.minX+i*step,z=t.minZ+j*step,k=j*t.columns+i;
     const u=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/length2));
     const px=a+u*dx,pz=b+u*dz,dist=Math.hypot(x-px,z-pz);
     if(dist>=margin||dist>=nearest[k])continue;
     nearest[k]=dist;
     const edge=step*Math.min(i,j,t.columns-1-i,t.rows-1-j);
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

export function gradeStreets(g:Geography){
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
 const plans:Plan[]=[{name:'Bellevaux',streets,tile,bounds:tile,openings:[]}];
 g.streetApproaches=new Set();
 g.streetMouths=new Map();
 // Keep one cropped mask per neighbourhood. Widths and paint are
 // illustrative, following the existing OSM road classes and SWISSIMAGE.
 function district(name:string,ids:number[],bounds:Bounds,tile:TerrainGrid=g.districts!.find(t=>t.name===name)!){
  const streets:Street[]=[],openings:number[][]=[];
  for(const r of g.roads)if(ids.includes(r.id!)){
   if(tile===g.coreTerrain)g.surfaceAreaIds!.add(r.id!);
   else g.streetApproaches!.add(r.id!);
   const avenue=r.kind==='tertiary';
   streets.push({points:r.points,width:avenue?6:5.26,walk:avenue?1.35:1.12});
  }
  // Leave a break in the kerb at connections to untreated streets.
  const nodes=new Set(streets.flatMap(s=>s.points.map(String)));
  for(const r of g.roads)if(!ids.includes(r.id!)&&!/foot|path|steps/.test(r.kind)){
   for(const [i,p] of r.points.entries())if(nodes.has(String(p))){
    // Place a service opening on the driveway side only.
    if(r.kind==='service'){
     const [x,z]=r.points[i+1]??r.points[i-1];
     const k=3/(Math.hypot(x-p[0],z-p[1])||1);
     openings.push([p[0]+(x-p[0])*k,p[1]+(z-p[1])*k,2.4]);
    }else{
     // Leave the roundabout and its yellow crossing clear.
     openings.push(r.id===866038021?[...p,13.5]:p);
     // Open the facing sidewalk of the old strip at a T junction.
     if(tile===g.coreTerrain&&i>0&&i<r.points.length-1){
      for(const {points} of streets){
       const q=String(points[0])===String(p)?points[1]:
        String(points.at(-1))===String(p)?points.at(-2):undefined;
       if(!q)continue;
       const k=4/(Math.hypot(q[0]-p[0],q[1]-p[1])||1);
       const cuts=g.streetMouths!.get(r.id!)??[];
       cuts.push([p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k]);
       g.streetMouths!.set(r.id!,cuts);
      }
     }
    }
   }
  }
  grade(tile,streets);
  plans.push({name,tile,streets,bounds,openings});
 }
 district('roulant',[
  27654157, // Rue de Port-Roulant
  36136023, // Grise-Pierre
  40705398, // Rue de l’Évole
 ],{minX:-1560,minZ:470,width:350,depth:220});
 district('serrieres',[
  157637743, // Rue des Troncs
  35536365, // Rue du Pain-Blanc
 ],{minX:-2330,minZ:770,width:328,depth:152});
 district('Charles-Knapp',[149115307,1067619084],{minX:-118,minZ:-870,width:216,depth:140},g.coreTerrain!);
 district('Vieux-Châtel',[39350388],{minX:782,minZ:-658,width:108,depth:80},g.coreTerrain!);
 return plans;
}

// One byte per pixel, including at reduced mip levels. The first half
// encodes the road footprint and gutter, the rest encodes white paint.
function roadMask(ctx:CanvasRenderingContext2D){
 const {width,height}=ctx.canvas;
 const pixels=ctx.getImageData(0,0,width,height).data;
 const mask=new Uint8Array(width*height);
 // Convert the painted red channel to linear coverage before filtering.
 const codes=Uint8ClampedArray.from({length:256},(_,r)=>r<=98?
  96+(r-72)*32/26:128+127*Math.max(0,1.16*(Math.pow((r/255+.055)/1.055,2.4)-.136)));
 for(let i=0,j=0;i<mask.length;i++,j+=4){
  if(pixels[j+3])mask[i]=Math.round(codes[pixels[j]]*pixels[j+3]/255);
 }
 ctx.canvas.width=0;
 const map=new T.DataTexture(mask,width,height,T.RedFormat);
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.flipY=true;map.needsUpdate=true;
 return map;
}

export function streetSheet(plan:Plan,terrain:T.BufferGeometry){
 const {streets,name,bounds:{minX:x,minZ:z,width:w,depth:h}}=plan;
 const scale=name==='Bellevaux'?5:name==='roulant'?4:3;
 const {ctx}=roadCanvas(w*scale,h*scale,scale,-x*scale,-z*scale);
 ctx.lineJoin='round';
 const walks=sidewalks(plan,ctx);
 ctx.fillStyle='#626563';
 ctx.fill('evenodd');
 ctx.strokeStyle='#484b49';
 ctx.lineWidth=.44;
 ctx.stroke();
 ctx.lineCap='round';
 ctx.strokeStyle=ctx.fillStyle;
 for(const {points,width,walk} of streets)if(!walk){
  ctx.lineWidth=width;
  ctx.beginPath();
  for(const [a,b] of points)ctx.lineTo(a,b);
  ctx.stroke();
 }
 markings(ctx,plan);
 if(name==='roulant'){
  // End squarely just before the mapped crossing (way 1541238798).
  ctx.translate(-1541.15,678.75);
  ctx.rotate(-.448);
  ctx.clearRect(-22,-12,22,24);
 }
 const material=sheetMaterial(roadMask(ctx),`
  float code=diffuseColor.r*255.;
  diffuseColor.a=clamp(code/112.,0.,1.);
  diffuseColor.rgb=mix(vec3(.065,.07,.067),vec3(.122,.13,.125),clamp((code-96.)/32.,0.,1.));
  float coverage=max(0.,(code-128.)/127.);
  float nearPaint=smoothstep(${phone?'.19,.92':'.32,.72'},coverage);
  float ink=mix(nearPaint,.47*coverage,smoothstep(.04,.32,length(fwidth(roadXZ))));
  // The transverse bars are faded, without the sharp white dash edges.
  if(abs(roadXZ.x-1469.5)<7.&&abs(roadXZ.y+946.)<4.)ink=coverage*1.5;
  if(coverage>.01)diffuseColor.rgb=mix(vec3(.123,.13,.125),vec3(.65,.63,.55),ink);
 `);
 material.customProgramCacheKey=()=>'bellevaux-paint';
 // Remap the existing city-wide UVs to the street mask.
 material.map!.repeat.set(6000/w,5000/h);
 material.map!.offset.set(-(x+3000)/w,(z+h-2500)/h);
 const sheet=new T.Mesh(terrain,material);
 // In the centre reuse the ground attributes, indexing only the cells
 // of this 4 m grid patch. The rest of the city has its own street detail.
 const {tile}=plan;
 if(tile.width/(tile.columns-1)===4){
  const patch=new T.BufferGeometry(),indices:number[]=[],box=new T.Box3();
  for(const [key,a] of Object.entries(terrain.attributes))patch.setAttribute(key,a);
  for(let j=0;j<=h;j+=4)for(let i=0;i<=w;i+=4){
   const k=((z+j-tile.minZ)*tile.columns+x+i-tile.minX)/4;
   box.expandByPoint(new T.Vector3().fromBufferAttribute(terrain.attributes.position,k));
   if(j<h&&i<w)indices.push(k,k+tile.columns,k+1,k+tile.columns,k+tile.columns+1,k+1);
  }
  patch.setIndex(indices);
  patch.boundingSphere=box.getBoundingSphere(new T.Sphere());
  sheet.geometry=patch;
 }
 sheet.name=name+' streets';sheet.receiveShadow=true;
 sheet.position.y=.017;
 sheet.add(walks);
 return sheet;
}

function markings(ctx:CanvasRenderingContext2D,{name,streets,openings,bounds}:Plan){
 ctx.save();
 ctx.lineCap='butt';
 // A soft shoulder spans adjacent texels even on diagonal strokes.
 // Keep green and blue at the asphalt colour for the paint shader.
 function line(points:number[][]){
  ctx.beginPath();
  for(const [x,z] of points)ctx.lineTo(x,z);
  // Widen the coverage on half-resolution phone canvases.
  ctx.lineWidth=phone?.74:.5;ctx.strokeStyle='#a96563';ctx.stroke();
  ctx.lineWidth=phone?.35:.225;ctx.strokeStyle='#ff6563';ctx.stroke();
 }
 if(name!=='Bellevaux'){
  ctx.beginPath();
  ctx.rect(bounds.minX,bounds.minZ,bounds.width,bounds.depth);
  const gaps=[...openings];
  // Keep the main road dashes clear of side street mouths.
  for(const street of streets)if(street.width===6){
   for(const p of street.points)if(streets.some(s=>s.width<6&&s.points.some(q=>String(p)===String(q))))gaps.push(p);
  }
  for(const [x,z] of gaps){
   ctx.moveTo(x+6,z);ctx.arc(x,z,6,0,Math.PI*2);
  }
  ctx.clip('evenodd');
  ctx.setLineDash([2.8,4.2]);
  for(const street of streets)if(street.width===6)line(street.points);
  ctx.restore();
  return;
 }
 // Illustrative centre dashes on the two wider avenues. Keep the dash
 // rhythm through bends but leave junction mouths and existing bars clear.
 ctx.save();
 ctx.beginPath();
 ctx.rect(1310,-1110,380,280);
 for(const [x,z,r] of [[1469.5,-946,8],[1641,-1002,6],[1525,-955,4],[1651,-906,4]]){
  ctx.moveTo(x+r,z);
  ctx.arc(x,z,r,0,Math.PI*2);
 }
 ctx.clip('evenodd');
 ctx.setLineDash([2.8,4.2]);
 for(const street of streets)if(street.width===6.2)line(street.points);
 ctx.restore();
 // SWISSIMAGE shows short dashed triangles at these two junctions.
 // Fit the arms to the modelled carriageways, without assuming priority.
 function junction(corners:number[][],arms:number[][]){
  for(const [i,p] of corners.entries()){
   for(const q of [corners[(i+1)%3],arms[i]]){
    const length=Math.hypot(p[0]-q[0],p[1]-q[1]);
    const half=length/(2*Math.round(length/(q===arms[i]?2:1.5)));
    ctx.setLineDash([half,half]);
    ctx.lineDashOffset=-half/2;
    line([p,q]);
   }
  }
 }
 junction([[1482.42,-1029.3],[1478.9,-1025.7],[1485.45,-1024.4]],
  [[1482.5,-1037],[1470,-1024.77],[1494.4,-1019.55]]);
 junction([[1437.6,-892.4],[1441.35,-885.3],[1444.2,-887.45]],
  [[1431,-898.1],[1443.55,-876.3],[1453.5,-883.66]]);
 ctx.restore();
 // Faded transverse markings visible in SWISSIMAGE.
 ctx.translate(1469.5,-946.05);
 ctx.rotate(-.144);
 ctx.fillStyle='rgba(228,221,193,.66)';
 for(let i=0;i<8;i++)ctx.fillRect((i-3.5)*1.65-.12,-2.85,.24,5.7);
}

// Trace the union once, including closed blocks. Keep asphalt on the right
// so the same outward normal works on both sides and around traffic islands.
function sidewalks({tile,streets,openings,name,bounds}:Plan,ctx:CanvasRenderingContext2D){
 const {minX,minZ,width,depth}=bounds;
 const step=tile.width/(tile.columns-1);
 const scale=4,pad=10,left=minX-pad,north=minZ-pad;
 const w=(width+2*pad)*scale,h=(depth+2*pad)*scale;
 const road=new Uint8Array(w*h),drive=new Uint8Array(w*h);
 for(const {points,width,walk} of streets){
  for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[c,d]=points[i],dx=c-a,dz=d-b;
   const length2=dx*dx+dz*dz||1;
   const x0=Math.max(1,Math.floor((Math.min(a,c)-4-left)*scale));
   const z0=Math.max(1,Math.floor((Math.min(b,d)-4-north)*scale));
   for(let j=z0;j<h-1&&north+j/scale<Math.max(b,d)+4;j++){
    for(let k=x0;k<w-1&&left+k/scale<Math.max(a,c)+4;k++){
     const u=left+(k+.5)/scale-a,v=north+(j+.5)/scale-b;
     const t=Math.max(0,Math.min(1,(u*dx+v*dz)/length2));
     const gap=Math.hypot(u-t*dx,v-t*dz)-width/2,index=j*w+k;
     if(walk&&gap<=0)road[index]=Math.round(walk*100);
     if(!walk&&gap<1)drive[index]=Math.max(drive[index],Math.min(1,1-gap)*255);
    }
   }
  }
 }
 const next=new Map<number,number>();
 for(let i=w;i<road.length-w;i++)if(road[i]){
  if(!road[i-w])next.set(i,i+1);
  if(!road[i+1])next.set(i+1,i+1+w);
  if(!road[i+w])next.set(i+1+w,i+w);
  if(!road[i-1])next.set(i+w,i);
 }
 const paving=new Pavements();
 ctx.beginPath();
 for(const start of next.keys()){
  let loop:number[][]=[];
  let key=start;
  while(next.has(key)){
   const i=key;
   key=next.get(i)!;
   next.delete(i);
   loop.push([left+i%w/scale,north+Math.floor(i/w)/scale,
    Math.max(road[i],road[i-1],road[i-w],road[i-w-1])/100]);
  }
  const n=loop.length;
  if(n<20)continue;
  // Two moving averages round the inside corners and remove grid steps.
  // A wider road has a larger turning radius.
  for(const factor of [2.9,2.1])loop=loop.map(([,,walk],i)=>{
   const r=Math.round(walk*factor*scale);
   let x=0,z=0,size=0;
   for(let j=-r;j<=r;j++){
    const p=loop[(i+j+n)%n];
    x+=p[0];z+=p[1];size+=p[2];
   }
   const count=2*r+1;
   return [x/count,z/count,size/count];
  });
  ctx.moveTo(loop[0][0],loop[0][1]);
  let along=0;
  paving.breakPath();
  for(let i=0;i<=n;i+=2){
   const [x,z,walk]=loop[i%n];
   ctx.lineTo(x,z);
   const [a,b]=loop[(i+n-3)%n],[c,d]=loop[(i+3)%n];
   const len=Math.hypot(d-b,c-a)||1,nx=(d-b)/len,nz=(a-c)/len;
   const edge=Math.min(x-minX,z-minZ,minX+width-x,minZ+depth-z);
   if(edge<0||openings.some(([a,b,r=4.6])=>Math.hypot(x-a,z-b)<r)){paving.breakPath();continue;}
   if(i)along+=Math.hypot(x-loop[i-2][0],z-loop[i-2][1]);
   const cut=(s:number)=>drive[Math.floor((z+nz*s-north)*scale)*w+Math.floor((x+nx*s-left)*scale)];
   const rise=.014+.106*Math.min(1,edge/3)*(1-Math.max(cut(0),cut(walk))/255);
   // Follow the same diagonal as the ground triangles.
   function height(s:number){
    const px=x+s*nx,pz=z+s*nz;
    const u=(px-tile.minX)/step,v=(pz-tile.minZ)/step;
    const col=Math.max(0,Math.min(tile.columns-2,Math.floor(u)));
    const row=Math.max(0,Math.min(tile.rows-2,Math.floor(v)));
    const k=row*tile.columns+col,f=u-col,g=v-row,H=tile.heights,L=tile.columns;
    const level=f+g<1?H[k]*(1-f-g)+H[k+1]*f+H[k+L]*g:
     H[k+L+1]*(f+g-1)+H[k+1]*(1-g)+H[k+L]*(1-f);
    return level-ORIGIN[2];
   }
   const level=height(0);
   paving.add(x,level,z,along,nx*walk,nz*walk,rise,Math.min(0,height(walk)-level)-.12);
  }
  ctx.closePath();
 }
 const mesh=paving.mesh();
 mesh.name=name+' pavements';
 return mesh;
}
