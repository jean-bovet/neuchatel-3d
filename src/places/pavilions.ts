import * as T from 'three';
import {type Kit,cream,iron,glass,oak} from './shared/kit';
import {front,sash} from './shared/craft';
export {ethno} from './men';

const timber=0xce9b63,green=0x376661;

// Bains des Dames, 5BAE95. Interpret the horseshoe of changing rooms and
// the fir gallery described by the city in Vivre la Ville, 2013 no. 31.
export function dames(k:Kit){
 for(const [a,b,c,d,n] of [[-589.18,213.88,-606.92,222.52,10],[-614.54,226.2,-632.26,234.8,10],
  [-586.75,214.76,-582.33,223.74,5],[-628.61,246.23,-633.13,236.9,5]]){
  front(k,[a,b],[c,d],L=>{
   const w=L/n;
   k.box([L/2,3.97,.04],[L,6.57,.27],0xd9b68a);
   k.box([L/2,1.31,1.14],[L,2.87,2.74],0x93816a);
   k.box([L/2,2.81,1.14],[L,.21,2.92],timber);
   for(let i=0;i<n;i++){
    const x=(i+.5)*w;
    k.box([x,4.04,.21],[w-.15,2.37,.21],i%2?0xb77c4c:timber);
    k.box([x,4.01,.36],[w-.41,2.16,.13],green);
    for(let j=-2;j<=2;j++)k.box([x+j*.18,4.01,.43],[.027,2.1,.035],0x284843);
    k.box([x,5.98,.33],[w-.17,1.2,.093],glass,'pane');
    k.box([x,6.01,.45],[.055,1.23,.09],cream);
    k.box([x,5.32,.46],[w,.15,.44],cream);
    k.box([i*w,4.67,2.21],[.126,3.67,.14],timber);
    k.bar([i*w,5.39,2.18],[i*w,6.94,.19],.083,timber,6);
    for(const s of [-1,1])k.bar([x+s*w*.47,2.92,2.27],[x-s*w*.47,3.71,2.27],.036,cream,5);
   }
   k.box([L/2,3.74,2.26],[L,.109,.14],oak);
   k.add(new T.BoxGeometry(L,.13,2.63).rotateX(.27),[L/2,6.84,1.22],0xcbd8d3);
   k.box([L/2,6.47,2.49],[L,.15,.16],green);
  });
 }
 front(k,[-604.46,227.66],[-612,231.34],L=>{
  k.box([L/2,5,.08],[L,10,.28],0xe5c292);
  for(const y of [2.76,6.39,9.67])k.box([L/2,y,.27],[L+.25,.22,.66],cream);
  for(let i=0;i<3;i++){
   const x=L*(i+.5)/3;
   k.arch(x,2.79,.3,1.98,3.27);
   k.box([x,4.27,.42],[.086,2.93,.09],cream);
   sash(k,x,8.03,.27,1.23,1.85,green);
  }
  k.box([L/2,2.64,2.12],[L+.51,.32,4.52],timber);
  for(let i=0;i<=6;i++)k.post([L*i/6,1.22,3.94],.14,.14,2.6,oak);
  for(const x of [.12,L-.12])k.box([x,6.31,.35],[.34,7.24,.46],0xab593f);
 });
}


// Plan station 0433BF. Only the upper approach is represented. Approximate
// the local grade with the sampled terrain and keep the stepped car parked.
export function funiculaire(k:Kit){
 front(k,[-93.55,-715.54],[-100.35,-715.42],L=>{
  k.box([L/2,123,.13],[L,7.86,.35],0xe4ca98);
  k.box([L/2,122.09,.38],[3.91,5.07,.23],0x17292d);
  k.box([L/2,124.62,1.04],[L+.54,.26,2.68],green);
  k.box([L/2,124.13,.51],[3.24,.69,.16],green);
  for(const x of [.64,L-.64])sash(k,x,122.21,.34,.79,2.02);
  for(let i=0;i<5;i++)sash(k,(i+.5)*L/5,125.71,.34,.86,1.13);
 });
 const level=(z:number)=>120.24-(z+715)*.33;
 const x=-96.94;
 for(let i=0;i<40;i++){
  const z=-715.5+i*.74,y=level(z);
  k.box([x,y-.27,z],[2.13,.21,.24],oak);
  k.add(new T.BoxGeometry(3.85,.68,.79).rotateX(.319),[x,y-.67,z],0x938b7e);
 }
 for(const s of [-1,1]){
  const u=x+s*.57;
  k.bar([u,level(-715.5),-715.5],[u,level(-686.5),-686.5],.081,iron,6);
  const edge=x+s*1.88;
  for(let i=0;i<=15;i++){
   const z=-715.5+1.9*i;
   k.post([edge,level(z)+.36,z],.037,.037,1.36,iron,6);
  }
  k.bar([edge,level(-715.5)+1,-715.5],[edge,level(-687)+1,-687],.056,green);
 }
 for(let j=0;j<4;j++){
  const z=-713.51+j*2.13,y=level(z);
  k.box([x,y+1.84,z],[2.57,2.86,2.15],0xe7e6da);
  k.box([x,y+.91,z],[2.61,.79,2.19],0x799c38);
  k.box([x,y+2.17,z],[2.63,1.51,1.91],glass,'pane');
  k.box([x,y+3.31,z],[2.73,.17,2.27],iron);
  if(j===3){
   k.box([x,y+2.17,z+1.09],[2.35,1.55,.09],glass,'pane');
   k.box([x,y+2.17,z+1.16],[.069,1.58,.09],iron);
   for(const s of [-1,1])k.box([x+s*.94,y+.98,z+1.12],[.23,.16,.069],cream,'lamp');
  }
 }
}
