import {chromium} from 'playwright';
import {preview} from 'vite';
import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';

// Record a fixed flight from the lake to the Château as an MP4, or one frame
// of it as a still. Run `npm run build` first. Frames are drawn one by one on
// a clock the script advances itself, so the result is smooth whatever the
// speed of the machine, and the same flight can be recorded again later.
//
//   node scripts/record-flight.mjs --out ~/Movies/neuchatel.mp4
//   node scripts/record-flight.mjs --out ~/Movies/neuchatel-tall.mp4 --size 1080x1920
//   node scripts/record-flight.mjs --still public/share.jpg --size 1200x630 --at 0.27 --hour 15.5
//   node scripts/record-flight.mjs --sheet /tmp/flight --size 640x360
//
// Video needs ffmpeg on the PATH (or its path in FFMPEG). Write videos outside
// the project: they are large and do not belong in the repository.
const args=process.argv.slice(2);
const option=(name,fallback)=>{const i=args.indexOf('--'+name);return i<0?fallback:args[i+1];};
const home=path=>path?.replace(/^~(?=\/)/,process.env.HOME);
const out=home(option('out')),still=home(option('still')),sheet=home(option('sheet'));
if(!out&&!still&&!sheet){console.error('Give --out video.mp4, --still image.jpg or --sheet folder');process.exit(1);}
const [width,height]=option('size','1920x1080').split('x').map(Number);
const fps=+option('fps',30),seconds=+option('seconds',28),at=+option('at',.3);
const date=option('date','2026-09-24'),port=+option('port',4187);
// Twice the pixels in each direction, reduced on capture, for clean edges.
const oversample=+option('oversample',2);

// East, up and south of the viewer's origin, in metres. Each row is where the
// camera is and what it looks at. The flight passes through them in order.
const flight=[
 {eye:[680,9,350],target:[420,14,-40]},
 {eye:[575,22,215],target:[390,8,-50]},
 {eye:[420,46,150],target:[230,10,-10]},
 {eye:[235,70,185],target:[60,14,20]},
 {eye:[95,96,95],target:[-60,36,-110]},
 {eye:[25,104,-45],target:[-122,48,-198]},
 {eye:[-70,112,-330],target:[-128,50,-196]},
 {eye:[-250,104,-330],target:[-110,44,-150]}
];
// Swiss local time at the start and the end: late afternoon into dusk.
const hours=[+option('from',17.4),+option('to',19.55)];
// A still may pick its own hour instead of the one the flight has reached.
const stillHour=option('hour');
const credit='© swisstopo · © OpenStreetMap contributors · Sky: Poly Haven';

