import * as T from 'three';
import {type Kit,cream,stone,iron,oak,glass} from './shared/kit';
import {front,sash} from './shared/craft';
import {sidewalk,walk} from './shared/ground';

// Survey wall ends in local metres. Bay spacing, masonry and entry details
// are interpretations. School references: cantonal reports 19.019 and 101.124.
function doors(k:Kit,x:number,y:number,w:number){
 k.box([x,y+1.41,.54],[w,2.82,.2],oak);
 for(const side of [-1,1]){
  k.box([x+side*w*.242,y+1.64,.67],[w*.41,1.96,.08],glass,'pane');
  k.box([x+side*.12,y+1.25,.75],[.052,.54,.073],0xd3ab6c);
 }
 for(let i=0;i<3;i++)k.box([x,y-.12-i*.15,.74+i*.34],[w+.72+i*.21,.24,.87],stone);
}

// Collège de la Promenade, street elevation 3157AE.
export function promenade(k:Kit){
 const wall=[450.34,-196.33,478.11,-214.71];
 sidewalk(k,wall,3.15,.29,0xb9ac96);
 front(k,[wall[0],wall[1]],[wall[2],wall[3]],L=>{
  k.box([L/2,12.58,.06],[L,17.59,.21],0xe0bc80);
  for(let j=0;j<9;j++)k.box([L/2,4.73+j*.48,.2],[L,.45,.18],j%2?0xc8aa80:0xc1a277);
  for(const y of [8.99,9.27,12.91,16.83,20.74,21.13])
   k.box([L/2,y,.32],[L+.34,.2,.63],cream);
  for(let i=0;i<11;i++){
   const x=(i+.5)*L/11;
   if(i===5){
    k.arch(x,5.63,.41,2.67,3.34);
    doors(k,x,5.72,2.35);
    for(const s of [-1,1])k.box([x+s*1.48,6.93,.51],[.25,3.94,.63],stone);
    k.box([x,9.04,.72],[3.67,.32,1.49],cream);
   }else sash(k,x,7.01,.31,1.58,2.42);
   for(const y of [11.05,14.91,18.83]){
    sash(k,x,y,.21,1.65,2.53);
    k.box([x,y+1.48,.41],[2.18,.16,.49],stone);
   }
   if(i===0||i===10||i===5)for(const s of [-1,1]){
    k.box([x+s*1.36,14.98,.32],[.29,11.37,.41],0xd2ad72);
    k.box([x+s*1.36,20.48,.45],[.53,.28,.55],cream);
   }
  }
  for(let i=0;i<56;i++)k.box([(i+.5)*L/56,20.92,.49],[.22,.26,.36],stone);
 });
}

// C93505, historic Breguet block. Preserve the long unbroken sill lines.
export function denis(k:Kit){
 walk(k,[[897,-437],[901.5,-427],[905,-418]],8,0xb8b3a6,.23);
 sidewalk(k,[924.62,-449.15,869.94,-424.28],5.3,.22,0xada594);
 front(k,[924.62,-449.15],[869.94,-424.28],L=>{
  const w=L/20;
  k.box([L/2,13.38,.05],[L,16.42,.26],0xdab87d);
  for(let j=0;j<4;j++){
   const y=7.81+j*3.83;
   k.box([L/2,y-1.21,.31],[L,.19,.64],cream);
   for(let i=0;i<20;i++){
    if(!j&&i>=8&&i<=11)continue;
    const x=w*(i+.5);
    k.box([x,y,.21],[2.57,2.27,.14],0x654f3c);
    k.box([x,y,.31],[2.38,2.08,.1],glass,i%4===j?'pane':'solid');
    k.box([x,y+.59,.41],[2.43,.069,.14],cream);
    for(const s of [-1,1])k.box([x+s*.45,y,.41],[.063,2.1,.11],cream);
    if((i*3+j)%7===1)k.box([x,y+.51,.49],[2.51,1.22,.08],0xcabda5);
   }
  }
  k.box([L/2,21.35,.48],[L+.51,.28,1.49],iron);
  k.box([L/2,7.73,.24],[w*4,3.54,.21],0x4a514e);
  for(const s of [-1,1]){
   doors(k,L/2+s*1.69,6.62,3.15);
   k.box([L/2+s*4.72,7.88,2.8],[.21,3.27,.21],iron);
  }
  k.box([L/2,9.54,1.81],[12.56,.68,3.86],iron);
  for(let i=0;i<10;i++)k.box([L/2,6.49-i*.155,1.22+i*.43],[11+i*.24,.23,.94],0xbbb4a6);
  for(const s of [-1,1])k.bar([L/2+s*5,7.54,1.2],[L/2+s*5,6.04,5.23],.046,iron);
 });
}

