import * as T from 'three';
import {type Kit,cream,iron,stone,oak,glass,type XY} from './kit';
import {front,sash} from './craft';
import {walk,sidewalk} from './ground';
import {seyonWalls} from './seyon';

// Survey wall ends, eave, paint and shutter colour. The shop trades are
// illustrative, independent of current tenants.
const fronts=[
 [-44.6,-137.18,-53.14,-138.25,28.13,0xe3c48e,0x445c50],
 [-53.14,-138.25,-58.82,-141.93,28.34,0xd69f82,0x73403a],
 [-58.82,-141.93,-63.07,-144.67,29.35,0xf0ddb7,0x4e6264],
 [-63.07,-144.67,-68.14,-148.09,29.17,0xd0b794,0x354f54],
 [-42.03,-127.69,-31.21,-131.54,24.31,0xeadac3,0x455959],
 [-31.21,-131.54,-22.56,-134.59,22.12,0xdaa576,0x734235],
 [-17,-142.76,-27.81,-138.04,19.91,0xe6c894,0x405944]
];
const retail=[
 [69.52,12.92,66.88,5.33],[71.07,18.65,69.52,12.92],
 [75.34,33.57,71.07,18.65],[78.15,43.35,75.34,33.57]
];
const cafes=[[-10.8,-62.9,-13.18,-52.66],[-13.18,-52.66,-15.56,-43.19],[-15.55,-43.19,-17.31,-36.46]];
const paint=[0x8d4534,0x385845,0x283f53,0x843b3a];
function windowBox(k:Kit,x:number,y:number,z:number){
 k.box([x,y,z],[1.39,.24,.39],0x965742);
 for(let i=-4;i<=4;i++){
  const u=x+i*.14;
  k.add(new T.IcosahedronGeometry(.141),[u,y+.189,z+.064],i%2?0x4a672f:0x375331,'leaves');
  k.add(new T.IcosahedronGeometry(.089),[u,y+.26+.061*Math.sin(i*9),z+.15],i%3?0xbc2839:cream);
 }
}
function board(k:Kit,x:number,y:number,z:number){
 k.box([x,y+.76,z],[.82,1.06,.109],oak);
 k.box([x,y+.76,z+.064],[.71,.96,.044],0x263635);
 for(const s of [-1,1])for(const t of [-1,1])
  k.bar([x+s*.37,y,z+t*.32],[x+s*.37,y+1.33,z],.035,oak);
 for(let i=0;i<6;i++)k.box([x,y+1.08-i*.119,z+.091],[i%2?.39:.53,i?.014:.041,.012],cream);
}
export function ruechateau(k:Kit){
 for(const wall of fronts)sidewalk(k,wall,1.81,.289,0xb8aa96);
 const route:XY[]=[[2.47,-143.13],[-35.73,-133.01],[-48.3,-131.8],[-62.68,-137.28],[-69.37,-140.6],[-80.94,-144.27]];
 walk(k,route,[8.4,11.8,14.9,12.7,10.6,7.7],0xb5a690,.215,'solid',.54);
 for(const s of [-1,1]){
  const path:XY[]=route.map(([x,z])=>[x,z+s*1.78]);
  walk(k,path,.265,0x7d7469,.254);
  walk(k,path,.097,0x554f49,.271);
 }
 for(const [i,[a,b,c,d,top,wall,colour]] of fronts.entries())front(k,[a,b],[c,d],L=>{
  const n=Math.max(2,Math.round(L/2.84)),w=L/n;
  const base=k.height((a+c)/2,(b+d)/2)+.24;
  k.box([L/2,(base+top)/2-1,.082],[L,top-base+2,.24],wall);
  k.box([L/2,top-.23,.26],[L,.25,.72],stone);
  for(let j=0;j<n;j++){
   const x=w*(j+.5),t=x/L,y=k.height(c+(a-c)*t,d+(b-d)*t)+.24;
   k.box([x,y-.19,.24],[w,1.64,.25],0xb6a284);
   if(j===0){
    k.arch(x,y,.39,1.69,3.18,false,oak);
    for(const s of [-1,1]){
     k.box([x+s*.4,y+1.31,.48],[.65,1.99,.14],0x533328);
     k.box([x+s*.4,y+1.67,.57],[.49,1.01,.064],glass);
    }
    k.box([x,y,.49],[2.09,.207,.85],stone);
    k.box([x,y-.141,.74],[2.26,.147,1.05],stone);
    k.box([x,y+2.41,.518],[1.65,.134,.136],stone);
    k.box([x,y+3.18,.5],[.34,.48,.34],cream);
   }else{
    sash(k,x,y+1.98,.31,1.54,2.08);
    if(i%2===0)windowBox(k,x,y+.94,.83);
   }
   for(let h=top-1.99;h>y+4.11;h-=3.04){
    sash(k,x,h,.24,1.16,1.91,w>2.66?colour:0);
    k.box([x,h+1.064,.439],[1.61,.15,.34],stone);
   }
  }
  k.bar([.163,base,.36],[.163,top,.36],.071,iron);
  if(i%2===0){
   k.bar([.61,base+3.93,.24],[.61,base+3.93,1.13],.046,iron);
   k.post([.61,base+3.56,1.08],.16,.23,.56,0xffdd93,6,'lamp');
   k.post([.61,base+3.88,1.08],.32,.071,.167,iron,6);
  }
 });
}
export function marketDetails(k:Kit){
 for(const wall of retail)sidewalk(k,wall,3.28,.309,0xb1a796);
 for(const wall of cafes)sidewalk(k,wall,1.91,.268,0xb4a993);
 for(const wall of seyonWalls)sidewalk(k,wall,1.74,.262,0xb6ab99);
 for(const [i,[a,b,c,d]] of retail.entries())front(k,[a,b],[c,d],L=>{
  const y=k.height((a+c)/2,(b+d)/2),n=Math.round(L/3.02),w=L/n;
  k.box([L/2,y+3.65,.442],[L,.56,.22],paint[i]);
  for(let j=0;j<n;j++){
   const x=w*(j+.5);
   k.box([x,y+2.22,.35],[w-.62,.089,.091],cream);
   k.box([x,y+.71,.371],[w-.41,.18,.36],paint[i]);
   for(const s of [-1,1])k.box([x+s*(w/2-.16),y+1.66,.314],[.233,3.14,.23],paint[i]);
   if(j===Math.floor(n/2)){
    for(const s of [-1,1])k.box([x+s*.139,y+1.45,.461],[.04,.557,.112],0xe0b657);
    k.box([x,y+.221,.49],[w,.29,.967],stone);
   }else for(let row=0;row<2;row++){
    const h=y+.92+row*.62;
    k.box([x,h,.414],[w-.64,.062,.31],oak);
    for(let m=-3;m<=3;m++){
     const u=x+m*(w-.91)/7;
     k.box([u,h+.197,.431],[.154,.34+.106*Math.sin(m*7+j),.195],[cream,stone,paint[i],0xd37b43][(m+3+row)%4]);
    }
   }
   if(j%2===0)windowBox(k,x,y+4.416,.539);
   for(let m=-3;m<=3;m++)k.box([x+m*w/7,y+2.622,1.68],[w/7-.018,.078,.048],cream);
  }
 });
 for(const [i,[a,b,c,d]] of cafes.entries())front(k,[a,b],[c,d],L=>{
  const y=k.height((a+c)/2,(b+d)/2);
  k.box([L/2,y+3.92,.483],[L-.59,.63,.33],paint[(i+1)%4]);
  for(const dy of [-.316,.316])k.box([L/2,y+3.92+dy,.54],[L-.47,.068,.421],0xd5b469);
  board(k,L*.3,y+.22,2.21);
  windowBox(k,L*.72,y+.76,.76);
 });
}
// One texture and one mesh for the shop fascias. Keep the text legible in
// perspective and keep business names out of the illustrative shop models.
export function shopLettering(k:Kit){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=2048;
 const ctx=cv.getContext('2d')!,pos:number[]=[],uv:number[]=[],idx:number[]=[];
 const labels=['PÂTISSERIE','FLEURS','LIBRAIRIE','CONFISERIE','CAFÉ DES HALLES','BRASSERIE','LE MARCHÉ','MODE','LIVRES','BIJOUX'];
 ctx.fillStyle='#fff0cb';ctx.textAlign='center';ctx.textBaseline='middle';
 labels.forEach((name,i)=>{
  ctx.font='bold 90px Georgia, serif';
  ctx.save();ctx.translate(512,91+i*188);ctx.scale(944/ctx.measureText(name).width,1);
  ctx.fillText(name,0,0);ctx.restore();
 });
 function sign([a,b,c,d]:number[],x:number,h:number,z:number,w:number,id:number){
  const L=Math.hypot(a-c,b-d),dx=(a-c)/L,dz=(b-d)/L,start=pos.length/3;
  const y=k.height((a+c)/2,(b+d)/2)+h;
  const width=Math.min(w,labels[id].length*.245);
  for(const v of [-1,1])for(const u of [-1,1]){
   pos.push(c+dx*(x+u*width/2)-dz*z,y+v*.276,d+dz*(x+u*width/2)+dx*z);
   uv.push(.5+u*.5,1-(id*188+91-v*85)/2048);
  }
  idx.push(start,start+1,start+2,start+1,start+3,start+2);
 }
 for(const [i,p] of [...retail,...cafes].entries()){
  const w=Math.hypot(p[0]-p[2],p[1]-p[3]);
  sign(p,w/2,i<4?3.65:3.92,i<4?.568:.676,w-.68,i);
 }
 for(const [i,p] of seyonWalls.entries()){
  const L=Math.hypot(p[0]-p[2],p[1]-p[3]),n=Math.max(1,Math.round(L/7.85));
  for(let j=0;j<n;j++)sign(p,L*(j+.5)/n,3.71,.631,L/n-1.43,7+(i+j)%3);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.Mesh(g,new T.MeshStandardMaterial({map,alphaTest:.35}));
}
