import * as T from 'three';
import {Kit,stone,cream,iron,oak,glass} from './shared/kit';
import {sash} from './shared/craft';

const yellow=0xe4bd80,light=0xefd6a6,slate=0x45464a;

function gable(k:Kit,x:number,y:number,z:number,r:number){
 const s=new T.Shape();
 s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(0,r*.44);s.closePath();
 k.add(new T.ExtrudeGeometry(s,{depth:.21,bevelEnabled:false}),[x,y,z],stone);
 for(const side of [-1,1]){
  k.bar([x+side*r,y,z+.26],[x,y+r*.44,z+.26],r*.026,cream,8);
  if(r>3)for(let i=1;i<=11;i++)k.box([x+side*i*.37,y+2.02-i*.163,z+.23],[.18,.18,.21],light);
 }
 k.box([x,y,z+.18],[r*2+.2,.19,.46],cream);
}

function facade(k:Kit,w:number,central=false){
 const top=central?20.86:19.46;
 k.box([0,6.02,0],[w,2.68,.44],0xcac2ac);
 k.box([0,(7.32+top)/2,0],[w,top-7.32,.42],central?yellow:light);
 for(let i=0;i<9;i++)k.box([0,7.71+i*.59,.24],[w,.553,.15],yellow);
 for(const y of [7.31,12.96,13.28,top-.42,top])k.box([0,y,.32],[w+.24,.21,.58],cream);
 for(let i=0;i<Math.floor(w/.39);i++)k.box([i*.39-w/2+.2,top-.22,.47],[.2,.23,.26],stone);
}

function bay(k:Kit,x:number){
 sash(k,x,6.21,.32,1.42,1.36);
 sash(k,x,10.21,.34,1.59,3.15);
 sash(k,x,15.98,.29,1.56,3.27);
 k.box([x,17.93,.43],[2.18,.2,.48],cream);
}

function dormer(k:Kit,x:number,y:number){
 k.box([x,y,-.98],[1.61,1.94,1.7],slate);
 k.box([x,y,-.09],[1.32,1.65,.13],glass);
 k.box([x,y,.02],[1.4,.077,.06],0x818380);
 k.box([x,y+1,-.89],[1.78,.12,1.85],slate);
}

