import * as T from 'three';
import {type Kit,type XY,iron,stone,cream,oak,glass} from './shared/kit';
import {sash,front,cafe,terraceFront} from './shared/craft';
import {terraceDetail,fanlight} from './marketCraft';
import {cafeFronts} from './oldTown';

// Keep the café frontage on the three individual surveyed walls. The lowest
// eaves beside the Maison have pale, solid shutters and a dark green shop.
function westShop(k:Kit,a:XY,b:XY,top:number,wall:number,cloth:number,corner=false){
 const base=k.height((a[0]+b[0])/2,(a[1]+b[1])/2);
 const trim=corner?0x29514a:0x554036;
 front(k,a,b,L=>{
  const n=Math.round(L/3.14),pitch=L/n;
  k.box([L/2,(base+top)/2-.27,.053],[L,top-base+.54,.15],wall);
  for(const x of [.13,L-.13]){
   for(let y=base+.19;y<top-.32;y+=.46)
    k.box([x,y,.16],[.31,.445,.135],stone);
  }
  for(const y of [top-.41,top-.19,top-.04])
   k.box([L/2,y,.21],[L,.115,.38+(y-top+.41)*.91],cream);
  for(let x=.25;x<L;x+=.49)k.box([x,top-.33,.33],[.108,.21,.24],stone);
  k.bar([.08,top,.615],[L-.08,top,.615],.083,iron);
  k.bar([.171,base,.34],[.171,top,.34],.068,iron);
  k.box([L/2,base+3.36,.22],[L,.44,.35],trim);
  k.box([L/2,base+3.65,.27],[L,.15,.52],stone);
  for(let i=0;i<n;i++){
   const x=(i+.5)*pitch,w=pitch-.42;
   const rows=corner?2:3;
   for(let j=0;j<rows;j++){
    const y=base+3.64+(j+.49)*(top-base-4.04)/rows;
    const shut=corner&&((j===1&&i!==1)||(j===0&&i===0));
    sash(k,x,y,.167,1.16,1.79,corner?0:cloth);
    k.box([x,y+1.035,.254],[1.59,.18,.245],stone);
    for(const d of [-1,1]){
     k.box([x+d*.67,y,.232],[.15,1.95,.18],stone);
     if(!corner)continue;
     const cx=x+d*(shut?.293:1.054);
     k.box([cx,y,.431],[.574,1.86,.083],0xf4f1df);
     for(const dy of [-.71,.71]){
      k.box([cx-d*.077,y+dy,.482],[.36,.026,.028],iron);
      k.box([cx-d*.235,y+dy,.48],[.037,.106,.036],iron);
     }
    }
   }
   const entrance=i===n-1;
   k.box([x,base+1.54,.196],[w+.23,3.24,.21],trim);
   k.box([x,base+1.61,.315],[w,2.73,.054],glass,'pane');
   fanlight(k,x,base+2.74,.38,w,trim);
   for(const d of [-1,1]){
    const jamb=x+d*w*.5;
    k.box([jamb,base+1.57,.36],[.104,3.14,.18],trim);
    k.box([jamb,base+.34,.396],[.181,.67,.19],stone);
   }
   for(const y of [.42,2.47])k.box([x,base+y,.355],[w,.103,.111],trim);
   if(entrance){
    k.box([x,base+1.37,.37],[.085,2.47,.106],trim);
    for(const d of [-1,1])k.box([x+d*.15,base+1.16,.476],[.037,.49,.045],0xd1a361);
    k.box([x,base+.128,.417],[w,.191,.565],stone);
   }else{
    k.box([x,base+.79,.429],[w+.081,.085,.374],cream);
    for(let j=0;j<8;j++){
     const u=x+(j-3.5)*w/10;
     k.post([u,base+.984,.472],.071,.067,.29,j%2?0x624537:0x455745,7);
     k.post([u,base+1.17,.472],.032,.024,.088,0x395340,6);
     k.post([u,base+.973,.472],.073,.073,.096,cream,7);
    }
   }
   if(!corner){
    const depth=1.72;
    const panel=new T.BoxGeometry((pitch-.079)/12,.076,depth).rotateX(.29);
    for(let q=0;q<12;q++){
     const u=x+(q-5.5)*(pitch-.079)/12;
     k.add(panel,[u,base+3.077,1.191],q%2?cloth:0xf1debb);
     k.box([u,base+2.72,2.004],[(pitch-.079)/12,.196,.062],q%2?cloth:0xf1debb);
    }
    for(const d of [-1,1])k.bar([x+d*w*.41,base+2.25,.362],[x+d*w*.41,base+2.79,2],.027,iron);
   }
  }
  for(const x of n>2?[L*.24,L*.76]:[L*.5]){
   k.box([x,top+.69,-1.45],[1.62,1.92,2.38],corner?0x614736:wall);
   k.box([x,top+.74,-.21],[1.31,1.47,.12],trim);
   k.box([x,top+.74,-.131],[1.106,1.281,.084],glass);
   for(const d of [-1,0,1])k.box([x+d*.541,top+.74,-.08],[.056,1.3,.087],cream);
   for(const d of [-1,1])k.box([x,top+.74+d*.22,-.08],[1.12,.054,.085],cream);
   k.add(new T.BoxGeometry(1.91,.157,2.86).rotateX(.145),[x,top+1.79,-1.45],0x6d4032);
  }
 });
}

