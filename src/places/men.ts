import * as T from 'three';
import {type Kit,type XY,cream,stone,iron,glass} from './shared/kit';
import {front} from './shared/craft';
import {walk} from './shared/ground';

const plaster=0xeee7d7, limestone=0xd4c6ac, slate=0x37414f;

// Garden front of AFEF11. Keep the roof and offsets of the survey shell.
function balcony(k:Kit,x:number,y:number,w:number,z:number){
 k.box([x,y,z-.42],[w,.23,1.26],limestone);
 k.box([x,y+1,z],[w,.12,.18],stone);
 const n=Math.ceil(w/.26);
 k.fine(d=>{
  for(let i=0;i<=n;i++)d.post([x-w/2+i*w/n,y+.53,z],.085,.055,.87,cream,6);
  for(const s of [-1,1]){
   d.box([x+s*w/2,y+1,z-.44],[.14,.12,.95],stone);
   d.bar([x+s*(w/2-.26),y-.87,z-.84],[x+s*(w/2-.26),y-.12,z],.16,stone,6);
  }
 });
}

function villa(k:Kit){
 front(k,[-615.08,-27.6],[-627.64,-22.68],L=>{
  k.box([L/2,58,.06],[L,13.3,.21],plaster);
  for(const y of [55.5,59.64,63.98,64.45])k.box([L/2,y,.24],[L,.21,.56],limestone);
  // Two recessed bays beside the three-window pedimented projection.
  const mid=L-3.68;
  k.box([mid,59.7,.24],[7.26,9.76,.34],cream);
  for(const dx of [-3.54,3.54]){
   k.box([mid+dx,59.66,.49],[.39,9.48,.37],stone);
   k.bar([mid+dx,64.19,.55],[mid,65.87,.55],.15,stone,6);
  }
  k.add(new T.ShapeGeometry(new T.Shape([new T.Vector2(-3.6,0),new T.Vector2(3.6,0),new T.Vector2(0,1.67)])),[mid,64.15,.47],limestone);
  for(const x of [1.6,4.54,mid-2,mid,mid+2]){
   const z=x<6?.24:.52;
   for(const y of [57.57,61.77]){
    k.box([x,y,z],[1.66,3.29,.23],stone);
    k.box([x,y,z+.14],[1.36,2.95,.1],glass,'pane');
    k.box([x,y,z+.21],[.07,2.97,.08],cream);
    k.box([x,y+.84,z+.21],[1.37,.076,.08],cream);
   }
  }
  balcony(k,mid,60.15,6.64,1.46);
  k.box([L/2,54.36,1.73],[L,2.67,3.76],limestone);
  for(let i=0;i<6;i++)k.box([mid,54.38-i*.09,3.76+i*.38],[5.7,2.65-i*.18,.49],i%2?limestone:stone);
  balcony(k,3,55.59,6,3.55);
  balcony(k,L-.44,55.59,.86,3.55);
 });
 for(const [a,b,c,d] of [[-618.68,-36.79,-615.08,-27.6],[-635.01,-21.53,-638.1,-29.46]]){
  front(k,[a,b],[c,d],L=>{
   k.box([L/2,59,.09],[L,11.37,.24],plaster);
   for(const y of [55.5,59.64,64.45])k.box([L/2,y,.24],[L,.2,.52],limestone);
   for(const y of [57.57,61.77])for(const x of [L*.25,L*.75]){
    k.box([x,y,.26],[1.66,3.29,.23],stone);
    k.box([x,y,.4],[1.36,2.95,.1],glass);
   }
  });
 }
 // The high corner pavilion has a single broad opening on each storey.
 for(const [a,b,wide] of [
  [[-626.54,-19.88],[-633.53,-17.14],true],
  [[-628.21,-24.12],[-626.54,-19.88],false],
  [[-633.53,-17.14],[-635.19,-21.39],false]
 ] as const){
  front(k,[...a],[...b],L=>{
   const x=L/2,w=wide?3.3:1.77;
   k.box([x,60.49,.05],[L,15.26,.24],limestone);
   k.box([x,63.67,.16],[L,7.2,.18],0xd7b37f);
   for(let i=0;i<12;i++)k.box([x,54.76+i*.44,.21],[L,.417,.22],limestone);
   for(const y of [54.96,59.92,66.92,67.78,68.05])k.box([x,y,.29],[L+.32,.2,.75],cream);
   for(const [y,h] of [[55.36,3.94],[60.87,5.11]]){
    k.arch(x,y,.39,w,h);
    k.box([x,y+h/2,.48],[.098,h,.095],plaster);
    k.box([x,y+h-w/2,.48],[w,.11,.1],plaster);
   }
   if(wide){
    balcony(k,x,55.28,3.75,.94);
    balcony(k,x,60.76,4.26,1.42);
    k.box([x,69.21,-.55],[2.14,2.29,1.57],stone);
    k.box([x,69.12,.26],[1.39,1.9,.1],glass);
    k.box([x,69.12,.35],[.08,1.9,.11],cream);
    for(const s of [-1,1]){
     k.bar([x+s*1.3,70.32,.36],[x,70.95,.36],.12,cream,6);
     k.post([x+s*1.51,73.32,-3.39],.079,.026,1.42,iron,6);
     const stack=x+s*2.92;
     k.box([stack,69.71,-3.42],[.76,3.91,.8],stone);
     for(let j=0;j<5;j++)k.box([stack,69.54+j*.52,-3.42],[.79,.21,.83],cream);
     k.box([stack,71.83,-3.42],[.98,.23,1.03],limestone);
    }
   }
   k.fine(d=>{
    for(let i=.27;i<L;i+=.48)d.box([i,67.43,.41],[.19,.32,.49],stone);
    for(const u of [.69,L-.69]){
     d.box([u,63.43,.34],[.64,6.63,.26],cream);
     d.box([u,63.06,.48],[.43,4.59,.07],stone);
     d.box([u,66.51,.42],[.88,.32,.45],limestone);
    }
   });
  });
 }
}

