import {findText} from './findLocale';

type Pose={position:number[],target:number[],fov:number};
type Snapshot=Pose&{date:string,hour:number,weather:string};

function link({position,target,fov,date,hour,weather}:Snapshot){
 const numbers=[...position,...target,fov,hour].map(n=>n.toFixed(8).replace(/\.?0+$/,''));
 return location.origin+location.pathname+'#v1/'+[...numbers,date,weather].join(',');
}

export function readView(hash:string):Snapshot|undefined{
 if(!hash.startsWith('#v1/')||hash.length>240)return;
 const parts=hash.slice(4).split(',');
 if(parts.length!==10||!parts.slice(0,8).every(v=>/^-?\d{1,6}(\.\d{1,10})?$/.test(v)))return;
 const [x,y,z,a,b,c,fov,hour]=parts.map(Number);
 const [date,weather]=parts.slice(8);
 const distance=Math.hypot(x-a,y-b,z-c);
 if(Math.max(...[x,y,z,a,b,c].map(Math.abs))>100000||distance<7.99999||distance>25000.00001||
    fov<5||fov>150||hour<0||hour>23.95||!['clear','haze','overcast'].includes(weather))return;
 if(!/^[1-9]\d{3}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||
    new Date(date).toISOString().slice(0,10)!==date)return;
 return {position:[x,y,z],target:[a,b,c],fov,date,hour,weather};
}

export function shareView(snapshot:()=>Snapshot){
 const dialog=document.querySelector<HTMLDialogElement>('#destinations')!;
 const row=document.createElement('div');
 row.className='share-view';
 const share=document.createElement('button'),copy=document.createElement('button');
 const manual=document.createElement('textarea');
 manual.readOnly=true;
 manual.setAttribute('aria-label',findText('copy'));
 manual.hidden=true;
 share.textContent=findText('share');
 copy.textContent=findText('copy');
 copy.setAttribute('aria-live','polite');
 if(navigator.share!==undefined)row.append(share);
 row.append(copy,manual);
 dialog.querySelector('footer')!.before(row);
 function reset(){
  manual.hidden=true;
  copy.textContent=findText('copy');
 }
 dialog.addEventListener('close',reset);
 async function write(url:string){
  reset();
  try{
   await navigator.clipboard.writeText(url);
   copy.textContent=findText('copied');
  }catch{
   manual.value=url;manual.hidden=false;manual.focus();manual.select();
  }
 }
 copy.onclick=()=>write(link(snapshot()));
 share.onclick=async()=>{
  const url=link(snapshot());
  reset();
  try{await navigator.share({url});}
  catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))copy.focus();}
 };
}
