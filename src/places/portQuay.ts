import * as T from 'three';
import {type Kit,cream,iron,oak} from './shared/kit';
import {front} from './shared/craft';

const linen=0xffefd0,green=0x175957,coral=0xb74732;

function table(k:Kit,x:number,y:number,z:number,colour:number){
 k.post([x,y+.38,z],.092,.063,.76,iron,6);
 k.post([x,y+.76,z],.48,.48,.074,linen,10);
 k.post([x,y+.88,z],.073,.094,.17,colour,6);
 for(const s of [-1,1]){
  k.box([x+s*.76,y+.45,z],[.45,.084,.51],colour);
  k.box([x+s*.95,y+.69,z],[.081,.55,.51],colour);
  for(const d of [-1,1])k.box([x+s*.76,y+.21,z+d*.19],[.37,.43,.054],iron);
 }
}

// A low timber platform beside the western footpath. The water side
// remains open for through traffic between the first two piers.
function terrace(k:Kit){
 k.box([0,2,-.2],[14.8,.54,3.4],oak);
 for(let j=0;j<16;j++)k.box([0,2.29,-1.79+j*.212],[14.81,.05,.203],0xb78c60);
 for(const s of [-1,1]){
  k.box([s*7,2.53,-.2],[.52,.51,3.21],green);
  for(let j=0;j<8;j++)k.add(new T.IcosahedronGeometry(.31,0),[s*7,2.94,j*.39-1.56],j%2?0x638044:0x45603a);
 }
 for(let i=-1;i<=1;i++){
  const x=i*4.4;
  k.post([x,3.72,-.26],.053,.043,2.87,oak,7);
  k.post([x,4.84,-.26],1.96,.14,.64,i?linen:coral,10);
  k.post([x,4.45,-.26],1.96,1.96,.15,i?coral:linen,10);
  k.post([x,4.37,-.26],.17,.12,.19,linen,8,'lamp');
  for(const z of [-1.06,.62])table(k,x,2.315,z,green);
 }
}

// Wrap the ticket pavilion with a boardwalk on piles. Leave a continuous
// walking lane outside the tables and bring both ends back to the coping.
function pavilion(k:Kit){
 const length=19.6;
 k.box([length/2,1.71,1.68],[length,.31,4.94],oak);
 for(let i=0;i<23;i++)k.box([length/2,1.89,-.68+i*.214],[length,.05,.206],0xbe966f);
 for(let j=0;j<=10;j++){
  const x=j*length/10;
  k.post([x,1.07,4.06],.138,.124,3.04,iron,7);
  k.post([x,2.63,4.06],.14,.14,.13,linen,7);
  k.post([x,2.78,4.06],.043,.043,.24,iron,6);
  if(j%3===1)k.post([x,2.99,4.06],.116,.098,.23,linen,7,'lamp');
 }
 for(const h of [2.22,2.51,2.9]){
  k.box([length/2,h,4.06],[length,.072,.072],h>2.8?oak:iron);
  for(const x of [0,length])k.box([x,h,2.16],[.07,.072,3.8],iron);
 }
 for(const x of [0,length])k.post([x,2.39,.26],.049,.049,1.02,iron,6);
 for(const x of [4.6,7.45,12.15,15]){
  table(k,x,1.915,1.35,coral);
  k.post([x,4.28,1.94],.155,.13,.24,linen,8,'lamp');
 }
 // Canvas bays leave the middle open at the ticket windows.
 for(const x of [6,13.6]){
  for(let j=-5;j<=5;j++){
   const c=j%2?green:linen;
   k.add(new T.BoxGeometry(.54,.092,1.82).rotateX(.24),[x+j*.538,4.47,1.68],c);
   k.box([x+j*.538,4.15,2.55],[.54,.24,.075],c);
  }
  for(const s of [-1,1])k.bar([x+s*2.89,3.66,.37],[x+s*2.89,4.19,2.5],.046,green);
 }
}

export function portQuay(k:Kit){
 front(k,[340.1,-44],[312.6,-25],()=>k.at([20.4,0,-4.04],0,()=>terrace(k)));
 front(k,[359.2,-56.9],[347.7,-49.3],()=>k.at([-2.9,0,0],0,()=>pavilion(k)));
 // Footway and service-road ends in the local OSM extract. Grade each
 // approach from the surveyed inland end down to the boarding sill.
 for(const [a,b] of [
  [[313.3,-38.02],[318.6,-29.15]],[[336.49,-54.04],[342.01,-45.28]],
  [[365.68,-73.22],[371.53,-64.39]],[[390.04,-87.67],[395.17,-79.97]]
 ] as const){
  const rise=k.height(a[0],a[1])+.21-1.94;
  front(k,[...a],[...b],L=>{
   const slope=Math.atan2(rise,L);
   k.add(new T.BoxGeometry(Math.hypot(L,rise),.27,3.12).rotateZ(slope),[L/2,1.805+rise/2,0],0xd2c4ac);
   for(const s of [-1,1])k.bar([0,1.94,s*1.44],[L,1.94+rise,s*1.44],.052,iron,4);
   for(let j=0;j<4;j++)k.box([.24+j*.16,1.96+rise*(.24+j*.16)/L,0],[.08,.026,2.68],0xd69942);
  });
 }
}