// Faceted curtain wall between villa and hall. Each edge follows the measured octagons.
function institute(k:Kit){
 const edges:XY[]=[[-615.13,-44.59],[-616.41,-47.98],[-614.86,-51.56],[-611.21,-52.96],
  [-607.72,-51.37],[-606.02,-47.71],[-607.68,-43.98],[-611.49,-42.52],[-615.13,-44.59]];
 const south:XY[]=[[-611.98,-35.74],[-610.34,-32.11],[-606.8,-30.5],[-603.19,-31.95],
  [-601.63,-35.43],[-602.85,-38.98],[-606.51,-40.93],[-610.32,-39.47],[-611.98,-35.74]];
 for(const ring of [edges,south])for(let i=1;i<ring.length;i++){
  const [a,b]=ring===south?[ring[i],ring[i-1]]:[ring[i-1],ring[i]];
  front(k,a,b,L=>{
   k.box([L/2,54.21,.06],[L+.08,3.32,.22],slate);
   k.box([L/2,60.16,.08],[L+.09,8.95,.24],0x456172,'glass');
   for(const y of [55.78,58.61,61.54,64.61])k.box([L/2,y,.25],[L+.22,.18,.22],iron);
   for(const x of [0,L/2])k.box([x,60.16,.25],[.14,9,.21],slate);
  });
 }
 front(k,[-611.56,-29.24],[-615.17,-27.83],L=>{
  k.box([L/2,57.39,.13],[L,6.25,.31],glass,'glass');
  for(const x of [0,L/2,L])k.box([x,57.39,.32],[.14,6.25,.19],iron);
  k.box([L/2,58.07,1],[L+.22,.22,2],slate);
 });
 front(k,[-610.34,-32.11],[-611.56,-29.24],L=>{
  k.box([L/2,57.39,.12],[L,6.25,.34],glass);
  k.box([L/2,58.07,.32],[L,.17,.15],iron);
 });
}

