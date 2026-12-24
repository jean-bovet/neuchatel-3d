import * as T from 'three';
import {type Kit,cream,iron,stone,glass,oak} from './shared/kit';
import {front,basin,terraceFront,sash} from './shared/craft';
import {fountainWater} from './shared/fountain';
import {banner} from './shared/flags';
import {strip} from './shared/ground';

export function prison(k:Kit){
 k.post([-209.1,62.31,-82.31],.079,.043,8.56,iron,8);
 // Top four wall charts of the tower. The two original slits on each side remain exposed.
 for(const [a,b,c,d] of [[-213,-78.4,-212.3,-85.5],[-212.3,-85.5,-206.1,-86.4],[-206.1,-86.4,-205.2,-79.4],[-205.2,-79.4,-213,-78.4]]){
  front(k,[a,b],[c,d],L=>{
   for(const h of [41.6,49.1,56.74,57.48])k.box([L/2,h,.056],[L,.17,.26],0xbfae90);
   for(const s of [-1,1]){
    for(let i=0;i<32;i++)k.box([L/2+s*(L/2-.29),40.23+i*.518,.034],[i%2?.51:.92,.459,.15],i%3?0xc2b599:0xb7a98e);
    for(const h of [43,50])k.box([L/2+s*.33,h+.59,.08],[.158,1.42,.24],cream);
   }
   for(let j=0;j<4;j++){
    const x=.5+j*(L-1)/3;
    k.box([x,58.61,-.12],[1.12,1.18,.71],0x9c8b6f);
    k.box([x,59.19,-.12],[1.19,.139,.79],stone);
    for(const s of [-1,1])k.add(new T.BoxGeometry(.76,.12,.89).rotateZ(s*.45),[x-s*.315,59.39,-.12],0x6d6352);
   }
   for(let i=.48;i<L;i+=1.17){
    k.box([i,57.07,.2],[.32,.56,.47],stone);
    k.box([i,58.55,-.37],[.047,1.12,.057],iron);
   }
   for(const h of [58.45,58.98])k.box([L/2,h,-.37],[L,.049,.054],iron);
   k.fine(d=>{
    for(let row=0;row<34;row++){
     for(let x=.69;x<L-.71;){
      const w=Math.min(.34+d.random()*.66,L-.67-x);
      if(Math.abs(x+w/2-L/2)>.79)d.box([x+w/2,40.69+row*.47,.025],[w-.025,.426,.089+d.random()*.11],
       [0x948873,0x978b79,0xb3a790,0x8c8377][Math.floor(d.random()*4)]);
      x+=w;
     }
    }
   });
  });
 }
 // South gable of the former prison, above the smaller houses.
 front(k,[-195.8,-61.61],[-210.07,-57.03],L=>{
  k.box([L/2,35,.06],[L,16.54,.27],0xd7b477);
  for(const h of [27.32,43.23])k.box([L/2,h,.26],[L+.15,.24,.64],stone);
  for(const x of [.37,L-.37])k.box([x,35.21,.24],[.69,16,.36],stone);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const x=2.01+i*(L-4.02)/3,y=29.37+j*3.81;
   k.box([x,y,.24],[1.22,1.67,.26],stone);
   k.box([x,y,.39],[.87,1.18,.08],0x332d22);
   for(const dx of [-.24,0,.24])k.box([x+dx,y,.47],[.056,1.18,.06],iron);
  }
  const face=new T.Shape([new T.Vector2(0,0),new T.Vector2(L,0),new T.Vector2(L/2,4.62)]);
  k.add(new T.ShapeGeometry(face),[0,43.16,.28],0xe2c796);
  for(const x of [0,L])k.bar([x,43.21,.4],[L/2,47.85,.4],.173,0x594638);
  k.add(new T.CircleGeometry(1.41,24,0,Math.PI),[L/2,43.53,.44],glass);
  k.add(new T.TorusGeometry(1.45,.144,6,24,Math.PI),[L/2,43.53,.51],stone);
 });
 front(k,[-213.9,-62.7],[-232.9,-62.8],L=>{
  for(let i=0;i<6;i++){
   const x=L*(i+.5)/6;
   for(const y of [25.1,29.08,33.06,37.04]){
    k.box([x,y,.07],[1.15,1.74,.25],0xb19772);
    k.box([x,y,.21],[.9,1.46,.09],glass,k.random()<.22?'pane':'solid');
    for(const dx of [-.27,0,.27])k.box([x+dx,y,.29],[.04,1.49,.04],iron);
    k.box([x,y-.84,.2],[1.39,.15,.38],cream);
   }
  }
  k.box([L/2,39.39,.12],[L,.34,.56],stone);
 });
 for(const [x,z] of [[-236,-77],[-235,-66],[-234,-57],[-226,-56]])k.lamp(x,k.height(x,z)+.13,z,4.2);
}

