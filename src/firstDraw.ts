import {t} from './locale';

/** Where the first draw of the city spends its time. Every call into the
 * graphics context is timed from the start of that step to the end of the
 * first frame; the context is then left exactly as it was. A browser may
 * finish earlier work inside a later call, so a figure names the call that
 * waited, which is not always the work that was slow. */
const kinds=['Shaders','Textures','Geometry','Drawing','Other calls'];
const shaders=/^(create|delete|compile|attach|detach|link|validate|use)(Shader|Program)|^shaderSource|^get(Shader|Program|Active|Uniform|Attrib|FragData)|^uniformBlockBinding|^bindAttribLocation/;
const textures=/^(compressed|copy)?Tex(Sub)?Image|^texStorage|^generateMipmap|^createTexture/;
const geometry=/^buffer(Sub)?Data|^createBuffer/;
const drawing=/^draw(Arrays|Elements|RangeElements)|^clear$|^clearBuffer|^blitFramebuffer/;
const counted=/^(createProgram|createTexture|createBuffer|draw)/;
const kindOf=(name:string)=>shaders.test(name)?0:textures.test(name)?1:geometry.test(name)?2:drawing.test(name)?3:4;

const spent=kinds.map(()=>0),made=kinds.map(()=>0);
let began=0,frame=0,ended=0,early=0,longest=0,longestKind=0;
let restore:(()=>void)|undefined;

export function watchFirstDraw(gl:WebGLRenderingContext|WebGL2RenderingContext){
 const target=gl as unknown as Record<string,unknown>,wrapped:string[]=[];
 for(const name in gl){
  const call=target[name];
  if(typeof call!=='function')continue;
  const kind=kindOf(name),counts=counted.test(name);
  try{
   target[name]=function(...values:unknown[]){
    const start=performance.now();
    try{return call.apply(gl,values);}
    finally{
     const time=performance.now()-start;
     spent[kind]+=time;
     if(counts)made[kind]++;
     if(time>longest){longest=time;longestKind=kind;}
    }
   };
   wrapped.push(name);
  }catch{ /* A context that refuses the wrapper is drawn unmeasured. */ }
 }
 began=performance.now();
 restore=()=>{for(const name of wrapped)delete target[name];};
}
/** The first frame starts: what came before was preparation and waiting. */
export function firstDrawFrame(){
 if(!restore||frame)return;
 frame=performance.now();
 early=spent.reduce((sum,time)=>sum+time,0);
}
export function firstDrawDone(){
 if(!restore)return;
 ended=performance.now();
 restore();restore=undefined;
}
export function firstDrawRows(duration:(ms:number)=>string){
 if(!ended||!frame)return [];
 const calls=spent.reduce((sum,time)=>sum+time,0);
 return [
  ['Before the frame',duration(Math.max(0,frame-began-early))],
  ...kinds.map((name,i)=>[name,duration(spent[i])+(i<4?' · '+made[i].toLocaleString():'')]),
  ['Scene work',duration(Math.max(0,ended-frame-(calls-early)))],
  ['Longest call',t(kinds[longestKind])+' · '+duration(longest)]
 ];
}
