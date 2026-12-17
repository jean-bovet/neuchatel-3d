import {chromium} from 'playwright';
import {preview} from 'vite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const paths=JSON.parse(readFileSync('src/packed.json','utf8'));
const server=await preview({preview:{host:'127.0.0.1',port:4178,strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']});
try{
 const notices=readFileSync('dist/NOTICES.txt','utf8');
 for(const file of ['node_modules/three/LICENSE','node_modules/suncalc/LICENSE','public/data/REGIONAL_CREDITS.txt'])
  assert.ok(notices.includes(readFileSync(file,'utf8').trim()),file);
 const {files}=JSON.parse(readFileSync('dist/map-source.json','utf8'));
 assert.ok(files['public/data/geography.json'].roads.length);
 assert.equal(files['src/places/jardinData.ts'],readFileSync('src/places/jardinData.ts','utf8'));
 for(const [path,entry] of Object.entries(files))
  if(entry.base64)assert.deepEqual(Buffer.from(entry.base64,'base64'),readFileSync(path));
 mkdirSync('test-results',{recursive:true});
 const cases=[];
 const meshes=[];
 for(const pack of [true,false]){
  const colorScheme=pack?'light':'dark';
  const page=await browser.newPage({colorScheme,viewport:{width:1000,height:650}});
  const errors=[],requested=new Set();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('response',r=>{
   if(r.status()>=400)errors.push(r.url());
   requested.add(new URL(r.url()).pathname);
  });
  if(!pack)await page.addInitScript(()=>Object.defineProperty(window,'DecompressionStream',{value:undefined}));
  await page.goto('http://127.0.0.1:4178/'+(pack?'':'?performance=1')+'#chateau');
  await page.waitForSelector('#startup',{state:'detached'});
  assert.equal(await page.locator('#app').evaluate(app=>app.inert),false);
  assert.equal(await page.locator('#network-warning').count(),0,'localhost is a secure context');
  assert.equal(await page.isChecked('#continuous'),false);
  assert.equal(await page.isChecked('#tour'),false);
  assert.ok(await page.evaluate(()=>neuchatel.layers.buildings.getObjectByName('bcn solid')?.geometry.attributes.position.count>0));
  assert.ok(await page.evaluate(()=>{
   const group=neuchatel.layers.buildings;
   return ['halles','latin','poste','cadran','ville','rivage','rouge','mah',
    'dupeyrou','temple','prison','canons','cercle','tourelle','uni','passage','justice',
    'gare','ofs','stade','beaulac','casino','duerrenmatt','observatoire',
    'terreaux','nature','caves'].every(id=>
    group.getObjectByName(id+' solid')?.geometry.attributes.position.count>0)
    &&group.getObjectByName('Tour de Diesse · dials')?.count===4
    &&group.getObjectByName('Musée · lunette')?.material.map.isCanvasTexture;
  }),'Missing landmark geometry, clock or painted detail');
  await page.waitForFunction(()=>window.neuchatel?.layers.distant&&neuchatel.layers.water.userData.shorelineReady&&document.querySelector('#status').textContent.includes('At rest'));
  // The worker has its own global scope and may support decoding independently.
  for(const name of paths.filter(s=>s!=='distant-water-mask.bin')){
   const path='/data/'+name;
   assert.ok(requested.has(path+(pack?'.pack':'')),path);
   assert.ok(!requested.has(path+(pack?'':'.pack')),path);
  }
  const result=await page.evaluate(()=>{
   const n=neuchatel;
   return [n.layers.buildings.userData.count,n.layers.vegetation.userData.districtTrees,n.layers.distant.children.length];
  });
  cases.push(result);
  // Check the complete viewer too. Some generators add extra pieces after
  // construction, outside the build-time geometry verification.
  meshes.push(await page.evaluate(()=>{
   const counts=[];
   for(const layer of [neuchatel.layers.buildings,neuchatel.layers.roads]){
    layer.traverse(o=>{
     if(!o.geometry)return;
     counts.push([o.name,o.geometry.attributes.position.count,o.geometry.index?.count,o.count]);
    });
   }
   return counts;
  }));
  assert.ok(!requested.has('/map-source.json'));
  const nightSky='/assets/qwantani_night_puresky_2k.hdr';
  assert.ok(!requested.has(nightSky),'daytime startup downloaded the night sky');
  await page.screenshot({path:'test-results/city-'+colorScheme+'.png'});
  const markers=await page.evaluate(()=>performance.getEntriesByType('mark').map(e=>e.name));
  assert.ok(markers.includes('city-first-frame')&&markers.includes('city-visible'));
  if(pack){
   await page.click('#settings');
   assert.ok(await page.isHidden('#hide'));
   await page.locator('#show-performance').scrollIntoViewIfNeeded();
   await page.screenshot({path:'test-results/settings-footer.png'});
   await page.click('#show-performance');
  }
  assert.equal(await page.locator('#show-performance').getAttribute('aria-expanded'),'true');
  assert.ok(await page.locator('#performance button').isVisible());
  assert.ok(await page.locator('#performance button').evaluate(button=>button.getBoundingClientRect().bottom<=button.closest('aside').getBoundingClientRect().bottom));
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await page.click('#performance button');
  const report=await page.locator('#performance textarea').inputValue();
  assert.match(report,pack?/Prebuilt areas\s+[1-9]\d*/:/Prebuilt areas\s+0/);
  assert.match(report,/Local details\s+\d/);
  for(const label of ['First frame','Resource loading','JSON decoding','Buildings','Last active FPS','Draw calls','Triangles'])
   assert.ok(report.includes(label),label);
  assert.doesNotMatch(report,/https?:|NaN|undefined/);
  await page.click('#settings');
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('At rest'));
  if(pack){
   const capture=()=>page.evaluate(()=>{
    const actors=[];
    neuchatel.layers.activity.traverse(o=>{
     if(['Promenade walkers','Market walkers','Bicycle pedals and legs','Bus wheels'].includes(o.name))
      actors.push([o.name,o.matrixWorld.toArray(),o.instanceMatrix.version]);
    });
    return {actors,frame:neuchatel.renderer.info.render.frame};
   });
   const still=await capture();
   assert.equal(still.actors.length,5);
   await page.waitForTimeout(400);
   assert.equal((await capture()).frame,still.frame,'idle renderer should sleep');
   await page.click('#settings');
   await page.click('#settings');
   await page.waitForTimeout(120);
   assert.equal((await capture()).frame,still.frame,'opening Settings woke the scene');
   const lakeTime=()=>page.evaluate(()=>neuchatel.layers.water.material.uniforms.time.value);
   const paused=await lakeTime();
   await page.setViewportSize({width:1800,height:1400});
   await page.evaluate(()=>neuchatel.goTo('regate'));
   await page.waitForFunction(()=>neuchatel.pipeline.renderScale<1);
   await page.waitForFunction(frame=>neuchatel.renderer.info.render.frame>frame+10,still.frame);
   assert.equal(await lakeTime(),paused,'navigation advanced ambient motion');
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('At rest'));
   assert.equal(await page.evaluate(()=>neuchatel.pipeline.renderScale),1);
   assert.ok(await page.evaluate(()=>neuchatel.layers.vegetation.children
    .filter(o=>o.name==='Deciduous trees'||o.name==='Conifers')
    .every(o=>o.geometry.index.count===240)),'all canopy sprays restored at rest');
   const settled=await capture();
   await page.waitForTimeout(300);
   assert.equal((await capture()).frame,settled.frame,'flight stopped rendering at full quality');
   await page.setViewportSize({width:1000,height:650});
   const optInFrame=await page.evaluate(()=>{
    document.querySelector('#continuous').click();
    return neuchatel.renderer.info.render.frame;
   });
   await page.waitForFunction(frame=>neuchatel.renderer.info.render.frame>frame+10,optInFrame);
   assert.ok(await lakeTime()>paused,'ambient animation opt-in');
   assert.deepEqual((await capture()).actors,still.actors,'street poses changed during continuous rendering');
   await page.evaluate(()=>document.querySelector('#continuous').click());
   const stopped=await lakeTime();
   for(const view of ['nuit','baignade']){
    await page.evaluate(name=>{location.hash=name},view);
    await page.waitForFunction(night=>neuchatel.scene.children.some(o=>
     o.visible&&o.material?.uniforms?.nightB?.value===night
    )&&document.querySelector('#status').textContent.includes('At rest'),view==='nuit');
    assert.ok(requested.has(nightSky));
    assert.equal(await lakeTime(),stopped,'sky change restarted ambient motion');
   }
   assert.equal(await page.locator('.top-actions button').count(),2);
   await page.keyboard.press('h');
   assert.ok(await page.isVisible('#restore-hint'));
   await page.mouse.move(400,300);
   await page.mouse.down();
   await page.mouse.move(490,300,{steps:5});
   await page.mouse.move(400,300,{steps:5});
   await page.mouse.up();
   await page.mouse.wheel(0,150);
   assert.ok(await page.isHidden('#settings'),'drag and zoom should keep controls hidden');
   await page.mouse.click(450,300);
   assert.ok(await page.isVisible('#settings'));
   assert.ok(await page.isHidden('#restore-hint'));
   await page.keyboard.press('h');
   assert.ok(await page.isHidden('#capture'));
   await page.keyboard.press('h');
   assert.ok(await page.getByRole('button',{name:'Save a screenshot'}).isVisible());
   assert.equal(await page.locator('.views [data-view="panorama"]').count(),0);
   await page.click('#browse-places');
   await page.getByRole('searchbox').fill('Banque Cantonale');
   await page.click('[data-place="bcn"]');
   assert.equal(new URL(page.url()).hash,'#bcn');
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('At rest')&&Math.abs(neuchatel.camera.position.x-51.945)<.1);
   await page.screenshot({path:'test-results/bank.png'});
   await page.click('#browse-places');
   await page.getByRole('searchbox').fill('Tour de Diesse');
   await page.click('[data-place="cadran"]');
   assert.equal(new URL(page.url()).hash,'#cadran');
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('At rest')&&Math.abs(neuchatel.camera.position.x+1)<.1);
   assert.ok(await page.evaluate(()=>{
    const time=document.querySelector('#time');
    time.value='9.5';time.dispatchEvent(new Event('input'));
    // The local Y axis of each hand points along its length on every face.
    const hands=neuchatel.layers.buildings.getObjectByName('Tour de Diesse · hands');
    return hands.count===8&&[0,1,2,3].every(i=>{
     const matrices=hands.instanceMatrix.array;
     return Math.abs(matrices[i*32+5]+1.85)<.001
      &&Math.abs(matrices[i*32+21]-1.32*Math.cos(9.5*Math.PI/6))<.001;
    });
   }),'Tower hands must follow the Sun slider');
   await page.click('#browse-places');
   await page.click('[data-place="panorama"]');
   assert.equal(new URL(page.url()).hash,'#panorama');
   await page.click('[data-view="roofs"]');
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('At rest'));
   assert.ok(await page.evaluate(()=>neuchatel.camera.position.x>300&&neuchatel.controls.target.x<0));
  }
  await page.setViewportSize({width:pack?950:390,height:820});
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('At rest'));
  assert.equal(await page.locator('.controls').getByText(/LV95/).count(),0);
  const currentView=()=>page.evaluate(()=>[performance.timeOrigin,location.href,neuchatel.camera.position.toArray(),neuchatel.controls.target.toArray(),document.querySelector('#time').value]);
  const beforeCredits=await currentView();
  const credits=page.frameLocator('#credits-dialog iframe');
  await page.getByRole('link',{name:'Data credits'}).click();
  await credits.getByText(/Local · LV95/).waitFor();
  await credits.locator('#regional').filter({hasText:'TINITALY'}).waitFor();
  assert.ok(await credits.locator('body').evaluate(body=>body.scrollWidth<=body.clientWidth));
  await page.screenshot({path:'test-results/credits-frame-'+colorScheme+'.png'});
  if(pack){
   await credits.locator('h2').first().click();
   await page.keyboard.press('Escape');
  }else await page.getByRole('button',{name:'Close credits'}).click();
  await page.waitForSelector('#credits-dialog',{state:'hidden'});
  const afterCredits=await currentView();
  // Orbit damping can still move the camera by a few millimetres after a gesture.
  for(const index of [2,3]){
   assert.ok(Math.hypot(...afterCredits[index].map((v,i)=>v-beforeCredits[index][i]))<0.01);
  }
  for(const index of [0,1,4])assert.equal(afterCredits[index],beforeCredits[index]);
  await page.goto('http://127.0.0.1:4178/credits.html');
  await page.waitForFunction(()=>document.querySelector('#regional').textContent.includes('TINITALY'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:'test-results/credits-'+colorScheme+'.png',fullPage:true});
  console.log(pack,result);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 assert.deepEqual(cases[0],cases[1]);
 assert.deepEqual(meshes[0],meshes[1]);
}finally{await browser.close();server.httpServer.close()}
