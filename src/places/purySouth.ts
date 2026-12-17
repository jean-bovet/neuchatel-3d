import * as T from 'three';
import {type Kit,cream,stone,iron,glass} from './kit';
import {front,sash} from './craft';

// Survey E71657 and 14B2FA. Interpreted bay depths and joinery from
// https://www.sdconstruction.ch/projet/neuchatel-place-pury-13/
export function pury13(k:Kit){
 for(const [a,b,c,d] of [[27.72,105.56,45.97,104.21],[60.5,103.11,78.75,101.77]]){
  front(k,[a,b],[c,d],L=>{
   const w=L/5;
   k.box([L/2,11.8,.01],[L,14,.18],0xcda767);
   for(let row=0;row<10;row++)
    k.box([L/2,5.64+row*.47,.19],[L,.449,.21],row%3?0xd9b879:0xdfc38c);
   for(const [y,h,z] of [[5.48,.33,.48],[10.12,.23,.56],[10.43,.26,.79],[17.82,.24,.58],[18.31,.53,.63],[18.7,.23,.83],[18.94,.14,.88]])
    k.box([L/2,y,z/2],[L+.16,h,z],y>18.9?iron:stone);
   for(let i=0;i<5;i++){
    const edge=i===0||i===4,x=w*(i+.5),z=edge?.44:.12,r=edge?.96:1.37;
    if(edge)k.box([x,14.18,.23],[w,7.29,.39],0xe4c283);
    k.arch(x,5.52,.33,2*r,4.26,false,glass);
    const spring=9.78-r;
    for(const dx of [-.62,0,.62])k.box([x+dx,spring/2+2.75,.45],[.064,spring-5.5,.08],iron);
    k.box([x,spring,.45],[2*r,.11,.096],iron);
    for(let j=1;j<6;j++){
     const t=j*Math.PI/6;
     k.bar([x,spring,.45],[x+r*Math.cos(t),spring+r*Math.sin(t),.45],.026,iron,5);
    }
    for(let j=0;j<13;j++){
     const t=(j+.5)*Math.PI/13;
     k.add(new T.BoxGeometry(.243*(r+.08),j===6?.35:.24,.24).rotateZ(t-Math.PI/2),
      [x+(r+.11)*Math.cos(t),spring+(r+.11)*Math.sin(t),.41],j===6?cream:stone);
    }
    sash(k,x,12.61,z,1.64,2.87);
    sash(k,x,16.15,z,1.59,1.75);
    k.box([x,14.36,z+.17],[2.13,.19,.44],cream);
   }
   for(const x of [2*w,3*w]){
    k.post([x,14.17,.72],.39,.31,6.68,0xe7ca90,16);
    for(const [y,r] of [[10.72,.5],[10.95,.44],[17.31,.41],[17.5,.51]])
     k.post([x,y,.72],r,r+.03,.18,cream,16);
    k.box([x,17.66,.72],[1.08,.18,1.08],stone);
   }
   for(const y of [10.58,17.86])k.box([L/2,y,.69],[3*w+.28,.2,1.16],stone);
   k.box([L/2,11.48,1.03],[3*w,.16,.31],cream);
   for(let j=0;j<36;j++){
    const x=w*(1+(j+.5)/12);
    k.post([x,11.04,1.03],.11,.064,.78,cream,6);
    k.post([x,10.95,1.03],.113,.133,.19,stone,6);
   }
  });
 }
 for(const [a,b,c,d] of [[45.99,104.21,47.08,119.47],[61.67,119.03,60.5,103.11]]){
  front(k,[a,b],[c,d],L=>{
   k.box([L/2,11.85,.01],[L,14,.21],0xe2bf83);
   for(const y of [10.28,14.38,18.43,18.76])k.box([L/2,y,.19],[L,.21,.59],stone);
   for(let j=0;j<5;j++){
    const x=(j+.5)*L/5;
    k.arch(x,5.52,.2,2.32,4.16);
    k.box([x,7.04,.31],[.08,3,.11],iron);
    k.box([x,8.52,.31],[2.31,.1,.11],iron);
    for(const y of [12.42,16.23])sash(k,x,y,.14,1.26,y<14?2.53:1.87,0x536359);
   }
  });
 }
}
