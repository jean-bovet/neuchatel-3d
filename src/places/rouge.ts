import * as T from 'three';
import {type Kit,cream,iron,oak} from './kit';
import {front} from './craft';
import {strip} from './ground';
import {postalClock} from './poste';

const red=0xae4c35,rust=0x7e3026,light=0xd06b4d,slate=0x202c43;
const faces=[
 [954.7,-451.8,952.1,-457.6],[962.2,-453.4,956.3,-450.8],
 [959.9,-461.1,962.5,-455.2],[952.3,-459.4,958.1,-462]
];
export function basilicaClocks(){
 return faces.map(([a,b,c,d])=>{
  const clock=postalClock();
  clock.dial.name='Notre-Dame · clock hands';
  clock.dial.rotation.y=Math.atan2(d-b,a-c);
  clock.dial.position.set((a+c)/2,40.02,(b+d)/2);
  clock.dial.scale.setScalar(1.31);
  return clock;
 });
}
function lancet(k:Kit,x:number,y:number,z:number,w:number,h:number,fill:number){
 const half=w*.5,shoulder=h-w*.68;
 const shape=new T.Shape();
 shape.moveTo(-half,0);shape.lineTo(-half,shoulder);
 shape.quadraticCurveTo(-half,shoulder+.38*w,0,h);
 shape.quadraticCurveTo(half,shoulder+.38*w,half,shoulder);
 shape.lineTo(half,0);
 k.add(new T.ShapeGeometry(shape,12),[x,y,z],fill);
 const curve=new T.CatmullRomCurve3(shape.getPoints(12).map(p=>new T.Vector3(p.x,p.y,0)));
 for(const [dz,r,c] of [[.06,.167,rust],[.184,.091,light]])
  k.add(new T.TubeGeometry(curve,48,r,6),[x,y,z+dz],c);
}
function tracery(k:Kit,x:number,y:number,width:number,height:number){
 const r=width*.164;
 lancet(k,x,y,.21,width,height,rust);
 for(const d of [-1,1]){
  const u=x+d*width*.237;
  lancet(k,u,y+.13,.43,width*.42,height-width*.48,slate);
  for(let j=1;j<5;j++)k.box([u,y+j*(height-width*.61)/5,.53],[width*.405,.059,.074],iron);
 }
 k.box([x,y+.04,.39],[width+.57,.23,.78],red);
 const cy=y+height-width*.31;
 k.add(new T.CircleGeometry(r,24),[x,cy,.475],slate);
 k.add(new T.TorusGeometry(r,.094,7,24),[x,cy,.58],light);
 for(let i=0;i<4;i++)k.add(new T.TorusGeometry(.34*r,.048,5,12),[x+Math.cos(i*Math.PI/2)*r*.45,cy+Math.sin(i*Math.PI/2)*r*.45,.582],red);
}
function elevation(k:Kit,L:number,bays:number){
 for(let j=0;j<bays;j++)tracery(k,L*(j+.5)/bays,8.1,Math.min(3.45,L/bays*.51),12.8);
 for(let j=0;j<=bays;j++){
  const u=L*j/bays;
  k.box([u,12.9,.39],[.67,16.4,.91],red);
  k.box([u,8.09,.86],[.89,6.74,.69],light);
  k.add(new T.BoxGeometry(.98,.34,1.71).rotateX(.34),[u,11.38,.53],red);
  k.box([u,21.13,.47],[.83,.36,1.13],light);
 }
 for(const h of [5.52,7.7,22.58,23.31])k.box([L/2,h,.24],[L,.272,.62],red);
 for(let t=.24;t<L;t+=.64)k.box([t,22.95,.37],[.19,.53,.41],rust);
}
export function rouge(k:Kit){
 for(const [a,b,c,d] of faces)front(k,[a,b],[c,d],L=>{
  const x=L/2;
  for(const h of [36.52,37.49,42.58,44.14,52.86,54.34])k.box([x,h,.24],[L+.48,.24,.73],red);
  for(const u of [.16,L-.16]){
   k.box([u,45.31,.265],[.5,17.28,.71],red);
   k.box([u,40.02,.551],[.27,5.06,.47],light);
  }
  lancet(k,x,44.43,.12,1.95,6.42,0x352a29);
  for(let j=0;j<15;j++)k.box([x,44.64+j*.347,.306],[j>12?1.38:1.82,.148,.2],0x635847);
  k.box([x,40.02,.38],[5.19,5.19,.39],red);
  for(const h of [37.55,42.49])k.box([x,h,.601],[5.5,.24,.45],light);
  k.add(new T.CircleGeometry(1.86,48),[x,40.02,.742],cream,'pane');
  k.add(new T.TorusGeometry(1.87,.081,8,48),[x,40.02,.801],iron);
  for(let j=0;j<12;j++){
   const t=j*Math.PI/6;
   k.add(new T.BoxGeometry(.144,.394,.054).rotateZ(-t),[x+1.51*Math.sin(t),40.02+1.51*Math.cos(t),.855],iron);
  }
 });
 for(const [a,b,c,d] of [[962.8,-453.6,956.5,-450.9],[954.7,-451.8,952.1,-457.6],[952.5,-460.1,958.1,-462.6]]){
  front(k,[a,b],[c,d],L=>{
   lancet(k,L/2,27.06,.18,3.03,6.87,0x7e352c);
   for(const u of [.11,L-.11])k.box([u,30.73,.21],[.53,11.7,.56],red);
   for(const y of [25.49,35.11,36.13])k.box([L/2,y,.33],[L+.12,.29,.72],light);
   for(let i=0;i<8;i++)k.add(new T.BoxGeometry(.29,.29,.16).rotateZ(.785),[L*(i+.5)/8,35.63,.51],rust);
  });
 }
 for(const [a,b,c,d,n] of [
  [986.4,-458.9,964.7,-449.2,4],[957,-466.8,978.7,-476.4,4],
  [1008.9,-468.8,1004.2,-466.7,1],[1005.5,-462,989.9,-454.3,3],
  [1011.9,-475.5,1008.9,-468.8,1],[1008.8,-483.7,1012.1,-476,1],
  [1001.1,-486.3,1008.8,-483.7,1],[977.9,-481.3,992.9,-488,3]
 ])front(k,[a,b],[c,d],L=>elevation(k,L,n));
 front(k,[961.4,-452.4],[957.4,-450.6],L=>tracery(k,L/2,8.16,3.39,13.3));
 front(k,[955.2,-450.3],[952.7,-456],L=>{
  lancet(k,L/2,9.3,.31,3.4,8.8,slate);
  lancet(k,L/2,5,.49,3.81,5.79,oak);
  for(const s of [-1,1]){
   k.box([L/2+s*.84,6.7,.58],[1.5,3.3,.14],0x492b21);
   k.post([L/2+s*2.27,7.36,.63],.182,.18,4.83,0xb9ae9d);
  }
 });
 k.at([957.23,0,-456.17],.414,()=>{
  k.box([0,59.41,0],[.281,3.51,.275],0xb19259);
  k.box([0,60.17,0],[2.27,.274,.273],0xb19259);
 });
 strip(k,[956,-445],[1017,-472],35,0x728459,.157);
 strip(k,[957,-443],[1008,-465],5.68,0xa99e8e,.214);
 strip(k,[951,-441],[941,-461],9.5,0xb4a995,.226);
 strip(k,[951,-453],[936,-446],8.33,0xb9ad98,.245);
 // Follow the residential street axes around the church block.
 for(const [a,b,c,d] of [[925,-478,973,-372],[951,-418,1041,-456],[1065,-398,1014,-518]]){
  strip(k,[a,b],[c,d],12.58,0xb1a894,.247);
  strip(k,[a,b],[c,d],7.29,0x686b6c,.329);
 }
 for(let i=0;i<9;i++)strip(k,[946+i*.45,-420+i*.91],[952.3+i*.45,-422.86+i*.91],.47,0xe4b747,.392);
 for(let i=0;i<8;i++){
  const x=959+i*7.9,z=-432-i*3.39;
  k.at([x,k.height(x,z)+.34,z],.405,()=>{
   k.box([0,0,0],[7.8,.55,.52],0x918979);
   k.box([0,.34,0],[7.81,.153,.693],0xc8bba4);
  });
 }
 for(const [x,z,r] of [[946,-437,3.9],[952,-434,4.17],[963,-439,3.3],[991,-451,3.32],[1010,-460,4.3],[1017,-467,3.91],[1017,-480,4.2],[1004,-491,3.2],[947,-465,3.82]])k.trees.push([x,z,r]);
 for(const [x,z] of [[950,-450],[956,-441],[980,-451],[1006,-460]])k.lamp(x,k.height(x,z)+.17,z);
}
