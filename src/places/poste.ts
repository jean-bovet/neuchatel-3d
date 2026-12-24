import * as T from 'three';
import {type Kit,cream,stone,iron,glass,oak} from './shared/kit';
import {front,sash,cafe} from './shared/craft';
import {strip} from './shared/ground';

const ochre=0xd0a469,copper=0x5b8b79,slate=0x464b4d;

export function postalClock(){
 const clock=clockHands();
 clock.dial.name='Hôtel des Postes · clock hands';
 clock.dial.rotation.y=Math.atan2(-7.6,5);
 clock.dial.position.set(263.3,22.86,-52.4);
 return clock;
}

export function clockHands(){
 const dial=new T.Group();
 const face=new T.MeshBasicMaterial({color:0x172221});
 function hand(length:number,width:number,z:number){
  const mesh=new T.Mesh(new T.BoxGeometry(width,length,.06).translate(0,length/2,0),face);
  mesh.position.z=z;dial.add(mesh);return mesh;
 }
 const minute=hand(1.07,.087,.8),hour=hand(.76,.136,.89);
 return {dial,setTime(h:number){
  minute.rotation.z=-2*Math.PI*(h%1);
  hour.rotation.z=-Math.PI*(h%12)/6;
 }};
}

function cornice(k:Kit,w:number,y:number){
 for(const [dy,h,d] of [[-.61,.19,.55],[0,.29,.96],[.25,.18,1.14]])
  k.box([w/2,y+dy,.22],[w+.18,h,d],stone);
 for(let x=.34;x<w;x+=.64)k.box([x,y-.31,.46],[.26,.4,.45],ochre);
}
function portal(k:Kit,x:number){
 k.arch(x,5.2,.43,2.92,5.16);
 for(const dx of [-.68,.68])k.box([x+dx,7.09,.52],[.086,3.83,.12],oak);
 k.box([x,8.92,.54],[2.92,.13,.14],cream);
 k.fine(d=>{
  for(let i=1;i<8;i++){
   const a=i*Math.PI/8;
   d.bar([x,8.92,.58],[x+1.43*Math.cos(a),8.92+1.43*Math.sin(a),.58],.036,iron,5);
  }
  for(const s of [-1,1])d.box([x+s*1.55,8.91,.56],[.58,.21,.52],stone);
 });
 for(let i=0;i<13;i++){
  const a=i*Math.PI/12;
  k.add(new T.BoxGeometry(.37,.33,.29).rotateZ(a),[x+1.64*Math.cos(a),8.9+1.64*Math.sin(a),.46],i%2?stone:ochre);
 }
}
function bays(k:Kit,L:number,count:number,high:boolean){
 const step=L/count;
 k.box([L/2,13.48,.08],[L,18.22,.25],ochre);
 for(let j=0;j<35;j++)k.box([L/2,5+j*.48,.226],[L,.028,.05],0xaa8153);
 for(let j=0;j<6;j++)k.box([L/2,4.62+j*.44,.241],[L,.401,.23],0xd2c8b6);
 for(const y of [11.38,19.98,21.1])k.box([L/2,y,.31],[L,.18,.51],stone);
 cornice(k,L,22.2);
 for(let i=0;i<count;i++){
  const x=(i+.5)*step;
  portal(k,x);
  sash(k,x,14.53,.35,2.38,3.59);
  sash(k,x,18.67,.35,2.33,1.91);
  for(const dx of [-.45,.45])k.box([x+dx,18.67,.58],[.12,2,.12],cream);
  k.box([x,12.56,.65],[2.95,.24,.76],stone);
  for(let u=-1.2;u<=1.2;u+=.2)k.box([x+u,13.07,.99],[.044,.88,.05],iron);
  k.box([x,13.5,.99],[2.61,.062,.061],iron);
  k.fine(d=>{
   d.add(new T.TorusGeometry(1.26,.105,5,18,Math.PI).scale(1,.38,1),[x,16.39,.61],stone);
   for(let j=-2;j<=2;j++)
    d.add(new T.TorusGeometry(.21,.021,4,10).scale(1,1.57,1),[x+j*.49,13.07,1.03],iron);
  });
  k.add(new T.IcosahedronGeometry(.34,1).scale(1,1.18,.73),[x,16.76,.52],cream);
  const u=i*step+.12;
  k.box([u,16,.31],[.41,8.92,.34],stone);
  k.box([u,20.36,.42],[.79,.42,.63],cream);
  if(high){
   k.box([x,23.78,-.52],[1.67,2.38,1.45],slate);
   sash(k,x,23.61,.23,1.14,1.46);
   for(const s of [-1,1])k.bar([x+s,24.91,.34],[x,25.33,.34],.099,stone);
  }
 }
}
function tower(k:Kit,L:number){
 const m=L/2;
 k.box([m,19.47,.137],[L,29.71,.37],ochre);
 for(let j=0;j<58;j++)k.box([m,5+j*.49,.336],[L,.034,.05],0xb08a59);
 for(const s of [-1,1]){
  for(let j=0;j<48;j++)k.box([m+s*(m-.48),5.35+j*.55,.37],[j%2?.93:.74,.515,.38],j<4?cream:stone);
  k.arch(m+s*.55,11.7,.4,.89,1.53);
 }
 portal(k,m);
 k.box([m,7.05,.61],[2.86,3.71,.19],0x382c28);
 for(const s of [-1,1]){
  const x=m+s*.71;
  k.box([x,7.57,.73],[1.18,2.18,.08],glass);
  k.box([x,5.99,.72],[1.13,.66,.07],oak);
  for(const q of [-1,0,1])k.box([x+q*.31,7.58,.79],[.046,2.19,.065],iron);
  k.box([m+s*.15,6.98,.83],[.076,.72,.12],0xc6a161);
 }
 for(let j=0;j<=18;j++){
  const a=j*Math.PI/18;
  k.add(new T.BoxGeometry(j===9?.86:.55,.312,.53).rotateZ(a),
   [m+1.98*Math.cos(a),8.9+1.98*Math.sin(a),.56],j%2?stone:0xdfbd87);
 }
 for(let i=0;i<3;i++)k.box([m,4.96+.124*i,1.77-.43*i],[5,.19,1.62],cream);
 for(const y of [11.14,13.71,25.43,26.55,31.81])k.box([m,y,.44],[L+.12,.25,.65],stone);
 k.arch(m,14.12,.47,3.13,10.32,false,glass);
 for(const h of [15.32,17.41,19.5,21.59])k.box([m,h,.565],[3.15,.125,.12],cream);
 for(const dx of [-.58,.58])k.box([m+dx,17.83,.55],[.092,7.45,.123],cream);
 // Hands are separate so the clock follows the time control.
 k.add(new T.CircleGeometry(1.34,48),[m,22.86,.64],cream,'pane');
 k.add(new T.TorusGeometry(1.31,.115,8,48),[m,22.86,.68],iron);
 k.add(new T.TorusGeometry(1.51,.094,6,48),[m,22.86,.64],stone);
 for(let i=0;i<60;i++){
  const a=Math.PI*i/30;
  k.add(new T.BoxGeometry(.028,.08,.041).rotateZ(-a),[m+1.21*Math.sin(a),22.86+1.21*Math.cos(a),.71],iron);
 }
 for(const s of [-1,1]){
  k.box([m+s*1.78,19.42,.49],[.32,10.54,.44],stone);
  for(let j=0;j<9;j++){
   const a=j*.35;
   k.add(new T.SphereGeometry(.22,7,5).scale(1,1.72,.8).rotateZ(s*a),
    [m+s*(1.94+.31*Math.sin(a)),24.32-j*.244,.72],stone);
  }
 }
 for(let i=0;i<12;i++){
  const a=Math.PI*i/6;
  k.add(new T.BoxGeometry(.066,.223,.07).rotateZ(-a),[m+1.11*Math.sin(a),22.86+1.11*Math.cos(a),.71],iron);
 }
 k.add(new T.SphereGeometry(.115,10,8),[m,22.86,.88],iron);
 for(const x of [m-1.66,m,m+1.66]){
  k.arch(x,27.46,.46,1.08,2.7);
  for(let i=0;i<9;i++)k.box([x,27.62+i*.23,.52],[1,.064,.14],iron);
 }
 for(let i=-3;i<=3;i++){
  const x=m+i*1.09;
  k.box([x,31.63,.68],[.49,1.46,.84],stone);
  k.box([x,32.11,.86],[.68,.37,.91],cream);
 }
 cornice(k,L,32.84);
 k.box([m,34.08,.34],[L+.2,.41,.73],stone);
}
export function poste(k:Kit){
 for(const [a,b,c,d,n,roof] of [
  [262.03,-56.97,254.9,-67.66,2,1],[273.85,-39.22,267.3,-49.05,2,1],
  [286.74,-47.81,273.85,-39.22,3,0],[328.9,-75.89,315.84,-67.19,3,0],
  [315.51,-67.69,286.41,-48.3,7,0],[309.95,-104.34,328.9,-75.89,7,0],
  [254.9,-67.66,267.79,-76.25,3,0],[268.63,-74.98,297.73,-94.37,7,1],
  [296.89,-95.64,309.95,-104.34,3,0]
 ])front(k,[a,b],[c,d],L=>bays(k,L,n,!!roof));
 front(k,[265.8,-48.6],[260.8,-56.2],L=>tower(k,L));
 k.at([267.1,0,-54.6],.588,()=>{
  k.post([0,35.52,0],3.59,3.25,2.47,slate,8);
  for(let i=0;i<8;i++)k.at([0,0,0],(i+.5)*Math.PI/4,()=>{
   for(const u of [-.74,0,.74])k.box([u,35.77,3.19],[.51,1.15,.13],glass,'pane');
  });
  k.post([0,36.91,0],3.63,3.63,.32,copper,8);
  k.post([0,37.59,0],3.63,2.71,1.08,copper,8);
  k.post([0,38.42,0],2.71,.51,.6,copper,8);
  k.post([0,40.65,0],.092,.042,4.5,iron);
  for(let i=0;i<4;i++)k.add(new T.TorusGeometry(.67,.044,5,20).rotateY(i*Math.PI/4),[0,39.59,0],iron);
  k.box([.39,42.06,0],[.84,.32,.05],copper);
 });
 strip(k,[250,-67],[271,-35],9.4,0xb0a58e,.16);
 strip(k,[247,-65],[267,-35],.31,0xe0cfab,.197);
 strip(k,[275,-35],[325,-68],6.7,0xafaa98,.137);
 for(const [x,z] of [[258,-55],[265,-45]])k.lamp(x,k.height(x,z)+.18,z,4.28);
}