// E10BEC, central pavilion and two pairs of wings on Beaux-Arts.
export function piaget(k:Kit){
 sidewalk(k,[795.19,-316.66,824.11,-335.68],4.95,.24,0xb4ad9d);
 for(const [a,b,c,d,top,n] of [[795.19,-316.66,806.16,-324.2,20.6,4],
  [806.36,-325.29,811.76,-328.86,24.5,3],[812.84,-328.63,824.11,-335.68,20.6,4],
  [784.82,-311.91,793.29,-315.41,21.8,2],[825.04,-338.42,832.65,-343.28,21.8,2]]){
  front(k,[a,b],[c,d],L=>{
   k.box([L/2,(top+4)/2,.11],[L,top-4,.33],0xe4ca9b);
   for(const h of [6.31,10.34,10.6,15.06,top-.64,top-.25])k.box([L/2,h,.39],[L+.12,.21,.78],stone);
   for(let j=0;j<n;j++){
    const x=(j+.5)*L/n;
    if(n===3&&j===1){
     k.arch(x,6.11,.35,2.58,3.99);
     doors(k,x,6.28,2.32);
     for(let i=0;i<10;i++)k.box([x,6.16-.16*i,.86+.33*i],[3.41+i*.14,.23,.78],stone);
    }else sash(k,x,8.26,.32,1.52,2.71);
    sash(k,x,12.81,.32,1.72,2.99);
    k.arch(x,15.99,.38,1.88,3.39);
    k.box([x,17.61,.49],[.083,3.24,.1],cream);
    k.box([x,18.46,.49],[1.81,.085,.1],cream);
    if(n===3)sash(k,x,21.78,.36,1.19,1.64);
   }
   for(const x of [.23,L-.23]){
    for(let h=5.5;h<top-.7;h+=.54)k.box([x,h,.42],[.47,.508,.41],stone);
   }
   if(n===3){
    k.box([L/2,10.53,.92],[L-.84,.32,1.92],cream);
    k.box([L/2,11.57,1.77],[L-1,.117,.111],iron);
    for(let i=0;i<=28;i++)k.box([.5+i*(L-1)/28,11.09,1.77],[.039,.98,.039],iron);
   }
  });
 }
}

// Shared campus 9AA414. Projecting teaching blocks step up from the railway.
export function conservatoire(k:Kit){
 walk(k,[[968,-861],[1004,-879],[1040,-897],[1065,-910]],14,0xb3b3aa,.25);
 for(const [x,z] of [[978,-862],[989,-867.5],[1009,-877.5],[1020,-883],[1031,-888.5]]){
  k.at([x,k.height(x,z)+.25,z],.464,()=>{
   k.box([0,.28,0],[4.39,.58,1.53],0x979991);
   k.box([0,.61,.77],[4.42,.11,.42],oak);
   for(let j=-2;j<=2;j++)k.add(new T.IcosahedronGeometry(.63,1),[j*.78,.78,-.12],j%2?0x516e3f:0x738343,'leaves');
  });
 }
 const black=0x273337;
 for(const [a,b,c,d,h,n] of [[1009.42,-890.47,991.55,-881.49,63.59,5],
  [983.31,-877.22,965.4,-868.3,53.7,2],[1035.68,-903.42,1017.81,-894.45,57.2,3],
  [1061.9,-916.39,1044.06,-907.43,60.4,4],[991.55,-881.49,984.66,-894.61,63.59,5],
  [1002.84,-903.62,1009.42,-890.47,63.59,5],[1017.81,-894.45,1011.14,-907.78,57.2,3],
  [1029.13,-916.72,1035.68,-903.42,57.2,3],[1044.06,-907.43,1037.22,-920.76,60.4,4],
  [976.55,-890.68,983.31,-877.22,53.7,2],[1073.3,-938.67,941.11,-873.11,63.1,5]]){
  front(k,[a,b],[c,d],L=>{
   k.box([L/2,(h+43)/2,.026],[L,h-43,.16],black);
   const count=Math.round(L/1.59),w=L/count;
   for(let row=0;row<n;row++){
    const y=h-1.92-row*3.27;
    k.box([L/2,y+1.44,.17],[L,.94,.34],0xe2e4de);
    for(let i=0;i<count;i++){
     const accent=(i+row*3)%11;
     k.box([w*(i+.5),y,.159],[w-.087,2.02,.068],accent<2?0xb9c947:0x334f5e,accent<2?'solid':'pane');
    }
   }
   k.box([L/2,h,.13],[L,.19,.48],black);
  });
 }
}
