import * as T from 'three';
import {Kit,cream,iron,stone} from './kit';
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
   k.box([u,53.97,.8],[1.21,.97,.09],0x456075,'pane');
   k.box([u,51.86,.81],[1.21,2.75,.12],0x31404b,Math.abs(j)<2?'pane':'glass');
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
  k.box([x,54.6,4.56],[.19,.38,7.91],cream);
  k.box([x,54.39,4.56],[.24,.065,7.91],0xf1e7d6);
  if(i%2===0)k.box([x,54.33,4.1],[.12,.06,3.48],cream,'lamp');
 }
 for(const s of [-1,1]){
  const x=m+s*11.1;
  k.box([x,52.48,6.44],[.36,4.56,.42],cream);
  k.box([x,50.68,6.44],[.47,.99,.54],bronze);
  k.box([x,54.36,6.44],[.56,.38,.66],stone);
  k.box([x,52.44,6.72],[.25,.39,.15],iron);
  k.box([x,52.44,6.81],[.19,.31,.06],cream,'lamp');
 }
 // Yellow postal lockers at the west end of the hall.
 k.box([m-13.26,51.32,.97],[3.08,2.34,1.16],iron);
 for(let i=0;i<6;i++)for(let j=0;j<5;j++)
  k.box([m-14.51+i*.5,50.46+j*.435,1.58],[.477,.41,.09],i===3&&j===3?ink:0xe8b524);
}
