import * as T from 'three';
import {type Kit, type P, iron, cream, glass, stone, oak} from './shared/kit';
import {sash} from './shared/craft';

// Local x climbs from the junction with Grand Rue. Local z is camera-right.
// Survey wall ends projected onto that frame, followed by the measured eave.
const left=[
 [.69,-4.59,8.48,-3.23,20.62],[8.48,-3.23,16.63,-3.43,21.12],
 [16.63,-3.43,22.66,-3.3,24.24],[22.66,-3.3,25.77,-3.03,24.15],
 [25.77,-3.03,30.06,-2.88,23.11],[30.06,-2.88,34.15,-2.77,24.7],
 [34.15,-2.77,39.32,-2.63,22.18],[39.35,-2.63,43.44,-2.6,24.86],
 [43.44,-2.61,50.71,-2.77,28.69],[50.71,-2.77,58.89,-3.04,28.69],
 [58.89,-3.04,64.54,-3.35,30.97],[64.54,-3.35,69.56,-4.12,31.83],
 [69.9,-4.17,75.58,-4.82,32.08]
];
const right=[
 [.36,2.26,7.56,2.4,19.7],[7.56,2.4,15.96,2.52,20.78],
 [15.96,2.52,22.3,2.72,20.55],[22.3,2.72,28.55,3,22.08],
 [28.55,3,37.13,3.38,24.4],[38.01,3.3,43.67,3.3,23.72],
 [43.67,3.3,53.73,2.98,25.89],[60.76,3.03,75.54,3.2,30.96]
];
const start:P=[13.9,0,-218.9],yaw=Math.atan2(.72,.694);
const c=Math.cos(yaw),s=Math.sin(yaw);
const xz=(u:number,v:number)=>[start[0]+c*u+s*v,start[2]-s*u+c*v] as const;
const plaster=[0xded8c9,0xdbc195,0xbd785f,0xf2deba,0xcabca8,0xd6a279,0xe7ceb2];
const shades=[0x6d7875,0x52606c,0x93604c,0x74665c,0x667463];
const stonework=[0x8a8174,0xbfa57d,0xa49280,0xbaac92];

