import * as T from 'three';
import {type Kit,cream,stone,glass,iron} from './shared/kit';
import {sash} from './shared/craft';

const jaune=0xd5af73,shade=0x926940;
// The openings, sculpture and stair profiles are interpretations within the
// surveyed returns of the Collège Latin (ID_1FE475). +Z faces the lake.
function courses(k:Kit,w:number,top:number){
 k.box([0,13.64,.01],[w,top-5.5,.2],jaune);
 k.box([0,5.45,.12],[w,2.6,.29],0xbfb29d);
 for(const y of [6.79,14.33,14.61,top-1.02,top-.52,top-.24])
  k.box([0,y,.18],[w,.19,y>20?.88:.52],stone);
 k.fine(d=>{
  for(let x=-w/2+.31;x<w/2;x+=.59)d.box([x,top-.76,.32],[.24,.34,.4],cream);
 });
}
function wing(k:Kit,w:number,n:number){
 courses(k,w,22.32);
 for(let i=0;i<n;i++){
  const x=w*((i+.5)/n-.5);
  for(const [y,h] of [[8.85,3.06],[12.53,1.41],[17.18,3.18]]){
   sash(k,x,y,.13,1.56,h);
   k.box([x,y+h/2+.19,.28],[2.12,.18,.46],stone);
   if(y>15)k.box([x,19.12,.35],[2.32,.14,.68],cream);
  }
 }
}
function arcade(k:Kit,street:boolean){
 courses(k,street?17.48:16.62,street?23:22.48);
 for(const x of [-3.34,0,3.34]){
  for(const y of [7,15.18]){
   const door=street&&y===7,h=door?5.76:y===7?5.27:4.63;
   const spring=y+h-1.33;
   k.arch(x,y-.09,.16,3.13,h+.32,false,shade);
   k.arch(x,y,.27,2.66,h,false,door?0x39251e:glass);
   k.box([x,spring,.41],[2.75,.11,.16],cream);
   k.box([x,y+h+.17,.37],[.31,.49,.36],cream);
   k.fine(d=>{
    for(let i=-2;i<=2;i++)d.box([x+i*.45,(y+spring)/2,.36],[.048,spring-y,.062],door?0x755139:cream);
    for(let v=y+.56;v<spring;v+=.56)d.box([x,v,.38],[2.66,.042,.058],door?0x755139:cream);
    for(let i=1;i<8;i++){
     const a=i*Math.PI/8;
     d.bar([x,spring,.39],[x+1.31*Math.cos(a),spring+1.31*Math.sin(a),.39],.027,cream,5);
    }
   });
   if(door)for(const s of [-1,1])k.box([x+s*.15,y+1.33,.47],[.072,.59,.11],0xc29949);
  }
  k.box([x,15.04,.46],[3.33,.21,.78],stone);
  k.box([x,15.85,.72],[3.33,.092,.1],iron);
  for(let i=-7;i<=7;i++)k.box([x+.214*i,15.45,.72],[.042,.76,.048],iron);
 }
 for(const s of [-1,1]){
  const x=s*6.51;
  for(const y of street?[15.37]:[7.89,15.37]){
   k.arch(x,y,.19,1.64,3.79,false,shade);
   k.box([x,y,.42],[1.57,.22,.83],cream);
   k.post([x,y+1.22,.43],.5,.29,2.35,cream,9);
   k.add(new T.SphereGeometry(.287,10,8).scale(.87,1.22,1),[x,y+2.61,.46],cream);
   for(const side of [-1,1])k.bar([x+side*.33,y+2.14,.43],[x+side*.45,y+1.34,.59],.113,stone);
  }
  if(!street){
   k.add(new T.CircleGeometry(.67,20),[x,12.94,.21],shade);
   k.add(new T.TorusGeometry(.66,.085,6,20),[x,12.94,.25],stone);
   k.add(new T.SphereGeometry(.34,10,8).scale(.87,1.32,1),[x,13,.31],cream);
  }
  for(const dx of [5.24,7.91]){
   k.box([s*dx,14.28,.23],[.53,15.34,.48],stone);
   for(const y of [7.36,14.41,20.92])k.box([s*dx,y,.34],[.84,.32,.74],cream);
  }
 }
 if(street){
  for(let i=0;i<10;i++)k.box([0,6.94-i*.173,1+i*.344],[11.45,.19,1.86],0x9e998a);
  k.box([0,14.14,.86],[17.46,.38,1.73],stone);
  for(const x of [-4.99,-1.67,1.67,4.99]){
   k.post([x,10.63,.84],.425,.33,6.95,stone);
   for(const y of [7.37,13.72])k.box([x,y,.84],[1.05,.44,1.08],cream);
  }
 }
}
export function latin(k:Kit,drawWing=wing,drawArcade=arcade){
 k.at([197.63,0,27.62],Math.atan2(.5513,.8343),()=>{
  k.at([0,0,24.28],0,()=>drawArcade(k,false));
  k.at([0,0,0],Math.PI,()=>drawArcade(k,true));
  for(const s of [-1,1]){
   k.at([22.5*s,0,24.28],0,()=>drawWing(k,28.36,7));
   k.at([17.84*s,0,4.05],Math.PI,()=>drawWing(k,18.2,5));
   k.at([31.81*s,0,0],Math.PI,()=>drawWing(k,9.74,3));
   k.at([36.73*s,0,12.13],s*Math.PI/2,()=>drawWing(k,24.26,6));
  }
 });
}
