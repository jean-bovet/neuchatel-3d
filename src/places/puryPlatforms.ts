import * as T from 'three';
import {type Kit,type XY,cream,iron,glass} from './shared/kit';
import {strip} from './shared/ground';

function bus(k:Kit,x:number,z:number,yaw:number){
 const white=0xeeeeda,lime=0x9fba40;
 const ground=k.height(x,z);
 k.at([x,ground+.28,z],yaw,()=>{
  for(const c of [-4.5,4.5]){
   k.box([c,1.54,0],[8.56,2.43,2.45],white);
   k.box([c,1.98,0],[8.62,1.15,2.51],glass);
   k.box([c,.99,0],[8.58,.61,2.49],lime);
   k.box([c,2.88,0],[5,.29,1.85],0xbabcb6);
   for(const d of [-1,1]){
    for(let i=-3;i<=3;i++)k.box([c+i,1.98,d*1.26],[.064,1.23,.04],iron);
    k.box([c+2.4,1.39,d*1.27],[1.14,2.11,.05],glass);
    k.box([c+2.4,1.39,d*1.31],[.07,2.11,.05],white);
    for(const wx of c>0?[5]:[-6.7,-2.1]){
     const c=Math.cos(yaw),s=Math.sin(yaw);
     const axle=.45+k.height(x+c*wx+s*d*1.19,z-s*wx+c*d*1.19)-ground;
     k.add(new T.CylinderGeometry(.47,.47,.23,14).rotateX(Math.PI/2),[wx,axle,d*1.19],0x242326);
     k.add(new T.CircleGeometry(.27,12).rotateY(d<0?Math.PI:0),[wx,axle,d*1.32],0xb8b6af);
    }
   }
  }
  for(let i=-2;i<=2;i++)k.box([i*.092,1.5,0],[.065,2.28,2.4],iron);
  // Finish the front beyond the end of the window ribbon.
  k.box([8.849,2.37,0],[.05,.32,2.34],0x151e1d);
  for(let i=0;i<14;i++)k.box([8.884,2.38,-.84+i*.121],[.033,i%3?.079:.127,.076],0xecbd61,'pane');
  k.box([8.88,1.77,0],[.046,1.17,.064],iron);
  k.box([8.84,.486,0],[.103,.2,2.47],0x495452);
  k.box([8.907,.584,0],[.058,.14,.49],cream);
  k.box([-8.84,.48,0],[.14,.22,2.46],0x414748);
  k.box([-8.91,.66,0],[.07,.16,.55],cream);
  k.box([-8.84,2.39,0],[.1,.29,.66],0x191e20);
  for(let i=0;i<4;i++)k.box([-8.91,2.39,i*.09-.135],[.04,.13,.046],0xf6bb54,'pane');
  for(let i=0;i<5;i++)k.box([-8.85,.83+i*.08,0],[.07,.041,1.26],0x41503b);
  for(const s of [-1,1]){
   k.box([-8.85,.94,s*1.02],[.14,.62,.24],iron);
   for(const h of [.77,.94,1.11])k.box([-8.94,h,s*1.02],[.052,.134,.18],h>1?0xf5a137:0xb42018);
  }
  for(const d of [-1,1]){
   k.box([8.86,.874,d*.895],[.072,.275,.52],iron);
   k.box([8.91,.887,d*.895],[.06,.132,.395],cream,'lamp');
   k.bar([8.43,2.64,d*1.16],[8.99,2.48,d*1.49],.044,iron);
   k.box([8.99,2.27,d*1.49],[.156,.425,.197],iron);
   k.bar([8.91,1.46,d*.96],[8.91,1.91,d*.16],.021,iron);
   for(let j=0;j<10;j++)k.box([-5.85+j*.34,3.06,d*.94],[.086,.22,.058],iron);
   k.bar([-4.1,3.09,d*.64],[-10.95,5.72,d*.34],.032,iron);
  }
 });
}
// Offset from the bus lane centreline. A shared cross section makes the curb
// follow the terrain and taper into each crossing without staircase edges.
function boardingEdge(k:Kit,x:number,z:number,yaw:number,length:number,side:number){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const point=(u:number,v:number,lift:number)=>{
  const X=x+c*u+s*v*side,Z=z-s*u+c*v*side;
  return new T.Vector3(X,k.height(X,Z)+lift,Z);
 };
 const count=Math.ceil(length/.82);
 const height=(u:number)=>.32+.125*T.MathUtils.smoothstep(Math.min(u,length-u),0,2.3);
 const sections=[
  [4.8,.312,5.24,.312,0x55534e],[5.24,.312,5.24,0,0x82796b],
  [5.24,0,5.52,0,0xd2c7ad],[5.52,0,6.54,0,0xb3a993],
  [6.54,0,9.92,.335,0xada490]
 ];
 for(const [v,h,w,t,color] of sections){
  const vertices=[],indices=[];
  for(let i=0;i<=count;i++){
   const u=i*length/count;
   vertices.push(...point(u,v,h||height(u)).toArray(),...point(u,w,t||height(u)).toArray());
   const j=2*i;
   if(i)indices.push(...(side>0?[j-2,j-1,j,j,j-1,j+1]:[j-2,j,j-1,j,j+1,j-1]));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();
  k.pavement.add(g,[0,0,0],color);
 }
 for(let i=1;i<count;i++){
  const u=i*length/count;
  k.at(point(u,5.38,height(u)+.002).toArray(),yaw,()=>{
   k.box([0,0,0],[.015,.011,.28],0x786e61);
  });
  if(i%12===5)k.at(point(u,5.01,.329).toArray(),yaw,()=>{
   k.box([0,0,0],[.69,.024,.37],0x343936);
   for(let j=-5;j<=5;j++)k.box([j*.058,.019,0],[.024,.018,.35],0x71726a);
  });
 }
 for(const u of [2.5,length-2.5]){
  for(let j=-3;j<=3;j++){
   const a=u+j*.084;
   k.at(point(a,6.01,height(a)+.009).toArray(),yaw,()=>{
    k.box([0,0,0],[.043,.015,.82],0xefe7ce);
   });
  }
 }
}
// u runs along the street, v out from its centre towards the stop.
// Turn the shelter to face the doors on the right of each trolleybus.
export function platform(k:Kit,[x,z]:XY,[endX,endZ]:XY,side:1|-1){
 const yaw=Math.atan2(z-endZ,endX-x),c=Math.cos(yaw),s=Math.sin(yaw);
 const point=(u:number,v:number):XY=>[x+c*u+s*v*side,z-s*u+c*v*side];
 const floor=(u:number,v:number)=>k.height(...point(u,v));
 const mark=(u:number,v:number,length:number,width:number,color:number)=>
  strip(k,point(u-length/2,v),point(u+length/2,v),width,color,.328);
 boardingEdge(k,...point(-17,0),yaw,34,side);
 for(const u of [-17,17]){
  for(let j=-5;j<=5;j++)mark(u,j*.94,3.25,.46,0xe8c650);
 }
 for(let i=-2;i<=2;i++)mark(i*6,0,3,.15,0xe3dac7);
 for(let i=-6;i<=6;i++)mark(i*1.48,4.57,.89,.16,0xeac45f);

 const lane=3.57;
 bus(k,...point(0,lane),yaw+(side<0?Math.PI:0));
 const base=floor(0,lane)+.28;
 k.at([x,base,z],yaw,()=>{
  // Level contact wires meet the collector tips. Each mast starts at grade.
  for(const u of [-22,-6,8,22]){
   for(const v of [-5.85,9.82]){
    const foot=floor(u,v)+.19-base;
    k.post([u,(foot+7.1)/2,v*side],.093,.056,7.1-foot,iron);
    k.bar([u,6.94,v*side],[u,6.27,v*side*.49],.021,iron);
   }
   k.bar([u,6.27,-5.85*side],[u,6.27,9.82*side],.022,iron);
   for(const v of [lane-.34,lane+.34])k.bar([u,6.27,v*side],[u,5.72,v*side],.025,iron);
   k.box([u,6.18,0],[.3,.129,.48],iron);
   k.box([u,6.1,0],[.25,.044,.41],cream,'lamp');
  }
  for(const v of [lane-.34,lane+.34])k.bar([-22,5.72,v*side],[22,5.72,v*side],.024,0x463e35);
 });

 const back=8.1,angle=yaw+(side>0?Math.PI:0);
 const [a,b]=point(0,back);
 const foot=(u:number,v:number)=>floor(-side*u,back-v)+
  T.MathUtils.mapLinear(back-v,6.54,9.92,.445,.335);
 const roof=foot(0,0)+3.16;
 k.at([a,0,b],angle,()=>{
  const green=0x9eb949;
  k.box([0,roof,0],[14,.2,2.96],0xb7bcb3);
  k.box([0,roof-.13,.62],[13,.08,.23],cream,'lamp');
  k.box([0,roof-.09,1.46],[14,.23,.1],green);
  for(const u of [-6,-2,2,6]){
   const h=foot(u,-.56)-.06;
   k.post([u,(h+roof)/2,-.56],.09,.08,roof-h,iron);
   k.bar([u,roof-.96,-.56],[u,roof-.08,1.32],.052,iron);
  }
  for(const u of [-4,0,4]){
   k.bench(u,foot(u,.07),.07,0);
   for(const h of [1.72,.31])k.box([u,roof-h,-.56],[4,.075,.1],iron);
  }
  const stop=6.83,y=foot(stop,1);
  k.post([stop,y+1.52,1],.064,.064,3.12,iron);
  k.box([stop,y+2.78,1],[.18,.82,.78],green);
  k.box([stop,y+1.86,1],[.16,.81,.59],cream);
  for(const side of [-1,1]){
   for(let j=0;j<7;j++)k.box([stop+side*.09,y+2.14-j*.088,1],[.028,.023,.425],iron);
   k.box([stop+side*.1,y+2.78,1],[.026,.38,.51],glass);
   for(const dz of [-.16,.16])k.box([stop+side*.12,y+2.65,1+dz],[.035,.09,.07],cream);
  }
  const ticket=foot(-5.45,.18);
  k.box([-5.45,ticket+.79,.18],[.76,1.63,.64],0x809731);
  k.box([-5.45,ticket+1.14,.51],[.53,.417,.067],glass);
  k.box([-5.45,ticket+.746,.51],[.37,.073,.05],iron);
  for(const u of [4.42,5.58])k.box([u,roof-.28,.26],[.05,.54,.05],iron);
  k.box([5,roof-.88,.26],[1.6,.78,.14],glass);
  for(let j=0;j<3;j++){
   k.box([4.8,roof-.65-j*.22,.34],[.86,.054,.03],cream,'lamp');
   k.box([5.51,roof-.65-j*.22,.34],[.18,.064,.03],0xffbc52,'lamp');
  }
 });
}
