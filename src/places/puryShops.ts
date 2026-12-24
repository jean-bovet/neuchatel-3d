import * as T from 'three';
import {type Kit,cream,stone,iron,glass,oak} from './shared/kit';

const brass=0xc9974c;
const stripe=new T.PlaneGeometry(1,1.51).rotateX(.28-Math.PI/2);

// Work in the same bays as the east terrace. Keep the fascia level while
// each entrance and display case meets its own stretch of sloping pavement.
export function shopBay(k:Kit,x:number,w:number,y:number,base:number,paint:number,shop:number,door:boolean){
 const top=y+3.36;
 for(const s of [-1,1]){
  const u=x+s*(w/2-.14);
  k.box([u,(base+top)/2,.34],[.235,top-base,.27],paint);
  k.box([u,base+.15,.37],[.266,.42,.36],stone);
  k.box([u,top-.16,.39],[.27,.15,.33],brass);
  k.bar([u,y+2.37,.41],[u,y+2.8,1.58],.023,iron,5);
  const dx=x+s*(w/2-.49);
  k.add(stripe,[dx,y+3.09,.929],cream,'solid',[.19,1,1]);
  k.box([dx,y+2.71,1.68],[.19,.24,.024],cream);
 }
 k.box([x,y+2.33,.37],[w-.45,.088,.13],brass);
 k.box([x,y+2.62,1.69],[w-.12,.046,.036],cream);
 if(door){
  k.box([x,base-.06,.48],[w,.19,.96],stone);
  for(const s of [-1,1]){
   const u=x+s*.51;
   k.box([u,(base+top-1)/2,.377],[.968,top-1-base,.13],paint);
   k.box([u,(base+top-.74)/2,.452],[.792,top-1.53-base,.041],glass);
   k.box([u,base+.164,.47],[.79,.153,.052],brass);
   k.box([x+s*.14,base+1.06,.527],[.041,.53,.119],brass);
  }
 }else{
  k.box([x,base+.19,.375],[w-.42,.49,.41],paint);
  for(let row=0;row<2;row++){
   const h=base+.45+row*.72;
   k.box([x,h,.45],[w-.55,.07,.39],oak);
   k.box([x,h+.045,.635],[w-.55,.028,.026],brass);
   for(let m=-3;m<=3;m++){
    const u=x+m*(w-.91)/7;
    const color=[cream,0xa54c34,0x537369,brass,0x814854][(m+3+row+shop)%5];
    if(shop===2){
     const height=.31+.15*Math.cos(m*3+row+x);
     k.box([u,h+.035+height/2,.475],[.21,height,.23],color);
     k.box([u,h+.12,.598],[.17,.035,.018],cream);
    }else if(shop===1){
     k.post([u,h+.16,.47],.083,.116,.26,0x995138,6);
     k.add(new T.IcosahedronGeometry(.157),[u,h+.38,.47],m%2?0xc94539:0xe2b646);
    }else{
     k.post([u,h+.123,.48],.116,.116,.18,color,8);
     k.post([u,h+.217,.48],.121,.121,.035,cream,8);
    }
   }
  }
 }
}

// Low iron balconies above the bookshop, inset between the shutters.
export function balconies(k:Kit,L:number){
 for(const y of [11.75,18.27]){
  k.box([L/2,y,.561],[L*.62,.174,1.1],stone);
  for(const h of [.23,1])k.box([L/2,y+h,1.04],[L*.61,.068,.09],iron);
  for(let j=-20;j<=20;j++)k.box([L/2+j*L*.015,y+.55,1.04],[.036,.92,.036],iron);
  for(const s of [-1,1]){
   const u=L*(.5+s*.3);
   k.box([u,y+1,.6],[.08,.08,.96],iron);
   for(let j=1;j<5;j++)k.box([u,y+.55,1.04-j*.19],[.036,.92,.036],iron);
  }
  for(const t of [.22,.4,.6,.78])k.bar([L*t,y-.56,.13],[L*t,y-.07,.96],.056,iron);
 }
}