function climb(k:Kit){
 const p=k.pavement;
 const grade=(u:number)=>k.height(...xz(u,0));
 // Keep both stair edges above the interpolated terrain on the crossfall.
 const knots=Array.from({length:21},(_,i)=>{
  const u=i*4;
  return Math.max(grade(u),k.height(...xz(u,-2)),k.height(...xz(u,2)))+.35;
 });
 function level(u:number){
  const j=Math.floor(u/4);
  return T.MathUtils.lerp(knots[j],knots[j+1],u/4-j);
 }
 const axis=(u:number)=>-.47+.006*u;
 p.at(start,yaw,()=>{
  for(let i=0;i<152;i++){
   const a=i*.5,b=a+.5,x=a+.25,y=level(x),z=axis(x);
   const angle=Math.atan2(level(b)-level(a),.5);
   const slab=(offset:number,w:number,h:number,tone:number,lift=0,skew=0)=>{
    // Shear the slab so the end faces stay vertical at changes of grade.
    const block=new T.BoxGeometry(b-a,h,w);
    block.applyMatrix4(new T.Matrix4().makeShear(Math.tan(angle),axis(1)-axis(0)+skew,0,0,0,0));
    p.add(block,[x,y-h/2+lift,z+offset],tone,'asphalt');
   };
   // Original interlocking bands inspired by the changing street murals.
   // Reuse the sloping slabs so the paint follows the grade without a decal.
   const palette=[0x16586b,0x309898,0xe9cb88,0xcb5238,0x963549,0x433956];
   const band=Math.floor((x+1.1*Math.sin(.69*x))/1.6);
   const paint=new T.Color(palette[band%palette.length]);
   slab(0,2.4,.23,paint.multiplyScalar(.95+k.random()*.1).getHex());
   const start=.52*Math.sin(.55*a),end=.52*Math.sin(.55*b);
   const offset=(start+end)/2,skew=(end-start)/(b-a);
   slab(offset,.58,.024,palette[(band+2)%palette.length],.007,skew);
   slab(-offset,.096,.024,0xffebbd,.014,-skew);
   for(const side of [-1,1]){
    slab(side*1.215,.076,.19,0x615d58);
    // Bed short granite setts in the edge of the painted central ramp.
    for(let j=0;j<3;j++){
     const u=a+(j+.5)/6;
     const tile=new T.BoxGeometry(.158/Math.cos(angle),.056,.212).rotateZ(angle);
     p.add(tile,[u,level(u)-.012,axis(u)+side*1.08],stonework[(i+j+2+side)%4],'asphalt');
    }
    p.add(new T.BoxGeometry(.507/Math.cos(angle),.042,.048).rotateZ(angle),
     [x,y-.002,z+side*.945],0xd4c8b1,'asphalt');
   }
  }
  for(const side of [-1,1]){
   const walls=side<0?left:right;
   let a=0;
   while(a<75){
    let b=a+.52;
    while(b<75&&level(b)-level(a)<.126&&b-a<1.46)b+=.04;
    const x=(a+b)/2,y=level(b),z=axis(x);
    const segment=walls.find(([l,,r])=>x>=l&&x<=r);
    const edge=segment?T.MathUtils.lerp(segment[1],segment[3],(x-segment[0])/(segment[2]-segment[0])):side*3.2;
    const w=Math.abs(edge-z)-1.22+.12;
    p.box([x,y-.2,z+side*(1.22+w/2)],[b-a+.012,.4,w],0x706862);
    const tiles=Math.max(2,Math.round(w/.54));
    for(let j=0;j<tiles;j++){
     const v=z+side*(1.22+w*(j+.5)/tiles);
     const surface=[0x877f76,0x8e857c,0x857e77,0x93897f][(j+Math.floor(a*2))%4];
     p.box([x,y-.027,v],[b-a-.012,.082,w/tiles-.009],surface,'asphalt');
     p.box([a+.032,y-.031,v],[.081,.097,w/tiles-.008],0xbfb49f,'asphalt');
    }
    a=b;
   }
  }
  for(const x of [.65,8.4,27,46,63]){
   const y=level(x),z=axis(x);
   const pitch=Math.atan2(level(x+.2)-level(x-.2),.4);
   p.add(new T.BoxGeometry(.28,.027,.42).rotateZ(pitch),[x,y+.009,z],iron);
   for(let i=-4;i<=4;i++)p.add(new T.BoxGeometry(.24,.023,.013).rotateZ(pitch),[x,y+.026,z+i*.042],0xaaa49c);
  }
  const slope=Math.atan2(level(3.5)-level(2.5),1);
  p.add(new T.CylinderGeometry(.29,.29,.038,24).rotateZ(slope),[3,level(3),axis(3)-.23],0x666665);
  p.add(new T.CylinderGeometry(.267,.267,.038,24).rotateZ(slope),[3,level(3)+.008,axis(3)-.23],0x93968b);
 });
 return level;
}