// Paving bands, benches and planting aligned to the orthophoto in LV95.
export function portplace(k:Kit){
 strip(k,[318,-90],[419,-154],37,0xb5afa3,.134);
 for(let j=0;j<14;j++){
  const x=320+j*7.16,z=-108-j*4.54;
  strip(k,[x,z],[x+19.64,z+30.98],.16,0xd3cabb,.165);
 }
 for(let j=0;j<10;j++){
  const x=350+j*7.25,z=-85-j*4.58;
  strip(k,[x,z],[x-4.76,z-7.48],1.23,0x918b7e,.19);
  for(const d of [1.54,5.16]){
   const a=x-d*.536,b=z-d*.844;
   k.at([a,k.height(a,b)+.21,b],-1.005,()=>{
    k.box([0,.22,0],[3.49,.44,.92],0xa4a196);
    for(let i=-2;i<=2;i++)k.box([0,.47,i*.174],[3.54,.07,.15],oak);
   });
  }
 }
 for(const [x,z] of [[281,-34],[288,-38],[294,-42],[300,-46],[306,-50],[311,-53],[376,-97],[382,-101],[389,-105],[395,-109],[401,-113],[410,-118],[356,-136],[369,-143],[397,-162]]){
  k.trees.push([x,z,2.43]);
 }
 for(const [x,z] of [[337,-115],[342,-119],[347,-122]])cafe(k,x,z,2.24,cream);
 for(let i=0;i<7;i++){
  const x=338+i*12.53,z=-70-i*8.04;
  k.lamp(x,k.height(x,z)+.16,z,5.6);
 }
}
