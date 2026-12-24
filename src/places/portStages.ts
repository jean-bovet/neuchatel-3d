import * as T from 'three';
import {type Kit,cream,iron} from './shared/kit';
import {passengerLaunch} from './landing';

// Distances along the four mapped axes to their intersections with the quay.
export const quayOffsets=[.91,.38,10.57,9.27];

export function portStage(k:Kit,index:number,length:number){
 const run=7.4,rise=1.24,angle=-Math.atan2(rise,run);
 k.add(new T.BoxGeometry(Math.hypot(run,rise),.16,3.14).rotateZ(angle),[run/2,1.24,0],0xab9576);
 for(const s of [-1,1]){
  const z=s*1.49;
  for(let j=0;j<=8;j++)k.post([j*run/8,2.44-j*rise/8,z],.045,.045,1.02,iron,6);
  for(const h of [-.095,.14,.57,1])k.bar([0,1.94+h,z],[run,.7+h,z],h<0?.102:.043,h===1?cream:iron,6);
  // Capped guide piles and rubbing strakes extend below the waterline.
  for(const x of [run,length-2.1]){
   k.post([x,.61,z],.187,.187,2.32,iron,8);
   k.post([x,1.81,z],.2,.16,.18,cream,8);
   k.post([x,1.53,z],.19,.19,.19,0xc34728,8);
  }
  for(let x=4;x<length;x+=4.5)k.box([x,.32,s*1.82],[.26,.79,.15],0x242f30);
 }
 // Blue berth boards with one tally per pier.
 k.post([.66,3.09,-1.49],.065,.065,2.65,iron,7);
 k.box([.66,4,-1.49],[.14,.87,1.19],0x155277);
 for(let j=0;j<=index;j++)k.box([.66,4,-1.49+(j-index/2)*.22],[.16,.52,.115],cream);
 k.fine(local=>{
  for(let j=0;j<29;j++){
   const t=(j+.5)/29;
   local.add(new T.BoxGeometry(.051,.021,2.87).rotateZ(angle),[run*t,1.95-rise*t,0],cream);
  }
 });
 if(index===2)for(const s of [-1,1]){
  const x=24+s*14;
  k.box([x,.73,-1.51],[.51,.06,.44],iron);
  k.post([x,.86,-1.51],.14,.14,.28,iron,8);
  k.post([x,1.02,-1.51],.2,.19,.07,0xe5b34f,8);
 }
 if(index===3)passengerLaunch(k,length);
}
