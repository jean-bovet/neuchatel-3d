import * as T from 'three';
import {Kit,cream,iron,stone} from './shared/kit';
import {clockHands} from './poste';

// Centre of the short west wall, facing down the approach ramp.
const west=new T.Vector3(531.32,0,-671.42),yaw=Math.atan2(-22,10.9);
export function westHands(){
 const clock=clockHands();
 clock.dial.rotation.y=yaw;
 clock.dial.scale.setScalar(1.23);
 clock.dial.position.set(0,62.47,.21).applyQuaternion(clock.dial.quaternion).add(west);
 return clock;
}

export function westClock(k:Kit){
 k.at(west.toArray(),yaw,()=>{
  // The freestanding forecourt roof is a single surveyed plane.
  k.box([3.72,56.2,18.83],[34.46,.26,7.88],0xb9a487);
  for(let i=0;i<7;i++){
   const x=-11.58+i*5.1;
   k.box([x,56,18.83],[.18,.22,7.84],iron);
   for(const z of [16.2,22]){
    k.post([x,52.9,z],.113,.113,6.32,iron,8);
    k.box([x,55.84,z],[.4,.12,.46],iron);
   }
  }
  for(const s of [-1,1]){
   k.box([s*3.5,62,.13],[5,1.12,.84],stone);
   k.box([s*3.5,62.61,.18],[5,.16,1],cream);
   k.post([s*5.76,63,.18],.17,.09,.76,iron);
  }
  const disk=(radius:number,z:number,color:number)=>{
   k.add(new T.CylinderGeometry(radius,radius,.28,48).rotateX(Math.PI/2),[0,62.47,z],color);
  };
  disk(1.91,.48,stone);
  disk(1.68,.72,iron);
  disk(1.55,.94,0xe3c58c);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,x=Math.sin(a),y=Math.cos(a);
   k.bar([1.08*x,62.47+1.08*y,1.11],[1.44*x,62.47+1.44*y,1.11],.062,iron,6);
  }
  k.post([0,66,.41],.059,.035,4.4,iron);
 });
}

export function hall(k:Kit,m:number){
 const bronze=0x756352,ink=0x23364b;
 // Deep jambs, transoms and glazed twin doors below the cantilever.
 k.box([m,52.6,.39],[21.5,4.76,.6],bronze);
 for(let j=-2;j<=2;j++){
  const x=m+4.23*j;
  k.box([x,52.6,.72],[3.98,4.32,.1],ink);
  for(let i=-1;i<=1;i++){
   const u=x+i*1.27;
   k.box([u,53.97,.8],[1.21,.97,.09],0x263944,'glass');
   k.box([u,51.86,.81],[1.21,2.75,.12],0x31404b,'glass');
   if(Math.abs(j)<2)k.box([u,52.83,.9],[.84,.06,.04],0x9c372e);
   for(const y of [50.59,51.56,53.22])k.box([u,y,.92],[1.26,.092,.09],cream);
   if(Math.abs(j)<2)k.box([u+.49,51.66,1],[.048,.64,.12],bronze);
  }
  for(const s of [-1,1])k.box([x+s*2.05,52.52,.8],[.19,4.59,.64],stone);
  k.box([x,53.38,.93],[3.88,.23,.24],bronze);
  if(Math.abs(j)<2){
   k.box([x,53.38,1.06],[1.13,.16,.06],ink);
   k.box([x,53.38,1.1],[.67,.045,.04],cream,'lamp');
  }
 }
 for(let i=-6;i<=6;i++){
  const x=m+i*1.91;
  k.box([x,54.6,2.52],[.19,.38,3.8],cream);
  k.box([x,54.39,2.52],[.24,.065,3.8],0xf1e7d6);
  k.post([x,54.61,3.93],.08,.08,.27,iron);
 }
 // Ticket machine and timetable beneath the cantilever.
 for(const s of [-1,1]){
  const x=m+s*5.12;
  k.box([x,51.64,2.95],[.77,2.77,.48],iron);
  k.box([x,51.88,3.21],[.68,1.77,.06],s<0?0x255d97:0xf3cd52);
  k.box([x,52,3.26],[.46,.38,.05],ink);
 }
}

// South-facing retail units. Door positions follow the CFF ground plan.
export function shop(k:Kit,x:number,j:number){
 const door=[2,5,7,10,11].includes(j),sill=door?50.16:51;
 const bronze=0x655749;
 k.box([x,52.6,.33],[2.68,4.48,.39],0xaa916f);
 k.box([x,(54.53+sill)/2,.57],[2.34,54.53-sill,.14],0x223440,j%3===1?'pane':'glass');
 for(const dx of [-1.15,0,1.15])k.box([x+dx,(54.53+sill)/2,.69],[.08,54.53-sill,.12],bronze);
 for(const y of [sill,53.14,54.49])k.box([x,y,.7],[2.39,.1,.14],bronze);
 // Short separate fascias distinguish the units without naming current tenants.
 if(j>=2&&j<=11){
  const fascia=j<5?0x775447:j<8?0x564940:0x384840;
  k.box([x,53.35,.83],[2.48,.35,.34],fascia);
  k.fine(detail=>{
   detail.box([x,53.32,1.01],[1.24,.055,.04],0xf3d89f,'lamp');
   if(!door){
    for(const s of [-1,1]){
     detail.box([x+s*.57,51.9,.72],[.68,.99,.05],s<0?0xbc8853:0xa15f42);
     detail.box([x+s*.57,52.19,.76],[.48,.09,.05],cream);
    }
   }
  });
 }
 if(door){
  for(const s of [-1,1])k.box([x+.16*s,51.6,.81],[.052,.64,.09],cream);
 }else{
  k.box([x,51,.71],[2.56,.16,.38],stone);
  k.box([x,54.04,.82],[2.3,.79,.13],0xb7a285);
 }
}

// Parvis Est. The lockers stand against the return wall, left of the doors.
export function eastReturn(k:Kit){
 for(let j=0;j<4;j++){
  const x=1.95+j*3.54;
  k.box([x,52.92,.32],[2.6,4.12,.31],0xab9170);
  k.box([x,52.92,.53],[2.2,3.78,.18],j?0x344654:0xcb693a);
  for(const y of [51.03,52.77,54.16,54.81])k.box([x,y,.66],[2.26,.074,.09],cream);
  if(j)k.box([x,53.5,.68],[2.16,1.22,.06],0x706965);
 }
 k.box([10.92,51.46,1.32],[5.5,2.32,1.12],iron);
 k.fine(detail=>{
  for(let i=0;i<11;i++)for(let j=0;j<5;j++)
   detail.box([8.42+i*.5,50.62+j*.435,1.91],[.48,.414,.09],i===5?iron:0xeab718);
  for(const [i,color] of [0x267f81,0xbd3841,0xeeeaea,0xcb6629,0xc18a24,0x434f61].entries()){
   detail.box([.46,55.19+i*.48,.58],[.9,.24,.08],color);
  }
 });
}
