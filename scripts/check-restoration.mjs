// Run after npm run build with a WebGL 2 browser and WEBGL_lose_context.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const server=await preview({preview:{host:'127.0.0.1',port:4297,strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']});
try{
 for(const phone of [true,false]){
  const viewport=phone?{width:375,height:812}:{width:1440,height:900};
  const page=await browser.newPage({locale:'en-US',viewport,hasTouch:phone,deviceScaleFactor:phone?2:1});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{
   if(message.type()==='error'||/INVALID_|does not belong/.test(message.text()))errors.push(message.text());
  });
  const rest=()=>page.waitForFunction(()=>document.querySelector('#status').textContent.includes('At rest'));
  async function check(stage){
   const {calls,error}=await page.evaluate(()=>{
    const {renderer}=neuchatel;
    return {calls:renderer.info.render.calls,error:renderer.getContext().getError()};
   });
   assert.equal(error,0,stage+' WebGL error '+error);
   assert.deepEqual(errors,[],stage);
   assert.ok(calls>0,stage+' drew no frames');
  }
  await page.goto('http://127.0.0.1:4297/#gare');
  await page.waitForFunction(()=>window.neuchatel?.ready&&neuchatel.layers.distant&&neuchatel.scene.environment);
  await rest();
  await check('Gare');
  for(let cycle=0;cycle<2;cycle++){
   // The reduced conifer template leaves the scene when motion ends.
   const full=await page.evaluate(()=>{
    const count=neuchatel.scene.getObjectByName('Conifers').geometry.index.count;
    neuchatel.goTo('harbour');
    return count;
   });
   await page.waitForFunction(full=>{
    const tree=neuchatel.layers.vegetation.children.find(o=>o.name==='Conifers'&&o.geometry.index.count<full);
    if(!tree)return false;
    window.releasedCrown=false;
    tree.geometry.addEventListener('dispose',function released(){
     window.releasedCrown=true;
     this.removeEventListener('dispose',released);
    });
    return true;
   },full);
   await rest();
   await page.evaluate(()=>neuchatel.goTo('gare'));
   await rest();
   assert.ok(await page.evaluate(full=>neuchatel.layers.vegetation.children
    .every(o=>o.name!=='Conifers'||o.geometry.index.count===full),full),'Full crowns at rest');
   const previous=await page.evaluate(()=>{
    const {renderer,scene}=neuchatel;
    renderer.domElement.addEventListener('webglcontextlost',()=>{
     setTimeout(()=>renderer.forceContextRestore(),250);
    },{once:true});
    const id=scene.environment.uuid;
    renderer.forceContextLoss();
    return id;
   });
   // No manual render or input until the restored city has drawn at rest.
   await page.waitForFunction(id=>neuchatel.scene.environment&&neuchatel.scene.environment.uuid!==id&&
    neuchatel.renderer.info.render.calls>0,previous);
   await rest();
   await check('Idle recovery');
   assert.ok(await page.evaluate(()=>window.releasedCrown),'Detached crown released on loss');
   await page.evaluate(()=>neuchatel.scene.getObjectByName('city-walls').geometry.dispose());
   await check('Wall disposal');
   await page.evaluate(()=>neuchatel.pipeline.render(false));
   await check('Wall reupload');
  }
  // Quality changes resize the lake reflection and retire its old framebuffer.
  await page.locator('#quality').selectOption('high',{force:true});
  await rest();
  await check('Reflection resize');
  await page.locator('#quality').selectOption(phone?'low':'balanced',{force:true});
  await rest();
  await check('Default quality');
  // Leaving Gare evicts local details on touch devices.
  for(const id of ['harbour','serrieres','gare']){
   await page.evaluate(id=>neuchatel.goTo(id),id);
   await rest();
   await check(id);
  }
  await page.close();
  console.log(phone?'Touch restoration passed':'Desktop restoration passed');
 }
}finally{await browser.close();server.httpServer.close();}
