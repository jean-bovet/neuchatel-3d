import {type Kit,stone,cream,iron,type XY} from './shared/kit';
import {BoxGeometry,CircleGeometry,IcosahedronGeometry,RingGeometry} from 'three';
import {southGarden} from './southGarden';

export function cloister(k:Kit){
 southGarden(k);
 // Inner roof edge of the measured cloister. Columns stand in front of
 // the solid survey walls, with a dark backing to suggest gallery depth.
 const corners:XY[]=[[-191.3,-191.99],[-176.6,-200.1],[-168.92,-184.65],[-182.7,-177.03]];
 corners.forEach(([x,z],side)=>{
  const [u,v]=corners[(side+1)%4],span=Math.hypot(u-x,v-z),count=4;
  const step=span/count;
  k.at([x,44.1,z],Math.atan2(z-v,u-x),()=>{
   k.box([span/2,.19,.44],[span,.5,1],stone);
   k.box([span/2,.48,.44],[span,.13,1.09],cream);
   for(let i=0;i<count;i++){
    const cx=(i+.5)*step;
    // Three lancets beneath a plain circular opening.
    k.box([cx,2.49,.32],[step,4.66,.42],0xe0cda1);
    k.arch(cx,.54,.565,step-.21,3.97,true,stone);
    k.arch(cx,.54,.591,step-.46,3.81,true,0xd3b77e);
    const pitch=(step-.45)/3;
    for(const j of [-1,0,1])k.arch(cx+j*pitch,.54,.693,pitch-.088,2.52,true,0x28251d);
    for(const j of [-.5,.5]){
     const X=cx+j*pitch;
     k.post([X,1.36,.802],.094,.087,1.72,cream);
     for(const h of [.62,2.13,2.23])k.post([X,h,.802],.147,.159,.093,stone,10);
     k.post([X,2.32,.802],.13,.222,.145,cream,8);
    }
    k.add(new CircleGeometry(.41,28),[cx,3.535,.703],0x211d15);
    k.add(new RingGeometry(.39,.497,28),[cx,3.535,.716],0x997941);
    k.add(new RingGeometry(.47,.528,28),[cx,3.535,.754],cream);
    k.box([i*step,1.414,.82],[.43,2.92,1.182],stone);
    k.add(new BoxGeometry(.536,.16,1.4).rotateX(.58),[i*step,2.938,.914],cream);
    for(let j=0;j<9;j++){
     const a=i*step+.24+j*(step-.48)/8;
     for(let m=0;m<4;m++){
      const r=.17+.063*Math.sin(5*a+m);
      k.add(new IcosahedronGeometry(r,0).scale(1.32,1.46,1.23),
       [a+.19*Math.cos(2*m),.21+.1*m+.068*Math.cos(a*3),1.49+.21*Math.sin(2*m)],
       [0x36542c,0x5b7038,0x667e3a,0x466236][(m+j)%4],'leaves');
     }
     for(let d=0;d<3;d++){
      const h=.61+.24*Math.sin(j*8+d*1.24)+d*.15;
      k.bar([a,.27,1.46],[a+.124*(d-1),h,1.59],.012,0x435c31,4);
      k.add(new IcosahedronGeometry(.064),[a+.124*(d-1),h,1.59],j%4?0xf6eedc:0xb65173,'leaves');
     }
    }
   }
   k.box([span/2,4.85,.32],[span,.28,.76],stone);
   k.box([span/2,5.05,.37],[span,.117,.83],iron);
  });
 });
 // Mapped central garden circle and paths.
 const y=k.height(-180.3,-190.3);
 k.post([-180.3,y+.17,-190.3],.77,.73,.4,stone,12);
 k.post([-180.3,y+.44,-190.3],.76,.87,.18,cream,12);
 k.post([-180.3,y+.55,-190.3],.68,.68,.065,0x335659,24);
 for(const [x,z] of [[-215,-167],[-201,-172],[-188,-146],[-171,-154]])k.bench(x,k.height(x,z),z,-.49);
 // Courtyard stone benches either side of the open approach.
 for(const x of [-114,-119])k.bench(x,k.height(x,-201),-201,-1.96);
 // Local x follows the north wing, local z points into the courtyard.
 k.at([-139.6,43,-211.9],.4364,()=>{
  const timber=0x503420;
  // Tile dormers project from the pitched roof behind the eave.
  for(const x of [2.45,7.75,15.37,19.05]){
   k.box([x,12.37,-1.53],[2.73,1.54,1.42],timber);
   for(const dx of [-.85,0,.85]){
    k.box([x+dx,12.46,-.8],[.68,.88,.11],0x283036,'pane');
    k.box([x+dx,12.49,-.73],[.69,.048,.06],timber);
    k.box([x+dx,12.49,-.73],[.044,.91,.06],timber);
   }
   k.add(new BoxGeometry(3.04,.18,2.33).rotateX(.24),[x,13.33,-1.65],0x583829);
  }
  // Lean-to roof and timber supports.
  for(const x of [.54,3.16,5.78,8.4]){
   k.box([x,1.55,1.93],[.155,3.24,.155],timber);
   k.box([x,.19,1.93],[.31,.46,.31],stone);
   k.bar([x,2.25,1.93],[x,3.41,.86],.076,timber);
  }
  k.box([4.46,3.06,1.93],[8.62,.18,.21],timber);
  for(let i=0;i<10;i++){
   k.add(new BoxGeometry(8.92,.108,.277).rotateX(.31),[4.46,3.87-i*.075,i*.232+.09],i%2?0x894d34:0x77402c);
  }
  for(const x of [2.03,6.64]){
   k.box([x,1.31,.086],[1.98,2.72,.18],stone);
   k.box([x,1.26,.187],[1.6,2.54,.072],timber);
   k.box([x,1.26,.242],[.04,2.54,.04],iron);
  }
  // Narrow stair turret at the break between the two surveyed wall runs.
  k.at([12.43,0,.68],0,()=>{
   k.post([0,7.59,0],1.30,1.30,15.62,0x897658,8);
   for(const y of [.32,15.19,15.42])k.post([0,y,0],1.39,1.39,.16,stone,8);
   for(let j=-3;j<3;j++)k.at([0,0,0],(j+.5)*Math.PI/4,()=>{
    for(let row=0;row<50;row++){
     const split=.48+.19*Math.sin(row*53+j*19);
     for(const [left,right] of [[-.5,split-.5],[split-.5,.5]]){
      const palette=[0xb49f78,0xab946c,0xae9b77,0xb7a282,0xa49273];
      k.box([(left+right)/2,.155+row*.307,1.197],[right-left-.009,.295,.029],
       palette[Math.abs(row*7+Math.round(left*17)+j)%palette.length]);
     }
    }
    if(j===-3||j===2)return;
    for(const y of [1.86,4.56,7.26,9.96,12.66,14.56]){
     k.box([0,y,1.22],[.49,1.09,.07],stone);
     k.box([0,y,1.27],[.333,.93,.04],0x252324);
     k.box([0,y,1.31],[.34,.042,.035],iron);
     k.box([0,y-.525,1.261],[.55,.084,.153],stone);
    }
   });
   for(let j=0;j<18;j++){
    const r=1.58*(1-j/18);
    k.post([0,15.58+j*.186,0],r,r-.088,.204,j%2?0x6e4130:0x764638,8);
   }
   k.post([0,19.22,0],.041,.027,.89,iron);
   k.add(new IcosahedronGeometry(.133,1),[0,18.99,0],iron);
  });
 });
}
