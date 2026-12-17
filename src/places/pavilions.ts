import * as T from 'three';
import {type Kit,cream,stone,iron,glass,oak} from './kit';
import {front,sash} from './craft';
import {walk} from './ground';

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

// Villa de Pury, AFEF11. Garden elevation in municipal report 16-010, p. 15.
export function ethno(k:Kit){
 walk(k,[[-635,-14],[-626,-17],[-614,-22]],7.8,0xb5a890,.21);
 for(const [a,b,c,d,top,n] of [[-615.08,-27.6,-627.64,-22.68,64.68,4],
  [-626.54,-19.88,-633.53,-17.14,68.15,2],[-628.05,-23.71,-626.54,-19.88,68.15,1]]){
  front(k,[a,b],[c,d],L=>{
   k.box([L/2,(top+50)/2,.12],[L,top-50,.32],0xe3c597);
   for(let i=0;i<11;i++)k.box([L/2,51.85+.47*i,.29],[L,.439,.19],i%2?0xcab08a:0xd6be99);
   for(const y of [53.1,57.24,57.56,61.19,top-.48,top-.17])k.box([L/2,y,.39],[L+.24,.176,.68],cream);
   for(let j=0;j<n;j++){
    const x=(j+.5)*L/n;
    k.arch(x,54.81,.46,2.01,2.22);
    k.box([x,55.93,.57],[.087,2.18,.11],cream);
    k.box([x,56.02,.57],[1.97,.082,.11],cream);
    k.box([x,56.82,.59],[.34,.44,.29],stone);
    sash(k,x,59.37,.34,1.71,2.4);
    k.box([x,60.84,.48],[2.25,.19,.54],cream);
    sash(k,x,62.77,.34,1.45,1.74);
    if(n!==4){
     k.arch(x,64.48,.38,1.79,2.62);
     k.box([x,65.8,.49],[.08,2.55,.095],cream);
     k.box([x,66.17,.49],[1.79,.08,.095],cream);
    }
   }
   for(const x of [.24,L-.24]){
    k.box([x,55.09,.54],[.46,4.03,.57],stone);
    k.box([x,60.81,.44],[.34,6.45,.44],cream);
    for(const y of [57.86,63.84])k.box([x,y,.59],[.64,.3,.56],stone);
   }
   if(n===2){
    k.box([L/2,54.57,1.17],[L+.11,1.43,2.64],stone);
    for(let j=0;j<5;j++)k.box([L/2,55.21-.17*j,2.61+j*.39],[L-.79,.21,.63],cream);
    k.box([L/2,57.45,.96],[L-.48,.25,2],stone);
    for(let j=0;j<23;j++)k.post([.35+j*(L-.7)/22,57.96,1.83],.083,.056,.89,cream,6);
    k.box([L/2,58.46,1.83],[L-.51,.14,.23],cream);
    for(const s of [-1,1]){
     k.bar([L/2+s*2.16,68.13,.18],[L/2,69.56,.18],.126,cream,6);
     k.post([L/2+s*3.13,68.55,.14],.11,.028,1.24,iron);
    }
   }
  });
 }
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
