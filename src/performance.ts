import {t} from './locale';
import type {WebGLRenderer} from 'three';
import {graphicsLost,lessMemory,patientPack,setSwitch} from './switches';

const phases:Record<string,string>={
 viewer:'Viewer startup',graphics:'Graphics setup',data:'City data',
 terrain:'Terrain and lake',streets:'Streets',buildings:'Buildings',
 trees:'Vegetation',lights:'Lights and details',draw:'First draw',
 'first-frame':'Next frame wait'
};
let current='viewer',start=0;
const timings=new Map<string,number>();
export function checkpoint(next:string){
 const end=performance.mark('city-'+next).startTime;
 performance.measure('city-'+current+'-time',{start,end});
 timings.set(phases[current],end-start);
 current=next;
 start=end;
}

const duration=(ms:number)=>ms>=1000?(ms/1000).toFixed(2)+' s':Math.round(ms)+' ms';
function buildingBreakdown(){
 const time=(key:string)=>performance.getEntriesByName('city-'+key,'measure')[0]?.duration??0;
 const places=performance.getEntriesByType('measure').filter(e=>e.name.startsWith('city-place-'));
 const slowest=places.sort((a,b)=>b.duration-a.duration)[0];
 const measured=time('shells')+time('landmarks')+time('joinery')+time('chimneys')+time('places')+time('finishing');
 const archive=performance.getEntriesByName('city-architecture','measure')[0] as PerformanceMeasure|undefined;
 const rows=[
  ['Walls and roofs',duration(Math.max(0,time('shells')-time('facades')))],
  ['Façade layout',duration(time('facades'))],
  ['Landmarks',duration(time('landmarks'))],
  ['Old town joinery',duration(time('joinery'))],
  ['Chimneys',duration(time('chimneys'))],
  ['Local details',duration(time('places'))],
  ['Prebuilt areas',String(archive?.detail.count??0)],
  ['Finishing',duration(time('finishing'))],
  ['Other and waiting',duration(Math.max(0,(timings.get('Buildings')??0)-measured))]
 ];
 if(archive)rows.push(['Background prep',duration(archive.duration)]);
 if(slowest)rows.push(['Slowest local detail',slowest.name.slice('city-place-'.length)+' · '+duration(slowest.duration)]);
 return rows;
}
function downloads(end:number){
 // Merge concurrent requests. This includes cache reads and waiting for a server.
 const requests=(performance.getEntriesByType('resource') as PerformanceResourceTiming[])
  .filter(r=>r.responseEnd<=end&&r.responseEnd>0&&new URL(r.name,location.href).origin===location.origin)
  .sort((a,b)=>a.startTime-b.startTime);
 const archive=performance.getEntriesByName('city-architecture','measure')[0] as PerformanceMeasure|undefined;
 let last=0,active=0,bytes=archive?.detail.bytes??0;
 for(const r of requests){
  active+=Math.max(0,r.responseEnd-Math.max(last,r.startTime));
  last=Math.max(last,r.responseEnd);
  bytes+=r.transferSize||0;
 }
 const slowest=requests.sort((a,b)=>b.duration-a.duration)[0];
 const result=[['Resource loading',duration(active)],['Transferred',bytes?(bytes/1e6).toFixed(2)+' MB':'Cached or unknown']];
 const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
 if(navigation)result.push(['Page response',duration(navigation.responseEnd)]);
 if(slowest){
  const path=new URL(slowest.name,location.href).pathname;
  const kind=path.endsWith('.hdr')||(import.meta.env.VITE_PHONE_SKIES==='1'&&path.endsWith('_puresky_2k.webp'))?'sky':path.endsWith('.js')?'script':path.includes('/data/')?'map':'asset';
  result.push(['Slowest '+kind,duration(slowest.duration)]);
 }
 return result;
}

