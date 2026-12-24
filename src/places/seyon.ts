import * as T from 'three';
import {type Kit,cream,stone,iron,glass,oak} from './shared/kit';
import {front,sash} from './shared/craft';
import {walk} from './shared/ground';

// Endpoints of street-facing swissBUILDINGS3D wall charts, with eave heights.
// Shorter segments on long charts break the shopfronts into separate units.
const walls=[
 [18.75,-141.95,19.67,-138.05,19.9],[19.67,-138.05,20.84,-133.05,22.47],
 [20.84,-133.05,21.81,-128.84,19.95],[21.81,-128.84,25.05,-115.19,24.55],
 [25.05,-115.19,27.9,-103,22.84],[27.9,-103,30.77,-91.08,22.77],
 [31.35,-84.93,33.13,-69.59,21.34],[33.13,-69.59,34.01,-61.26,23.9],
 [34.01,-61.26,34.45,-52.04,22.55],[34.54,-51.97,35.22,-46.27,19.72],
 [35.52,-46.29,36.31,-38.93,19.88],[36.31,-38.93,37.75,-20.74,23.49],
 [37.75,-20.74,38.78,-8.85,19.08],
 [31.22,-140.21,30.03,-146.16,24.18],[35.39,-116.64,30.66,-139.03,24.06],
 [37.15,-107.86,35.52,-116,24.05],[38.67,-100.65,37.15,-107.86,23.98],
 [44.25,-73.69,42.31,-83.19,20.97],[48.25,-53.56,45.65,-67.29,20.45],
 [52.65,-29.34,48.25,-53.56,21.32],[54.74,-18.5,52.65,-29.34,20.98],
 [57.45,-2.39,55.15,-16.24,21.19]
];
const plaster=[0xe5c396,0xd9b7a2,0xefdcb9,0xd8ceba,0xd8a376,0xe4d3b4,0xe9d6bb];
const fabric=[0x304d46,0x933c32,0x344766,0x815032,0x416053,0x873b43];
const brass=0xd0a568;

// Reuse a curved canvas hem across the striped awnings. The plane is
// double sided, with fewer faces than a box for each stripe.
const hem=new T.Shape();
hem.moveTo(-.5,0);hem.lineTo(.5,0);hem.lineTo(.5,-.16);
hem.quadraticCurveTo(0,-.34,-.5,-.16);hem.closePath();
const valance=new T.ShapeGeometry(hem,6);