function portal(k:Kit){
 facade(k,17.2,true);
 for(const side of [-1,1]){
  bay(k,side*5.38);
  for(const dx of [3.42,7.28,8.02]){
   const x=side*dx;
   k.box([x,10.13,.4],[.91,5.71,.6],yellow);
   k.post([x,16.84,.78],.356,.279,6.3,light,16);
   for(const [y,r] of [[13.67,.48],[14,.414],[19.71,.39],[20,.49]])k.post([x,y,.78],r,r,.21,cream);
   k.box([x,20.14,.72],[1,.21,1],stone);
  }
  const x=side*1.18;
  k.arch(x,14,.54,2.22,4.38);
  for(const dx of [-.6,0,.6])k.box([x+dx,15.95,.61],[.06,3.88,.08],iron);
  k.box([x,17.25,.62],[2.17,.1,.09],stone);
  k.box([x,15.5,.62],[2.17,.06,.09],stone);
  dormer(k,side*5.22,22.28);
 }
 k.arch(0,7.45,.51,2.94,4.86,false,0x39251b);
 const arc=new T.CircleGeometry(1.43,32,0,Math.PI);
 k.add(arc,[0,10.84,.63],glass,'pane');
 for(let i=0;i<13;i++){
  const a=i*Math.PI/13;
  const voussoir=new T.RingGeometry(1.47,i===6?1.94:1.76,4,1,a+.005,Math.PI/13-.01);
  k.add(voussoir,[0,10.84,.77],i===6?cream:i%2?light:stone);
 }
 for(let i=1;i<8;i++){
  const a=i*Math.PI/8;
  k.bar([0,10.84,.72],[1.44*Math.cos(a),10.84+1.44*Math.sin(a),.72],.036,iron);
 }
 k.add(new T.TorusGeometry(.56,.045,6,20,Math.PI),[0,10.84,.74],oak);
 k.box([0,10.84,.75],[3.24,.14,.21],oak);
 for(const side of [-1,1]){
  const x=side*1.62;
  k.box([x,9.14,.57],[.29,3.4,.37],light);
  for(const h of [7.68,10.78])k.box([x,h,.6],[.51,.22,.49],cream);
  k.bar([side*2.24,10,.36],[side*2.24,10,1.06],.047,iron);
  k.post([side*2.24,10.32,1.04],.15,.23,.55,0xffe5ac,6);
  k.post([side*2.24,10.69,1.04],.29,.04,.2,iron,6);
  k.box([side*.695,9.16,.61],[1.33,3.48,.14],oak);
  for(const h of [8.18,9.94])k.box([side*.695,h,.71],[.97,1.28,.11],h<9?0x5b321a:glass,h<9?'solid':'pane');
  k.post([side*.16,9.22,.84],.045,.045,.52,stone);
 }
 for(const y of [13.27,13.98])k.box([0,y,.93],[5.16,.18,1.14],cream);
 for(let i=-8;i<=8;i++)k.post([i*.286,13.62,1.35],.111,.07,.62,yellow,8);
 gable(k,0,21,.7,5.27);
 // Paired scrolls and foliage around the stone cartouche.
 for(const s of [-1,1]){
  for(let j=0;j<8;j++){
   k.add(new T.SphereGeometry(.158,8,6).scale(1,2.65-j*.19,.78).rotateZ(-s*.89),
    [s*(.77+j*.32),21.84-j*.072,1.12],cream);
  }
  for(const dx of [3.42,7.28,8.02]){
   const u=s*dx;
   for(const offset of [-.29,.29])
    k.add(new T.TorusGeometry(.15,.05,6,14),[u+offset,19.86,1.14],stone);
   for(let j=-2;j<=2;j++)k.post([u+j*.113,19.55,1.054],.052,.091,.46,cream,7);
  }
  const x=s*1.18;
  k.add(new T.TorusGeometry(1.127,.122,6,24,Math.PI),[x,17.27,.73],light);
  for(let j=1;j<8;j++){
   const a=j*Math.PI/8;
   k.bar([x,17.27,.72],[x+1.08*Math.cos(a),17.27+1.08*Math.sin(a),.72],.03,iron);
  }
  for(let i=0;i<9;i++)for(const dx of [3.42,7.28])k.box([s*dx,7.97+i*.546,.708],[.9,.035,.067],0xa48154);
  for(const u of [4.75,6.02])k.box([s*u,10.23,.56],[.075,3.15,.17],cream);
 }
 k.add(new T.CylinderGeometry(.53,.53,.16,18).rotateX(Math.PI/2),[0,21.89,1.01],light);
 k.add(new T.TorusGeometry(.49,.065,6,24),[0,21.89,1.12],cream);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  k.bar([0,21.89,1.14],[.32*Math.cos(a),21.89+.32*Math.sin(a),1.14],.075,stone);
 }
 for(let i=0;i<14;i++){
  const h=5.33+i*.161;
  k.box([0,(4.8+h)/2,6.64-i*.399],[i<6?15.96:11.66-i*.45,h-4.8,.441],i%2?stone:0xcba974);
 }
 k.box([0,6.21,.85],[5.88,2.44,1.49],stone);
 for(const side of [-1,1]){
  k.bar([side*4.12,6.95,4.44],[side*2.82,8.22,.91],.049,iron);
  for(const t of [0,.5,1])k.post([side*(4.12-1.3*t),6.49+t*1.27,4.44-3.53*t],.044,.044,.95,iron);
 }
}

// Coordinates in the Premier-Mars façade plane, derived from the north wall vertices.
export function uni(k:Kit){
 k.at([765.35,0,-392.3],Math.atan2(-.544,-.839),()=>{
  k.box([0,4.89,1.74],[69,.68,10.96],0xbeb2a0);
  portal(k);
  for(const side of [-1,1]){
   k.at([side*17.18-.18,0,-4.05],0,()=>{
    facade(k,16.69);
    for(let i=-2;i<=2;i++){
     bay(k,i*3.23);
     if(i===0)gable(k,0,18,.4,1.23);
     dormer(k,i*3.23,20.97);
    }
   });
   k.at([side*29.96-.19,0,-2.62],0,()=>{
    facade(k,8.94);
    for(let i=-1;i<=1;i++)bay(k,i*2.69);
    dormer(k,0,20.97);
   });
   k.lamp(side*19,5.24,5.36,4.18);
  }
 });
}
