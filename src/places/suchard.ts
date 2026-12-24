import * as T from 'three';
import {type Kit,cream,stone,iron,glass} from './shared/kit';

// Segmental brick heads over recessed steel casements. Reuse the same
// templates for the lit and unlit bays in the architecture archive.
const head=new T.RingGeometry(.95,1.04,10,1,Math.PI*.33,Math.PI*.34);
const fan=new T.CircleGeometry(.96,10,Math.PI*.33,Math.PI*.34);
export function industrialBay(k:Kit,x:number,y:number,w:number,h:number,i:number,j:number,rows:number){
 const width=w-.79,height=h-1.12;
 const gate=j===rows-2&&i===1;
 const trim=gate?0x42615d:0xe4d7bb;
 const spring=y+height/2;
 k.box([x,y,.225],[width+.34,height+.34,.14],0x5b3026);
 k.box([x,y,.31],[width,height,.06],glass,(i+3*j)%5?'solid':'pane');
 // The centre of the circular head lies below the lintel.
 k.add(fan,[x,spring-1.28,.35],glass,'solid',[width,1.55,1]);
 k.add(head,[x,spring-1.28,.37],0xe69869,'solid',[width,1.55,1]);
 for(const s of [-1,1]){
  k.box([x+s*(width/2+.096),y,.395],[.155,height+.05,.32],0xce7553);
  k.box([x+s*width/6,y,.363],[.056,height,.078],trim);
  k.box([x,y+s*height/6,.37],[width,.056,.075],trim);
 }
 k.box([x,spring,.388],[width,.092,.11],cream);
 k.box([x,spring+.21,.44],[.21,.24,.32],stone);
 if(gate){
  k.box([x,y-height*.3,.4],[width,height*.4,.16],trim);
  k.box([x,y,.45],[.1,height,.12],trim);
 }else k.box([x,y-height/2-.082,.42],[width+.53,.16,.48],stone);
}

export function millRoof(k:Kit,L:number,top:number,rise:number,n:number){
 const slope=Math.atan2(rise,L);
 for(const [dy,z,h,depth,color] of [
  [-.44,.31,.48,.58,0x883e30],[-.23,.39,.18,.97,cream],
  [-.08,.46,.14,1.18,iron],[.016,.82,.16,.24,0x61746b]
 ]){
  k.add(new T.BoxGeometry(Math.hypot(L,rise)+.16,h,depth).rotateZ(slope),
   [L/2,top+rise/2+dy,z],color);
 }
 for(let i=0;i<n*4;i++){
  const t=(i+.5)/(n*4);
  k.box([L*t,top+rise*t-.45,.63],[.27,.31,.29],0xd69665);
 }
 for(const t of n>4?[.012,.988]:[.025]){
  const x=L*t,y=top+rise*t;
  k.bar([x,y-.12,.85],[x,y-.82,.63],.095,iron);
  k.post([x,(y+12)/2,.63],.094,.094,y-13.55,iron,8);
  for(let level=18;level<y-1;level+=4)
   k.box([x,level,.58],[.24,.108,.4],0x745246);
 }
}
