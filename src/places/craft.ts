import * as T from 'three';
import {Kit,cream,stone,glass,iron,oak,type XY} from './kit';

// The order of endpoints follows the outward normal of the measured wall.
export function front(k:Kit,a:XY,b:XY,fn:(length:number)=>void){
 const dx=a[0]-b[0],dz=a[1]-b[1];
 k.at([b[0],0,b[1]],Math.atan2(-dz,dx),()=>fn(Math.hypot(dx,dz)));
}
export function sash(k:Kit,x:number,y:number,z:number,w:number,h:number,shutter=0){
 k.box([x,y,z+.05],[w+.23,h+.21,.14],stone);
 k.box([x,y,z+.144],[w,h,.066],glass,k.random()>.62?'pane':'solid');
 for(const dx of [-w/2,0,w/2])k.box([x+dx,y,z+.2],[.052,h,.071],cream);
 for(const dy of [-.25,0,.25])k.box([x,y+h*dy,z+.2],[w,.039,.065],cream);
 k.box([x,y-h/2-.121,z+.13],[w+.49,.16,.36],stone);
 if(shutter)for(const s of [-1,1]){
  const sx=x+s*(w*.75+.148);
  k.box([sx,y,z+.112],[w*.46,h,.14],shutter);
  for(let i=0;i<10;i++)k.box([sx,y+h*(i-4.5)/11,z+.198],[w*.387,.036,.04],shutter);
  for(const sign of [-1,1])k.box([sx,y+sign*h*.36,z+.21],[w*.42,.036,.04],iron);
 }
}
export function cafe(k:Kit,x:number,z:number,r:number,color:number,lift=.13,
 detail?:(local:Kit,r:number,color:number)=>void){
 const y=k.height(x,z)+lift;
 k.at([x,y,z],k.random(),()=>{
  k.post([0,1.37,0],.044,.038,2.86,oak);
  k.post([0,2.54,0],r,.13,.58,color,10);
  k.post([0,2.19,0],r,r,.135,color,10);
  k.post([0,2.132,0],r+.013,r+.013,.034,color===cream?oak:cream,10);
  k.post([0,2.87,0],.105,.04,.14,oak,8);
  if(detail)k.fine(local=>detail(local,r,color));
  for(const s of [-1,1]){
   const X=r*.475*s;
   k.post([X,.381,0],.059,.048,.765,iron);
   k.post([X,.79,0],.449,.449,.073,cream,16);
   k.fine(table=>{
    // A pair of settings and a small bud vase at the table centre.
    for(const side of [-1,1]){
     table.post([X+.085,.838,side*.263],.106,.106,.018,0xe1d8bc,8);
     table.post([X+.085,.89,side*.263],.052,.066,.092,0xf6f1df,8);
     table.post([X+.085,.938,side*.263],.053,.053,.006,0x492f20,8);
    }
    table.post([X-.14,.918,0],.067,.041,.18,0x42645b,7);
    table.add(new T.IcosahedronGeometry(.074),[X-.14,1.055,0],0xb33746);
   });
   for(const side of [-1,1]){
    const Z=.775*side;
    k.box([X,.444,Z],[.47,.064,.49],oak);
    for(const dx of [-.194,.194]){
     k.bar([X+dx,0,Z+side*.21],[X+dx,.89,Z+side*.242],.021,iron);
     k.bar([X+dx,0,Z-side*.21],[X+dx,.45,Z-side*.21],.021,iron);
    }
    for(const h of [.67,.82])k.box([X,h,Z+side*.23],[.46,.089,.042],oak);
   }
  }
 });
}
export function terraceFront(k:Kit,a:XY,b:XY,top:number,paint:number,cloth:number){
 front(k,a,b,L=>{
  const base=k.height((a[0]+b[0])/2,(a[1]+b[1])/2);
  k.box([L/2,(base+top)/2-.23,.035],[L,top-base+.46,.09],paint);
  const bays=Math.max(2,Math.round(L/3.02));
  for(const h of [base+3.57,top-.31])k.box([L/2,h,.153],[L,.235,.35],stone);
  for(let i=0;i<bays;i++){
   const x=(i+.5)*L/bays;
   for(let y=top-2.18;y>base+4.3;y-=3.26)sash(k,x,y,.08,1.09,1.72,L/bays>2.75?cloth:0);
   k.box([x,base+1.57,.123],[L/bays-.39,3.13,.12],oak);
   k.box([x,base+1.58,.216],[L/bays-.64,2.74,.07],glass,'pane');
   k.box([x,base+1.58,.282],[.075,2.78,.059],cream);
   const pitch=new T.BoxGeometry(L/bays-.12,.082,1.51).rotateX(.28);
   k.add(pitch,[x,base+3.04,.914],cloth);
   k.box([x,base+2.71,1.631],[L/bays-.12,.239,.075],cloth);
  }
 });
}
export function basin(k:Kit,x:number,z:number,y:number,r:number,n=16){
 k.post([x,y+.08,z],r+.21,r+.21,.25,stone,n);
 k.post([x,y+.35,z],r,r,.47,0x928579,n);
 k.post([x,y+.624,z],r+.073,r+.073,.125,cream,n);
 k.post([x,y+.697,z],r-.128,r-.128,.025,0x447c80,n);
}
