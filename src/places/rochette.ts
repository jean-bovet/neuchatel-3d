import * as T from 'three';
import {Kit,cream,stone,oak,iron,type XY} from './shared/kit';
import {front,sash} from './shared/craft';
import {walk,strip} from './shared/ground';

function chimney(k:Kit,x:number,y:number,z:number){
 k.at([x,y,z],.61,()=>{
  k.box([0,-.41,0],[1.1,3.22,.88],0xb3997a);
  for(const h of [.61,1.18])k.box([0,h,0],[1.27,.16,1.03],stone);
  for(const a of [-.45,0,.45])for(const b of [-.35,.35])k.box([a,1.55,b],[.15,.6,.15],cream);
  k.box([0,1.92,0],[1.41,.19,1.18],0x794638);
 });
}
export function rochette(k:Kit){
 for(const [a,b,c,d,base,top,n] of [
  [375.8,-553.9,369.1,-552.7,49.2,55.3,2],[382,-552.7,378.2,-550.7,49.4,56.4,1],
  [400.1,-562.4,382,-552.7,49.6,56.1,6],[404,-556.9,400.1,-562.4,49.5,56.6,2],
  [412.4,-562.8,404.1,-556.7,49.2,56.5,3],[416.9,-556.7,412.4,-562.9,48.8,56.6,2],
  [421.2,-559.8,416.9,-556.7,48.7,58.4,2],[433.2,-570,422.6,-562.2,48.7,56.4,5],
  [438.1,-572.2,433.9,-569.1,48.7,58.4,2]
 ])front(k,[a,b],[c,d],L=>{
  const eave=Math.min(top,56.28);
  k.box([L/2,(eave+base)/2-.55,.04],[L,eave-base+1.1,.19],0xf2e5ce);
  if(top>58){
   const gable=new T.Shape();
   gable.moveTo(0,0);gable.lineTo(L,0);gable.lineTo(L/2,2.14);gable.closePath();
   k.add(new T.ShapeGeometry(gable),[0,eave,.14],cream);
   k.add(new T.CircleGeometry(.36,18),[L/2,eave+.72,.2],iron);
   k.add(new T.TorusGeometry(.42,.085,6,24),[L/2,eave+.72,.25],stone);
   for(const s of [-1,1])k.bar([L/2,eave+2.19,.21],[L/2+s*(L/2+.12),eave,.21],.108,0x704434);
  }
  for(const y of [base+.39,base+3.68,eave-.18])k.box([L/2,y,.16],[L+.1,.23,.28],stone);
  for(const x of [.17,L-.17])k.box([x,(base+eave)/2,.19],[.32,eave-base,.16],stone);
  for(let j=0;j<n;j++){
   const x=(j+.5)*L/n;
   if(n===6||j===Math.floor(n/2)&&n%2===1){
    k.arch(x,base+.02,.27,Math.min(2.37,L/n-.48),3.26,false,oak);
    const w=Math.min(2.37,L/n-.48);
    for(let t=-5;t<=5;t++)k.box([x+t*w/12,base+1.09,.377],[.022,2.12,.034],0x562f1c);
    for(const h of [.44,1.81,2.1])k.box([x,base+h,.41],[w,.061,.073],iron);
    k.box([x,base+1.12,.42],[.052,2.22,.07],iron);
    k.box([x,base+3.29,.39],[.34,.45,.31],stone);
    for(const s of [-1,1])k.add(new T.TorusGeometry(.084,.022,5,12),[x+s*.17,base+1.15,.47],iron);
   }else sash(k,x,base+1.98,.18,1.19,2.22);
   sash(k,x,base+3.69+(eave-base-3.69)*.48,.18,1.14,Math.min(2.2,eave-base-4.35));
  }
  if(n>=3){
   for(const side of [.41,L-.41]){
    for(let j=0;j<19;j++){
     const x=side+.22*Math.sin(j*.63),y=base+j*.33;
     k.add(new T.IcosahedronGeometry(.36).scale(1,.98,.64),[x,y,.41],j%3?0x516533:0x728343,'leaves');
    }
   }
   for(let j=0;j<L/.34;j++)k.add(new T.IcosahedronGeometry(.29).scale(1.25,1,.81),[j*.34,base+3.62+.16*Math.sin(j*.71),.43],j%2?0x47632e:0x687a3a,'leaves');
  }
  if(n===6||n===5)for(let j=0;j<3;j++){
   const x=(j+.5)*L/3;
   k.box([x,top+.85,-1.19],[1.49,1.83,1.8],cream);
   sash(k,x,top+.91,-.28,.87,1.12);
   for(const s of [-1,1])k.add(new T.BoxGeometry(1.11,.145,2.19).rotateZ(-s*.49),[x+s*.45,top+1.91,-1.12],0x714232);
  }
 });
 for(const [x,y,z] of [[392,61.4,-565],[399,61.2,-569],[413.9,62.5,-565.4],[430,63,-578],[424,62.8,-600],[396,62.5,-581]])chimney(k,x,y,z);
 const path:XY[]=[[374,-525],[395,-541],[412,-552],[425,-560],[438,-569],[452,-579]];
 walk(k,path,5.6,0xb9aa95,.24);
 strip(k,[382,-549],[403,-560],6.5,0x79834a,.16);
 strip(k,[397,-514],[448,-551],27,0x78864d,.14);
 for(let i=0;i<11;i++){
  const x=387+i*2.1,z=-524+i*1.65;
  for(let j=0;j<42;j++){
   const u=x+j*1.19,v=z-j*.86;
   if(u<449&&v<-505){
    const y=k.height(u,v);
    k.post([u,y+.64,v],.049,.04,1.32,oak,5);
    k.add(new T.IcosahedronGeometry(.79,1).scale(1.23,.64,.93),[u,y+.88,v],j%2?0x667937:0x637335,'leaves');
   }
  }
 }
 for(const [x,z,r] of [[375,-544,4],[395,-548,3.7],[401,-544,3.8],[407,-536,3.2],[442,-565,5],[449,-572,4.7],[385,-591,5],[399,-595,4],[414,-592,4.1],[410,-604,4.3],[431,-611,3.6]])k.trees.push([x,z,r]);
}
