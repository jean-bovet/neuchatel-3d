import {Kit,cream,stone,iron,glass,type XY} from './kit';
import {cafe,front,sash} from './craft';

const ochre=0xdab474, slate=0x50545b;

function rail(k:Kit,x:number,y:number,w:number){
 k.box([x,y,.56],[w+.19,.19,1.18],cream);
 for(const h of [.23,1])k.box([x,y+h,1.09],[w,.058,.068],iron);
 const n=Math.ceil(w/.23);
 for(let j=0;j<=n;j++)k.box([x+w*(j/n-.5),y+.55,1.09],[.032,.92,.032],iron);
 for(const side of [-1,1])k.box([x+side*w/2,y+1,.63],[.063,.06,.94],iron);
}

function upper(k:Kit,a:XY,b:XY,n:number,raised=false){
 front(k,a,b,L=>{
  const top=raised?21.1:18.6;
  k.box([L/2,(10.3+top)/2,.066],[L,top-10.3,.21],ochre);
  for(const y of [10.35,14.34,18.24,top])k.box([L/2,y,.16],[L+.32,.21,.52],cream);
  for(let j=0;j<=n;j++)k.box([L*j/n,14.22,.19],[.24,7.76,.18],stone);
  for(let j=0;j<n;j++){
   const x=L*(j+.5)/n;
   sash(k,x,12.37,.21,1.33,2.74);
   sash(k,x,16.27,.21,1.28,2.09);
   k.box([x,17.58,.36],[1.86,.15,.37],cream);
   if(raised||j%2===0)rail(k,x,10.81,1.94);
   if(!raised){
    k.box([x,19.61,-.67],[1.78,2.04,1.47],slate);
    sash(k,x,19.64,.08,1.12,1.46);
    k.box([x,20.71,-.53],[2.02,.17,1.76],slate);
   }else sash(k,x,19.65,.19,1.14,1.5);
  }
 });
}

function base(k:Kit,a:XY,b:XY,n:number,awning=false){
 front(k,a,b,L=>{
  k.box([L/2,7.72,.081],[L,5.17,.24],stone);
  k.box([L/2,10.28,.25],[L+.34,.24,.73],cream);
  for(let j=0;j<n;j++){
   const x=L*(j+.5)/n,w=L/n-.61;
   k.box([x,7.34,.23],[w,3.68,.15],glass,j%3?'pane':'solid');
   for(const dx of [-1,0,1])k.box([x+dx*w*.48,7.34,.32],[.08,3.68,.11],iron);
   k.box([x,8.47,.33],[w,.09,.13],iron);
   if(awning){
    k.box([x,9.04,1.04],[w+.35,.12,1.72],0x973528);
    k.box([x,8.86,1.86],[w+.35,.31,.1],0xa43b2c);
   }
  }
 });
}

export function rivage(k:Kit){
 upper(k,[50.2,169.3],[18.2,171.7],10);
 upper(k,[18.2,171.7],[20.7,153.4],5);
 upper(k,[21.2,153.4],[24.2,131.2],7,true);
 upper(k,[24.2,131.2],[25.5,121.1],4,true);
 upper(k,[25.5,121.1],[27.7,105.6],5);
 base(k,[50.5,172.8],[18.7,175.1],9,true);
 base(k,[10.6,170.7],[13.1,152.3],6);
 base(k,[21.2,153.4],[27.7,105.6],15);
 front(k,[21.2,153.4],[24.2,131.2],L=>{
  k.box([L/2,9.48,2.69],[8.7,.24,5.47],0x465c5b);
  for(const side of [-1,1])k.post([L/2+side*3.81,7.32,5.01],.099,.084,4.26,iron);
  for(let i=-3;i<=3;i++)k.box([L/2+i*1.16,9.63,2.69],[.087,.13,5.48],iron);
 });
 front(k,[10.6,170.7],[13.1,152.3],L=>rail(k,L/2,10.37,L));
 front(k,[1.4,174.35],[4.34,152.1],L=>{
  k.box([L/2,4.96,-5.3],[L,.36,10.6],0xb6aa97);
  for(let i=0;i<4;i++){
   k.box([L*(i+.5)/4,5.39,-.51],[4.26,.49,.71],stone);
   k.box([L*(i+.5)/4,5.76,-.51],[4.29,.44,.76],0x56652d,'leaves');
  }
 });
 front(k,[4.34,152.1],[7.13,131],L=>{
  k.box([L/2,4.74,-9.5],[L,.74,19],0x988e80);
  for(const d of [1.2,10.8])k.box([L/2,5.11,-d],[L,.078,.22],cream);
 });
 for(let i=0;i<4;i++)cafe(k,5.08+i*.68,171.36-i*5.07,2.42,0xfff4d6);
 for(const [x,z] of [[-50.5,188.7],[-42,188],[-33.3,187.4],[-24.6,186.5],[-15.8,186],[-64.9,163.9],[-63.7,154.5],[-62.1,145.1],[-60.9,135.7]]){
  k.post([x,5.43,z],1.39,1.59,.57,cream,24);
  k.post([x,5.73,z],1.4,1.4,.12,0x657332,24,'leaves');
  k.trees.push([x,z,1.03]);
 }
}