function display(k:Kit,x:number,w:number,paint:number,shop:number){
 const floor=.42;
 k.box([x,1.77,.28],[w,3.13,.27],paint);
 k.box([x,1.92,.43],[w-.24,2.44,.08],glass);
 k.box([x,2.92,.54],[w-.27,.063,.16],brass,'pane');
 k.box([x,floor,.48],[w,.29,.45],stone);
 k.box([x,.745,.56],[w-.25,.12,.29],cream);
 const n=Math.max(1,Math.floor((w-.38)/.65));
 for(let j=0;j<n;j++){
  const u=x+(j-(n-1)/2)*(w-.32)/n;
  if(shop%3===0){
   // Hanging garments on a rail.
   const c=fabric[(shop+j)%fabric.length];
   k.bar([u,2.41,.57],[u,2.21,.57],.017,brass);
   k.post([u,1.77,.571],.268,.171,.91,c,6);
   k.box([u,2.09,.56],[.51,.21,.11],c);
  }else if(shop%3===1){
   for(const h of [1.08,1.68,2.28]){
    k.box([u,h,.594],[.6,.061,.25],oak);
   for(const dx of [-.16,0,.16]){
    const size=.19+k.random()*.21;
    k.box([u+dx,h+.034+size/2,.566],[.135,size,.12],[brass,cream,0xaa5742,0x81989b][Math.floor(k.random()*4)]);
   }
   }
  }else{
   k.box([u,1.02,.576],[.46,.45,.22],cream);
   k.add(new T.TorusGeometry(.175,.029,5,14),[u,1.41,.579],brass);
  }
 }
 for(const d of [-1,1])k.box([x+d*(w/2-.084),1.76,.633],[.103,3.16,.16],paint);
 k.box([x,2.49,.66],[w-.15,.061,.12],paint);
 // Brass glazing bars and a recessed timber kick panel.
 k.box([x,.405,.713],[w-.22,.18,.047],oak);
 k.box([x,.542,.732],[w-.19,.032,.052],brass);
 for(let i=1;i<Math.ceil(w/1.22);i++){
  const u=x+w*(i/Math.ceil(w/1.22)-.5);
  k.box([u,2.71,.62],[.036,.402,.06],brass);
 }
}
export {walls as seyonWalls};
function shopfront(k:Kit,L:number,id:number){
 const paint=fabric[id%fabric.length],door=1.39,w=(L-door-.44)/2;
 k.box([L/2,1.65,.165],[L,3.85,.2],paint);
 for(const s of [-1,1])display(k,L/2+s*(door+w)/2,w,paint,id);
 k.box([L/2,1.54,.327],[door-.18,2.88,.13],oak);
 k.box([L/2,1.65,.41],[door-.4,2.14,.06],glass,'pane');
 k.box([L/2+.39,1.45,.498],[.044,.51,.06],brass);
 k.box([L/2,3.48,.382],[L,.45,.47],paint);
 for(const x of [.17,L-.17,(L-door)/2,(L+door)/2]){
  k.box([x,1.66,.589],[.172,3.11,.207],paint);
  k.box([x,1.66,.701],[.034,2.71,.023],brass);
  for(const y of [.238,3.105])k.box([x,y,.6],[.25,.142,.28],cream);
 }
 for(const s of [-1,1]){
  const x=L/2+s*(door+w)/2;
  k.box([x,2.46,.642],[w-.26,.067,.09],0xffde9b,'lamp');
  k.box([x,.55,.61],[w-.14,.19,.33],paint);
 }
 for(const h of [3.22,3.71])k.box([L/2,h,.56],[L,.063,.19],brass);
 if(id%4!==2){
  const count=Math.ceil(L/.45);
  for(let i=0;i<count;i++){
   const c=id%3!==0&&i%2?cream:paint,u=(i+.5)*L/count;
   k.add(new T.BoxGeometry(L/count,.067,1.58).rotateX(.293),[u,3.01,1.21],c);
   k.add(valance,[u,2.787,1.966],c,'solid',[L/count,1,1]);
  }
  for(const u of [.19,L-.19])k.bar([u,2.14,.66],[u,2.76,1.93],.038,iron);
 }
 // Projecting enamel sign with a simple gilded motif.
 const x=.58;
 k.box([x,4.61,.98],[.074,.087,1.62],iron);
 k.bar([x,4.12,.22],[x,4.61,1.15],.034,iron);
 k.post([x,4.43,1.33],.031,.031,.45,iron,6);
 k.at([x,3.95,1.33],Math.PI/2,()=>{
  k.add(new T.CylinderGeometry(.45,.45,.104,28).rotateX(Math.PI/2),[0,0,0],paint);
  for(const s of [-1,1]){
   k.add(new T.TorusGeometry(.386,.023,5,24),[0,0,.06*s],brass);
   const z=.092*s;
   if(id%3===0){
    // Tailor's shears.
    for(const d of [-1,1]){
     k.add(new T.TorusGeometry(.071,.019,6,18),[d*.088,-.151,z],cream);
     k.bar([d*.079,-.102,z],[-d*.132,.218,z],.023,cream,6);
    }
    k.add(new T.SphereGeometry(.037,8,5),[0,.023,z],brass);
   }else if(id%3===1){
    for(const d of [-1,1]){
     k.add(new T.BoxGeometry(.194,.305,.019).rotateZ(d*.132),[d*.116,0,z],cream);
     for(const y of [-.066,.01,.083])k.add(new T.BoxGeometry(.127,.013,.008).rotateZ(d*.132),[d*.116,y,z+.017*s],paint);
    }
   }else{
    k.add(new T.TorusGeometry(.147,.034,6,22),[0,-.052,z],cream);
    k.add(new T.CircleGeometry(.092,5),[0,.161,z],brass);
   }
  }
 });
}
export function shoppingStreet(k:Kit,fronts:number[][],custom?:(k:Kit,length:number,index:number)=>boolean){
 for(const [i,[a,b,c,d,top,style=i]] of fronts.entries())front(k,[a,b],[c,d],L=>{
  const y=k.height((a+c)/2,(b+d)/2)+.23;
  k.box([L/2,(top+y)/2-.35,.046],[L,top-y+.7,.164],plaster[i%plaster.length]);
  for(const h of [y+3.92,top-.37])k.box([L/2,h,.203],[L,.22,.39],stone);
  const bays=Math.max(1,Math.round(L/3.06)),floors=Math.floor((top-y-3.92)/3.02);
  for(let f=0;f<floors;f++){
   const h=y+3.92+(f+.5)*(top-y-3.92)/floors;
   for(let j=0;j<bays;j++){
    const u=L*(j+.5)/bays;
    sash(k,u,h,.164,1.15,1.89,i%3===1&&L/bays>2.75?fabric[i%6]:0);
    if(f===0&&i%2===0){
     k.box([u,h-.96,.53],[1.82,.15,.94],stone);
     k.box([u,h-.021,.937],[1.69,.068,.071],iron);
     for(let v=-.8;v<.85;v+=.16)k.box([u+v,h-.49,.939],[.03,.91,.044],iron);
    }
   }
  }
  if(custom){
   let done=false;
   k.at([0,y,0],0,()=>{done=custom(k,L,i);});
   if(done)return;
  }
  const shops=Math.max(1,Math.round(L/7.85));
  for(let j=0;j<shops;j++)k.at([L*j/shops,y,0],0,()=>shopfront(k,L/shops,style+j));
 });
}
function cycleStand(k:Kit,x:number,z:number,yaw:number,paint:number){
 k.at([x,k.height(x,z)+.225,z],yaw,()=>{
  for(const u of [-.38,.38])k.post([u,.39,-.13],.027,.027,.78,iron,6);
  k.bar([-.38,.78,-.13],[.38,.78,-.13],.027,iron,6);
  for(const u of [-.54,.54]){
   k.add(new T.TorusGeometry(.321,.026,5,18),[u,.347,0],0x222526);
   for(let j=0;j<4;j++){
    const a=j*Math.PI/4,dx=.31*Math.cos(a),dy=.31*Math.sin(a);
    k.bar([u-dx,.347-dy,0],[u+dx,.347+dy,0],.006,0xaaa99e,3);
   }
  }
  for(const [a,b,c,d] of [[-.54,.347,-.04,.3],[-.54,.347,-.17,.79],[-.04,.3,-.19,.91],
   [-.16,.76,.36,.79],[-.04,.3,.36,.74],[.54,.347,.31,1.02]])
   k.bar([a,b,0],[c,d,0],.024,paint,5);
  k.box([-.2,.91,0],[.245,.068,.135],oak);
  k.bar([.31,1.02,-.245],[.31,1.02,.245],.022,iron);
 });
}

