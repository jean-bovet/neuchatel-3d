import type {Object3D,WebGLRenderer,WebGLRenderTarget} from 'three';
import {t} from './locale';

// The movement test of the Performance panel. At three places it measures
// what a frame costs with the graphics chip kept busy, then drags the view by
// synthetic pointer events and counts the display refreshes that came late.
// Everything stays on this device: the result is shown and can be copied.
type Viewer={
 renderer:WebGLRenderer;
 pipeline:{render(moving?:boolean,now?:number):void;resize(w:number,h:number,ratio?:number):void;readonly renderScale:number};
 water:Object3D&{getRenderTarget():WebGLRenderTarget};
 goTo(name:string):void;
};
const places=['panorama','pury','harbour'];
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const tick=()=>new Promise<number>(r=>requestAnimationFrame(r));
const median=(a:number[])=>[...a].sort((x,y)=>x-y)[a.length>>1];

export async function movementTest({renderer,pipeline,water,goTo}:Viewer,say:(text:string)=>void){
 const canvas=renderer.domElement,gl=renderer.getContext(),pixel=new Uint8Array(4);
 const finish=()=>{gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);};
 const render=pipeline.render,mirror=water.onBeforeRender;
 let frames:number[]=[],lastRender=performance.now(),keepReflection=false,hidden=document.hidden;
 const background=()=>{hidden=true;};
 const check=()=>{if(hidden)throw Error('background');};
 document.addEventListener('visibilitychange',background);
 // Synthetic pointers cannot be captured. Dragging works without capture.
 canvas.setPointerCapture=canvas.releasePointerCapture=()=>{};
 water.onBeforeRender=function(...a){if(!keepReflection)mirror.apply(this,a);};
 pipeline.render=(moving,...rest)=>{
  render(moving,...rest);
  frames.push(pipeline.renderScale);lastRender=performance.now();
 };
 // At rest: the viewer has drawn nothing for a while.
 const rest=async(quiet=700)=>{
  const start=performance.now();
  while(performance.now()-lastRender<quiet&&performance.now()-start<20000)await sleep(100);
  check();
 };
 // Frames drawn back to back. One frame per refresh lets an idle chip slow
 // its clock, which makes light frames look expensive.
 function cost(moving:boolean){
  keepReflection=moving;
  for(let i=0;i<6;i++)render(moving);
  finish();
  let start=performance.now();
  for(let i=0;i<8;i++)render(moving);
  finish();
  const count=Math.max(12,Math.min(120,Math.round(1200/Math.max(.5,(performance.now()-start)/8))));
  start=performance.now();
  for(let i=0;i<count;i++)render(moving);
  finish();
  keepReflection=false;
  return (performance.now()-start)/count;
 }
 async function drag(button:number,dx:number,dy:number,refresh:number){
  const buttons=button===2?2:1;
  const event=(type:string,x:number,y:number,held:number)=>canvas.dispatchEvent(new PointerEvent(type,
   {pointerId:1,pointerType:'mouse',isPrimary:true,button,buttons:held,clientX:x,clientY:y,bubbles:true,cancelable:true}));
  let x=Math.round(innerWidth/2),y=Math.round(innerHeight*.55),late=0;
  frames=[];
  event('pointerdown',x,y,buttons);
  let last=await tick();
  for(let i=0;i<240;i++){
   // Sweep out and back so the pointer stays inside the window.
   const sign=Math.floor(i/60)%2?-1:1;
   x+=dx*sign;y+=dy*sign;
   event('pointermove',x,y,buttons);
   const now=await tick();
   if(now-last>refresh*1.5)late++;
   last=now;
  }
  event('pointerup',x,y,0);
  check();
  return {late,scale:frames.at(-1)??1};
 }
 const rows:string[][]=[];
 try{
  await rest(1000);
  const idle:number[]=[];
  let previous=await tick();
  for(let i=0;i<40;i++){const now=await tick();idle.push(now-previous);previous=now;}
  const refresh=median(idle);
  let total=0;
  for(const [index,place] of places.entries()){
   const name=document.querySelector(`#landmark option[value=${place}]`)?.textContent??place;
   say(`${t('Testing')} ${index+1} / ${places.length} · ${name}`);
   goTo(place);
   await sleep(2800);await rest();
   const moving=cost(true),still=cost(false);
   pipeline.resize(innerWidth,innerHeight);
   await sleep(400);await rest();
   const pan=await drag(0,5,2,refresh);
   await rest();
   goTo(place);
   await sleep(2800);await rest();
   const turn=await drag(2,4,0,refresh);
   await rest();
   total+=pan.late+turn.late;
   rows.push([name+' · '+t('Late frames'),`${pan.late+turn.late} / 480`],
    [name+' · '+t('Frame, moving · still'),`${moving.toFixed(1)} · ${still.toFixed(1)} ms`],
    [name+' · '+t('Sharpness while moving'),Math.round(100*Math.min(pan.scale,turn.scale)**2)+' %']);
  }
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const memory=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory;
  rows.unshift(['Movement test',`${total} / ${480*places.length} ${t('late')}`]);
  rows.push(['Display',`${Math.round(1000/refresh)} Hz · ${canvas.width} × ${canvas.height}`]);
  if(debug)rows.push(['Graphics',String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))]);
  // Chrome only, and only the page's scripts. No browser reports graphics memory.
  if(memory)rows.push(['Script memory',Math.round(memory.usedJSHeapSize/1048576)+' MB']);
  return rows;
 }finally{
  document.removeEventListener('visibilitychange',background);
  pipeline.render=render;water.onBeforeRender=mirror;
  delete (canvas as Partial<HTMLCanvasElement>).setPointerCapture;
  delete (canvas as Partial<HTMLCanvasElement>).releasePointerCapture;
  pipeline.resize(innerWidth,innerHeight);
 }
}