const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']});
let encoder;
try{
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:oversample,locale:'en-GB'});
 page.on('pageerror',error=>{throw error;});
 await page.goto(`http://127.0.0.1:${port}/`);
 const rest=()=>page.waitForFunction(()=>window.neuchatel?.ready&&document.querySelector('#status').textContent.includes('At rest'),null,{timeout:180000});
 await rest();
 await page.waitForLoadState('networkidle');

 await page.evaluate(({flight,hours,date,credit,width,height})=>{
  const {camera,controls}=neuchatel;
  const set=(selector,change)=>{const e=document.querySelector(selector);change(e);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));};
  document.body.classList.add('ui-hidden');
  // The page's own clock, advanced by the script one frame at a time.
  let clock=performance.now();
  const pending=new Map();let handle=1e6;
  performance.now=()=>clock;
  window.requestAnimationFrame=callback=>{pending.set(++handle,callback);return handle;};
  window.cancelAnimationFrame=id=>pending.delete(id);
  const draw=ms=>{
   clock+=ms;
   const due=[...pending.values()];pending.clear();
   if(!due.length)window.dispatchEvent(new Event('resize'));
   for(const callback of due)callback(clock);
  };
  set('#quality',e=>e.value='high');
  set('#continuous',e=>e.checked=true);
  set('#weather',e=>e.value='clear');
  set('#date',e=>e.value=date);
  const time=document.querySelector('#time');time.step='any';

  // Centripetal Catmull-Rom through the poses, eased at both ends.
  const point=(key,u)=>{
   const n=flight.length-1,f=Math.min(n-1e-9,Math.max(0,u)*n),i=Math.floor(f),t=f-i;
   const p=j=>flight[Math.min(n,Math.max(0,j))][key];
   const [a,b,c,d]=[p(i-1),p(i),p(i+1),p(i+2)];
   return b.map((_,k)=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t));
  };
  const ease=u=>{const e=.12;return u<e?u*u/(2*e*(1-e)):u>1-e?1-(1-u)*(1-u)/(2*e*(1-e)):(u-e/2)/(1-e);};
  const pose=(progress,fixedHour)=>{
   const u=ease(progress);
   camera.position.fromArray(point('eye',u));
   controls.target.fromArray(point('target',u));
   camera.fov=40;camera.updateProjectionMatrix();
   camera.lookAt(controls.target);
   time.value=String(fixedHour??hours[0]+(hours[1]-hours[0])*progress);
   time.dispatchEvent(new Event('input',{bubbles:true}));
  };

  const frame=document.createElement('canvas');frame.width=width;frame.height=height;
  const ctx=frame.getContext('2d');ctx.imageSmoothingQuality='high';
  const source=document.querySelector('canvas');
  const paint=(card,regional)=>{
   ctx.globalAlpha=1;ctx.shadowBlur=0;
   ctx.drawImage(source,0,0,width,height);
   const unit=Math.min(width,height)/1080;
   ctx.fillStyle='#ffffff';ctx.shadowColor='#000000';ctx.textBaseline='alphabetic';
   const wrap=(text,size,limit)=>{
    ctx.font=`${size}px system-ui,sans-serif`;
    const lines=[];let line='';
    for(const word of text.split(/\s+/)){
     const next=line?line+' '+word:word;
     if(line&&ctx.measureText(next).width>limit){lines.push(line);line=word;}else line=next;
    }
    lines.push(line);return lines;
   };
   const margin=Math.round(28*unit);
   if(card>0){
    // Closing card: name, address and the full source statement.
    ctx.globalAlpha=card*.5;ctx.shadowBlur=0;ctx.fillStyle='#0c1c22';ctx.fillRect(0,0,width,height);
    ctx.globalAlpha=card;ctx.fillStyle='#f7f4e9';ctx.textAlign='center';ctx.shadowBlur=12*unit;
    ctx.font=`${Math.round(92*unit)}px Georgia,serif`;ctx.fillText('Neuchâtel 3D',width/2,height*.22);
    ctx.font=`${Math.round(38*unit)}px system-ui,sans-serif`;ctx.fillStyle='#edd7a0';ctx.fillText('neuchatel-3d.ch',width/2,height*.22+70*unit);
    ctx.fillStyle='#ffffff';ctx.textAlign='left';ctx.shadowBlur=5*unit;
    const size=Math.round(15*unit),lines=[...wrap(credit+' (CC0) · Château frieze adapted from Gabd, Wikimedia Commons, CC BY-SA 3.0',size,width-2*margin),...wrap(regional,size,width-2*margin)];
    let y=height-margin;
    for(const row of lines.reverse()){ctx.fillText(row,margin,y);y-=size*1.35;}
   }
   if(card<1){
    ctx.globalAlpha=1-card;ctx.textAlign='left';ctx.shadowBlur=5*unit;ctx.fillStyle='#ffffff';
    const size=Math.max(11,Math.round(17*unit));
    let y=height-margin*.8;
    for(const row of wrap(credit,size,width-2*margin).reverse()){ctx.fillText(row,margin,y);y-=size*1.3;}
   }
   ctx.globalAlpha=1;
  };
  window.flight={pose,draw,paint,frame};
 },{flight,hours,date,credit,width,height});

 const regional=await page.evaluate(async()=>{
  const text=await (await fetch('/data/REGIONAL_CREDITS.txt')).text();
  return text.match(/Bundesamt[\s\S]*?(?=\n\nVertical|$)/)?.[0]||text;
 });
 // Draw a frame, give streamed detail a moment of real time, and read it.
 const capture=(progress,{card=0,type='image/jpeg',settle=0,hour,quality=.96}={})=>page.evaluate(async({progress,card,type,settle,regional,step,hour,quality})=>{
  const pause=ms=>new Promise(done=>setTimeout(done,ms));
  flight.pose(progress,hour);
  for(let i=0;i<settle;i++){flight.draw(0);await pause(120);flight.pose(progress,hour);}
  flight.draw(step);
  flight.paint(card,regional);
  return flight.frame.toDataURL(type,quality).split(',')[1];
 },{progress,card,type,settle,regional,step:1000/fps,hour,quality});

 // Visit the route once so every place on it has its detail in memory.
 for(let i=0;i<=24;i++)await capture(i/24,{settle:3});

 if(still){
  mkdirSync(dirname(resolve(still)),{recursive:true});
  const data=Buffer.from(await capture(at,{settle:8,quality:.86,hour:stillHour?+stillHour:undefined,type:/\.png$/.test(still)?'image/png':'image/jpeg'}),'base64');
  writeFileSync(still,data);
  console.log('Still',still,(data.length/1e3).toFixed(0),'KB');
 }
 if(sheet){
  mkdirSync(sheet,{recursive:true});
  for(let i=0;i<=15;i++)writeFileSync(`${sheet}/flight-${String(i).padStart(2,'0')}.jpg`,Buffer.from(await capture(i/15,{settle:3,card:i===15?1:0}),'base64'));
  console.log('Sheet',sheet);
 }
 if(out){
  mkdirSync(dirname(resolve(out)),{recursive:true});
  encoder=spawn(process.env.FFMPEG||'ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-',
   '-c:v','libx264','-preset','slow','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','-an',out],{stdio:['pipe','inherit','inherit']});
  const finished=new Promise((done,fail)=>{encoder.on('error',fail);encoder.on('close',code=>code?fail(Error('ffmpeg exited with '+code)):done());});
  // Hold the last view under the closing card.
  const total=Math.round(seconds*fps),hold=Math.round(3.5*fps),fade=Math.round(.9*fps);
  await capture(0,{settle:6});
  for(let i=0;i<total+hold;i++){
   const progress=Math.min(1,i/(total-1));
   const card=Math.min(1,Math.max(0,(i-(total-fade*.4))/fade));
   const data=Buffer.from(await capture(progress,{card}),'base64');
   if(!encoder.stdin.write(data))await new Promise(done=>encoder.stdin.once('drain',done));
   if(i%fps===0)process.stdout.write(`\r${Math.round(i/(total+hold)*100)}%`);
  }
  encoder.stdin.end();
  await finished;
  console.log('\rVideo',out);
 }
}finally{
 await browser.close();
 await server.close();
}
