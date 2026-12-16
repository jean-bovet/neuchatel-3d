import * as THREE from 'three';
import {registerLamp} from './cityLight';
import {walkers,cyclists,marketWalk} from './promenade';
import {traffic} from './traffic';
import {sailing} from './sailing';
import {tram} from './tram';
import {godetWays} from './places/godet';
import {sampleHeight,type Geography} from './geography';

/** Subtle synthetic activity, constrained to measured lake and road geometry. */
export function createActivity(g:Geography){
 const group=new THREE.Group();const lake=g.water.reduce((a,b)=>a.length>b.length?a:b,[] as number[][]);
 function waterAt(x:number,z:number){let yes=false;for(let i=0,j=lake.length-1;i<lake.length;j=i++){const a=lake[i],b=lake[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
 let seed=317;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const boats:{x:number;z:number;phase:number}[]=[];
 for(let i=0;i<18;i++){
  const x=-1600+random()*3500,z=350+random()*1500;
  if(![0,1,2,3].every(q=>waterAt(x+Math.cos(q*Math.PI/2)*80,z+Math.sin(q*Math.PI/2)*80)))continue;
  random(); // Preserve the existing placement sequence after removing random yaw.
  boats.push({x,z,phase:random()*6.28});
 }
 const sail=sailing(group,g,boats);
 // Lamps are plausible placements along mapped roads, not surveyed lamp locations.
 const lamps:number[][]=[];
 for(const road of g.roads){if(lamps.length>=900)break;if(!/^(primary|secondary|tertiary|residential|living_street)$/.test(road.kind)||road.bridge||road.tunnel)continue;
  if(road.id&&(godetWays.has(road.id)||road.id===35431604))continue;
  let distance=0;for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);distance+=length;if(distance<70)continue;distance=0;const [x,z]=b;if(Math.hypot(x,z)>1500||sampleHeight(g,x,z)<1)continue;const nx=-(b[1]-a[1])/length*4,nz=(b[0]-a[0])/length*4;lamps.push([x+nx,sampleHeight(g,x+nx,z+nz)+4.8,z+nz]);if(lamps.length>=900)break;}}
 const nightLights=new THREE.Group();group.add(nightLights);
 for(const [x,,z] of lamps)registerLamp(x,z);
 const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.18,5,4),new THREE.MeshBasicMaterial({color:0xffcf7b}),lamps.length);
 const poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.085,4.8,4),new THREE.MeshStandardMaterial({color:0x565951}),lamps.length);
 const dummy=new THREE.Object3D();lamps.forEach(([x,y,z],i)=>{dummy.position.set(x,y,z);dummy.updateMatrix();bulbs.setMatrixAt(i,dummy.matrix);dummy.position.y-=2.4;dummy.updateMatrix();poles.setMatrixAt(i,dummy.matrix);});nightLights.add(bulbs);group.add(poles);
 const glowMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);center.xy+=position.xy*2.;gl_Position=projectionMatrix*center;}',
 fragmentShader:'varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;float a=pow(max(0.,1.-r),3.)*.45;gl_FragColor=vec4(1.,.58,.2,a);}'});
 const glows=new THREE.InstancedMesh(new THREE.PlaneGeometry(3,3),glowMaterial,lamps.length);lamps.forEach(([x,y,z],i)=>{dummy.position.set(x,y,z);dummy.updateMatrix();glows.setMatrixAt(i,dummy.matrix);});nightLights.add(glows);
 const quay=new THREE.Group(),avenue=new THREE.Group();
 group.add(quay,avenue);
 const walk=walkers(quay);
 const ride=cyclists(quay,g);
 const drive=traffic(avenue,g);
 const rail=tram(group,g);
 const market=new THREE.Group();group.add(market);
 const shop=marketWalk(market,g),square=new THREE.Vector3(-8,7,-29);
 const waterfront=new THREE.Vector3(202,5,129),crossing=new THREE.Vector3(608,6,-310);
 // Frame the featured actors on arrival without resetting lake or foliage animation.
 let trafficOffset=0,walkerOffset=0,cycleOffset=0,marketOffset=0,sailOffset=0,railOffset=0;
 return {group,cue(name:string,time:number,remaining:number){
  if(name==='autobus'||name==='arret'||name==='voitures')trafficOffset=4-remaining-time;
  if(name==='virageauto')trafficOffset=.35-remaining-time;
  if(name==='flaneurs')walkerOffset=4.5-remaining-time;
  if(name==='pedalier')cycleOffset=4-remaining-time;
  if(name==='courses')marketOffset=4-remaining-time;
  if(name==='regate')sailOffset=4-remaining-time;
  if(name==='rame')railOffset=4-remaining-time;
 },update(time:number,night:number,eye:THREE.Vector3){
  if(!group.visible)return;
  nightLights.visible=night>.2;
  sail(time+sailOffset,night,eye);
  rail(time+railOffset,night,eye);
  quay.visible=eye.distanceToSquared(waterfront)<850**2;
  avenue.visible=eye.distanceToSquared(crossing)<1350**2;
  if(quay.visible){walk(time+walkerOffset);ride(time+cycleOffset,night);}
  if(avenue.visible)drive(time+trafficOffset,night);
  market.visible=eye.distanceToSquared(square)<380**2;
  if(market.visible)shop(time+marketOffset);
 }};
}
