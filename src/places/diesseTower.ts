import * as T from 'three';
import {type Kit,type P,stone,cream,iron} from './kit';
import {clockHands} from './poste';

// Measured square and eaves of ID_204BD7. Rounded hoods and dials are
// reconstructed in elevation. Each face shares the same painted chapter ring.
const centre:P=[-33.027,0,-140.651],height=36.69;
const faces=[0,1,2,3].map(i=>Math.atan2(.6809,.7325)+i*Math.PI/2);
function chapterRing(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=768;
 const c=canvas.getContext('2d')!;
 c.translate(384,384);
 for(const [r,color] of [[384,'#eed392'],[378,'#201e1c'],[286,'#edc065'],[280,'#8b2b20']] as const){
  c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
 }
 c.font='bold 59px Georgia, serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffdd86';
 for(const numeral of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){
  c.fillText(numeral,0,-327,139);
  for(let i=0;i<5;i++){
   c.fillRect(-2,-375,4,i?9:15);
   c.rotate(Math.PI/30);
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map});
}
export function diesseClocks(){
 const material=chapterRing(),disc=new T.CircleGeometry(2.42,64);
 return faces.map(yaw=>{
  const clock=clockHands(0xffce63);
  const dial=new T.Group();
  dial.name='Tour de Diesse · clock';
  dial.position.set(...centre);dial.rotation.y=yaw;
  const face=new T.Mesh(disc,material);
  face.position.set(0,height,3.64);
  clock.dial.scale.set(1.73,1.73,1);
  clock.dial.position.set(0,height,2.92);
  dial.add(face,clock.dial);
  return {dial,setTime:clock.setTime};
 });
}
export function diesseTower(k:Kit){
 for(const yaw of faces)k.at(centre,yaw,()=>{
  const hood=new T.Shape();
  hood.moveTo(-3.39,33.4);hood.lineTo(3.39,33.4);
  hood.absarc(0,37.74,3.39,0,Math.PI,false);hood.closePath();
  k.add(new T.ExtrudeGeometry(hood,{depth:.24,bevelEnabled:false}),[0,0,3.35],0xcda975);
  k.add(new T.TorusGeometry(3.38,.154,7,32,Math.PI),[0,37.74,3.62],iron);
  k.add(new T.TorusGeometry(2.48,.126,7,48),[0,height,3.61],cream);
  k.add(new T.SphereGeometry(.155,10,7),[0,height,3.84],0xdeaf53);
  for(const y of [28.68,33.39]){
   k.box([0,y,3.47],[7.24,.24,.49],stone);
   k.box([0,y+.17,3.54],[7.39,.132,.49],cream);
  }
  for(const s of [-1,1]){
   k.arch(s*1.37,29.27,3.45,1.27,3.43,false,0x7e613e);
   k.arch(s*1.37,29.31,3.53,1,3.2,false,0x997749);
   k.box([s*3.08,31,3.44],[.45,4.4,.29],stone);
   k.box([s*3.14,36,3.56],[.25,4.78,.24],cream);
  }
  for(const y of [15.6,21.1,26.33]){
   k.box([0,y-.37,3.39],[6.8,5.54,.074],0xc9ad80);
   k.box([0,y,3.42],[.64,1.52,.27],stone);
   k.box([0,y,3.58],[.31,1.19,.08],0x382d25);
   k.box([0,y-.72,3.57],[.89,.19,.39],cream);
  }
  k.post([3.36,38.72,3.36],.12,.028,2.03,iron,8);
  k.add(new T.SphereGeometry(.18,8,6),[3.36,39.22,3.36],iron);
 });
}
