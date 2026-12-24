import * as T from 'three';
import {type Kit,cream,stone,glass,oak,iron} from './shared/kit';
import {front} from './shared/craft';
import {strip} from './shared/ground';

export function temple(k:Kit){
 const limestone=0xd3aa69,copper=0x589189;
 function opening(x:number){
  k.add(new T.TorusGeometry(.823,.104,6,22,Math.PI),[x,15.44,.224],limestone);
  for(const s of [-1,1])k.box([x+s*.823,13.56,.187],[.163,3.84,.24],limestone);
  k.fine(d=>{
   for(let j=-3;j<=3;j++)d.box([x+j*.195,13.63,.205],[.026,3.93,.03],iron);
   for(let j=1;j<16;j++)d.box([x,11.63+j*.262,.207],[1.42,.026,.04],iron);
  });
  k.arch(x,11.62,.085,1.48,4.56,false,glass);
  k.box([x,11.61,.15],[1.82,.14,.33],stone);
  for(const d of [-1,1])k.box([x+d*.25,13.64,.13],[.046,4.01,.061],cream);
  for(let i=1;i<8;i++)k.box([x,11.62+i*.54,.139],[i===7?1.32:1.46,.045,.06],cream);
  for(const d of [-1,1])k.bar([x,15.45,.16],[x+d*.46,15.98,.16],.027,cream);
 }
 function door(x:number){
  for(let i=0;i<11;i++){
   const a=i*Math.PI/11;
   k.add(new T.RingGeometry(.94,1.19,3,1,a+.01,.265),[x,8.91,.43],i%2?stone:limestone);
  }
  for(const s of [-1,1])k.box([x+s*1.19,9.93,.43],[.61,.33,.59],stone);
  k.box([x,8.17,.12],[2.49,4.73,.28],stone);
  k.arch(x,5.82,.302,1.87,4.02,false,0x472818);
  for(const s of [-1,1]){
   k.box([x+s*1.23,8.04,.309],[.27,4.38,.35],limestone);
   for(const h of [6.66,8.08])k.box([x+s*.445,h,.334],[.73,1.17,.06],oak);
   k.box([x+s*.11,7.19,.39],[.06,.19,.11],iron);
  }
  for(const h of [10.16,10.49])k.box([x,h,.31],[3.1,.17,.68],stone);
  k.box([x,5.82,.52],[3.09,.28,1.23],cream);
 }
 for(const [a,b,c,d,count] of [[100.2,-75.8,127.1,-88.3,6],[107.7,-59.6,100.2,-75.8,3],[134.6,-72.2,107.7,-59.6,6],[127.5,-87.4,134.4,-90.7,1],[140.8,-76,134.2,-73,1]]){
  front(k,[a,b],[c,d],L=>{
   k.box([L/2,11.45,-.05],[L,11.31,.21],0xd5cdb9);
   k.box([L/2,17.48,.27],[L+.93,.25,1.13],0x493c32);
   k.box([L/2,17.32,.32],[L+.86,.111,.86],0x937759);
   k.box([L/2,5.09,.066],[L+.11,1.21,.31],0xb4a794);
   for(const [h,size] of [[5.83,.56],[10.9,.146],[17.11,.21],[17.39,.23]])
    k.box([L/2,h,.095],[L+.17,size,.45],h<6?cream:limestone);
   for(const u of [.3,L-.3])for(let i=0;i<19;i++){
    k.box([u,6.33+i*.57,.105],[i%2?.71:.59,.556,.28],i%3?limestone:stone);
   }
   for(let i=0;i<count;i++){
    const x=L*(i+.5)/count;
    opening(x);
    if((count===3&&i===1)||(count===6&&(i===1||i===4)))door(x);
    else{
     k.add(new T.CircleGeometry(.616,24),[x,8.62,.093],glass);
     k.add(new T.TorusGeometry(.656,.119,8,24),[x,8.62,.164],limestone);
     for(const dx of [-.34,0,.34])k.box([x+dx,8.62,.177],[.046,1.04,.059],stone);
     k.box([x,8.62,.175],[1.14,.046,.047],stone);
    }
   }
   if(L>10)k.post([L*.62,11.46,.187],.077,.076,11.63,0x685043,8);
  });
 }
 // Surveyed roof apex and octagonal copper lantern.
 k.at([109.25,0,-70.19],0,()=>{
  for(const h of [27.2,27.49,29.89,30.25])k.post([0,h,0],1.84,1.81,.16,copper,8);
  for(let i=0;i<8;i++)k.at([0,0,0],i*Math.PI/4+Math.PI/8,()=>{
   k.box([0,28.68,1.576],[1.26,2.3,.12],copper);
   k.arch(0,27.57,1.68,.75,1.97,false,iron);
   for(let j=0;j<10;j++)k.box([0,27.72+j*.159,1.712],[.71,.055,.074],0x55706b);
  });
  k.post([0,32.98,0],.069,.059,.96,copper);
  k.add(new T.SphereGeometry(.32,12,8),[0,33.36,0],copper);
 });
 strip(k,[97,-80],[126,-93],10.1,0xb6aea0,.09);
 strip(k,[96,-79],[105,-59],5.97,0xb2a894,.109);
 strip(k,[109,-57],[136,-69],5.43,0xb4aba0,.123);
 for(const [x,z] of [[107,-84.5],[113,-87],[119,-89.6]]){
  k.trees.push([x,z,2.43]);
  k.bench(x,k.height(x,z)+.18,z+1.31,.43);
 }
 for(const [x,z] of [[101,-81.8],[122,-89],[106,-58]])k.lamp(x,k.height(x,z)+.13,z,3.95);
}
