import * as T from 'three';
import {type Kit,cream,iron,glass,oak,stone} from './shared/kit';
import {front} from './shared/craft';
import {banner} from './shared/flags';

function windowCross(k:Kit,x:number,y:number,w:number,h:number,split=true){
 k.box([x,y,.134],[w+.314,h+.34,.241],stone);
 k.box([x,y,.268],[w,h,.081],glass);
 if(split){
  k.box([x,y,.34],[.131,h,.16],stone);
  k.box([x,y+h*.145,.34],[w,.121,.16],stone);
 }
 for(let i=1;i<5;i++)k.box([x,y+h*(i/5-.5),.324],[w,.024,.027],iron);
 for(const side of [-1,1])k.box([x+side*w*.26,y,.321],[.027,h,.04],iron);
 k.box([x,y-h/2-.105,.204],[w+.48,.144,.43],stone);
}

export function southGarden(k:Kit){
 // Facets 4 and 14 meet at the short arcade overlooking the walled garden.
 front(k,[-118.1,-176.3],[-132.8,-173.7],L=>{
  for(const y of [39.68,51.63])k.box([L/2,y,.16],[L,.24,.46],stone);
  k.box([L/2,51.86,.27],[L,.21,.57],oak);
  for(const x of [1.46,4.47,7.47,10.47,13.32]){
   windowCross(k,x,49.67,1.51,2.14);
   windowCross(k,x,46.27,1.67,2.08);
   if(x<11)windowCross(k,x,42.09,1.13,1.96,false);
  }
  for(const x of [2.46,7.43,12.45]){
   k.box([x,52.78,-1.38],[1.58,2.018,2.16],0xab8751);
   k.box([x,52.86,-.259],[1.18,1.57,.113],glass);
   for(const dx of [-.29,0,.29])k.box([x+dx,52.86,-.19],[.036,1.57,.056],iron);
   for(const side of [-1,1]){
    k.add(new T.BoxGeometry(1.25,.151,2.77).rotateZ(-side*.67),[x+side*.475,54.12,-1.28],0x794431);
    k.post([x+side*.86,53.98,-.072],.073,.059,.45,stone,7);
    k.add(new T.SphereGeometry(.102,8,6),[x+side*.86,54.26,-.072],stone);
   }
   k.post([x,54.71,-.066],.076,.024,.52,iron,6);
  }
  k.bar([.221,39.75,.335],[.221,51.77,.335],.076,iron);
  k.bar([4.48,45.16,.37],[4.48,46.72,2.21],.046,iron);
  k.bar([4.48,46.7,2.18],[4.48,45.51,2.18],.021,iron);
  k.add(new T.SphereGeometry(.094,10,8),[4.48,46.72,2.21],0xc29b4e);
  k.attach(banner(1.29,1.16),[4.48,46.09,2.18],-Math.PI/2);
  for(const x of [6.88,9.38,11.88]){
   const z=4.56,y=k.height(-132.8+.985*x+.174*z,-173.7-.174*x+.985*z);
   k.box([x,y+.79,z],[1.83,.119,.82],oak);
   for(const side of [-1,1]){
    k.box([x,y+.51,z+side*.77],[1.89,.103,.31],0x865137);
    for(const d of [-1,1])k.box([x+d*.68,y+.11,z+side*.77],[.074,.81,.076],iron);
    k.box([x+side*.68,y+.19,z],[.078,1.22,.075],iron);
   }
  }
 });
 front(k,[-115.4,-169.6],[-118.1,-176.3],L=>{
  k.box([L/2,41.81,.119],[L,6.77,.248],stone);
  k.box([L/2,45.12,.219],[L,.154,.395],cream);
  k.box([L/2,52.97,.181],[L,.188,.54],oak);
  windowCross(k,L*.66,48.06,.87,1.026,false);
  windowCross(k,L*.69,41.28,.69,1.09,false);
  for(const x of [.38,L-.43])k.box([x,47.24,.162],[.209,.267,.51],cream);
  k.box([L/2,43.61,.41],[L,.16,.89],stone);
  for(let j=0;j<9;j++){
   const x=(j+.5)*L/9;
   k.arch(x,43.7,.262,L/9-.132,.878,true,0xd5c094);
   k.box([j*L/9,44.02,.393],[.11,.998,.31],stone);
  }
  k.box([L/2,44.78,.328],[L,.21,.71],stone);
  k.box([L/2,44.94,.51],[L,.101,.53],iron);
  k.arch(1.52,38.62,.29,1.98,3.91,true,0x71532e);
  k.arch(1.52,38.62,.41,1.61,3.62,true,0x392d22);
  k.box([1.52,40.48,.51],[.073,3.28,.086],oak);
  for(let j=0;j<6;j++)k.box([L-.236,45.53+j*1.18,.135],[.31,.54,.226],stone);
  k.box([L/2,53.61,-.74],[1.21,1.59,1.66],oak);
  k.box([L/2,53.75,.117],[.771,.941,.114],glass);
  for(const s of [-1,1])k.add(new T.BoxGeometry(.98,.14,1.88).rotateZ(-s*.66),[L/2+s*.39,54.67,-.721],0x694333);
 });
}
