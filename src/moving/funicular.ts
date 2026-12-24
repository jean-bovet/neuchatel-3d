import * as T from 'three';
import type {Geography} from '../data/geography';
import {Kit,iron,oak} from '../places/shared/kit';
import {unitBox} from '../places/shared/batch';
import {carDistance,end,line,location,ratio} from './funicularRoute';

// Keep the crown count and the surveyed heights. Where the interpreted
// approach crosses a crown, place its centre just outside the track reserve.
export function clearFunicular(survey:number[][]=[]){
 for(const row of survey){
  const [x,z,,radius]=row;
  if(row.length!==4||z> -2029||z< -2490||x<2380||x>2500)continue;
  const axis=2474+(z+2030)*ratio,margin=radius+2;
  if(Math.abs(x-axis)<margin)row[0]=axis+(x<axis?-margin:margin);
 }
}

function formation(k:Kit){
 const scale=Math.hypot(1,ratio);
 // The old passing place survives here as a widened shoulder only.
 const edge=(d:number)=>1.67+3.4*T.MathUtils.smoothstep(65-Math.abs(d-1000),0,42);
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],span=(b.d-a.d)*scale,rise=b.y-a.y;
  const bridge=a.d>=461&&b.d<=540;
  function beam(x:number,y:number,w:number,h:number,color:number){
   const m=new T.Matrix4().makeScale(w,h,span);
   m.elements[9]=-rise;
   m.setPosition(x,(a.y+b.y)/2+y,-(a.d+b.d)*scale/2);
   k.batches.solid.add(unitBox,m,color);
  }
  beam(0,bridge?-.63:-2.35,3.34,bridge?.74:4.18,0x817e72);
  if(bridge&&i%2===0)k.box([0,a.y-5,-a.d*scale],[2.6,9,1.15],0x969589);
  if(edge(a.d)>1.67||edge(b.d)>1.67){
   const shoulder=new T.BoxGeometry(1,1,1),p=shoulder.attributes.position;
   for(let j=0;j<p.count;j++){
    const {d,y}=p.getZ(j)>0?a:b;
    p.setXYZ(j,p.getX(j)>0?edge(d):1.64,y+(p.getY(j)>0?-.37:-5),-d*scale);
   }
   shoulder.computeVertexNormals();
   k.add(shoulder,[0,0,0],0x85856a);
  }
  for(const side of [-1,1])beam(.534*side,-.07,.08,.14,0x474844);
  beam(0,-.13,.048,.048,0x282827);
  if(a.d<75||b.d>end-75){
   const platform=a.d<16||b.d>end-16;
   if(platform)beam(2.33,-1.98,1.78,5.15,0xb7ac94);
   for(const side of [-1,1])beam(side*(platform&&side>0?3.1:1.58),platform&&side>0?1.5:.91,.06,.07,iron);
   for(let d=Math.ceil(a.d/.76)*.76;d<b.d-.00001;d+=.76){
    const y=a.y+rise*(d-a.d)/(b.d-a.d);
    k.box([0,y-.2,-d*scale],[2.23,.12,.25],oak);
    if(Math.round(d/.76)%3===0)for(const side of [-1,1]){
     const outer=platform&&side>0;
     k.box([side*(outer?3.1:1.58),y+(outer?.94:.33),-d*scale],[.07,1.21,.07],iron);
    }
   }
  }else for(const side of [-1,1])beam(side*.534,-.205,.32,.14,0x594d42);
 }
}

function cabin(k:Kit){
 const red=0xd73336,blue=0x174487,black=0x19212a,pane=0x354d63;
 k.box([0,.51,0],[1.93,.4,9.5],black);
 k.box([0,1.04,0],[2.48,.8,9.8],blue);
 k.box([0,1.63,0],[2.5,.38,9.81],red);
 k.box([0,2.56,0],[2.42,1.51,9.71],black);
 k.box([0,3.37,0],[2.55,.18,9.94],red);
 k.box([0,3.5,0],[2.28,.09,9.6],0xb8b9b1);
 for(const s of [-1,1]){
  k.box([0,2.57,s*4.87],[2.26,1.3,.05],pane);
  k.box([0,.68,s*4.93],[2.48,.11,.12],0xc5c5ba);
  for(const side of [-1,1]){
   k.box([side*1.19,2.56,s*4.85],[.1,1.51,.13],red);
   k.box([side*.83,1.14,s*4.92],[.28,.14,.06],0xffedc6);
   k.bar([side*.44,.32,s*3],[side*.62,.32,s*3],.32,black,12);
  }
  for(let j=0;j<8;j++){
   const z=(j-3.5)*1.21,door=j===1||j===6;
   k.box([s*1.23,2.54,z],[.05,1.34,1.1],pane);
   k.box([s*1.25,2.55,z-.59],[.06,1.5,.07],red);
   if(door){
    k.box([s*1.26,1.48,z],[.05,1.58,1.15],blue);
    k.box([s*1.3,2,z],[.04,2.56,.05],black);
   }else for(let n=-1;n<=1;n++)
    k.box([s*1.26,1.21+.22*Math.sin(j+n),z+n*.34],[.04,.7,.32],[0xf6b933,0xd95335,0x3d91be][n+1]);
  }
 }
}

export function funicular(g:Geography,roads:T.Object3D,activity:T.Object3D){
 const material=new T.MeshLambertMaterial({vertexColors:true});
 function batch(draw:(k:Kit)=>void){
  const k=new Kit(g);
  draw(k);
  return new T.Mesh(k.batches.solid.build()!,material);
 }
 const track=batch(formation),car=batch(cabin);
 track.name='La Coudre – Chaumont';
 track.position.set(2474,0,-2030);
 track.rotation.y=Math.atan(ratio);
 roads.add(track);
 car.name='Chaumont 452';
 activity.add(car);
 let time=0;
 function update(dt:number){
  time+=dt;
  const d=carDistance(time),a=location(d-3),b=location(d+3);
  car.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
  car.rotation.set(Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z)),a.yaw,0,'YXZ');
 }
 update(0);
 return update;
}
