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
   // Use open water so the world point under the fingers is known in both
   // views. An orbit about the screen centre would displace it by ~100 px.
   for(const depth of [.03,240]){
    const anchor=await page.evaluate(depth=>{
     const {camera,controls}=neuchatel;
     camera.position.set(0,300,1200+depth);
     controls.target.set(0,.05,1200);
     controls.update();camera.updateMatrixWorld();
     const ray=camera.position.clone().set(2*110/innerWidth-1,1-2*540/innerHeight,.5)
      .unproject(camera).sub(camera.position);
     return camera.position.clone().addScaledVector(ray,(.05-camera.position.y)/ray.y).toArray();
    },depth);
    await rest();
    await touch('touchStart',[[60,540],[160,540]]);
    // The first move barely crosses the recognition angle. Only the excess
    // should rotate the map, then subsequent moves should track one-to-one.
    for(const [x,y] of [[49.44,7.47],[40,30],[30,40],[0,50]]){
     await touch('touchMove',[[110-x,540-y],[110+x,540+y]]);
     // The phone renderer can skip frames. Wait for this turn to reach OrbitControls.
     await page.waitForFunction(angle=>Math.abs(neuchatel.controls.getAzimuthalAngle()-angle)<.002,
      Math.atan2(y,x)-.14,{timeout:5000});
     const drift=await page.evaluate(anchor=>{
      const {camera}=neuchatel;
      camera.updateMatrixWorld();
      const p=camera.position.clone().fromArray(anchor).project(camera);
      return Math.hypot((p.x+1)*innerWidth/2-110,(1-p.y)*innerHeight/2-540);
     },anchor);
     assert.ok(drift<1,`Two-finger pivot drifted ${drift} px`);
    }
    await touch('touchEnd');await rest();
    assert.ok(Math.abs((await pose()).heading-(Math.PI/2-.14))<.01);
   }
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
   // Option with the arrows turns the map. A drag on the compass turns and
   // tilts it without facing north, and a click on it still faces north.
   const facing=await pose();
   await page.keyboard.press('Alt+ArrowRight');await rest();
   const keyed=await pose();
   assert.ok(keyed.heading>facing.heading+.1&&Math.abs(keyed.tilt-facing.tilt)<.001,'Option-Right should rotate');
   await page.keyboard.press('Alt+ArrowLeft');await rest();
   assert.ok(Math.abs((await pose()).heading-facing.heading)<.001);
   await page.keyboard.press('Alt+ArrowUp');await rest();
   assert.deepEqual((await pose()).target,facing.target,'Option-Up should do nothing');
   const compass=await page.getByRole('button',{name:'Face north',exact:true}).boundingBox();
   const [nx,ny]=[compass.x+compass.width/2,compass.y+compass.height/2];
   await page.mouse.move(nx,ny);await page.mouse.down();
   await page.mouse.move(nx-80,ny+40,{steps:6});await page.mouse.up();await rest();
   const dialled=await pose();
   assert.ok(Math.abs(dialled.heading-facing.heading)>.3&&dialled.tilt<facing.tilt-.1,'Dragging the compass should rotate and tilt');
   await tool('Face north');
   assert.ok(Math.abs((await pose()).heading)<.001);
   // The ground under the pointer stays under it through a zoom.
   const height=()=>page.evaluate(()=>{
    const {camera,groundDistance}=neuchatel;
    return groundDistance(camera.position,camera.position.clone().set(0,-1,0));
   });
   const wheel=async(count,delta)=>{
    for(let i=0;i<count;i++){await page.mouse.wheel(0,delta);await page.waitForTimeout(120);}
    await rest();
   };
   for(const [x,y] of [[680,440],[300,700],[1100,300]])for(const delta of [-240,240]){
    await page.mouse.move(x,y);
    await page.evaluate(([x,y])=>{
     const {camera,groundDistance}=neuchatel;
     const ray=camera.position.clone().set(2*x/innerWidth-1,1-2*y/innerHeight,.5).unproject(camera).sub(camera.position).normalize();
     window.held=camera.position.clone().addScaledVector(ray,groundDistance(camera.position,ray));
    },[x,y]);
    const before=await pose();
    await wheel(1,delta);
    assert.ok(delta<0?(await pose()).range<before.range:(await pose()).range>before.range);
    const [sx,sy]=await page.evaluate(()=>{
     const {camera}=neuchatel;camera.updateMatrixWorld();
     const p=held.clone().project(camera);
     return [(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight];
    });
    assert.ok(Math.hypot(sx-x,sy-y)<2,`Zoom should hold the ground under the pointer at ${x},${y}`);
   }
   // Zooming out with the pointer off-centre must not leave the camera in the
   // air: zooming back in reaches eye height, and so does tilting there.
   await page.mouse.move(680,780);await wheel(6,400);
   assert.ok(await height()>1000);
   await page.mouse.move(680,440);await wheel(40,-400);
   assert.ok(await height()<3,'Zooming in should reach the street');
   for(let i=0;i<2;i++){
    await page.keyboard.down('Alt');
    await page.mouse.move(680,700);await page.mouse.down();
    await page.mouse.move(680,100,{steps:20});await page.mouse.up();
    await page.keyboard.up('Alt');await rest();
   }
   const street=await pose();
   assert.ok(street.tilt>1.5&&street.range<20&&await height()<3,'Tilting at street level should look ahead in place');
   await page.mouse.move(680,200);await wheel(16,400);
   assert.ok(await height()>15,'Zooming out over the sky should rise');
   // From up there, a tilt alone comes back down to the ground.
   for(let i=0;i<2;i++){
    await page.keyboard.down('Alt');
    await page.mouse.move(680,700);await page.mouse.down();
    await page.mouse.move(680,100,{steps:20});await page.mouse.up();
    await page.keyboard.up('Alt');await rest();
   }
   assert.ok(await height()<3,'Tilting should reach the ground');
   // A mouse wheel on macOS sends a few pixels per notch, like a swipe. The
   // values below were recorded from a real wheel in Safari. They must zoom.
   await page.keyboard.down('Alt');
   await page.mouse.move(680,300);await page.mouse.down();
   await page.mouse.move(680,500,{steps:10});await page.mouse.up();
   await page.keyboard.up('Alt');
   await page.mouse.move(680,440);await wheel(8,400);
   const beforeWheel=await pose();
   assert.ok(beforeWheel.range>100);
   const send=steps=>page.evaluate(async steps=>{
    for(const [deltaY,deltaX] of steps){
     neuchatel.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY,deltaX,clientX:680,clientY:440,bubbles:true,cancelable:true}));
     await new Promise(done=>setTimeout(done,70));
    }
   },steps);
   await send([[-4.000244140625,0],[-16.016845703125,0],[-50.83740234375,0]]);
   await rest();
   const afterWheel=await pose();
   assert.ok(afterWheel.range<beforeWheel.range*.7,'A mouse wheel should zoom');
   await page.waitForTimeout(250);
   await send([[-13.6199951171875,0]]);
   await rest();
   const again=await pose();
   assert.ok(again.range<afterWheel.range*.9,'A later, faster notch of the same wheel should still zoom');
   await page.waitForTimeout(250);
   await send([[-4,1],[-12,2],[-30,1]]);
   await rest();
   assert.ok(Math.abs((await pose()).range-again.range)<1,'A trackpad swipe should move, not zoom');
   // Start the flight from a near view, whatever the gestures above left.
   await page.evaluate(()=>neuchatel.goTo('lake'));
   await page.waitForTimeout(300);await rest();
   assert.ok((await pose()).range<1000);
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
