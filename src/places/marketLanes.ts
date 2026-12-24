import * as T from 'three';
import {type Kit,type XY,glass,cream,stone,iron,oak} from './shared/kit';
import {front,sash,cafe} from './shared/craft';
import {sidewalk,walk} from './shared/ground';
import {fanlight,terraceDetail} from './marketCraft';

// Wall ends and eaves from the local building mesh. The painted woodwork,
// shop bays and hanging trade signs are interpretations, independent of tenants.
const plaster=[0xe6c989,0xdbc2aa,0xdba383,0xf0d9b1,0xc7c1a7];
const trim=[0x344d50,0x753932,0x425c44,0x354357,0x624536];
function shops(k:Kit,walls:number[][],offset:number,coqLane=false){
 for(const [i,wall] of walls.entries()){
  const [a,b,c,d,top]=wall,style=(i+offset)%5,wood=trim[style];
  sidewalk(k,wall,1.16,.32,0xb2a797);
  front(k,[a,b],[c,d],L=>{
   const n=Math.max(2,Math.round(L/2.88)),w=L/n;
   const floor=k.height((a+c)/2,(b+d)/2)+.31;
   const floors=Math.max(2,Math.round((top-floor-4)/3.36)),step=(top-floor-4)/floors;
   k.box([L/2,(floor+top)/2-.5,.14],[L,top-floor+1,.35],plaster[style]);
   for(const y of [floor+3.6,top-.29,top-.09])k.box([L/2,y,.39],[L,.157,.49],stone);
   for(let j=0;j<n;j++){
    const x=(j+.5)*w,t=x/L,y=k.height(c+t*(a-c),d+t*(b-d))+.32;
    for(let f=0;f<floors;f++){
     const h=top-.4-step*(f+.5);
     sash(k,x,h,.32,Math.min(1.19,w*.45),Math.min(step*.65,2.05),w>2.79&&style!==3?wood:0);
     if(f===floors-1)k.box([x,h+1.16,.53],[1.62,.136,.43],cream);
    }
    const door=j===(style%2?0:n-1),width=door?Math.min(1.68,w-.31):w-.34;
    k.box([x,y+1.37,.36],[w,4.19,.21],stone);
    if(style===2||style===4){
     k.arch(x,y-.05,.49,width,3.24,false,door?oak:glass);
    }else{
     k.box([x,y+1.57,.49],[width+.09,3.23,.2],wood);
     k.box([x,y+1.64,.61],[width-.16,2.86,.065],glass,'pane');
     if(coqLane)fanlight(k,x,y+2.57,.694,width-.15,wood);
    }
    k.box([x,y+1.16,.68],[.065,2.32,.07],wood);
    k.box([x,y+2.29,.68],[width-.1,.095,.07],wood);
    k.box([x,y+.15,.66],[width,.28,.16],wood);
    if(door){
     k.box([x,y,.71],[width+.19,.14,.52],cream);
     k.box([x+.12,y+1.13,.76],[.045,.37,.056],0xdab469);
    }else{
     // Low display shelves with grouped ceramics, books or folded fabrics.
     k.fine(detail=>{
      detail.box([x,y+.59,.71],[width-.12,.12,.29],oak);
      for(const side of [-1,1]){
       const u=x+side*width*.24;
       if(style===0||style===4){
        detail.post([u,y+.85,.75],.1,.156,.38,cream,8);
        detail.post([u,y+1.09,.75],.156,.071,.12,wood,8);
       }else for(let r=0;r<4;r++){
        const h=.23+.15*Math.sin(2*r+j)**2;
        detail.box([u+(r-1.5)*.119,y+.66+h/2,.75],[.101,h,.14],r===1?cream:trim[(style+r+j)%5]);
       }
      }
     });
    }
    if(!door&&(style===0||style===3)){
     k.add(new T.BoxGeometry(w-.08,.08,1.07).rotateX(.32),[x,y+3.1,1.04],wood);
     k.box([x,y+2.85,1.53],[w-.08,.21,.08],wood);
     for(let r=-2;r<=2;r++)k.box([x+r*w/5,y+2.76,1.578],[w*.17,.043,.013],cream);
     if(coqLane)for(const s of [-1,1]){
      const u=x+s*w*.42;
      k.bar([u,y+2.42,.68],[u,y+2.9,1.52],.023,iron,5);
      k.box([u,y+2.84,1.58],[.042,.16,.021],0xd9ab57);
     }
    }
    if(coqLane&&style===4){
     // Fan muntins spring from the centre of the arch.
     const radius=width/2,h=y+3.19-radius;
     for(let m=1;m<=5;m++){
      const a=m*Math.PI/6;
      k.bar([x,h,.54],[x+radius*Math.cos(a),h+radius*Math.sin(a),.54],.025,oak,5);
     }
     k.box([x,h,.55],[width,.075,.069],oak);
    }
   }
   k.box([.12,(floor+top)/2,.49],[.076,top-floor,.09],iron);
   if(L>6){
    k.box([1,floor+3.98,1.03],[.065,.067,1.39],iron);
    for(const z of [1,1.56])k.box([1,floor+3.78,z],[.035,.43,.035],iron);
    if(style%2)k.add(new T.CylinderGeometry(.42,.42,.11,16).rotateZ(Math.PI/2),[1,floor+3.33,1.28],wood);
    else k.box([1,floor+3.33,1.28],[.11,.71,.89],wood);
    for(const s of [-1,1]){
     k.add(new T.TorusGeometry(.226,.021,4,16).rotateY(Math.PI/2),[1+s*.061,floor+3.33,1.28],0xd9ab57);
     if(style%2)k.box([1+s*.061,floor+3.33,1.28],[.032,.22,.064],cream);
     else k.add(new T.BoxGeometry(.03,.19,.19).rotateX(.79),[1+s*.061,floor+3.33,1.28],cream);
    }
   }
  });
 }
}
function paving(k:Kit,path:XY[],width:number,coqLane=false){
 // The broad Coq lane has a gentle grade. Sample it at the scale of
 // two paving stones and pick out the channel edges in lighter stone.
 walk(k,path,width,0xb7ac9b,.276,'solid',coqLane?.84:.69);
 for(const side of [-1,1]){
  const seam:XY[]=path.map(([x,z])=>[x+side*.89,z-side*.42]);
  walk(k,seam,coqLane?.42:.18,coqLane?0xcbbda4:0x817669,.295);
  walk(k,seam,.061,0x554f48,.304);
 }
}
export function tresor(k:Kit){
 paving(k,[[7,-62],[8.6,-91],[6.6,-111],[4.5,-128],[2,-143]],10);
 shops(k,[[8.56,-129.21,7.05,-134.51,22.12],[9.77,-125.17,8.56,-129.21,22.11],
  [11.1,-120.09,9.77,-125.17,19.44],[10.88,-99.91,9.05,-112.15,20.01],
  [11.58,-91.85,10.88,-99.91,20.59],[10.84,-76.34,11.94,-87.85,21.02],
  [9.6,-62.94,10.39,-71.57,24.09],[1.19,-127.9,3.68,-108.57,17.62],
  [3.68,-108.57,5.11,-96.2,17.78]],1);
}
export function croix(k:Kit){
 walk(k,[[-4,-141],[3,-143],[18,-147],[45,-162],[79,-175]],13,0xb8aa93,.269);
 walk(k,[[45,-162],[54,-145],[60,-125]],12,0xb9ad9a,.263);
 shops(k,[[-4.14,-151.96,-2.38,-144.7,21.83],[14.97,-151.41,3.83,-148.29,23.48],
  [3.83,-148.29,.43,-156.17,23.63],[6.12,-139.98,17,-143,19.39],
  [7.05,-134.51,5.44,-139.74,19.64]],2);
}
export function moulins(k:Kit){
 paving(k,[[1,-146],[-5,-160],[-12,-175],[-19,-191]],8);
 shops(k,[[-7.11,-158.65,-4.34,-152.57,21.93],[-12.65,-169.3,-7.26,-158.98,22.9],
  [-15.19,-174.3,-12.65,-169.3,18.42],[-17.48,-179.06,-15.5,-174.9,17.48],
  [-19.49,-184.48,-17.48,-179.06,17.97],[-21.36,-188.86,-19.49,-184.48,17.14],
  [.43,-156.17,-1.39,-160.42,23.55],[-1.39,-160.42,-3.36,-164.7,23.54],
  [-3.36,-164.7,-6.97,-172.82,26.55],[-6.97,-172.82,-9,-177.16,20.83],
  [-9,-177.16,-10.9,-181.25,20.73],[-10.9,-181.25,-15.06,-191.11,23.07]],0);
}
export function coq(k:Kit){
 paving(k,[[-19,-28],[-46,-40],[-77,-54]],20,true);
 shops(k,[[-41.63,-28.33,-23.15,-20.03,20.15],[-50.78,-32.46,-43.16,-29.02,20.2],
  [-62.01,-37.55,-54.5,-34.15,20.17],[-69.35,-40.84,-62.69,-37.85,16.54],
  [-82.95,-47.07,-69.35,-40.84,19.72],[-35.03,-44.02,-42.63,-47.65,17.02],
  [-47.14,-49.79,-57.36,-54.66,20.22],[-57.43,-54.56,-72.41,-61.38,20.55]],3,true);
 for(const [x,z] of [[-37,-40],[-42,-42],[-47,-44.5],[-55,-48]])cafe(k,x,z,1.74,x===-47?0x913d33:cream,.31,terraceDetail);
}