// Interpreted polychrome sculpture above the existing fountain capitals.
// Swiss inventory KGS 04079 (winged shield bearer) and 04081 (Justice).
function griffin(k:Kit){
 const gold=0xd6a244,wing=0x397168;
 k.add(new T.SphereGeometry(.36,10,8).scale(.91,1.36,1),[0,4.05,-.08],gold);
 k.bar([0,4.19,0],[0,4.77,.11],.24,gold,9,.16);
 k.add(new T.SphereGeometry(.228,10,7),[0,4.81,.15],gold);
 k.bar([0,4.82,.27],[0,4.74,.59],.119,0xb87823,6,.025);
 k.bar([0,4.76,.56],[0,4.66,.54],.047,0xb87823,6,.01);
 k.add(new T.SphereGeometry(.36,10,7).scale(.9,1.19,.29),[0,4.01,.38],0xa22b24);
 for(const s of [-1,1]){
  k.bar([s*.12,4.94,.12],[s*.18,5.16,.06],.075,gold,6,.013);
  k.post([s*.139,4.85,.316],.036,.036,.056,iron,6);
  k.bar([s*.21,4.25,0],[s*.3,4.15,.4],.083,gold);
  k.bar([s*.21,3.98,-.09],[s*.28,3.58,.17],.11,gold);
  k.bar([s*.25,3.59,.13],[s*.25,3.59,.31],.088,gold);
  for(let i=0;i<8;i++){
   const u=i/7;
   k.bar([s*.18,4.08+.33*u,-.11],[s*(.88-.36*u),4.41+.94*u,-.36],
    .106,i%2?wing:0x4f897e,6,.025);
  }
  k.bar([s*.21,4.37,-.11],[s*.52,5.35,-.36],.044,gold);
  k.bar([0,4.04,.49],[s*.19,4.18,.47],.044,iron,5,.073);
 }
 k.bar([0,3.84,.483],[0,4.21,.49],.058,iron);
}

function ladyJustice(k:Kit){
 const gold=0xe8b548,blue=0x315780;
 k.post([0,4.05,0],.4,.16,.93,blue);
 for(let i=0;i<12;i++)k.at([0,0,0],i*Math.PI/6,()=>{
  k.bar([0,3.64,.365],[0,4.48,.155],.049,i%3?0x496c93:gold,5,.016);
 });
 k.post([0,4.68,0],.17,.253,.42,0x9d3430);
 k.post([0,4.51,0],.19,.19,.082,gold);
 k.add(new T.SphereGeometry(.18,10,8),[0,5.09,0],0xe7bf91);
 k.post([0,5.1,0],.185,.185,.055,cream);
 k.post([0,5.26,0],.17,.215,.147,gold);
 for(const s of [-1,1]){
  k.bar([s*.19,4.81,0],[s*.39,4.62,.09],.103,blue);
  k.bar([s*.39,4.62,.09],[s*.62,4.98,.22],.071,cream);
 }
 k.bar([-.62,4.84,.22],[-.62,5.18,.22],.036,gold);
 k.bar([-.79,5.13,.22],[-.45,5.13,.22],.035,gold);
 k.bar([-.62,5.16,.22],[-.62,6.07,.22],.066,0xe0e3da,4,.008);
 k.bar([.62,4.98,.22],[.72,5.26,.24],.021,gold);
 k.bar([.32,5.19,.24],[1.12,5.19,.24],.02,gold);
 for(const x of [.34,1.1]){
  for(const s of [-1,1])k.bar([x,5.19,.24],[x+s*.156,4.76,.24],.011,gold,4);
  k.post([x,4.73,.24],.059,.18,.092,gold,10);
 }
}

