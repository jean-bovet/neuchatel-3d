import {chromium} from 'playwright';
import {preview} from 'vite';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const server=await preview({preview:{host:'127.0.0.1',port:4186,strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']});
mkdirSync('test-results',{recursive:true});
try{
 for(const mobile of [true,false]){
  const viewport=mobile?{width:390,height:844}:{width:1360,height:880};
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const pose=()=>page.evaluate(()=>{
   const {camera,controls}=neuchatel;
   return {heading:controls.getAzimuthalAngle(),tilt:controls.getPolarAngle(),
    range:camera.position.distanceTo(controls.target),target:controls.target.toArray()};
  });
  const rest=()=>page.waitForFunction(()=>document.querySelector('#status').textContent.includes('At rest'));
  await page.goto('http://127.0.0.1:4186/');
  await page.waitForSelector('#startup',{state:'detached'});
  await rest();
  const device=mobile?'phone':'desktop';
  for(const colorScheme of ['light','dark']){
   await page.emulateMedia({colorScheme});
   await page.screenshot({path:`test-results/map-${device}-${colorScheme}.png`});
  }
  const tool=async name=>{
   await page.getByRole('button',{name,exact:true}).click();
   await rest();
  };
  const initial=await pose();
  await tool('View from above');
  assert.ok((await pose()).tilt<.001);
  await tool('Face north');
  assert.ok(Math.abs((await pose()).heading)<.001);
  assert.ok((await pose()).target.every((v,i)=>Math.abs(v-initial.target[i])<.01));
  if(mobile){
   const session=await page.context().newCDPSession(page);
   const touch=(type,points=[])=>session.send('Input.dispatchTouchEvent',{
    type,touchPoints:points.map(([x,y],id)=>({x,y,id}))
   });
   async function gesture(start,end){
    await touch('touchStart',start);
    if(end)await touch('touchMove',end);
    await touch('touchEnd');
    await rest();
   }
   await gesture([[120,450]],[[190,450]]);
   const moved=await pose();
   assert.ok(moved.target[0]<initial.target[0]&&Math.abs(moved.heading)<.001);
   await gesture([[140,400],[240,400]],[[90,400],[290,400]]);
   const pinched=await pose();
   assert.ok(pinched.range<moved.range*.6&&Math.abs(pinched.heading)<.001);
   await gesture([[140,400],[240,400]],[[150,370],[230,430]]);
   assert.ok(Math.abs((await pose()).heading)>.4);
   await gesture([[140,400],[240,400]],[[140,320],[240,320]]);
   const tilted=await pose();
   assert.ok(tilted.tilt>.25);
   await gesture([[140,400],[240,400]]);
   assert.ok((await pose()).range>tilted.range*1.5);
   await page.touchscreen.tap(195,422);
   await page.touchscreen.tap(195,422);
   await rest();
   assert.ok(Math.abs((await pose()).range-tilted.range)<5);
  }else{
   await page.mouse.move(600,450);
   await page.mouse.down();await page.mouse.move(720,450,{steps:4});await page.mouse.up();
   await rest();
   const moved=await pose();
   assert.ok(moved.target[0]<initial.target[0]&&Math.abs(moved.heading)<.001);
   await page.mouse.wheel(0,-120);await rest();
   assert.ok((await pose()).range<moved.range);
   const pivot=(await pose()).target;
   await page.keyboard.down('Alt');
   await page.mouse.down();
   await page.mouse.move(810,450,{steps:4});
   await page.mouse.up();
   await page.keyboard.up('Alt');
   await rest();
   const rotated=await pose();
   assert.ok(Math.abs(rotated.heading)>.4&&rotated.tilt<.001);
   assert.ok(rotated.target.every((v,i)=>Math.abs(v-pivot[i])<.01),'Option-drag should rotate in place');
   await tool('Face north');
   await page.mouse.move(720,450);
   await page.mouse.down({button:'right'});
   await page.mouse.move(810,350,{steps:4});
   await page.mouse.up({button:'right'});await rest();
   const turned=await pose();
   assert.ok(turned.tilt>.4&&Math.abs(turned.heading)>.4);
   await tool('Face north');
   assert.ok(Math.abs((await pose()).heading)<.001);
   await tool('View from above');
   await tool('Tilt the map');
   assert.ok(Math.abs((await pose()).tilt-turned.tilt)<.01);
   await page.evaluate(()=>neuchatel.goTo('panorama'));
   await page.waitForTimeout(200);
   await page.keyboard.press('ArrowLeft');await rest();
   assert.ok((await pose()).range<3000,'gesture should interrupt a destination flight');
  }
  assert.deepEqual(errors,[]);
  console.log(device,'map gestures passed');
  await page.close();
 }
}finally{
 await browser.close();
 server.httpServer.close();
}
