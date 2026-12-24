import * as T from 'three';
import {type Kit,type XY,glass,iron} from './shared/kit';
import {front} from './shared/craft';

// See docs/duerrenmatt.md for the relationship between terrace and terrain.
const floor=142.65,metal=0x353e49,white=0xf2eee2,slab=0xa29e97;
const face=new T.PlaneGeometry();

function masonry(k:Kit,w:number,h:number,tower=false){
 const top=tower?148.48:floor;
 k.box([w/2,top-h/2,-.15],[w+.04,h,.32],0x41444c);
 k.fine(f=>{
  const pitch=tower ? .218 : .19;
  for(let row=0;row<Math.floor(h/pitch);row++){
   const y=top-(row+.5)*pitch;
   const light=tower&&row%2===1;
   for(let x=0;x<w;){
    const length=Math.min(w-x,(x===0&&row%2 ? .5 : 1)*(.86+f.random()));
    const colour=(light?[0x999ea7,0xa5a8ad,0x91989d]:[0x616976,0x555c69,0x6d727b])[Math.floor(f.random()*3)];
    if(length>.01)f.add(face,[x+length/2,y,.017],colour,'solid',[length-.009,pitch-.011,1]);
    x+=length;
   }
  }
 });
}

function gallery(k:Kit){
 // Fit a circle through the surveyed ends and crown. Share facet boundaries
 // between the parapet, roof lights and stair flights.
 const point=(i:number):XY=>[-3.18+28.9*Math.sin(i*.0364),-7.62+28.9*Math.cos(i*.0364)];
 const outline:XY[]=[[-22.4,8.7],...Array.from({length:41},(_,i)=>point(i-20)),[16.05,9.1]];
 const deck=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
 k.add(new T.ShapeGeometry(deck).rotateX(-Math.PI/2),[0,floor,0],slab);
 for(const [a,b] of [[outline[1],outline[0]],[outline[42],outline[41]]]){
  front(k,a,b,w=>masonry(k,w,4));
 }
 for(let i=-20;i<20;i++)front(k,point(i+1),point(i),w=>{
  masonry(k,w,5.4);
  k.box([w/2,floor-.32,0],[w+.015,.67,.15],0x777b81);
  if(i===-1||i===0){
   k.box([w/2,139,.045],[w,2.92,.05],metal);
   k.box([w/2,138.96,.08],[w-.13,2.74,.04],glass);
  }
  if(Math.abs(i+.5)<18){
   k.box([w/2,floor+.39,-.84],[w-.01,.79,1.61],metal);
   k.box([w/2,floor+.8,-.84],[w-.088,.05,1.43],0x7595a5);
   k.box([w/2,floor+.97,-1.64],[w-.045,.064,.07],iron);
   k.box([.035,floor+.48,-1.64],[.066,.98,.07],iron);
  }
  // Exterior stair against the east end. Keep the landings level.
  if(i>=-1){
   for(let j=0;j<3;j++){
    const n=3*i+j,steps=Math.min(10,Math.max(0,n-8))+Math.min(10,Math.max(0,n-24))+Math.min(10,Math.max(0,n-40));
    const y=floor-(30-steps)*.16,x=(j+.5)*w/3;
    // Carry the outer cheek down into the hillside, including the return.
    k.box([x,(y+136)/2-.04,.74],[w/3+.022,y-136,1.46],0x555b63);
    k.box([x,y-.04,.78],[w/3+.023,.08,1.49],slab);
   }
  }
 });
 // Paving joints stop inside the roof light. The cafe occupies the deep
 // part of the segment, leaving the path around the light clear.
 k.fine(f=>{
  for(let z=10;z<19.5;z++){
   const span=Math.sqrt(27**2-(z+7.62)**2);
   f.box([-3.18,floor+.004,z],[2*span,.008,.022],0x817e79);
  }
  for(const x of [-.5,3.7,7.9]){
   f.post([x,floor+.74,12.4],.48,.48,.06,white,12);
   f.post([x,floor+.36,12.4],.052,.052,.73,metal,6);
   for(const s of [-1,1]){
    f.box([x+s*.75,floor+.43,12.4],[.43,.07,.45],white);
    f.box([x+s*.94,floor+.44,12.4],[.055,.88,.45],white);
    f.box([x+s*.57,floor+.22,12.4],[.04,.44,.4],metal);
   }
  }
 });
 // Steps from the uphill verge to the terrace.
 for(let i=0;i<12;i++)k.box([-21.65,floor+1.87-i*.17-.9,4.85+i*.34],[1.35,1.8,.35],slab);
 k.bar([-22.28,floor+2.76,4.85],[-22.28,floor+.89,8.59],.041,iron);
 for(let i=0;i<=11;i+=11)k.box([-22.28,floor+2.3-i*.17,4.85+i*.34],[.06,.96,.06],iron);
}

function tower(k:Kit){
 k.at([-6.94,0,9.48],0,()=>masonry(k,7.22,6.1,true));
 k.at([-6.94,0,.34],-Math.PI/2,()=>masonry(k,9.14,6.1,true));
 k.at([.28,0,.34],Math.PI,()=>masonry(k,7.22,6.1,true));
 k.box([-3.28,148.94,4.91],[7.16,.94,8.98],metal);
 for(const x of [-5.36,-1.2]){
  k.box([x,149.44,4.91],[2.42,.09,8.31],0x607787);
  for(let i=0;i<4;i++)k.box([x,149.5,1.91+i*2],[2.43,.08,.09],slab);
 }
 // Horizontal joints on the drum projecting from the west wall.
 k.post([-6.74,146.15,4.89],1.62,1.62,3.26,metal,24);
 for(let i=0;i<7;i++)k.post([-6.74,144.76+i*.465,4.89],1.66,1.66,.432,0xb5b6ba,24);
 for(const z of [.84,8.83]){
  k.box([1.84,145.28,z],[3.08,5.32,.15],glass);
  for(const x of [.37,1.84,3.31])k.box([x,145.28,z],[.085,5.32,.2],metal);
  for(const y of [145.05,147.91])k.box([1.84,y,z],[3.11,.14,.28],metal);
 }
}

function villa(k:Kit){
 k.box([9.15,147.45,9.29],[11.64,5.52,.26],white);
 k.box([9.15,150.18,4.85],[12.84,.19,9.96],0xc9c6bd);
 k.box([9.15,143.69,9.35],[11.66,2.18,.32],0xb3a593);
 k.box([9.15,143.72,9.55],[8.61,2.19,.11],glass);
 for(let i=0;i<=6;i++)k.box([4.85+i*1.43,143.72,9.65],[.08,2.21,.12],metal);
 k.box([9.15,144.88,9.77],[11.93,.19,1.42],white);
 for(const y of [146.12,148.67])for(const x of [6.08,12.18]){
  k.box([x,y,9.49],[2.3,1.69,.19],glass);
  k.box([x,y-.89,9.58],[2.58,.12,.45],0xbfb7a5);
  k.fine(f=>{
   for(const s of [-1,1])f.box([x+s*1.7,y,9.47],[1.04,1.69,.08],0xd9d4c5);
   for(let j=-2;j<=2;j++)f.box([x+j*.568,y,9.62],[.077,1.74,.09],white);
   for(const dy of [-.82,.33,.82])f.box([x,y+dy,9.62],[2.32,.064,.09],white);
  });
 }
}

export function duerrenmatt(k:Kit){
 k.at([600,0,-1200],Math.atan2(.422,.907),()=>{
  gallery(k);
  tower(k);
  villa(k);
 });
}
