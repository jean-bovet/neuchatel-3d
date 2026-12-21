import test from 'node:test';
import assert from 'node:assert/strict';
import {service} from '../src/littorailMotion.ts';

test('live service dwells, reverses at the limits and rejoins the ambient pose',()=>{
 const move=service(670,1050);
 for(const eastbound of [true,false]){
  const start=move(0,830,eastbound);
  const first=move(.05,830,eastbound);
  assert.ok(Math.abs(first.distance-start.distance)<.56);
  assert.equal(first.forward,eastbound);
  let previous=first.distance;
  const rests=new Map();
  for(let i=0;i<6600;i++){
   const {distance}=move(.05,830,eastbound);
   assert.ok(distance>=21&&distance<=1050);
   assert.ok(Math.abs(distance-previous)<.551);
   if(distance===previous)rests.set(distance,(rests.get(distance)??0)+1);
   previous=distance;
  }
  assert.deepEqual([...rests.keys()].sort((a,b)=>a-b),[21,670,1050]);
  assert.ok(rests.get(670)>=390&&rests.get(1050)>=350&&rests.get(21)>=75);
  assert.deepEqual(move(0,830,eastbound),start);
 }
});