export function performancePanel(settings:HTMLElement,renderer:WebGLRenderer,quality:HTMLSelectElement,
 movementTest:(say:(text:string)=>void,stop:AbortSignal)=>Promise<string[][]>){
 const toggle=document.createElement('button');
 toggle.id='show-performance';
 toggle.type='button';
 toggle.textContent=t('Performance');
 toggle.setAttribute('aria-controls','performance');
 toggle.setAttribute('aria-expanded','false');
 const panel=document.createElement('section');
 panel.hidden=true;
 panel.id='performance';
 panel.innerHTML=`<button type="button">${t('Copy report')}</button>
  <button type="button" id="movement-test">${t('Run movement test')}</button>
  <label><span>${t('Use less memory')}</span><input type="checkbox" data-switch="city-less-memory"${lessMemory?' checked':''}></label>
  <label><span>${t('Wait for the building pack')}</span><input type="checkbox" data-switch="city-patient-pack"${patientPack?' checked':''}></label>
  <div role="status"></div><textarea hidden readonly aria-label="${t('Performance report')}"></textarea>
   <dl></dl><p>${t('Building details, resource and decoding times overlap the startup steps. Rendering figures are the latest samples.')}</p>`;
 settings.append(toggle,panel);
 const list=panel.querySelector('dl')!,message=panel.querySelector('div')!,manual=panel.querySelector('textarea')!;
 const startup:string[][]=[];
 let fps=0,tested:string[][]=[];
 // A switch applies from the next load: reload, and come back to this panel.
 panel.querySelectorAll<HTMLInputElement>('[data-switch]').forEach(input=>input.onchange=()=>{
  setSwitch(input.dataset.switch as Parameters<typeof setSwitch>[0],input.checked);
  try{sessionStorage.setItem('city-show-performance','1');}catch{ /* Storage is optional. */ }
  location.reload();
 });
 // What became of the prepared building pack at start-up (not used on phones).
 function pack(){
  const wait=performance.getEntriesByName('city-architecture-wait','measure')[0] as PerformanceMeasure|undefined;
  if(!wait)return [];
  const {used,keep}=wait.detail as {used:boolean;keep:boolean};
  return [['Building pack',t(used?'Used':keep?'Ready for the next visit':'Skipped')+' · '+duration(wait.duration)]];
 }
 function refresh(){
  const lost=graphicsLost();
  const {calls,triangles}=renderer.info.render;
  const canvas=renderer.domElement;
  const rows=[...startup,['Quality',quality.selectedOptions[0].text],
   ['Render size',canvas.width+' × '+canvas.height],['Last active FPS',fps?String(fps):'Move to sample'],
   ['Draw calls',calls.toLocaleString()],['Triangles',triangles.toLocaleString()],
   ['Use less memory',lessMemory?'On':'Off'],['Wait for the building pack',patientPack?'On':'Off'],
   ...pack(),['Graphics lost',lost.count?lost.count+' · '+new Date(lost.last).toLocaleString(document.documentElement.lang,{dateStyle:'short',timeStyle:'short'}):'0'],
   ...tested];
  list.replaceChildren();
  for(const [key,value] of rows){
   const label=document.createElement('dt'),number=document.createElement('dd');
   if(key==='Resource loading'||key==='Quality'||key==='Walls and roofs'||key==='Use less memory'||key==='Movement test')label.className=number.className='group';
   if(key==='Movement test')label.id='movement-result';
   label.textContent=t(key);number.textContent=t(value);list.append(label,number);
  }
  return ['Neuchâtel 3D · '+t('Performance'),t(window.isSecureContext?'Secure context':'Insecure context'),...rows.map(([key,value])=>t(key)+'  '+t(value)),panel.querySelector('p')!.textContent].join('\n');
 }
 function show(open:boolean){
  toggle.setAttribute('aria-expanded',String(open));
  settings.classList.toggle('report-open',open);
  panel.hidden=!open;
  message.textContent='';manual.hidden=true;
  if(open)refresh();
  if(open)toggle.scrollIntoView({block:'start'});
 }
 toggle.onclick=()=>show(panel.hidden);
 const run=panel.querySelector<HTMLButtonElement>('#movement-test')!;
 run.onclick=async()=>{
  run.disabled=true;manual.hidden=true;message.textContent='';
  // The test takes over the screen: the city alone, a pill with its
  // progress, and no control, pointer or key that could move the view.
  const app=document.querySelector<HTMLElement>('#app')!,stop=new AbortController();
  const pill=document.createElement('div');
  pill.id='test-pill';
  pill.innerHTML=`<span role="status"><b>${t('Movement test')}</b><i></i></span><button type="button">${t('Stop')}</button>`;
  const progress=pill.querySelector('i')!,button=pill.querySelector('button')!;
  const say=(text:string)=>{progress.textContent=text;};
  const key=(e:KeyboardEvent)=>{
   e.stopImmediatePropagation();
   if(e.key==='Escape')stop.abort();
   else if(!pill.contains(e.target as Node)&&!e.metaKey&&!e.ctrlKey)e.preventDefault();
  };
  say('');
  button.onclick=()=>stop.abort();
  addEventListener('keydown',key,true);addEventListener('keyup',key,true);
  app.inert=true;
  document.body.classList.add('testing');
  document.body.append(pill);
  button.focus();
  // A phone that locks its screen would end the test.
  const awake=await navigator.wakeLock?.request('screen').catch(()=>undefined);
  try{
   tested=await movementTest(say,stop.signal);
   message.textContent=t('Test finished');
  }catch{
   message.textContent=t(stop.signal.aborted?'Test stopped':'Test stopped. Keep this window in front and try again.');
  }
  awake?.release().catch(()=>{});
  removeEventListener('keydown',key,true);removeEventListener('keyup',key,true);
  pill.remove();
  document.body.classList.remove('testing');
  app.inert=false;
  run.disabled=false;run.focus();
  refresh();
  list.querySelector('#movement-result')?.scrollIntoView({block:'start'});
 };
 panel.querySelector('button')!.onclick=async()=>{
  const report=refresh();
  try{
   await navigator.clipboard.writeText(report);
   manual.hidden=true;message.textContent=t('Report copied');
  }catch{
   // Clipboard access can be unavailable on a local network over HTTP.
   manual.value=report;manual.hidden=false;manual.focus();manual.select();manual.scrollTop=0;
   message.textContent=t('Select and copy the report below.');
  }
 };
 return {
  complete(){
   checkpoint('visible');
   const decode=performance.getEntriesByName('city-json-decode').reduce((sum,e)=>sum+e.duration,0);
   startup.push(['First frame',duration(start)],...Array.from(timings,([key,ms])=>[key,duration(ms)]),
    ...buildingBreakdown(),...downloads(start),['JSON decoding',duration(decode)]);
   let returning=false;
   try{
    returning=sessionStorage.getItem('city-show-performance')==='1';
    sessionStorage.removeItem('city-show-performance');
   }catch{ /* Storage is optional. */ }
   if(returning||new URLSearchParams(location.search).get('performance')==='1'){
    settings.classList.remove('hidden');
    show(true);
   }else if(!panel.hidden)refresh();
  },
  sample(value:number){
   fps=value;
   if(!panel.hidden&&!settings.classList.contains('hidden'))refresh();
  }
 };
}