export function chavannes(k:Kit){
 const level=climb(k);
 k.at(start,yaw,()=>{
  for(const [side,walls] of [[-1,left],[1,right]] as const){
   walls.forEach(([a,v,b,t,top],i)=>{
    const L=Math.hypot(b-a,t-v),mid=(a+b)/2;
    const base=level(mid),trim=stonework[(i+(side>0?2:0))%4];
    k.at([mid,0,(v+t)/2],Math.atan2(v-t,b-a)+(side>0?Math.PI:0),()=>{
     const height=top-level(a)+.45;
     k.box([0,top-height/2,.034],[L,height,.105],plaster[(i+(side>0?4:0))%7]);
     const count=Math.max(2,Math.round(L/2.52)),step=L/count;
     const lintel=base+3.26;
     k.box([0,lintel,.16],[L,.19,.29],trim);
     k.box([0,top-.19,.19],[L,.15,.42],stone);
     k.box([0,top-.063,.32],[L,.13,.25],oak);
     for(let x=-L/2+.23;x<L/2;x+=.53)k.box([x,top-.34,.23],[.14,.18,.45],oak);
     for(let j=0;j<count;j++){
      const x=(j+.5)*step-L/2;
      const rows=Math.max(1,Math.round((top-lintel)/3.15));
      for(let row=0;row<rows;row++){
       const y=lintel+(row+.5)*(top-lintel)/rows;
       const width=Math.min(step*.48,1.075),paint=step>2.21?shades[i%5]:0;
       sash(k,x,y,.088,width,1.73,paint);
       // The wall stays on its survey line. Bring the surround past the sash.
       k.fine(detail=>{
        detail.box([x,y+.943,.224],[width+.31,.156,.268],trim);
        detail.box([x,y+1.05,.272],[width+.42,.058,.31],stone);
        detail.box([x,y-.883,.285],[width+.38,.055,.265],cream);
        for(const sign of [-1,1]){
         detail.box([x+sign*(width/2+.074),y,.23],[.092,1.73,.25],stone);
         if(!paint)continue;
         const sx=x+sign*(width*.75+.148);
         for(const edge of [-1,1]){
          detail.box([sx+edge*width*.198,y,.291],[.054,1.73,.053],paint);
          detail.box([sx,y+edge*.815,.29],[width*.36,.10,.05],paint);
         }
        }
       });
      }
      const floor=level(mid-side*x),h=lintel-floor;
      const doorway=j===Math.floor(count/2),w=step-.38;
      k.box([x,floor+h/2-.2,.11],[step,h+.4,.12],trim);
      if(doorway&&i%3===1){
       k.arch(x,floor,.19,Math.min(w,1.68),h-.25,false,oak);
       k.box([x,floor+1.08,.217],[Math.min(w,1.68)*.78,1.86,.054],glass);
      }else{
       k.box([x,floor+h/2,.19],[w,h-.18,.09],doorway?oak:iron);
       k.box([x,floor+h/2+.12,.25],[w-.17,h-.62,.05],doorway?0x24323a:0x324244,'solid');
       if(doorway){
        k.box([x+w*.32,floor+1.17,.34],[.035,.45,.067],0xc2aa75);
       }else{
        const raised=side>0&&i===0;
        k.box([x,floor+(raised?.596:.35),.31],[w,raised?.91:.34,.18],trim);
        const shelves=raised?[]:(j+i)%2?[.6]:[.59,1.19];
        for(const shelf of shelves){
         k.box([x,floor+shelf,.306],[w-.15,.054,.088],oak);
         for(let n=0;n<4;n++){
          const h=.18+.21*k.random();
          const px=x+(n-1.5)*(w-.18)/4;
          const tones=[0xb28750,0x6c4340,0x4a695c,0xaca586,0xb4a387];
          k.box([px,floor+shelf+h/2,.308],[w*.132,h,.034],tones[(i+j+n)%5]);
          k.box([px,floor+shelf+.095,.329],[w*.077,.033,.012],cream);
         }
        }
       }
       k.box([x,lintel-.63,.3],[w,.064,.075],trim);
       k.box([x,floor+h/2,.3],[.047,h-.17,.079],trim);
      }
      k.box([x,floor-.033,.246],[w,.18,.39],stone);
      for(let r=0;r<7;r++)k.box([x-step/2+.105,lintel-.36-r*.475,.2],[.24,.458,.19],trim);
     }
     const drain=L/2-.127;
     if([0,3,6,9].includes(i)){
      const x=-L/2+.44,h=level(mid-side*x);
      k.post([x,h+.29,.62],.19,.27,.48,0x864f36,10);
      k.post([x,h+.53,.62],.29,.29,.078,0xb57049,10);
      for(let j=0;j<8;j++){
       const u=x+.195*Math.cos(j*2.4),v=.62+.195*Math.sin(j*2.4);
       k.add(new T.IcosahedronGeometry(.18,1).scale(.84,1.23,.92),[u,h+.64+.06*(j%3),v],j%2?0x3e5e32:0x66763c,'leaves');
       k.add(new T.DodecahedronGeometry(.067),[u,h+.85+.06*(j%3),v],j%3?0xbd3742:cream,'leaves');
      }
     }
     if(i===0&&side>0){
      k.box([0,lintel+.236,.14],[L,.255,.144],0xb3a085);
      for(let row=0;row<6;row++)for(let j=0;j<=count;j++)
       k.box([j*L/count-L/2,lintel-.38-row*.442,.22],[.38,.425,.175],0xb3a085);
     }
     if(i===0||i%3===2){
      for(const end of [-1,1])for(let j=0;j<6;j++)
       k.box([end*(L/2-.18),lintel-.35-j*.495,.199],[.365,.48,.184],trim);
     }
     if(i===2||i===5){
      const width=L*.52;
      k.add(new T.BoxGeometry(width,.07,1.01).rotateX(.44),[0,lintel-.29,.69],cream);
      k.box([0,lintel-.61,1.13],[width,.19,.06],0xcabb91);
     }
     k.bar([drain,base-.42,.33],[drain,top-.22,.33],.049,0x56483e);
     for(let y=base+.6;y<top-.4;y+=2.15)k.box([drain,y,.33],[.14,.054,.15],iron);
     if(i%3===2){
      k.box([0,top-3.06,.58],[L-.62,.18,1.07],stone);
      k.box([0,top-2.16,1.09],[L-.62,.055,.059],iron);
      for(let j=.35;j<L-.3;j+=.143)k.box([j-L/2,top-2.6,1.09],[.022,.89,.021],iron);
     }
    });
   });
  }
  // Four gently sagging strands, following the seasonal photograph.
  for(const v of [-1.8,-.83,.16,1.13]){
   const pos=(u:number):P=>[u,level(u)+6.6-.52*Math.sin(Math.PI*(u%16)/16),v];
   for(let i=0;i<136;i++){
    const u=i*.47;
    k.bar(pos(u),pos(u+.47),.012,iron,4);
    const [,y]=pos(u);
    k.box([u,y-.06,v],[.033,.12,.033],iron);
    k.box([u,y-.13,v],[.048,.078,.048],cream,'lamp');
   }
  }
  for(const u of [0,16,32,48,64])k.bar([u,level(u)+6.6,-4],[u,level(u)+6.6,3.25],.017,iron);
  for(const u of [13,34,55]){
   const h=level(u)+5.78;
   k.bar([u,h+.48,-3.5],[u,h+.48,3.3],.021,iron);
   k.bar([u,h+.48,0],[u,h,0],.023,iron);
   k.post([u,h,0],.24,.055,.169,iron);
   k.post([u,h-.239,0],.126,.19,.331,cream,6,'lamp');
   k.post([u,h-.425,0],.155,.111,.067,iron);
  }
 });
 // The crown is visible above the upper landing in the uphill reference.
 k.trees.push([68.7,-279.4,3.19,1]);
}

