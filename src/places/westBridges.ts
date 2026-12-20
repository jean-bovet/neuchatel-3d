import * as T from 'three';
import {sampleHeight,type Geography} from '../geography';
import {streetMesh} from '../terrain';
import {packColors,packNormals} from '../vertexStorage';

// OSM bridge axes, with approximate slab depths, pavements and parapets.
// Interpolate the two graded banks instead of sampling the valley below.
export function westBridges(g:Geography):T.Object3D{
 const positions:number[]=[],colors:number[]=[],edges:number[]=[],indices:number[]=[];
 function span(a:number[],b:number[],width:number,flare:number){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const start=sampleHeight(g,a[0],a[1]),end=sampleHeight(g,b[0],b[1]);
  const steps=flare?2:1;
  for(let i=0;i<steps;i++){
   const u=i/steps,v=(i+1)/steps;
   // Broaden the shared Parcs deck where the two lanes separate.
   const radius=(t:number)=>width+flare*Math.min(1,t*2);
   function strip(left:number,h:number,right:number,k:number,color:number,walk=false,from=u,to=v){
    const j=positions.length/3;
    const tint=new T.Color(color);
    for(const t of [from,to])for(const side of [0,1]){
     const f=side?right:left;
     const across=Math.abs(f)<width?f:f+Math.sign(f)*(radius(t)-width);
     positions.push(a[0]+t*dx-across*dz/length,start+t*(end-start)+.06+(side?k:h),
      a[1]+t*dz+across*dx/length);
     colors.push(tint.r,tint.g,tint.b);
     edges.push(walk?Math.abs(f)-width+.001:0,t*length);
    }
    indices.push(j,j+1,j+2,j+2,j+1,j+3);
   }
   strip(-width,0,width,0,0x636765);
   strip(width+1.4,-.92,-width-1.4,-.92,0x827f76);
   // Seal the slab where the outer pavement overhangs a steep bank.
   if(!i)for(const t of [0,1]){
    const j=positions.length/3;
    for(const h of [0,-.92])for(const sign of [-1,1]){
     const offset=sign*(radius(t)+1.4);
     positions.push(a[0]+t*dx-offset*dz/length,start+t*(end-start)+.06+h,a[1]+t*dz+offset*dx/length);
     colors.push(.27,.26,.24);edges.push(0,0);
    }
    indices.push(j,j+1,j+2,j+2,j+1,j+3);
   }
   for(const sign of [-1,1]){
    const x=sign*width,y=sign*(width+1.4),z=y-sign*.22;
    strip(x,0,x,.12,0xb7b3aa);
    strip(x,.12,z,.12,0xaaa59b,true);
    strip(z,.12,z,.92,0xa59f92);
    strip(z,.92,y,.92,0xd5cdbf);
    strip(y,.92,y,-.92,0x98948a);
   }
   if(!i)for(let s=3;s<length-4;s+=7)strip(-.08,.008,.08,.008,0xdad6c9,false,s/length,(s+2.8)/length);
  }
 }
 const road=(id:number)=>g.roads.find(r=>r.id===id)!.points;
 const maillefer=road(30571427);
 span(maillefer[0],maillefer.at(-1)!,3,0);
 // 462387173 and 1291294360 cross the same gorge. The eastern fork
 // and southern lane end fall on the slope in the bare-earth survey.
 const north=road(462387173).at(-1)!,south=road(865754561).at(-2)!;
 const [x,z]=road(1314529700)[0];
 span([x-4,z+2],[(north[0]+south[0])/2-3,(north[1]+south[1])/2+1.4],3,2.6);
 const geo=new T.BufferGeometry();
 geo.setIndex(indices);
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.BufferAttribute(packColors(new Float32Array(colors)),3,true));
 geo.setAttribute('edgeMetres',new T.Float32BufferAttribute(edges,2));
 geo.computeVertexNormals();
 geo.setAttribute('normal',new T.BufferAttribute(packNormals(geo.attributes.normal.array as Float32Array),3,true));
 const mesh=streetMesh(geo);
 mesh.name='Maillefer and Parcs decks';
 return mesh;
}