function exhibition(k:Kit){
 const corners:XY[]=[[-600.44,-39.19],[-577.1,-48.26],[-583.02,-63.57],[-606.45,-54.52],[-600.44,-39.19]];
 for(let i=1;i<corners.length;i++)front(k,corners[i],corners[i-1],L=>{
  k.box([L/2,56.69,.05],[L+.17,13.32,.22],0xd6d5d1);
  k.box([L/2,63.38,.14],[L+.26,.13,.35],slate);
  if(i===1){
   for(let row=0;row<3;row++)for(let col=0;col<8;col++)
    k.box([5+col*1.86,63.49,-1.65-row*1.77],[1.81,.16,1.72],slate);
   for(const [x,y,w,h] of [[3.12,60.39,4.12,2.57],[12.1,57.19,2.51,3.59],[21.86,60.32,1.61,3.46],[17.44,54.16,3.14,3.04]]){
    k.box([x,y,.18],[w+.17,h+.17,.19],iron);
    k.box([x,y,.29],[w,h,.06],0x627885,'pane');
   }
  }
  // Leave the north mural blank beneath its projecting frame.
  if(i===3){
   k.box([L/2,63.22,1.67],[L,.32,3.45],plaster);
   for(const x of [.15,L-.15])k.box([x,58.32,1.67],[.3,10,3.45],plaster);
  }
 });
}

function park(k:Kit){
 // Widen only the forecourt. The mapped walk, steps, drive and mature
 // trees are already in the city layers.
 walk(k,[[-635,-15],[-628,-17.6],[-621,-19],[-614,-22],[-608,-26],[-601,-32],[-595,-37]],
  [4,5,6,8,7,6,4],0xa39b8d,.12,'solid',.8);
 const outline=k.g.water.find(r=>Math.hypot(r[0][0]+629.44,r[0][1]-14.34)<.1);
 if(outline){
  // A horizontal basin with a deep skirt to meet the descending garden.
  const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
  const bank=new T.ExtrudeGeometry(shape,{depth:1.65,bevelEnabled:false}).rotateX(-Math.PI/2);
  k.add(bank,[0,46.24,0],0x898679);
  k.add(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),[0,47.92,0],0x356761,'glass');
  for(let i=1;i<outline.length;i++){
   const [x,z]=outline[i-1],[a,b]=outline[i];
   k.bar([x,47.98,z],[a,47.98,b],.15,limestone,7);
  }
 }
 const bush=new T.SphereGeometry(1,7,5);
 for(const [x,z,r] of [[-631,20,1.45],[-629,22,1.2],[-626,23,1.1],[-623,22.6,.95],
  [-620,21.8,.89],[-628,-12,1.03],[-626,-12,1.31],[-624,-12,1.15],[-622,-12,.91]]){
  for(const dx of [-.56,.04,.6]){
   const dz=z+k.random()-.5;
   k.add(bush,[x+dx,k.height(x+dx,dz)+.22,dz],k.random()>.5?0x435835:0x526938,'leaves',
    [r*.87,r*(.36+k.random()*.34),r*.75]);
  }
 }
 // Open grille leaves beside the lodge, aligned with the drive.
 for(const s of [-1,1]){
  const x=-553+s*1.78,z=10.2-s*1.78;
  k.at([x,k.height(x,z),z],Math.PI/4,()=>{
   k.box([0,1.21,0],[.75,3.65,.75],limestone);
   k.box([0,2.95,0],[.96,.27,.96],cream);
   k.post([0,3.28,0],.33,.14,.44,stone,8);
   k.box([s*1.35,-.08,0],[2.09,1.13,.48],limestone);
   k.box([s*1.35,1.58,0],[2.09,.09,.09],iron);
   for(let j=0;j<12;j++)k.box([s*(.44+j*.17),1.17,0],[.055,1.42,.055],iron);
   for(const y of [.52,2.22])k.box([0,y,-1.46],[.09,.09,2.3],iron);
   for(let j=0;j<13;j++)k.box([0,1.46,-.42-j*.18],[.055,2.11,.055],iron);
  });
 }
}

export function ethno(k:Kit){
 villa(k);
 institute(k);
 exhibition(k);
 park(k);
}
