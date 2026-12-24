import {CanvasTexture,CircleGeometry,Mesh,MeshStandardMaterial,PlaneGeometry,Quaternion,SRGBColorSpace,Vector3} from 'three';
import {type Kit,type P,glass,iron,oak,stone} from './shared/kit';
import {schoolGrounds,templeApproach} from './parcsGrounds';

const school:P=[-460.748,0,-343.919],yaw=Math.atan2(31.721,60.301);
const dial:P=[48.5,87.34,.75];
const plaster=0xffebc9,trim=0xe4c693,sash=0xb68545;
const circle=new CircleGeometry(1,32);

// Original sunburst and oval cartouches. This texture belongs to the near
// group so the phone releases it with the rest of the school.
export function paintedClock(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=256;
 const c=canvas.getContext('2d')!;
 c.translate(128,128);
 c.fillStyle='#e1bd81';c.fillRect(-128,-128,256,256);
 c.strokeStyle='#582b21';c.lineWidth=2;
 c.strokeRect(-117,-117,234,234);
 for(let i=0;i<48;i++){
  c.rotate(Math.PI/24);
  c.fillStyle=i%2?'#903f32':'#f7d16a';
  c.beginPath();c.moveTo(-6,0);c.lineTo(0,-96);c.lineTo(6,0);c.fill();
 }
 c.font='bold 32px serif';c.textAlign='center';c.textBaseline='middle';
 for(let i=1;i<=12;i++){
  const x=99*Math.sin(i*Math.PI/6),y=-99*Math.cos(i*Math.PI/6);
  c.fillStyle='#fff9ed';c.beginPath();c.ellipse(x,y,17,25,0,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle='#241d22';c.fillText(String(i),x,y,27);
 }
 for(const [x,y] of [[-40,-92],[68,39]]){
  c.beginPath();c.moveTo(0,0);c.lineTo(x,y);
  c.lineWidth=15;c.strokeStyle='#291c18';c.stroke();
  c.lineWidth=5;c.strokeStyle='#ffda61';c.stroke();
 }
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;
 const mesh=new Mesh(new PlaneGeometry(3.1,3.1),new MeshStandardMaterial({map,color:0xc4b59e,roughness:1}));
 mesh.name='Parcs clock';
 mesh.rotation.y=yaw;
 mesh.position.set(...dial).applyAxisAngle(new Vector3(0,1,0),yaw).add(new Vector3(...school));
 return mesh;
}

// Parallel courses on the inclined roof, narrowed at the hips.
function solar(k:Kit,base:P,width:number,rise:number,run:number,taper:number){
 const slope=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.atan2(run,rise));
 const tile=new PlaneGeometry();
 const length=Math.hypot(rise,run);
 for(let row=0;row<5;row++){
  const t=(row+.5)/5,w=width-taper*(row+1)/5,n=Math.floor(w/1.2);
  for(let i=0;i<n;i++)k.add(tile,[base[0]+w*((i+.5)/n-.5),base[1]+rise*t,base[2]-run*t],
   (i+row)%3?0x344154:0x394859,'solid',[w/n-.035,length/5-.04,1],slope);
 }
}