export function halles(k:Kit){
 cafeFronts(k);
 const blue=0x475978,red=0x8c3934,green=0x37554c;
 westShop(k,[-10.8,-62.9],[-13.18,-52.66],17.4,0xc7bda4,green,true);
 westShop(k,[-13.18,-52.66],[-15.56,-43.19],19.8,0xdabab0,red);
 westShop(k,[-15.55,-43.19],[-17.31,-36.46],18.6,0xf3deba,green);
 westShop(k,[-9.5,-68.1],[-10.8,-62.9],17.3,0xc7bda4,green,true);
 // Slim gathered parasols stored near the corner storefront.
 for(const [x,z] of [[-8.68,-62.24],[-9.56,-58.17]]){
  const y=k.height(x,z)+.16;
  k.box([x,y+.09,z],[.64,.17,.64],0x706b63);
  k.post([x,y+1.96,z],.046,.037,3.92,oak);
  k.post([x,y+2.94,z],.318,.059,1.81,0xc5b59b,10);
  k.post([x,y+1.8,z],.122,.318,.47,0xbaab94,10);
  for(let j=0;j<8;j++){
   const a=Math.PI*j/4;
   k.bar([x+.308*Math.sin(a),y+2.04,z+.308*Math.cos(a)],[x+.044*Math.sin(a),y+3.83,z+.044*Math.cos(a)],.022,cream,5);
  }
  k.post([x,y+2.08,z],.32,.316,.079,0x7d6a55,10);
 }
 terraceFront(k,[8.73,-53.38],[9.62,-63.1],23.4,0xe3d2af,blue);
 terraceFront(k,[8.3,-48.03],[8.73,-53.38],18.4,0xdaa078,green);
 terraceFront(k,[7.55,-42.03],[8.3,-48.03],18.3,0xf0dec6,red);
 terraceFront(k,[5.76,-24.39],[7.55,-42.03],19.1,0xe9c68f,green);
 function frieze(width:number,y:number){
  k.box([width/2,y,.108],[width,.75,.23],0xb98f5e);
  for(const dy of [-.41,.41])k.box([width/2,y+dy,.16],[width+.08,.125,.33],cream);
  for(let x=.2;x<width-.1;x+=.36){
   k.add(new T.TorusGeometry(.121,.025,5,14).scale(1.28,.78,1),[x,y,.241],stone);
   k.add(new T.IcosahedronGeometry(.071,1),[x,y,.253],0xd6b575);
   for(const d of [-1,1]){
    k.bar([x-.18,y,.25],[x,y+d*.27,.25],.023,cream);
    k.bar([x+.18,y,.25],[x,y+d*.27,.25],.023,cream);
   }
  }
 }
 front(k,[-1.58,-66.61],[-5.7,-67.37],L=>{
  frieze(L,10.31);
  for(const x of [L/2-1.13,L/2,L/2+1.13])sash(k,x,12.06,.06,.855,2.16);
  for(const x of [L*.269,L*.731]){
   k.arch(x,6.25,.135,1.61,2.86,false,oak);
   k.arch(x,6.33,.217,1.36,2.61,false,0x2f382e);
   k.box([x,7.53,.31],[.065,2.4,.083],oak);
   k.box([x,9.18,.235],[1.93,.14,.41],stone);
   for(const d of [-1,1]){
    k.bar([x+d*.94,9.27,.39],[x,9.82,.39],.075,stone);
    k.box([x+d*.84,7.36,.189],[.146,2.23,.34],stone);
    k.box([x+d*.84,8.32,.234],[.23,.156,.41],cream);
    k.box([x+d*.13,7.38,.328],[.039,.37,.07],0xc79c51);
   }
  }
  k.box([L/2,6.25,.38],[L,.21,.96],stone);
  k.box([L/2,13.56,.18],[L,.16,.41],stone);
  k.box([L/2,14.72,-.61],[1.83,2.61,1.48],stone);
  sash(k,L/2,14.76,.17,.83,1.46);
  for(const s of [-1,1])k.bar([L/2+s,15.86,.14],[L/2,16.91,.14],.125,cream);
 });
 for(const [x,z,top] of [[-7.31,-68.21,22.47],[.03,-66.2,19.63]]){
  k.post([x,top+.53,z],.045,.032,1.45,iron);
  k.post([x,top+.36,z],.146,.105,.22,0xd1953f);
  k.post([x,top+1.14,z],.052,0,.72,iron,7);
  k.add(new T.SphereGeometry(.085,9,6),[x,top+.78,z],0xd19f41);
  k.box([x+.31,top+.996,z],[.61,.117,.032],iron);
  k.box([x+.51,top+.996,z],[.16,.27,.043],iron);
 }
 for(const [a,b,c,d] of [
   [.36,-64.52,-.99,-64.81],[1.53,-65.23,.36,-64.52],[1.83,-66.58,1.53,-65.23],
   [-.99,-64.81,-1.72,-65.97],[-5.76,-67.11,-7.71,-66.45],[-7.71,-66.45,-9.17,-67.73]
 ])front(k,[a,b],[c,d],L=>{
  frieze(L,10.31);
  const w=L*.65;
  sash(k,L/2,12.16,.04,w,2.25);
  k.fine(d=>{
   for(const s of [-1,1]){
    d.box([L/2+s*w*.25,12.16,.298],[.024,2.24,.029],0xb59e7a);
    d.post([L/2+s*(w/2+.09),12.16,.24],.078,.066,2.19,stone,8);
    for(const y of [11.13,13.19])d.box([L/2+s*(w/2+.09),y,.23],[.21,.166,.24],cream);
   }
   for(let i=-3;i<=3;i++)d.box([L/2,12.16+i*.28,.301],[w,.02,.031],0xb59e7a);
  });
  if(a< -5){
   k.box([L/2,14.85,.18],[L,1.9,.2],0xe9dfc9);
   if(a===-5.76)sash(k,L/2,14.81,.28,.71,1.28);
  }
  for(const y of [10.9,13.42,13.63])k.box([L/2,y,.199],[L+.08,.119,.32],stone);
  for(const dx of [-.32,0,.32])k.box([L/2+dx,13.67,.24],[.14,.225,.259],stone);
  if(a===.36){
   k.add(new T.CircleGeometry(.235,16),[L/2,10.31,.312],blue);
   k.add(new T.TorusGeometry(.229,.038,6,20),[L/2,10.31,.327],0xd4ad59);
  }
  k.box([L/2,13.84,.15],[L,.16,.38],stone);
  for(const side of [0,L])k.box([side,12.2,.1],[.114,3.06,.22],stone);
 });
 k.post([.02,9.24,-66.12],.51,2.04,1.42,stone,8);
 k.post([.02,8.41,-66.12],.31,.55,.29,cream,8);
 // Carved ribs beneath the projecting window.
 for(let j=0;j<10;j++){
  const a=j*Math.PI/5;
  const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,0,0),
   new T.Vector3(.44*Math.cos(a),.94,.44*Math.sin(a)),
   new T.Vector3(1.99*Math.cos(a),1.61,1.99*Math.sin(a)));
  k.add(new T.TubeGeometry(curve,10,.058,6),[.02,8.35,-66.12],0xb89665);
  k.add(new T.SphereGeometry(.11,8,6).scale(1,2.12,1),[.02+.228*Math.cos(a),8.17,-66.12+.228*Math.sin(a)],stone);
 }
 k.post([.02,7.94,-66.12],.105,.22,.27,stone);
 front(k,[1.84,-72.3],[.49,-67.89],L=>{
  for(const x of [L*.25,L*.75]){
   k.arch(x,6.21,.14,1.82,3.42,false,0x405158);
   k.box([x,7.53,.22],[.064,2.64,.086],oak);
   k.box([x,8.34,.23],[1.8,.07,.087],oak);
   sash(k,x,12.11,.09,1.39,2.04);
  }
  frieze(L,10.31);
 });
 for(const [x,z,r,c] of [[-6.7,-60.4,2.27,cream],[-1.4,-59.5,2.37,blue],[3.8,-58.1,2.22,cream],
  [-8.33,-54.9,2.14,cream],[-9.57,-49.9,2.07,red],[4,-51.5,2.15,blue],[3.63,-46.5,1.9,cream],
  [-14,-31.5,1.9,red],[-15.6,-27.4,1.86,cream]])cafe(k,x,z,r,c,.13,terraceDetail);
 for(const [x,z] of [[-11,-45],[4,-41],[-17,-23],[1,-26]])k.lamp(x,k.height(x,z),z);
}
