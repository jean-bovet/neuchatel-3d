import './destinations.css';

const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const favourites=['collegiale','chateau','halles','pury'];
const groups=[
 ['Castle hill','collegiale chateau portal courtyard farel hochberg parviseglise ascent escalier cour landing bend terrace garden houses dusk night cloister prison transept rosace ouest galerie repere porche courroyale oculi jardinsud vitrail rempart canons'],
 ['Old town','roofs halles pury bcn banneret ville temple seyon marche treille hotelrue facades chavannes diesse cadran maison oriel transports vitrages bordures marches arcades fronton enseignes concert hopital faubourglac ombres courses jets drapeaux tuiles culte cercle tourelle passage justice puryest seyonbas hallesouest ruechateau pury13 mole concert2 tresor croix balance griffon moulins coq fresque'],
 ['Waterfront','lake port harbour osterwald mah museeface numa latin bibliotheque poste posteface hotel portplace pavillon utopie esplanade rivage uni reflets rive pontons nuit horizon pietons velos voiliers canopee debarcadere musee flaneurs pedalier regate borel littorail godet rame digue musoir passerelles restaurant perre galets baignade marthe cafebain feuillage vaguelettes universite beaulac'],
 ['Across town','station prisons dupeyrou gare quais rouge eglise ofs stade jardin giratoires avenue balcons rochette evole parvis trafic roulant serrieres vauseyon bellevaux coteaux parterre demeure jardinevole evolejardin lucarnes perron bassin horloge montee ferronnerie regional virages clos vignes coteau treilles autobus arret baigneuse gerbe degre sphinx orangerie voitures virageauto tribunes filets coude jonction ecluse chaussee embrasures soubassements tabatieres salon stationfront vitrage xamax casino duerrenmatt observatoire terreaux passerelle nature caves dames promenade ethno denis piaget pourtales botanique conservatoire patinoires funiculaire suchard vallon minaret viaduc funichaumont tourchaumont palafitte piscines pierrebot coudre'],
 ['Panoramas & seasons','panorama alps chaumont twilight toits arbres automne ensemble couchant soir']
] as const;

export function destinations(menu:HTMLSelectElement){
 const bar=document.querySelector<HTMLElement>('.views')!;
 const names=new Map<string,string>();
 bar.querySelectorAll<HTMLButtonElement>('button').forEach(b=>names.set(b.dataset.view!,b.textContent!));
 for(const opt of Array.from(menu.options))if(opt.value)names.set(opt.value,opt.text);
 function choose(id:string){
  if(Array.from(menu.options).some(o=>o.value===id)){
   menu.value=id;menu.dispatchEvent(new Event('change'));
  }else bar.querySelector<HTMLButtonElement>('[data-view="'+id+'"]')?.click();
 }
 for(const id of favourites){
  const b=document.createElement('button');b.type='button';b.dataset.view=id;
  b.textContent=names.get(id)!;b.onclick=()=>choose(id);bar.append(b);
 }
 const open=document.createElement('button');open.id='browse-places';
 open.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span>All </span>places`;
 open.setAttribute('aria-haspopup','dialog');open.title='Find a place (/)';bar.append(open);
 const dialog=document.createElement('dialog');dialog.id='destinations';
 dialog.setAttribute('aria-labelledby','places-title');
 dialog.innerHTML=`<div class="picker-head"><h2 id="places-title">Explore Neuchâtel</h2><button aria-label="Close places">×</button></div>
 <input type="search" placeholder="Find a street, landmark or view" aria-label="Search places">
 <div id="place-count" role="status"></div><div id="options"></div>`;
 document.body.append(dialog);
 const search=dialog.querySelector('input')!,list=dialog.querySelector<HTMLElement>('#options')!;
 const sections=new Map<string,string[]>();
 for(const id of names.keys()){
  const label=groups.find(([,ids])=>ids.split(' ').includes(id))?.[0]??'More views';
  if(!sections.has(label))sections.set(label,[]);
  sections.get(label)!.push(id);
 }
 function filter(){
  list.replaceChildren();let n=0;
  const terms=normalize(search.value).split(/\s+/);
  const current=bar.querySelector<HTMLButtonElement>('button.active')?.dataset.view||menu.value;
  const labels=[...groups.map(g=>g[0]),'More views'];
  // Rank the exact place key ahead of partial names in another section.
  const exact=normalize(search.value);
  if(names.has(exact))labels.sort((a,b)=>Number(sections.get(b)?.includes(exact)??false)-Number(sections.get(a)?.includes(exact)??false));
  for(const label of labels){
   const ids=(sections.get(label)??[]).filter(id=>{
    const match=normalize([names.get(id),id,label].join(' '));
    return terms.every(t=>match.includes(t));
   }).sort((a,b)=>Number(b===terms[0])-Number(a===terms[0])||names.get(a)!.localeCompare(names.get(b)!,'fr'));
   if(!ids.length)continue;
   const title=document.createElement('h3');title.textContent=label;list.append(title);
   const grid=document.createElement('div');list.append(grid);
   for(const id of ids){
    const b=document.createElement('button');b.textContent=names.get(id)!;b.dataset.place=id;
    if(id===current)b.setAttribute('aria-current','location');
    b.onclick=()=>{dialog.close();choose(id);};
    grid.append(b);n++;
   }
  }
  dialog.querySelector('#place-count')!.textContent=n?(n===1?'1 place':n+' places'):'No matches. Try a shorter name.';
  list.scrollTop=0;
 }
 open.onclick=()=>{
  document.querySelector('#settings-panel')!.classList.add('hidden');
  document.querySelector('#settings')!.setAttribute('aria-expanded','false');
  search.value='';filter();dialog.showModal();
  // Keep the keyboard out of the way until the user taps search on a phone.
  if(!document.querySelector('#sun-toggle')!.getClientRects().length)search.focus();
 };
 dialog.querySelector('button')!.onclick=()=>dialog.close();
 search.oninput=filter;
 dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
 };
 dialog.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Enter'&&e.target===search){e.preventDefault();list.querySelector('button')?.click();}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   const opts=Array.from(list.querySelectorAll('button'));
   const next=opts.indexOf(document.activeElement as HTMLButtonElement)+(e.key==='ArrowDown'?1:-1);
   (opts[next]??search).focus();
  }
 };
 window.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!dialog.open&&!(e.target as HTMLElement).matches('input,select,textarea')){
   e.preventDefault();document.body.classList.remove('ui-hidden');open.click();
  }
 });
}
