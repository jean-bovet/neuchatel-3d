// node --experimental-strip-types --test scripts/rail.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {railBeds} from '../src/rail.ts';

const track={id:1,points:[[-60,0],[60,0]]};
function build(railFeatures,roads=[],height=()=>10){
 const batch={positions:[],indices:[],edges:[],colors:[]};
 const terrain={minX:-100,minZ:-100,width:200,depth:200};
 // Straight east-west fixture. The viewer supplies its road mitres.
 railBeds({terrain,railFeatures,roads},{height},batch,(points,width)=>points.map(()=>[0,width]));
 return batch;
}

test('reversed way joins keep a shared section and continuous sleeper spacing',()=>{
 const {positions,edges,indices,colors}=build([
  {id:1,points:[[-60,0],[0,0]]},{id:2,points:[[60,0],[0,0]]}
 ]);
 assert.equal(indices.length,40*6);
 assert.equal(positions.length,41*6);
 for(let i=0;i<=40;i++){
  assert.deepEqual(edges.slice(i*4,i*4+4),[30,i*3,33.56,i*3]);
  assert.equal(positions[i*6+1],10.065);
  assert.equal(colors[i*6],Math.min(i,40-i,2)/2);
 }
});

test('a street cuts the bed without resetting the track distance',()=>{
 const {positions,edges,indices}=build([track],[{kind:'primary',points:[[0,-40],[0,40]]}]);
 assert.ok(indices.length);
 for(let i=0;i<indices.length;i+=3){
  const xs=indices.slice(i,i+3).map(k=>positions[k*3]);
  assert.ok(Math.min(...xs)>7||Math.max(...xs)<-7);
 }
 assert.equal(edges.at(-1),120);
});

test('structures, steep surfaces, water level and overlapping beds',()=>{
 for(const tags of [{bridge:'yes'},{tunnel:'yes'},{covered:'yes'},{layer:'-1'}])
  assert.equal(build([{...track,...tags}]).indices.length,0);
 for(const height of [()=>0,x=>20+x*.15,(_,z)=>10+z*.25])
  assert.equal(build([track],[],height).indices.length,0);
 assert.equal(build([track,{id:2,points:[[-60,2],[60,2]]}]).indices.length,build([track]).indices.length);
});

test('both original eastern spans cross the surveyed bank without gaps',()=>{
 const {railFeatures,terrain:t,roads}=JSON.parse(readFileSync(new URL('../public/data/geography.json',import.meta.url)));
 const pilot=railFeatures.filter(r=>[23083814,1150956390].includes(r.id))
  .map(r=>({...r,points:r.points.filter(([x])=>x>=1986&&x<=2032)}));
 assert.equal(pilot.length,2);
 // The pilot lies entirely on the 20 m grid. Match its triangle diagonal.
 function height(x,z){
  const u=(x-t.minX)/20,v=(z-t.minZ)/20,i=Math.floor(u),j=Math.floor(v);
  const a=u-i,b=v-j,k=j*t.columns+i,h=t.heights;
  return (a+b<=1?h[k]*(1-a-b)+h[k+1]*a+h[k+t.columns]*b:
   h[k+t.columns+1]*(a+b-1)+h[k+1]*(1-b)+h[k+t.columns]*(1-a))-429;
 }
 const batch={positions:[],indices:[],edges:[],colors:[]};
 railBeds({terrain:t,railFeatures:pilot,roads},{height},batch,([[x,z],[u,v]],w)=>{
  const s=w/Math.hypot(u-x,v-z);
  return Array(2).fill([(z-v)*s,(u-x)*s]);
 });
 const {positions:p,edges,indices}=batch;
 let length=0;
 for(let i=0;i<indices.length;i+=3){
  const row=indices.slice(i,i+3).filter(k=>edges[k*2]===30);
  if(row.length===2)length+=Math.abs(edges[2*row[0]+1]-edges[2*row[1]+1]);
 }
 const expected=pilot.reduce((sum,{points:[[x,z],[u,v]]})=>sum+Math.hypot(u-x,v-z),0);
 assert.ok(expected>103&&Math.abs(length-expected)<.001);
 for(let i=0;i<p.length;i+=12){
  assert.ok(Math.abs(p[i+4]-p[i+7])<=.126001);
  for(const j of [0,3,6,9]){
   const clearance=p[i+j+1]-height(p[i+j],p[i+j+2]);
   assert.ok(j===0||j===9?Math.abs(clearance-.065)<.001:clearance>.06);
  }
 }
});
