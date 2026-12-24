import * as T from 'three';
import {Kit,iron,cream,glass} from './shared/kit';

export const halfGauge=.7175,railTop=50.436;
const steel=0x686c68,blue=0x183971;

// Suspended enamel boards, with raised numerals facing along the platform.
function board(k:Kit,x:number,z:number,n:number,y:number){
 for(const d of [-.29,.29])k.box([x,y-.25,z+d],[.045,.5,.045],steel);
 k.box([x,y-.73,z],[.16,.76,.83],blue);
 for(const s of [-1,1])k.at([x+s*.084,y-.73,z],s*Math.PI/2,()=>{
  for(const i of (n===4?[0]:[-1,0,1]))k.box([0,i*.25,0],[.37,.058,.02],cream,'lamp');
  for(const i of [-1,1]){
   if(n===4||i===(n===2?1:-1))k.box([.16,i*.125,0],[.057,.25,.02],cream,'lamp');
   if(n===6||i===(n===2?-1:1))k.box([-.16,i*.125,0],[.057,.25,.02],cream,'lamp');
  }
 });
}

export function platforms(k:Kit){
 // Survey roof limits and valley heights in the straight track frame.
 for(const [z,x,length,start,end,h,span,n] of [
  [-16.4,0,202,-69.74,81.77,54.27,3.73,2],
  [-31.04,0,202,-70.11,82.11,54.27,3.72,4],
  [-45.32,13,174,-23.86,82.09,54.52,3.02,6]
 ]){
  k.box([x,50.42,z],[length,.99,6.28],0xa8a49b);
  const centre=(start+end)/2,len=end-start;
  for(const s of [-1,1]){
   k.box([x,50.81,z+s*3.11],[length,.22,.2],0xd5c8b1);
   k.box([x,50.63,z+s*3.14],[length,.09,.04],iron);
   k.box([x,50.927,z+s*2.87],[length,.024,.48],0xe2dccc);
   for(const d of [2.28,2.36,2.44])k.box([x,50.93,z+s*d],[length,.03,.047],cream);
   for(let u=x-length/2+2;u<x+length/2;u+=2)
    k.box([u,50.94,z+s*2.87],[.028,.009,.48],steel);
   for(const d of [1.3,span]){
    const y=h+d*(n===4?.118:.09);
    k.box([centre,y-.109,z+s*d],[len,.26,.15],steel);
    k.box([centre,y-.25,z+s*d],[len,.05,.21],0xb4aca0);
   }
  }
  k.box([centre,h-.1,z],[len,.24,.26],iron);
  const bays=Math.ceil(len/9.5),step=len/bays;
  for(let i=0;i<bays;i++){
   const u=start+(i+.5)*step;
   k.post([u,(50.9+h)/2,z],.122,.122,h-50.9,steel,8);
   k.box([u,51.14,z],[.37,.46,.37],iron);
   k.box([u,h-.68,z],[.31,.4,.32],steel);
   for(const s of [-1,1]){
    k.bar([u,h-.98,z],[u,h-.06,z+s*1.45],.083,steel,6);
    k.bar([u,h-.16,z],[u,h+.16,z+s*span],.108,steel,6);
    k.box([u,h-.19,z+s*1.3],[4.32,.09,.16],cream,'lamp');
   }
   if(i%3===1)board(k,u,z+1.3,n,h-.12);
   if(i%3===0&&i<bays-1){
    const b=u+step/2;
    for(const d of [-1.75,0,1.75])k.box([b+d,52.01,z],[.085,2.22,.108],steel);
    for(const d of [-.875,.875])k.box([b+d,52.14,z],[1.67,1.81,.048],glass);
    for(const y of [51.22,52.35,53.08])k.box([b,y,z],[3.62,.095,.134],y===52.35?cream:steel);
    for(const s of [-1,1])k.bench(b,50.915,z+s*.53,s===1?0:Math.PI);
   }
  }
 }
}

// Raked cab with a continuous windscreen. Local +x points out of the carriage.
export function cab(k:Kit,x:number,z:number,sign:number){
 k.at([x,0,z],sign===1?0:Math.PI,()=>{
  function section(points:number[][],width:number,color:number){
   const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)));
   k.add(new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false}),[0,0,-width/2],color);
  }
  section([[10.8,.46],[13.28,.66],[13.54,1.33],[13.2,1.73],[10.8,1.73]],2.77,0xbb3029);
  section([[10.8,1.73],[13.2,1.73],[11.78,3.15],[10.8,3.15]],2.71,0x1b2933);
  section([[10.8,3.15],[11.78,3.15],[11.24,3.46],[10.8,3.46]],2.48,0xdedcd4);
  k.box([13.51,.72,0],[.58,.23,.37],iron);
  for(const d of [-.85,.85])k.box([13.5,1.27,d],[.16,.17,.37],cream,'lamp');
 });
}
