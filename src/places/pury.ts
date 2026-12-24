import * as T from 'three';
import {type Kit,iron,stone} from './shared/kit';
import {strip,walk} from './shared/ground';
import {platform} from './puryPlatforms';
import {puryLane} from '../roads/centralRoads';
export function pury(k:Kit){
 const road=0x757471,pale=0xc2b8a7;
 // Fill to the shop thresholds on both sides of the pavilion.
 strip(k,[46,4],[60,91],57,0x998f81,.212);
 strip(k,[62,6],[86,86],10.8,0xb1a796,.246);
 strip(k,[50,14],[52,64],24,0xa59d90,.236);
 for(let i=0;i<7;i++)strip(k,[40+i*3.45,18],[41+i*3.45,63],.16,pale,.27);
 for(let i=0;i<11;i++)strip(k,[40,20+i*4],[62,19+i*4],.17,pale,.28);
 for(const d of [-1,1])strip(k,[62+d*.15,8],[75+d*.15,56],.107,0x645d54,.266);
 walk(k,puryLane,9,road,.29,'asphalt');
 walk(k,[[-23.6,17.35],[37,42]],12,road,.3,'asphalt',1.5);
 walk(k,[[18,98],[87,94]],11,road,.28,'asphalt');
 platform(k,[51,96.09],[87,94],-1);
 platform(k,[5,29],[37,42],1);
 // Carry the two Rue du Seyon drainage lines across the paving joint.
 walk(k,[[48,0],[49.65,12]],[16.91,18],0xb6ab99,.336,'solid',1.5);
 for(const side of [-1,1]){
  strip(k,[48+side*5.44,0],[49.65+side*5.8,12],.32,0x807a71,.365);
  for(const dx of [2,5]){
   const x=49.4+side*dx,y=k.height(x,10)+.31;
   k.post([x,y+.39,10],.094,.08,.86,iron,8);
   k.post([x,y+.71,10],.087,.087,.054,pale,8);
  }
 }
 for(const [x,z,r] of [[44,80,5],[61,81,5.3],[32,84,3],[71,84,3],[30,72,2.1],[66,68,2.9]])k.trees.push([x,z,r]);
 strip(k,[35,82],[40,63],5,0x628044,.36);
 for(const x of [36,55])strip(k,[x,81],[x+12,80.6],6,0x577441,.34);
 strip(k,[51,87],[51,73],5,pale,.29);
 for(const x of [42,61])k.bench(x,k.height(x,72)+.23,72,x===42?1.57:-1.57);
 strip(k,[68,82],[65,62],6,0x647d40,.32);
 const y=k.height(51,71)+.22;
 k.at([51,y,71],Math.PI,()=>{
  for(const [h,w,b] of [[.17,4,.34],[.52,3,.4],[1.9,1.88,2.5],[3.25,2.3,.32]])k.box([0,h,0],[w,b,w],stone);
  const bronze=0x42554a;
  for(const s of [-1,1]){
   k.bar([s*.23,3.4,0],[s*.18,4.55,0],.145,bronze);
   k.bar([s*.32,5.54,0],[s*.48,4.85,.32],.133,bronze);
  }
  k.post([0,4.97,0],.5,.37,1.34,bronze);
  k.add(new T.SphereGeometry(.26,10,8).scale(.89,1.22,1),[0,5.9,0],bronze);
 });
 for(const [x,z] of [[40,51],[64,49],[63,77],[40,78],[28,36]])k.lamp(x,k.height(x,z)+.22,z,5);
}