export function seyon(k:Kit){
 shoppingStreet(k,walls);
 // Keep the centre clear for pedestrians. Small fittings are local to this view.
 k.fine(local=>{
  cycleStand(local,36.9,-58,1.72,0x965341);
  cycleStand(local,37.58,-58,1.72,0x386172);
  local.bench(43.48,k.height(43.48,-53.8)+.225,-53.8,-1.4);
  for(const [x,z] of [[38.6,-47],[45.2,-48],[34.3,-77],[40.3,-78]]){
   const y=k.height(x,z)+.225;
   local.post([x,y+.39,z],.088,.071,.78,iron,8);
   local.post([x,y+.7,z],.078,.078,.054,cream,8);
   local.post([x,y+.803,z],.082,.05,.055,iron,8);
  }
 });
 for(const [i,[a,b,c,d,top]] of walls.entries())front(k,[a,b],[c,d],L=>{
  const base=k.height((a+c)/2,(b+d)/2)+.23;
  const count=Math.max(1,Math.round(L/3.06)),floors=Math.floor((top-base-3.92)/3.02);
  k.bar([L-.146,base,.294],[L-.146,top-.041,.294],.063,0x655b4b);
  for(let y=base+.62;y<top-.45;y+=2.14)k.box([L-.146,y,.292],[.167,.046,.178],iron);
  if(i%2||!floors)return;
  const y=base+3.92+.5*(top-base-3.92)/floors;
  for(let j=0;j<count;j++){
   const x=L*(j+.5)/count;
   for(const d of [-1,1]){
    k.bar([x+d*.81,y-.895,.91],[x+d*.81,y-1.49,.211],.057,iron,6);
    k.box([x+d*.812,y-.03,.576],[.069,.062,.751],iron);
    for(let m=0;m<2;m++)
     k.add(new T.TorusGeometry(.151,.017,5,14),[x+d*(.162+.336*m),y-.45,.974],iron);
   }
   if((i+j)%3===1)continue;
   k.box([x,y-.134,1.045],[1.26,.196,.296],0x9e593b);
   for(let n=0;n<9;n++){
    const u=x+(n-4)*.136;
    k.add(new T.IcosahedronGeometry(.131),[u,y+.025,1.06],n%2?0x3c6239:0x527337,'leaves');
    k.add(new T.IcosahedronGeometry(.079),[u,y+.125+.047*Math.cos(n*2.2),1.12],(i+j)%4?0xbd2942:cream,'leaves');
   }
  }
 });
 for(const [a,b,c,d] of [[35.76,-40.3,50.11,-42.5],[33.2,-67.3,45.8,-69.6],[27,-106,37.3,-108.6]]){
  const x=(a+c)/2,z=(b+d)/2,h=k.height(x,z)+5.89;
  const path=new T.QuadraticBezierCurve3(new T.Vector3(a,h+.67,b),new T.Vector3(x,h-.67,z),new T.Vector3(c,h+.67,d));
  k.add(new T.TubeGeometry(path,16,.018,5),[0,0,0],iron);
  k.post([x,h-.151,z],.039,.034,.302,iron);
  k.post([x,h-.386,z],.335,.094,.194,iron,12);
  k.post([x,h-.526,z],.211,.278,.125,cream,12,'lamp');
 }
 // Taper the paving and both drainage channels through the same stations.
 const line=[[22,-149,3.31],[36,-88,3.44],[41,-51,4.14],[48,0,5.44]];
 walk(k,line.map(([x,z])=>[x,z]),[11.92,12.9,15.3,16.91],0xb6ab99,.223);
 for(const side of [-1,1]){
  for(const s of [-.22,0,.22])
   walk(k,line.map(([x,z,u])=>[x+side*u+s,z]),s===0?.32:.064,s===0?0x807a71:cream,s===0?.251:.262);
 }
 for(const [x,z] of [[37,-70],[43.3,-60],[37.8,-54],[46.1,-42],[40,-33],[49,-21],[31,-112],[26,-125]]){
  const y=k.height(x,z)+.25;
  k.post([x,y+.35,z],.31,.42,.71,0x906249,10);
  k.post([x,y+.93,z],.057,.039,.64,oak,7);
  for(let j=0;j<7;j++){
   const a=j*2.4,r=.31*Math.sin(j*.51);
   k.add(new T.IcosahedronGeometry(.363,1),[x+Math.cos(a)*r,y+1.34+j*.102,z+Math.sin(a)*r],j%2?0x466135:0x57723d,'leaves');
  }
 }
 for(const [x,z] of [[35.5,-79],[43.2,-65],[38.3,-48],[48,-27],[30,-97],[33,-118]])k.lamp(x,k.height(x,z)+.24,z,4.58);
}