export function banneret(k:Kit){
 // Survey fronts 99AC0B and E0CEBB. The coloured shutters and the stone
 // profile are interpreted from the old town reference across the fountain.
 front(k,[-22,-134.8],[-19.6,-127.8],L=>{
  const middle=L/2;
  k.box([middle,14.53,.041],[L,13.85,.108],0xd9b478);
  k.box([middle,8.81,.125],[L,2.34,.21],0xa48d71);
  for(let row=0;row<27;row++){
   const y=9.32+row*.448;
   for(let x=row%2?-.52:0;x<L;x+=1.07){
    const a=Math.max(0,x),b=Math.min(L,x+1.07);
    if(b-a>.05)k.box([(a+b)/2,y,.105],[b-a-.015,.438,.052],row%3?0xdfbd83:0xdab57b);
   }
  }
  for(const y of [10.08,13.55,17.13,20.98]){
   k.box([middle,y,.212],[L,.128,.29],stone);
   k.box([middle,y+.12,.193],[L,.083,.22],cream);
  }
  for(const x of [1.09,middle,L-1.09]){
   for(const y of [14.86,18.56]){
    sash(k,x,y,.14,1.38,2.14);
    k.box([x,y+.29,.368],[1.5,.126,.115],stone);
    k.box([x,y+1.17,.27],[1.97,.166,.36],stone);
    if(y<16){
     for(const d of [-1,1])k.bar([x+d,16.14,.41],[x,16.73,.41],.081,stone);
     k.add(new T.CylinderGeometry(.186,.186,.065,12).rotateX(Math.PI/2),[x,16.34,.29],stone);
    }
   }
   k.arch(x,11.06,.245,1.68,2.31,false,x===middle?oak:glass);
   for(const dx of [-.74,0,.74])k.box([x+dx,11.8,.302],[.072,1.48,.11],oak);
   k.box([x,12.53,.315],[1.59,.089,.16],oak);
   k.box([x,11.055,.285],[1.91,.12,.43],cream);
  }
 });
 // The surveyed lower volume projects two metres into the square.
 front(k,[-20,-135.4],[-18,-130],L=>{
  k.box([L/2,10.96,.014],[L,.18,.395],cream);
  k.box([L/2,10.8,.04],[L,.139,.24],stone);
  for(const y of [11.36,11.94])k.box([L/2,y,.014],[L,.052,.063],iron);
  for(let x=.055;x<L;x+=.146)k.box([x,11.49,.014],[.023,.91,.026],iron);
  for(let x=.13;x<L;x+=1.4)k.post([x,11.49,.014],.047,.039,1,iron);
 });
 front(k,[-18,-130],[-20.2,-126.9],L=>{
  k.box([L/2,10.96,.014],[L,.18,.395],cream);
  k.box([L/2,11.94,.014],[L,.052,.063],iron);
  for(let x=.06;x<L;x+=.145)k.box([x,11.49,.014],[.023,.91,.026],iron);
 });
 front(k,[-21.2,-122.6],[-11.1,-125.7],L=>{
  k.box([L/2,15.31,.066],[L,14.27,.159],0xf0d394);
  for(const y of [12.43,22.13])k.box([L/2,y,.22],[L,.23,.34],stone);
  for(let j=0;j<4;j++){
   const x=(j+.5)*L/4;
   for(const y of [13.97,17.16,20.34]){
    sash(k,x,y,.163,1.01,1.83,0xc28269);
    k.box([x,y+1.078,.325],[1.52,.15,.37],stone);
    k.box([x,y+1.18,.3],[1.69,.085,.44],stone);
   }
   k.box([x,10.19,.193],[L/4-.21,4.11,.165],oak);
   k.box([x,10.71,.297],[L/4-.477,2.69,.091],glass,j%2?'solid':'pane');
   k.box([x,10.71,.36],[.069,2.69,.095],cream);
   k.add(new T.BoxGeometry(L/4-.04,.08,1.37).rotateX(.33),[x,11.97,.94],0x853344);
   k.box([x,11.67,1.56],[L/4-.044,.16,.077],0x80313d);
  }
 });
 terraceFront(k,[-17,-142.8],[-27.8,-138],24.98,0xd5aa7b,0x375946);
 terraceFront(k,[-31.2,-131.5],[-22.6,-134.6],22.71,0xe1ceb2,0x7e3b34);
 terraceFront(k,[-2.4,-144.7],[-11.3,-143.2],21.89,0xe9d3b2,0x394d55);
 strip(k,[-32,-131],[4,-141],10,0xb6a691,.29);
 strip(k,[-20,-117],[-10,-143],11,0xafa08d,.32);
 strip(k,[-18,-129],[-6,-131],8,0xb6a691,.285);
 for(const x of [-19.62,-17.49]){
  const z=-124.66-(x+20)*.31,h=k.height(x,z)+.34;
  k.post([x,h+.37,z],.071,.052,.76,iron);
  k.post([x,h+.77,z],.415,.415,.066,cream,16);
  for(const s of [-1,1]){
   k.at([x+s*.639,h,z-s*.206],.30,()=>{
    k.box([0,.424,0],[.442,.049,.447],oak);
    for(const side of [-1,1]){
     k.bar([s*.19,0,.178*side],[s*.233,.86,.178*side],.022,iron);
     k.bar([-s*.19,0,.178*side],[-s*.19,.43,.178*side],.022,iron);
    }
    k.box([s*.224,.76,0],[.05,.165,.423],oak);
   });
  }
 }
 for(const [x,z] of [[-14.3,-134.3],[45.4,-162.4],[95.2,-81.4],[-83.6,-136.7]]){
  const y=k.height(x,z)+.29,gold=0xd1a441,red=0x99271e;
  const flag=x===-14.3;
  k.post([x,y-.42,z],flag?2.08:1.69,flag?2.08:1.69,.94,stone,8);
  const radius=flag?1.86:1.48;
  basin(k,x,z,y,radius,8);
  k.details.push(fountainWater({origin:[x,y+.715,z],radius:radius-.124,sides:8,count:2,yaw:1.27,
   start:.684,reach:1.12,height:.885,lift:.34,thickness:.034}));
  // Vertical stone panels and individual coping blocks follow the octagon.
  for(let i=0;i<8;i++)k.at([x,y,z],(i+.5)*Math.PI/4,()=>{
   const width=2*radius*Math.sin(Math.PI/8),face=radius*Math.cos(Math.PI/8);
   k.box([0,.353,face+.013],[width-.039,.362,.081],i%2?0xb89f76:0xc4ad85);
   k.box([0,.339,face+.061],[width-.208,.235,.032],0xa28b66);
   k.box([0,.339,face+.082],[width-.26,.188,.025],0xbca584);
   k.box([0,.177,face+.017],[width+.054,.068,.158],stone);
   const inner=face-.138,outer=face+.104,t=Math.tan(Math.PI/8);
   const block=new T.Shape();
   block.moveTo(-inner*t+.009,-inner);
   block.lineTo(inner*t-.009,-inner);
   block.lineTo(outer*t-.009,-outer);
   block.lineTo(-outer*t+.009,-outer);block.closePath();
   k.add(new T.ExtrudeGeometry(block,{depth:.137,bevelSegments:1,bevelThickness:.014,bevelSize:.005})
    .rotateX(-Math.PI/2),[0,.641,0],i%2?0xe3cda3:0xead7af);
  });
  k.post([x,y+.807,z],.46,.438,.182,0xbca478,12);
  k.post([x,y+.736,z],.488,.482,.038,0x59726a,12);
  k.at([x,y,z],1.27,()=>{
   k.post([0,2.07,0],.27,.194,2.92,stone,12);
   for(const [h,r,c] of [[.95,.48,stone],[1.13,.38,gold],[1.34,.29,red],[2.97,.24,red],[3.11,.29,gold],[3.27,.41,0x307264],[3.49,.51,gold]]){
    k.post([0,h,0],r,r+.026,.157,c,10);
   }
   for(const s of [-1,1]){
    k.bar([0,1.6,0],[s*.64,1.6,0],.064,iron);
    for(const d of [.312,.549,.666])k.bar([s*(d-.026),1.6,0],[s*(d+.026),1.6,0],.089,gold,12);
    k.bar([s*.3,1.298,0],[s*.545,1.56,0],.022,iron);
    k.add(new T.TorusGeometry(.092,.017,6,16),[s*.408,1.485,0],gold);
   }
   if(x===45.4)return ladyJustice(k);
   if(x===-83.6)return griffin(k);
   if(x===95.2){
    k.add(new T.SphereGeometry(.45,12,8).scale(.83,1.42,.72),[0,4.08,0],gold);
    k.add(new T.IcosahedronGeometry(.42,1),[0,4.76,.08],0x9e7126);
    k.add(new T.SphereGeometry(.26,12,8),[0,4.78,.32],gold);
    k.add(new T.SphereGeometry(.137,8,6),[0,4.67,.54],stone);
    for(const s of [-1,1]){
     k.bar([s*.26,4.27,.13],[s*.24,3.67,.34],.111,gold);
     k.add(new T.SphereGeometry(.108,8,6),[s*.21,5.04,.23],gold);
     k.add(new T.SphereGeometry(.034,8,6),[s*.101,4.83,.549],iron);
    }
    return;
   }
   for(const s of [-1,1]){
    k.bar([s*.16,3.55,0],[s*.112,4.24,0],.095,s<0?red:0x307565);
    k.bar([s*.19,4.68,0],[s*.36,4.32,.12],.088,gold);
   }
   k.post([0,4.43,0],.2,.262,.54,flag?0x92a4aa:stone);
   k.add(new T.SphereGeometry(.158,12,8),[0,4.9,0],stone);
   k.post([0,5.03,0],.21,.13,.119,gold);
   if(flag){
    // Gilded leaf capital, painted flutes and the small red escutcheon.
    for(let i=0;i<12;i++)k.at([0,0,0],i*Math.PI/6,()=>{
     k.bar([0,1.42,.26],[0,2.94,.216],.035,i%2?red:gold);
     k.add(new T.SphereGeometry(.075,7,5).scale(1,2.25,1).rotateX(.38),[0,3.306,.389],gold);
    });
    k.post([0,3.645,0],.417,.46,.132,red);
    k.post([0,4.18,0],.24,.2,.138,0x216453);
    k.post([0,4.66,0],.277,.21,.066,gold);
    k.add(new T.SphereGeometry(.175,10,7).scale(1,.772,1),[0,5.032,0],0x555862);
    k.add(new T.SphereGeometry(.146,10,7).scale(1,1.53,.79),[-.25,3.996,.19],gold);
    k.add(new T.IcosahedronGeometry(.154,1),[-.25,4.183,.22],gold);
    k.box([-.22,3.827,.32],[.331,.355,.079],red);
    k.box([-.22,3.827,.363],[.228,.057,.03],cream);
    k.box([-.22,3.827,.363],[.057,.235,.03],cream);
    k.bar([.44,3.55,.14],[.44,6.2,.14],.029,gold);
    k.add(new T.SphereGeometry(.058,10,7),[.44,6.22,.14],gold);
    k.attach(banner(1.06,.68,false),[.44,5.78,.14]);
   }
  });
 }
 k.lamp(-17,k.height(-17,-141)+.27,-141,3.89);
}
