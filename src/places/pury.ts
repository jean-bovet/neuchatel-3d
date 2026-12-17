import * as T from 'three';
import {type Kit,cream,iron,glass,stone} from './kit';
import {strip,walk} from './ground';

function bus(k:Kit,x:number,z:number,yaw:number){
 const white=0xeeeeda,lime=0x9fba40;
 k.at([x,k.height(x,z)+.26,z],yaw,()=>{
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
     k.add(new T.CylinderGeometry(.47,.47,.23,14).rotateX(Math.PI/2),[wx,.47,d*1.19],0x242326);
     k.add(new T.CircleGeometry(.27,12),[wx,.47,d*1.32],0xb8b6af);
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
function overhead(k:Kit,x:number,z:number,angle:number){
 const base=k.height(x,z)+.26;
 k.at([x,base,z],angle,()=>{
  for(const u of [-21,0,26]){
   for(const side of [-1,1]){
    k.post([u,3.58,side*6.4],.093,.056,7.19,0x484d46);
    k.bar([u,6.93,side*6.4],[u,6.27,side*1.6],.021,iron);
    k.bar([u,6.27,side*.34],[u,5.72,side*.34],.025,iron);
   }
   k.bar([u,6.27,-6.4],[u,6.27,6.4],.022,iron);
   k.box([u,6.18,2.63],[.3,.129,.48],iron);
   k.box([u,6.1,2.63],[.25,.044,.41],cream,'lamp');
  }
  for(const side of [-1,1])k.bar([-21,5.72,.34*side],[26,5.72,.34*side],.024,0x463e35);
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
  [6.54,0,7.42,.335,0xada490]
 ];
 for(const [v,h,w,t,color] of sections){
  const vertices=[],indices=[];
  for(let i=0;i<=count;i++){
   const u=i*length/count;
   vertices.push(...point(u,v,h||height(u)).toArray(),...point(u,w,t||height(u)).toArray());
   const j=2*i;
   if(i)indices.push(j-2,j-1,j,j,j-1,j+1);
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
export function pury(k:Kit){
 const road=0x757471,pale=0xc2b8a7;
 // Fill to the shop thresholds on both sides of the pavilion.
 strip(k,[46,4],[60,91],57,0x998f81,.212);
 strip(k,[62,6],[86,86],10.8,0xb1a796,.246);
 strip(k,[50,14],[52,64],24,0xa59d90,.236);
 for(let i=0;i<7;i++)strip(k,[40+i*3.45,18],[41+i*3.45,63],.16,pale,.27);
 for(let i=0;i<11;i++)strip(k,[40,20+i*4],[62,19+i*4],.17,pale,.28);
 for(const d of [-1,1])strip(k,[62+d*.15,8],[75+d*.15,56],.107,0x645d54,.266);
 walk(k,[[19,95],[34,56],[39,41],[43,28],[45,4]],9,road,.29,'asphalt');
 walk(k,[[-22,18],[37,42]],12,road,.3,'asphalt',1.5);
 strip(k,[-6,23],[28,37],3.1,pale,.34);
 walk(k,[[18,98],[87,94]],11,road,.28,'asphalt');
 boardingEdge(k,35,97.01,.058,36,-1);
 boardingEdge(k,-18,19.63,-.387,49,-1);
 for(let i=0;i<15;i++)strip(k,[13+i,87.9],[13+i,91.2],.47,0xe8c650,.39);
 for(let i=0;i<9;i++)strip(k,[23+7*i,97-.4*i],[26+7*i,96.83-.4*i],.16,pale,.35);
 bus(k,8,26,-.39);
 bus(k,51,93,.058+Math.PI); // Westbound beside the lakeside platform.
 overhead(k,8,26,-.39);overhead(k,51,93,.058);
 for(let i=0;i<11;i++)strip(k,[44+i*1.46,92.08-i*.084],[44.86+i*1.46,92.03-i*.084],.17,0xeac45f,.316);
 for(let i=0;i<7;i++)strip(k,[27.5+i*.95,87.89],[27.74+i*.95,90.85],.48,0xe8c44a,.41);
 for(const [x,z,a] of [[10,29.6,-.39],[52,87,.05]]){
  k.at([x,k.height(x,z)+.36,z],a,()=>{
   for(const dx of [-6,-2,2,6])k.post([dx,1.57,0],.09,.08,3.2,iron);
   k.box([0,3.14,0],[14,.25,2.96],0xb7bcb3);
   k.box([0,2.95,0],[13,.11,.45],cream,'lamp');
   k.box([0,2.97,1.46],[14,.22,.1],0xa5bd4d);
   for(const dx of [-4,0,4]){
    k.bench(dx,0,.5,0);
    k.box([dx,1.43,-.71],[3.9,.075,.1],iron);
    k.box([dx,2.87,-.71],[3.9,.062,.15],iron);
   }
   for(const dx of [-6,-2,2,6])k.bar([dx,2.31,0],[dx,3.02,1.3],.052,iron);
   k.post([6.83,1.55,1.02],.064,.064,3.1,iron);
   k.box([6.83,2.83,1.02],[.18,.82,.78],0x9eb949);
   k.box([6.83,1.86,1.02],[.16,.81,.59],cream);
   for(let j=0;j<7;j++)k.box([6.924,2.14-j*.088,1.02],[.028,.023,.425],iron);
   k.box([-5.18,.82,.09],[.76,1.63,.64],0x809731);
   k.box([-5.18,1.14,.428],[.53,.417,.067],glass);
   k.box([-5.18,.746,.428],[.37,.073,.05],iron);
   k.box([5,2.23,.26],[1.45,.81,.14],glass);
  });
 }
 for(const [x,z,r] of [[44,80,5],[61,81,5.3],[32,84,3],[71,84,3],[30,72,2.1],[66,68,2.9]])k.trees.push([x,z,r]);
 strip(k,[35,82],[40,63],5,0x628044,.36);
 strip(k,[36,81],[67,80],6,0x577441,.34);
 for(const x of [39,62])k.bench(x,k.height(x,72)+.34,72,x===39?1.57:-1.57);
 strip(k,[68,82],[65,62],6,0x647d40,.32);
 const y=k.height(51,71)+.22;
 k.at([51,y,71],Math.PI,()=>{
  for(const [h,w,b] of [[.17,4,.34],[.52,3,.4],[1.9,1.88,2.5],[3.25,2.3,.32]])k.box([0,h,0],[w,b,w],stone);
  const bronze=0x42554a;
  for(const s of [-1,1]){
   k.bar([s*.23,3.4,0],[s*.18,4.55,0],.145,bronze);
   k.bar([s*.32,5.54,0],[s*.48,4.85,.32],.133,bronze);
  }
  k.post([0,4.97,0],.5,.37,1.34,bronze);
  k.add(new T.SphereGeometry(.26,10,8).scale(.89,1.22,1),[0,5.9,0],bronze);
 });
 for(const [x,z] of [[34,51],[64,49],[68,77],[35,79],[28,36]])k.lamp(x,k.height(x,z)+.25,z,5);
}