export function parcs(k:Kit,distant=false){
 k.at(school,yaw,()=>{
  // Along-wall limits, projection, cornice level and bay count.
  for(const [left,right,z,top,count] of [[0,9.6,0,85.7,3],[9.6,20.49,.4,88.5,4],
    [20.49,38.44,0,85.7,6],[38.44,58.59,.4,89.65,6],[58.59,68.15,0,85.7,3]]){
   const mid=(left+right)/2,w=right-left;
   k.box([mid,(top+68)/2,z+.06],[w,top-68,.16],plaster);
   k.box([mid,70.6,z+.16],[w,5.7,.14],0xb7b5ac);
   k.box([mid,top-.22,z+.25],[w,.32,.55],trim);
   if(top>86)k.box([mid,84.98,z+.21],[w,.28,.42],stone);
   for(let i=0;i<count;i++){
    const x=left+(i+.5)*w/count;
    for(const y of [71.42,75.6,79.45,83.25,87.25]){
     if(y+1>top)continue;
     const door=y<72&&Math.abs(x-48.5)<2;
     const h=door?3.48:y>86?1.94:2.35,cy=door?70.98:y;
     if(y>86&&top>89){
      for(const offset of [-.58,.58]){
       if(Math.abs(x+offset-mid)<1.6)continue;
       k.box([x+offset,y,.68],[.94,h,.08],0x37424b);
       if(!distant)k.fine(f=>{
        f.box([x+offset,y+.46,.74],[.96,.086,.08],sash);
        f.box([x+offset,y,.74],[.066,h,.06],sash);
        f.box([x+offset,y+1.08,.71],[1.14,.15,.25],stone);
       });
      }
      continue;
     }
     k.box([x,cy,z+.27],[1.83,h,.1],door?oak:distant?0x37424b:glass);
     if(distant)continue;
     k.fine(f=>{
      if(door){
       f.box([x,cy+.88,z+.34],[1.74,.62,.09],glass);
       for(const s of [-1,1]){
        f.box([x+s*.16,cy-.38,z+.41],[.055,.52,.12],iron);
        f.box([x+s*.51,cy-.37,z+.35],[.66,1.92,.06],0x603e2c);
       }
      }
      for(const s of [-1,1]){
       f.box([x+s*.98,cy,z+.31],[.14,h+.18,.22],trim);
       f.box([x+s*.32,cy,z+.34],[.067,h,.08],sash);
      }
      f.box([x,cy+h*.24,z+.35],[1.84,.09,.1],sash);
      f.box([x,cy-h/2,z+.36],[2.18,.13,.34],stone);
      f.box([x,cy+h/2,z+.32],[2.1,.14,.24],trim);
      if(!door&&y>72&&i%3===1)f.box([x,y+.86,z+.38],[1.83,.63,.05],0xd6c9b6);
     });
    }
   }
  }
  k.box([48.5,87.34,.69],[3.24,3.24,.1],trim);
  // Stair bays break the long upper-yard wall into classroom wings.
  for(const [start,end,depth] of [[0,8,-14.2],[8.6,12,-17.1],[18,21.3,-17.1],
    [21.7,38.5,-14.65],[39,45,-16.1],[52,58,-16.1],[59,68,-14.2]]){
   const count=Math.round((end-start)/3);
   for(let i=0;i<count;i++)for(const y of [77.5,81.1,84.7]){
    const x=start+(end-start)*(i+.5)/count;
    k.box([x,y,depth-.14],[1.76,2.18,.28],distant?0x37424b:glass);
    if(!distant)k.fine(f=>{
     f.box([x,y,depth-.31],[.08,2.2,.09],sash);
     f.box([x,y+.61,depth-.31],[1.8,.08,.09],sash);
     f.box([x,y-1.12,depth-.26],[2.04,.13,.44],stone);
    });
   }
  }
  if(distant)k.add(circle,dial,0x875129,'solid',[1.36,1.36,1]);
  else solar(k,[48.55,90.04,1.42],16.6,7.46,5.75,16.5);
 });
 if(!distant)schoolGrounds(k);
}

export function valangines(k:Kit,distant=false){
 const angle=Math.atan2(7.452,17.941);
 k.at([-1214.908,0,-99.622],angle,()=>{
  for(let i=0;i<7;i++){
   const x=1.7+i*2.68;
   k.box([x,85,.1],[1.14,3.62,.16],0x444753);
   if(!distant)k.fine(f=>{
    for(let j=0;j<6;j++)f.box([x,83.55+j*.58,.2],[.96,.51,.05],[0x425d87,0x994937,0xc59854][(i+j)%3],'pane');
    f.box([x,83.14,.16],[1.36,.14,.42],stone);
   });
  }
  if(!distant)solar(k,[9.65,87.62,.34],16.6,4.22,6.31,0);
  k.at([0,0,-4.8],-Math.PI/2,()=>{
   k.add(circle,[0,87.36,.22],iron,'solid',[.95,.95,1]);
   if(!distant){
    k.arch(0,79.48,.3,5.3,4.38,false,0x473c34);
    k.box([0,84.1,.44],[7.54,.24,1.18],iron);
    for(let i=-5;i<=5;i++)k.box([i*.26,80.92,.57],[.046,2.65,.08],0x533a28);
    for(const s of [-1,1]){
     k.box([s*.74,80.9,.45],[1.42,2.72,.22],oak);
     k.box([s*.16,80.73,.66],[.08,.56,.1],stone);
     k.box([s*.32,87.36,.26],[.06,1.7,.07],stone);
    }
    k.box([0,87.36,.26],[1.9,.064,.07],stone);
    for(let i=0;i<3;i++)k.box([0,79.47-i*.11,.76+i*.37],[4.35,.34,.4],stone);
   }
  });
 });
 k.at([-1218.459,0,-109.952],angle,()=>{
  for(let i=0;i<4;i++)k.at([0,0,0],i*Math.PI/2,()=>{
   k.box([0,95,2.32],[1.14,4.14,.18],iron);
   k.box([0,97.96,2.32],[4.67,.26,.42],iron);
   if(!distant)k.fine(f=>{
    for(const y of [83,89])f.box([0,y,2.31],[.38,1.86,.19],iron);
    for(let j=0;j<12;j++){
     f.box([0,93.15+j*.33,2.49],[1.25,.11,.27],0x81796e);
     const a=j*Math.PI/6;
     f.box([Math.sin(a)*1.65,95+Math.cos(a)*1.65,2.49],[.11,.22,.08],iron);
    }
    f.bar([0,95,2.65],[-.97,95.76,2.65],.06,iron);
    f.bar([0,95,2.65],[1.29,95.54,2.65],.05,iron);
   });
  });
 });
 if(!distant)templeApproach(k);
}
