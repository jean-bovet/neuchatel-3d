import {t} from './locale';
import {MathUtils,PerspectiveCamera,Raycaster,Spherical,Vector2,Vector3} from 'three';
import type {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {CameraGround} from './cameraGround';
import './mapNavigation.css';

type Point=Vector2;
const point=(e:MouseEvent)=>new Vector2(e.clientX,e.clientY);
const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
const center=()=>new Vector2(innerWidth/2,innerHeight/2);
const clamp=MathUtils.clamp;

export function mapNavigation(canvas:HTMLCanvasElement,camera:PerspectiveCamera,controls:OrbitControls,
 ground:CameraGround,groundDistance:(origin:Vector3,direction:Vector3)=>number|undefined,
 interrupt:()=>void,wake:()=>void){
 const {position}=camera,{target,minDistance,maxDistance}=controls;
 const panel=document.createElement('div');
 panel.id='map-tools';
 panel.setAttribute('role','group');
 panel.setAttribute('aria-label',t('Map navigation'));
 document.querySelector('#app')!.append(panel);
 function tool(label:string,text:string,run:()=>void){
  const button=document.createElement('button');
  button.title=label;button.setAttribute('aria-label',label);button.textContent=text;
  button.onclick=()=>{if(controls.enabled){begin();run();}};
  panel.append(button);return button;
 }
 const north=tool(t('Face north'),'',()=>animateTo(0,pose().phi));
 north.innerHTML=`<svg viewBox="0 0 32 32" aria-hidden="true"><text x="16" y="10" text-anchor="middle">N</text><path fill="#ff927b" d="M16 11 10 22 16 19 22 22Z"/><path fill="#f6f2e8" d="M16 20 10 23 16 30 22 23Z"/></svg>`;
 const dial=north.querySelector('svg')!;
 let lastTilt=Math.PI/3;
 const dimension=tool(t('View from above'),'2D',()=>{
  const {theta,phi}=pose();
  if(phi>.025){lastTilt=clamp(phi,.35,1.48);animateTo(theta,.0001);}
  else animateTo(theta,lastTilt);
 });
 tool(t('Zoom in'),'+',()=>zoom(center(),.65));
 tool(t('Zoom out'),'−',()=>zoom(center(),1/.65));
 const pose=()=>new Spherical().setFromVector3(position.clone().sub(target));
 function sync(){
  panel.hidden=!controls.enabled;
  if(panel.hidden)return;
  const {theta,phi}=pose();
  const transform='rotate('+theta.toFixed(4)+'rad)';
  if(dial.style.transform!==transform)dial.style.transform=transform;
  const label=phi>.025?'2D':'3D';
  if(dimension.textContent!==label){
   dimension.textContent=label;
   dimension.title=label==='2D'?t('View from above'):t('Tilt the map');
   dimension.setAttribute('aria-label',dimension.title);
  }
 }
 const ray=new Raycaster();
 function direction(p:Point){
  camera.updateMatrixWorld();
  ray.setFromCamera(new Vector2(2*p.x/innerWidth-1,1-2*p.y/innerHeight),camera);
  return ray.ray.direction.clone();
 }
 const range=()=>position.distanceTo(target);
 function shift(delta:Vector3){
  position.add(delta);
  delta.y+=ground.constrain(position,false);
  target.add(delta);wake();
 }
 // Intersect successive pointer rays with the horizontal plane through the
 // grabbed point. Blend into a heading-relative pan near or above the horizon.
 function pan(from:Point,to:Point){
  const a=direction(from),b=direction(to),depth=range();
  const hit=groundDistance(position,a);
  const metres=2*depth*Math.tan(camera.fov*Math.PI/360)/innerHeight;
  const delta=new Vector3(from.x-to.x,0,from.y-to.y).multiplyScalar(metres)
   .applyAxisAngle(camera.up,pose().theta);
  if(hit!==undefined&&b.y<-.03){
   const projected=a.clone().multiplyScalar(hit).addScaledVector(b,-hit*a.y/b.y);
   const weight=MathUtils.smoothstep(Math.min(-a.y,-b.y),.04,.23);
   delta.lerp(projected.clampLength(0,Math.max(1,delta.length()*8)),weight);
  }
  shift(delta);
 }
 function zoom(at:Point,factor:number){
  const dir=direction(at),depth=range();
  const distance=Math.min(depth,groundDistance(position,dir)??Infinity);
  const step=clamp(distance*(1-factor),depth-maxDistance,Math.max(0,distance-minDistance));
  if(!step)return;
  const axis=camera.getWorldDirection(new Vector3());
  position.addScaledVector(dir,step);ground.constrain(position,false);
  target.copy(position).addScaledVector(axis,depth-step);
  wake();
 }
 function orient(theta:number,phi:number){
  const offset=new Spherical(range(),phi,theta);
  position.setFromSpherical(offset).add(target);
  ground.constrain(position,false);
  camera.lookAt(target);wake();
 }
 function rotate(turn:number,tilt:number){
  const {theta,phi}=pose();
  orient(theta+turn,clamp(phi+tilt,.0001,Math.max(phi,Math.PI/2-.01)));
 }
 let motion:{start:number,theta:number,phi:number,turn:number,tilt:number}|undefined;
 const speed=new Vector2();
 function begin(){
  speed.set(0,0);motion=undefined;interrupt();
 }
 function animateTo(heading:number,pitch:number){
  const {theta,phi}=pose();
  motion={start:performance.now(),theta,phi,turn:wrap(heading-theta),tilt:pitch-phi};
  wake();
 }
 function update(now:number,dt:number){
  if(motion){
   const f=matchMedia('(prefers-reduced-motion: reduce)').matches?1:MathUtils.smoothstep(now-motion.start,0,420);
   orient(motion.theta+motion.turn*f,motion.phi+motion.tilt*f);
   if(f===1)motion=undefined;
  }else if(!points.size&&speed.length()>12){
   const start=center();
   pan(start,start.clone().addScaledVector(speed,dt));
   speed.multiplyScalar(Math.exp(-9*dt));
  }
 }
 const points=new Map<number,Point>();
 let origin=new Vector2(),startTime=0,lastMove=0;
 let mode:'pending'|'pan'|'orbit'|'quickZoom'|'pair'|'tilt'|'pinch'|'ignore'='pending';
 let tap:{time:number,at:Point}|undefined;
 let lastTouch=-Infinity,quickDragged=false;
 let pendingPair=0;
 let initial:ReturnType<typeof pair>,previous:ReturnType<typeof pair>,twistPivot:Vector3|undefined;
 function pair(){
  const [a,b]=points.values(),span=b.clone().sub(a);
  return {mid:a.clone().lerp(b,.5),distance:Math.max(1,span.length()),angle:span.angle()};
 }
 function twoFingers(){
  pendingPair=0;
  const next=pair();
  const dy=next.mid.y-initial.mid.y;
  const angle=wrap(next.angle-initial.angle);
  const spread=Math.abs(next.distance-initial.distance);
  const twistThreshold=mode==='pair'?.14:.12;
  // Wait for a clear intent before applying tilt, twist or pinch. Pointer
  // events arrive separately even when both fingers move in parallel.
  if(mode==='pair'){
   if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(next.mid.x-initial.mid.x)*1.5&&
    spread<Math.abs(dy)&&Math.abs(angle)<twistThreshold)mode='tilt';
   else if(spread>10||Math.abs(angle)>twistThreshold||Math.abs(next.mid.x-initial.mid.x)>10)mode='pinch';
   else return;
  }
  if(mode==='tilt')rotate(0,(previous.mid.y-next.mid.y)*.005);
  else{
   let turn=wrap(next.angle-previous.angle);
   if(!twistPivot&&Math.abs(angle)>twistThreshold){
    // Consume the recognition angle once. Keep only motion past the
    // threshold, even if the browser delivered a large first move.
    turn=angle-Math.sign(angle)*twistThreshold;
    // Grab once so a twist over a slope never switches to another surface.
    // In the sky, use the current viewing distance as a virtual surface.
    const dir=direction(previous.mid);
    twistPivot=position.clone().addScaledVector(dir,groundDistance(position,dir)??range());
   }
   if(twistPivot){
    // Rotate the entire camera rig around the grabbed point. Moving just
    // the camera would keep the centre of the screen fixed instead.
    position.sub(twistPivot).applyAxisAngle(camera.up,turn).add(twistPivot);
    target.sub(twistPivot).applyAxisAngle(camera.up,turn).add(twistPivot);
    target.y+=ground.constrain(position,false);
    camera.lookAt(target);wake();
   }
   if(previous.distance!==next.distance)zoom(previous.mid,previous.distance/next.distance);
   if(!previous.mid.equals(next.mid))pan(previous.mid,next.mid);
  }
  previous=next;
 }
 function reset(){
  cancelAnimationFrame(pendingPair);pendingPair=0;
  points.clear();speed.set(0,0);motion=undefined;tap=undefined;mode='pending';
 }
 canvas.style.touchAction='none';
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{
  if(!controls.enabled||points.size>=2||![0,2].includes(e.button))return;
  begin();canvas.setPointerCapture(e.pointerId);
  const p=point(e);
  points.set(e.pointerId,p);
  if(points.size===2){
   initial=previous=pair();twistPivot=undefined;mode='pair';tap=undefined;
   return;
  }
  startTime=lastMove=e.timeStamp;origin=p;
  quickDragged=false;
  const orbit=e.button===2||(e.pointerType==='mouse'&&e.altKey);
  mode=orbit?'orbit':e.pointerType==='touch'&&tap&&startTime-tap.time<330&&tap.at.distanceTo(p)<30?'quickZoom':'pending';
  tap=undefined;
 });
 canvas.addEventListener('pointermove',e=>{
  const old=points.get(e.pointerId);
  if(!old||!controls.enabled||mode==='ignore')return;
  const p=point(e);
  if(points.size===1&&mode==='pending'){
   if(origin.distanceTo(p)<(e.pointerType==='touch'?5:2))return;
   mode='pan';
  }
  points.set(e.pointerId,p);
  if(points.size===2){
   if(!pendingPair)pendingPair=requestAnimationFrame(twoFingers);
   return;
  }
  const delta=p.clone().sub(old);
  if(mode==='orbit')rotate(-delta.x*.006,-delta.y*.005);
  if(mode==='quickZoom'){
   if(origin.distanceTo(p)>5)quickDragged=true;
   if(quickDragged)zoom(origin,Math.exp(-delta.y*.009));
  }
  if(mode==='pan'){
   pan(old,p);
   speed.lerp(delta.multiplyScalar(1000/Math.max(8,e.timeStamp-lastMove)),.45).clampLength(0,1500);
   lastMove=e.timeStamp;
  }
 });
 canvas.addEventListener('pointerup',e=>{
  if(pendingPair){cancelAnimationFrame(pendingPair);twoFingers();}
  if(!points.delete(e.pointerId))return;
  if(e.pointerType==='touch')lastTouch=e.timeStamp;
  const short=e.timeStamp-startTime<350;
  if(points.size){
   if(mode==='pair'&&short)zoom(initial.mid,2);
   mode='ignore';return;
  }
  if(mode==='pending'&&short&&e.pointerType==='touch')tap={time:e.timeStamp,at:origin};
  if(mode==='quickZoom'&&short&&!quickDragged)zoom(origin,.5);
  if(mode==='pan'){
   if(e.timeStamp-lastMove>75||matchMedia('(prefers-reduced-motion: reduce)').matches)speed.set(0,0);
   wake();
  }
 });
 for(const type of ['lostpointercapture','pointercancel'] as const)
  canvas.addEventListener(type,e=>{if(points.has(e.pointerId))reset();});
 window.addEventListener('blur',reset);
 canvas.addEventListener('dblclick',e=>{
  if(!controls.enabled||e.timeStamp-lastTouch<600)return;
  begin();zoom(point(e),e.altKey?2:.5);
 });
 // Trackpad swipes and mouse wheels share the wheel API. Keep the choice
 // stable through a burst, including its small momentum events.
 let lastWheel=-Infinity,swipe=false;
 canvas.addEventListener('wheel',e=>{
  if(!controls.enabled)return;
  e.preventDefault();begin();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?100:1);
  if(e.timeStamp-lastWheel>180)swipe=e.deltaMode===0&&(!!e.deltaX||Math.abs(delta)<50||!Number.isInteger(delta));
  lastWheel=e.timeStamp;
  if(e.shiftKey)rotate(0,(delta||e.deltaX)*.004);
  else if(e.ctrlKey)zoom(point(e),Math.exp(clamp(delta*.01,-1,1)));
  else if(swipe)pan(center(),center().sub(new Vector2(e.deltaX,delta)));
  else zoom(point(e),Math.exp(clamp(delta*.0018,-1,1)));
 },{passive:false});
 let rotation=0,scale=1;
 for(const type of ['gesturestart','gesturechange'] as const){
  canvas.addEventListener(type,event=>{
   if(!controls.enabled||points.size)return;
   const e=event as MouseEvent&{rotation:number,scale:number};
   e.preventDefault();begin();
   if(type==='gesturechange'){
    rotate((e.rotation-rotation)*Math.PI/180,0);
    zoom(point(e),scale/e.scale);
   }
   rotation=e.rotation;scale=e.scale;
  },{passive:false});
 }
 window.addEventListener('keydown',e=>{
  if(!controls.enabled||e.ctrlKey||e.metaKey||e.altKey||(e.target as Element).closest('input,select,textarea,dialog'))return;
  const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
  const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
  if(!dx&&!dy&&!['+','=','-'].includes(e.key))return;
  e.preventDefault();begin();
  if(!dx&&!dy)zoom(center(),e.key==='-'?1.25:.8);
  else if(e.shiftKey)rotate(dx*.12,-dy*.1);
  else pan(center(),center().sub(new Vector2(dx*60,dy*60)));
 });
 return {update,sync,reset,get quickZoom(){return mode==='quickZoom';}};
}
