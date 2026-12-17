import * as T from 'three';
import {type Kit,type XY,glass,stone,cream,iron} from './kit';
import {front,sash} from './craft';

// Points sampled along the curved outer wall of the survey model.
export const arc:XY[]=[[-22.39,13.93],[-15.41,18.55],[-9.32,20.6],[-4.01,21.25],[-.79,21.16],[4.48,20.23],[9.5,18.35],[14.08,15.58],[16.02,13.97]];
function courses(k:Kit,w:number,top:number,base:number){
 k.box([w/2,(top+base)/2,0],[w,top-base,.36],0x504e49);
 for(let j=0;j<(top-base)/.246-1;j++){
  const y=top-.131-j*.246;
  const count=Math.ceil(w/1.66);
  for(let i=0;i<count;i++){
   const shade=[0x68655f,0x736f68,0x605f5d,0x787670][Math.floor(k.random()*4)];
   k.box([(i+.5)*w/count,y,.19],[w/count-.018,.225,.054+.048*k.random()],shade);
  }
 }
}
export function duerrenmatt(k:Kit){
 k.at([600,0,-1200],Math.atan2(.422,.907),()=>{
  const deck=new T.Shape(arc.map(([x,z])=>new T.Vector2(x,-z)));
  k.add(new T.ShapeGeometry(deck).rotateX(-Math.PI/2),[0,141.65,0],0xa8a59e);
  for(let j=1;j<arc.length;j++)front(k,arc[j],arc[j-1],L=>{
   courses(k,L,141.61,132.01);
   k.box([L/2,141.67,0],[L+.05,.19,.68],0xa7a39b);
   k.box([L/2,142.61,.08],[L+.04,.069,.093],iron);
   for(let i=0;i<L;i+=.89)k.box([i,142.08,.03],[.056,1.07,.067],iron);
   if(j===4){
    k.box([L/2,139.05,.26],[2.04,2.99,.173],0x191c1c);
    k.box([L/2,139.01,.37],[1.57,2.76,.111],glass);
    k.box([L/2,139.01,.46],[.072,2.77,.077],iron);
   }
  });
  k.at([-6.69,0,9.31],0,()=>courses(k,6.87,149.35,141.55));
  k.at([-6.69,0,1.78],-Math.PI/2,()=>courses(k,7.53,149.35,141.55));
  k.box([1.77,144.75,8.92],[3.16,6.64,.39],glass);
  for(const h of [142,144.51,147.94])k.box([1.76,h,9.06],[3.16,.17,1.06],0x282e30);
  k.box([9.13,145.86,9.39],[11.62,8.66,.51],0xebe6da);
  for(const y of [143.49,147.85])for(const x of [6.08,12.18]){
   sash(k,x,y,9.76,2.41,1.96,0x9c9c92);
   for(const dx of [-.61,.61])k.box([x+dx,y,10],[.076,2,.086],cream);
  }
  for(const h of [141.79,145.48,150.17])k.box([9.13,h,9.69],[11.91,.209,.93],0xc4bfb1);
  k.box([9.11,145.51,10.46],[11.93,.17,1.77],cream);
  k.box([9.11,146.49,11.23],[11.87,.066,.067],iron);
  for(let i=0;i<=40;i++)k.box([3.21+i*.295,146.01,11.23],[.032,.94,.039],iron);
 });
}
export function observatoire(k:Kit){
 // The Hirsch pavilion's metal dome sits on a round stone drum.
 const metal=0xbfc3c3,lead=0x646b71;
 k.at([1856.18,0,-1062.53],.694,()=>{
  k.post([0,57.89,0],4.95,4.95,8.06,stone,48);
  for(let j=0;j<16;j++)k.post([0,56.4+j*.326,0],4.97,4.97,.044,0x93744f,48);
  for(let i=0;i<48;i++)k.at([0,0,0],i*Math.PI/24,()=>{
   k.box([0,61.55,4.98],[.31,.38,.42],cream);
   if(i%12===0)for(const s of [-1,1]){
    k.box([s*.37,59.01,5],[.61,2.39,.17],cream);
    k.box([s*.37,59.01,5.11],[.44,2.19,.093],glass);
   }
  });
  k.post([0,61.92,0],5.22,5.22,.29,lead,48);
  k.add(new T.SphereGeometry(5.03,48,24,0,Math.PI*2,0,Math.PI/2).scale(1,.924,1),[0,62,0],metal);
  for(let j=0;j<12;j++)k.add(new T.TorusGeometry(5.04,.038,5,36,Math.PI).scale(1,.924,1).rotateY(j*Math.PI/12),[0,62,0],lead);
  for(const x of [-.74,.74])k.add(new T.TorusGeometry(5.06,.11,6,36,Math.PI).scale(1,.924,1).rotateY(Math.PI/2),[x,62,0],lead);
  k.add(new T.CylinderGeometry(5.08,5.08,1.48,36,1,true,0,Math.PI).rotateZ(Math.PI/2).scale(1,.924,1),[0,62,0],0xd7dad8);
 });
 front(k,[1871.7,-1068.45],[1867.33,-1064.86],L=>{
  k.box([L/2,54.93,-2.68],[L+.25,3.87,7.12],0x948471);
  k.box([L/2,56.21,1.13],[L+.78,.25,2.26],0xb9af9c);
  for(let i=0;i<14;i++)k.box([L/2,56.98+i*.288,.359],[L,.028,.038],0x9f855e);
  k.box([L/2,57.64,.14],[L,7.16,.38],stone);
  for(const x of [L*.31,L*.69])sash(k,x,58.89,.43,1.28,2.61);
  for(const h of [56.96,60.64,61.17])k.box([L/2,h,.38],[L+.21,.18,.72],cream);
 });
 front(k,[1865.92,-1066.07],[1863.01,-1063.79],L=>{
  k.box([L/2,54.56,1.88],[4.86,2.77,4.28],0xae9f89);
  k.box([L/2,55.99,3.96],[3.45,.16,2.67],0xbab09f);
  k.box([L/2,58.61,.17],[L,5.38,.38],stone);
  k.box([L/2,58.7,.46],[1.91,3.44,.21],0x553a29);
  for(const dx of [-.43,.43])k.box([L/2+dx,59.16,.63],[.67,1.74,.13],glass);
  for(let j=0;j<7;j++)k.box([L/2,57.13-j*.16,.87+j*.34],[3.01,.22,1.12],cream);
  for(const s of [-1,1]){
   k.bar([L/2+s*1.43,58.1,.78],[L/2+s*1.43,57.03,3.42],.046,iron);
   for(const t of [0,.5,1])k.post([L/2+s*1.43,57.61-1.07*t,.78+2.64*t],.039,.039,.98,iron);
  }
 });
 for(const [x,z] of [[1854,-1057],[1856,-1056],[1858,-1056],[1860,-1057],[1870,-1061],[1872,-1062],[1874,-1063]]){
  k.add(new T.SphereGeometry(1,10,6).scale(1.59,1.01,1.18),[x,k.height(x,z)+.55,z],0x344f32,'leaves');
 }
}
