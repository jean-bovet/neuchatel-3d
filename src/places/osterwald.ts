import * as T from 'three';
import {type Kit,cream,iron} from './kit';
import {front} from './craft';
import type {Geography} from '../geography';

// The DEM blends the shore into the lake. Recover the walkable bench on dry cells
// without changing the water mask or the surveyed heights farther inland.
export function levelQuay(g:Geography){
 g.surfaceAreaIds?.add(39750461);
 const t=g.coreTerrain;if(!t)return;
 for(let i=0;i<t.heights.length;i++){
  const x=t.minX+(i%t.columns)*t.width/(t.columns-1)-116;
  const z=t.minZ+Math.floor(i/t.columns)*t.depth/(t.rows-1)-194;
  const u=x*.83945-z*.54346,v=x*.54346+z*.83945;
  if(u<0||u>206||v< -22||v> -4||t.waterMask?.[i])continue;
  t.heights[i]=T.MathUtils.lerp(t.heights[i],433.83,Math.min(1,(22+v)/5,u/7,(206-u)/7));
 }
}
export function osterwald(k:Kit){
 front(k.pavement,[289,82],[116,194],L=>{
  k.pavement.box([L/2,4.66,-11.3],[L,.69,14.6],0xb9b19e);
 });
 front(k,[289,82],[116,194],L=>{
  k.box([L/2,2.17,-4.39],[L,5.41,1.06],0x88857b);
  k.box([L/2,4.95,-4],[L,.31,1.03],cream);
  // Stagger the riprap and vary each facet without separating shared corners.
  let seed=621;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const tones=[0x918878,0x8a8073,0xa89f8f,0x777774,0x736f69];
  for(let row=0;row<6;row++){
   for(let u=rand();u<L;u+=.92+rand()*.67){
    if(Math.abs(u-103)<1.78||Math.abs(u-196)<1.78)continue;
    const v=row*.79+rand()*.55-.24,r=.64+rand()*.51;
    const rock=new T.IcosahedronGeometry(r,1),p=rock.attributes.position;
    for(let j=0;j<p.count;j++){
     const scale=.92+.16*Math.sin(13*p.getX(j)+7*p.getZ(j)+p.getY(j)*9+u);
     p.setXYZ(j,p.getX(j)*scale,p.getY(j)*scale,p.getZ(j)*scale);
    }
    rock.scale(1.23,.68,.93).rotateZ(rand()-.5).rotateY(rand()*3);
    rock.computeVertexNormals();
    const tone=new T.Color(tones[Math.floor(rand()*tones.length)]);
    if(v>2.66)tone.lerp(new T.Color(0x354339),Math.min(.81,(v-2.66)*.69));
    k.add(rock,[u,3.58-v*.95,-3.28+v*1.04],tone.getHex());
   }
  }
  for(let u=5;u<L;u+=8.5){
   if(Math.abs(u-103)<4||Math.abs(u-196)<4)continue;
   k.bench(u,5,-6.8,0);
   k.box([u+2.67,5.28,-5.48],[2.11,.62,.98],0xa59c8e);
   for(let j=0;j<17;j++){
    const x=u+1.8+j*.11,z=-5.48+Math.sin(j*4)*.26;
    k.add(new T.IcosahedronGeometry(.325,1),[x,5.61+.12*Math.cos(j),z],j%2?0x638043:0x496133,'leaves');
    k.add(new T.IcosahedronGeometry(.136),[x,5.93+.12*Math.cos(j),z],j%3?0xd44653:0xffdfb1,'leaves');
   }
  }
  for(let u=6;u<L;u+=17)k.lamp(u,5,-13.1,4.7);
  for(const x of [103,196]){
   for(let i=0;i<24;i++){
    k.box([x,4.89-i*.18,-4+i*.319],[2.22,.27,.34],0xb5ada1);
   }
   for(const s of [-1,1]){
    k.bar([x+s,5.94,-4],[x+s,1.8,3.36],.047,iron);
    for(let i=0;i<=23;i+=4)k.post([x+s,5.42-i*.18,-4+i*.319],.038,.038,1.07,iron,6);
    k.post([x+s,.11,6.8],.122,.12,1.78,iron);
   }
   for(let i=0;i<18;i++)k.box([x,.68,3.65+i*.184],[2.24,.25,.168],0xa58865);
  }
 });
 for(let u=7;u<205;u+=8.1){
  const x=116+u*.83945-9.6,z=194-u*.54346-14.85;
  if(Math.abs(u-47)<3.8)continue;
  k.trees.push([x,z,4.21+k.random()*.85,1]);
  k.post([x,5.015,z],1.25,1.25,.069,0x625648,18);
 }
}