// Separate faces keep the lettering readable from either direction.
export function shopSigns(k:Kit){
 const group=new T.Group();
 group.position.set(...start);group.rotation.y=yaw;
 for(const [u,v,side,kind] of [[10,2.43,1,'book'],[6,-3.68,-1,'oval'],[19,-3.33,-1,'round'],[21,2.65,1,'oval'],[32,-2.8,-1,'oval']] as const){
  const z=v-side*.91,h=k.height(...xz(u,0))+3.69;
  k.at(start,yaw,()=>{
   k.bar([u,h+.52,v],[u,h+.52,z-side*.59],.035,iron);
   k.bar([u,h+.9,v],[u,h+.52,z],.024,iron);
   for(const dx of [-.29,.29])k.bar([u,h+.52,z+dx],[u,h+.21,z+dx],.015,iron);
  });
  const cv=document.createElement('canvas');cv.width=384;cv.height=272;
  const ctx=cv.getContext('2d')!;
  ctx.fillStyle=kind==='book'?'#163f40':kind==='round'?'#e9e5d4':'#242728';
  ctx.beginPath();
  if(kind==='book')ctx.roundRect(3,3,378,266,18);
  else ctx.ellipse(192,136,kind==='oval'?189:132,132,0,0,Math.PI*2);
  ctx.fill();
  ctx.strokeStyle='#bda268';ctx.lineWidth=7;ctx.stroke();
  ctx.fillStyle=kind==='round'?'#8e764e':'#edd395';ctx.textAlign='center';
  if(kind==='book'){
   ctx.font='53px Georgia';ctx.fillText('BOUTIQUE',192,72);
   ctx.font='38px Georgia';ctx.fillText('DU',192,131);
   ctx.font='87px Georgia';ctx.fillText('LIVRE',192,222);
  }else{
   ctx.font='118px Georgia';ctx.fillText(kind==='oval'?'❦':'◎',192,179);
  }
  const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshStandardMaterial({map:texture,alphaTest:.45});
  for(const d of [-1,1]){
   const mesh=new T.Mesh(new T.PlaneGeometry(1.08,.765),material);
   mesh.position.set(u+d*.026,h,z);mesh.rotation.y=d*Math.PI/2;group.add(mesh);
  }
 }
 return group;
}
