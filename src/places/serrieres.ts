import * as T from 'three';
import {type Kit,glass,cream,stone,iron,oak} from './kit';
import {front} from './craft';
import {walk} from './ground';

// Local survey wall ends and eaves. Industrial bays and ornamental profiles
// interpreted from the city's Suchard, Neuchâtel–Serrières heritage walk.
function mill(k:Kit,walls:number[][],brick:boolean){
 for(const [a,b,c,d,base,top,n,rows] of walls){
  front(k,[a,b],[c,d],L=>{
   const w=L/n,h=(top-base-.6)/rows;
   const wall=brick?0xa85841:0xe1c399,frame=brick?0x633931:0x977853;
   k.box([L/2,(base+top)/2-.55,.085],[L,top-base+1.1,.23],wall);
   for(let j=0;j<rows;j++){
    const y=top-.56-(j+.5)*h;
    k.box([L/2,y-h*.48,.26],[L,.18,.42],frame);
    for(let i=0;i<n;i++){
     const x=(i+.5)*w;
     k.box([x,y,.24],[w-.51,h-.73,.13],frame);
     k.box([x,y,.35],[w-.72,h-.96,.09],glass,(i+j)%4?'solid':'pane');
     for(const s of [-1,1]){
      k.box([x+s*(w-.72)/6,y,.43],[.059,h-.93,.09],cream);
      k.box([x,y+s*(h-.96)/6,.43],[w-.69,.068,.09],cream);
     }
     k.box([x,y-h/2+.39,.42],[w-.39,.15,.43],stone);
    }
   }
   for(let i=0;i<=n;i++){
    const x=i*w;
    k.box([x,(base+top)/2,.31],[.27,top-base,.42],brick?0xbe7053:stone);
    k.box([x,top-.77,.49],[.49,.56,.49],frame);
   }
   k.box([L/2,top-.27,.39],[L+.28,.29,.97],cream);
   k.box([L/2,top-.06,.46],[L+.36,.14,1.18],iron);
  });
 }
}
export function suchard(k:Kit){
 walk(k,[[-1928,828],[-1916,840],[-1890,829]],10.5,0xa29785,.27);
 // C0A015 and 3E62E6
 mill(k,[[-1914.64,835.37,-1921.34,827.07,11.29,31.12,3,5],
  [-1921.52,827.21,-1935.74,809.38,11.48,32.55,7,5],
  [-1891.42,825.19,-1914.64,835.37,11.29,31.09,7,5],
  [-1944.85,804.29,-1962.93,781.62,11.25,36.75,8,6]],true);
 front(k,[-1891.42,825.19],[-1914.64,835.37],L=>{
  k.box([L/2,29.11,.63],[11.62,2.31,.32],0x542b25);
  k.box([L/2,30.28,.65],[11.86,.14,.55],stone);
 });
 k.at([-1940.22,0,808.98],.65,()=>{
  k.post([0,37.68,0],1.48,1.48,3.48,iron,8);
  for(let i=0;i<8;i++)k.at([0,0,0],i*Math.PI/4,()=>{
   k.box([0,38.06,1.45],[.86,1.97,.21],oak);
   for(let j=0;j<6;j++)k.box([0,37.34+j*.29,1.59],[.81,.096,.18],iron);
  });
  k.post([0,40.4,0],2.16,.12,2.76,0x415851,8);
  k.post([0,42.04,0],.077,.04,1.14,iron);
 });
}
export function vallon(k:Kit){
 mill(k,[[-1957.63,815.87,-1943.94,829.51,12.72,30.72,6,4],
  [-1981.33,789.28,-1974.27,799.56,15.52,33.75,4,4],
  [-1989.26,775.58,-1984.99,782.75,15.52,33.73,3,4]],false);
 const path:[number,number][]=[[-1933,834],[-1943,821],[-1956,806],[-1971,788],[-1983,770]];
 walk(k,path,10.4,0x978d7e,.24);
 for(const s of [-1,1])walk(k,path.map(([x,z])=>[x+s*2.8,z-s*2.24]),.28,0xd4c7ae,.31);
 for(const [x,z] of path.slice(1)){
  const y=k.height(x-3,z+2);
  k.post([x-3,y+2.1,z+2],.089,.052,4.2,iron);
  k.post([x-3,y+4.34,z+2],.29,.38,.48,cream,6,'lamp');
  k.post([x-3,y+4.69,z+2],.48,.06,.23,iron,6);
 }
}
export function minaret(k:Kit){
 // EF3566, circular stair and octagonal roof lantern.
 const gold=0xdfa638;
 for(const [x,z,y,r] of [[-1916.59,915.19,35.12,1.22],[-1919.59,905.64,33.24,1.63]]){
  k.at([x,y,z],0,()=>{
   k.post([0,.59,0],r,r,1.64,cream,16);
   k.post([0,-.18,0],r+.59,r+.59,.22,stone,24);
   k.post([0,-.52,0],r-.08,r+.56,.49,cream,24);
   for(let i=0;i<16;i++)k.at([0,0,0],i*Math.PI/8,()=>{
    k.box([0,.39,r+.48],[.068,1.02,.074],iron);
    k.box([0,.89,r+.48],[(r+.48)*.406,.079,.079],gold);
    k.add(new T.TorusGeometry(.21,.027,4,12),[0,.39,r+.48],iron);
    if(i%2===0){
     k.arch(0,.06,r+.021,.58,1.23,true,glass);
     k.box([0,.63,r+.11],[.052,1.16,.066],gold);
    }
   });
   const profile=[[.91,1.36],[1.13,1.62],[1.14,1.96],[1.03,2.3],[.73,2.61],[.28,2.91],[.04,3.24]];
   k.add(new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u*r,v)),24),[0,0,0],gold);
   k.post([0,3.42,0],.079,.04,.79,gold);
   k.add(new T.TorusGeometry(.27,.063,6,16,Math.PI*1.59).rotateZ(.64),[0,3.96,0],gold);
  });
 }
 front(k,[-1909.93,917.38],[-1914.85,920.14],L=>{
  k.box([L/2,29.15,.13],[L,11.79,.55],cream);
  for(const y of [26.1,30.22])for(let i=0;i<3;i++){
   const x=L*(i+.5)/3;
   k.arch(x,y,.48,1.24,2.97,true);
   k.box([x,y+1.39,.57],[.067,2.76,.084],stone);
  }
  for(const y of [25.8,29.41,34.56])k.box([L/2,y,.42],[L+.17,.21,.78],stone);
 });
}
export function viaduc(k:Kit){
 // Railway alignment from the two mapped tracks, OSM 32030604 / 37214847.
 // Three masonry openings. Deck interpolated between the terrain approaches.
 front(k,[-1950.865,732.85],[-2031.81,785.575],L=>{
  const deck=46.7;
  const cross=new T.Shape();
  cross.moveTo(0,deck);cross.lineTo(0,10);
  for(const x of [L/2-25,L/2,L/2+25]){
   cross.lineTo(x-10.6,10);cross.lineTo(x-10.6,32.3);
   cross.absarc(x,32.3,10.6,Math.PI,0,true);
   cross.lineTo(x+10.6,10);
   for(const side of [-1,1])for(let j=0;j<29;j++){
    const t=(j+.5)*Math.PI/29;
    k.add(new T.BoxGeometry(1.19,1.04,.24).rotateZ(t-Math.PI/2),
     [x+11.12*Math.cos(t),32.3+11.12*Math.sin(t),side*4.23],j%2?0xc3b090:0xd4c4a8);
   }
  }
  cross.lineTo(L,10);cross.lineTo(L,deck);cross.closePath();
  k.add(new T.ExtrudeGeometry(cross,{depth:8.4,bevelEnabled:false,curveSegments:24}),[0,0,-4.2],0x9a8972);
  for(const s of [-1,1]){
   k.box([L/2,46.43,s*4.23],[L,.46,.79],stone);
   k.box([L/2,47.71,s*4.25],[L,.077,.071],iron);
   for(let i=0;i<=64;i++)k.box([i*L/64,47.17,s*4.25],[.065,1.1,.065],iron);
   for(const offset of [-.72,.72])k.box([L/2,46.91,s*1.92+offset],[L,.17,.116],iron);
  }
  for(let i=0;i<130;i++)k.box([(i+.5)*L/130,46.76,0],[.23,.14,6.84],oak);
 });
}
