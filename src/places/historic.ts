import * as T from 'three';
import {type Kit,stone,cream,oak,glass,iron} from './shared/kit';
import {front,sash} from './shared/craft';

// Endpoints follow the surveyed elevations. The frames and reliefs are
// visual estimates from the references listed in the project guide.
function railing(k:Kit,x:number,y:number,z:number,w:number){
 k.box([x,y,z-.43],[w+.23,.19,1.23],stone);
 k.box([x,y+.94,z],[w,.063,.081],iron);
 const n=Math.ceil(w/.24);
 for(let j=0;j<=n;j++)k.box([x+w*(j/n-.5),y+.49,z],[.039,.9,.048],iron);
 k.fine(d=>{
  for(let j=1;j<n;j+=2)d.add(new T.TorusGeometry(.19,.025,5,12).scale(1,1.73,1),[x+w*(j/n-.5),y+.49,z+.042],iron);
 });
}
function fan(k:Kit,x:number,y:number,z:number,r:number){
 k.add(new T.TorusGeometry(r,.113,6,22,Math.PI),[x,y,z],stone);
 k.box([x,y,z],[2*r,.095,.127],cream);
 for(let j=1;j<8;j++){
  const a=j*Math.PI/8;
  k.bar([x,y,z],[x+r*Math.cos(a),y+r*Math.sin(a),z],.025,cream,5);
 }
}
export function canons(k:Kit){
 front(k,[-173.84,-118.81],[-163.23,-123.63],L=>{
  k.box([L/2,36.47,.055],[L,9.19,.25],0xeae2cf);
  for(const x of [5.27,8.82]){
   sash(k,x,39.37,.24,1.38,2.21,0x918b75);
   for(let i=-2;i<=2;i++)k.box([x+i*.26,39.37,.52],[.041,2.21,.055],iron);
   sash(k,x,35.8,.2,1.25,.97);
  }
  k.box([2.42,39.24,.23],[1.86,2.91,.32],stone);
  k.box([2.42,39.23,.41],[1.41,2.52,.16],oak);
  for(let i=-3;i<=3;i++)k.box([2.42+i*.18,39.23,.51],[.029,2.47,.048],0x503d28);
  k.box([2.42,40.87,.34],[2.11,.24,.51],stone);
  k.box([2.42,36.97,1.01],[2.37,2.16,1.81],cream);
  for(let i=0;i<13;i++){
   const h=38.03-i*.19;
   k.box([3.77+i*.33,(h+33.5)/2,1.14],[.34,h-33.5,1.48],stone);
  }
  k.bar([3.55,39.03,1.92],[7.95,36.52,1.92],.046,iron);
  for(let i=0;i<=4;i++)k.post([3.55+i*1.1,38.48-i*.625,1.92],.035,.035,1.13,iron,6);
  for(const x of [1.68,3.1]){
   k.post([x,38.27,1.61],.21,.31,.47,0x9d5d38,8);
   for(let j=-2;j<=2;j++)k.add(new T.IcosahedronGeometry(.14),[x+j*.125,38.59,1.61],j%2?0xb3383d:0x517535);
  }
 });
}
export function cercle(k:Kit){
 front(k,[40.03,1.11],[39.34,15.43],L=>{
  k.box([L/2,9.76,.11],[L,9.09,.29],0xf0e5d1);
  for(const y of [5.49,8.54,11.34,14.22])k.box([L/2,y,.26],[L+.17,.17,.57],stone);
  for(let j=0;j<5;j++){
   const x=L*(j+.5)/5;
   k.arch(x,5.53,.39,2.23,2.83);
   fan(k,x,7.25,.52,1.12);
   k.box([x,6.45,.54],[.082,1.84,.083],iron);
   for(const y of [9.92,12.74]){
    sash(k,x,y,.29,1.28,2.11);
    k.box([x,y+1.17,.45],[1.76,.14,.39],stone);
   }
   sash(k,x,15.47,-1.2,1.15,1.41);
  }
  railing(k,L/2,14.31,.71,L);
 });
 for(const [x,z,top] of [[37.33,16.44,25.92],[37.58,.03,25.1]]){
  k.post([x,top+.22,z],.045,.027,.92,iron);
  k.add(new T.SphereGeometry(.122,8,6),[x,top+.71,z],0xc69f49);
  for(const y of [8.61,14.31,16.91])k.post([x,y,z],1.99,2.04,.174,stone,20);
  for(const yaw of [1.03,1.81])k.at([x,0,z],yaw,()=>{
   for(const y of [7.12,10.04,12.79,15.54])sash(k,0,y,1.94,.56,1.09);
  });
 }
}
export function union(k:Kit){
 for(const [a,b,c,d,n] of [[-100.1,-58.54,-111.41,-63.97,4],[-83.95,-70.12,-95.25,-59.31,5],[-95.86,-58.22,-99.12,-57.7,1]]){
  front(k,[a,b],[c,d],L=>{
   const central=n===1;
   k.box([L/2,11.32,.08],[L,11.45,.35],0xd4ae77);
   for(let j=0;j<24;j++)k.box([L/2,6.09+j*.462,.268],[L,.028,.049],0x95704e);
   for(const y of [6.21,9.68,16.64,17])k.box([L/2,y,.29],[L,.19,.55],y<7?cream:stone);
   for(let i=0;i<n;i++){
    const x=L*(i+.5)/n;
    k.arch(x,6.11,.37,central?2.11:1.93,3.26,false,central?0x212729:glass);
    k.box([x,7.46,.51],[.083,2.77,.085],iron);
    if(central)fan(k,x,8.31,.55,1.062);
    for(const y of [11.42,14.88]){
     const w=central?1.7:1.39;
     sash(k,x,y,.3,w,2.34);
     const h=(i%3===1?.68:1.26);
     k.box([x,y+1.17-h/2,.579],[w,h,.091],0x28504c);
     k.add(new T.TorusGeometry(w/2+.12,.102,6,16,Math.PI).scale(1,.37,1),[x,y+1.13,.51],stone);
    }
    if(central)railing(k,x,13.68,1.13,2.51);
    for(const s of [-1,1])k.box([x+s*(L/n/2-.153),11.66,.36],[.29,9.83,.27],stone);
   }
   railing(k,L/2,17.04,.68,L);
  });
 }
 for(const h of [19.31,24.84])k.post([-97.96,h,-60.93],2.16,2.24,.25,stone,24);
 for(let j=0;j<8;j++)k.at([-97.96,0,-60.93],.163+j*Math.PI/4,()=>{
  k.arch(0,20.02,2.06,1.29,3.65);
  fan(k,0,23.02,2.22,.655);
  k.box([0,21.48,2.21],[.065,2.96,.084],cream);
  k.bar([0,25,2.09],[0,27.11,.44],.049,iron);
 });
}
export function passage(k:Kit){
 front(k,[261.45,-246.44],[254.61,-257.78],L=>{
  const m=L/2;
  k.box([m,15.44,.099],[L,9.81,.28],0xf4ddb0);
  k.box([m,15.44,.74],[3.71,9.81,.61],0xf1debd);
  for(const h of [11,15.3,20.21])k.box([m,h,.18],[L,.23,.58],stone);
  for(const x of [m-4.43,m,m+4.43]){
   const z=x===m?1.09:.27;
   for(const y of x===m?[17.41]:[13.02,17.41]){
    sash(k,x,y,z,1.51,2.92,0xf1e9d7);
    k.add(new T.TorusGeometry(.89,.125,6,18,Math.PI).scale(1,.38,1),[x,y+1.47,z+.27],stone);
   }
  }
  k.box([m,13.08,1.21],[4.21,4.63,.44],0x353942);
  k.box([m,12.36,1.47],[2.06,3.19,.13],glass);
  k.box([m,12.36,1.56],[.057,3.19,.104],iron);
  for(let i=0;i<18;i++){
   const z=1.61+i*.34,h=k.height(258.03-.856*z,-252.11+.516*z);
   k.box([m,h+.14,z],[4.32,.204,.349],0xb6ad98);
   k.box([m,h+.265,z],[1.89,.059,.349],0x912634);
  }
  k.add(new T.CircleGeometry(1.72,32,0,Math.PI),[m,20.23,1.12],cream);
  k.add(new T.TorusGeometry(1.81,.18,6,24,Math.PI),[m,20.23,1.25],stone);
  k.add(new T.CircleGeometry(.58,20,0,Math.PI),[m,20.31,1.24],glass);
 });
}
export function justice(k:Kit){
 front(k,[-77.64,-125.47],[-64.84,-136.27],L=>{
  const m=L/2;
  k.box([m,22.13,.133],[L,10.12,.32],0xcfa46c);
  k.box([m,16.61,.16],[L,3.04,.38],0xbba88b);
  for(let j=0;j<5;j++)k.box([m,18.11-j*.153,.92+j*.33],[5.14,.19,1.11],0xc7b995);
  for(const y of [18.14,22.29,26.83,27.14])k.box([m,y,.29],[L,.21,.67],stone);
  for(const side of [-1,1]){
   for(const u of [3.55,6.53]){
    const x=m+side*u;
    for(const y of [20.23,24.57]){
     sash(k,x,y,.32,1.54,3.21);
     k.box([x,y+1.72,.47],[2.02,.182,.51],cream);
     k.box([x,y+1.79,.67],[.32,.41,.19],stone);
    }
    k.box([x,28.06,-.91],[1.76,1.53,2.28],stone);
    k.arch(x,27.42,.34,1.39,2.16);
    fan(k,x,28.89,.48,.7);
    k.box([x,28.24,.48],[.063,1.7,.065],stone);
   }
   for(const u of [2,7.94])for(let j=0;j<17;j++)k.box([m+side*u,18.55+j*.49,.38],[j%2?.8:.67,.456,.42],stone);
   k.bar([m+side*2.76,26.92,.92],[m,28.87,.92],.179,cream);
  }
  const face=new T.Shape([new T.Vector2(-2.68,0),new T.Vector2(2.68,0),new T.Vector2(0,1.88)]);
  k.add(new T.ShapeGeometry(face),[m,26.98,.86],stone);
  for(const y of [18.12,22.51]){
   k.arch(m,y,.55,2.73,3.86,false,y<20?oak:glass);
   fan(k,m,y+2.49,.71,1.38);
   k.box([m,y+1.25,.72],[.083,2.49,.123],iron);
   for(const s of [-1,1])k.post([m+s*1.64,y+1.95,.57],.227,.185,3.89,stone,10);
  }
  railing(k,m,22.37,1.61,4.48);
 });
}
