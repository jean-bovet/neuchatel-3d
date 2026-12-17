import * as T from 'three';
import {Kit} from './kit';
import {unitBox} from './batch';

const graphite=0x283039,aluminium=0xabb3b8,red=0xb02132;
// A6268B, in the same rotated frame as the pitch. The two folds run
// across the field at x = -30 and 40. Heights are relative to 429 m.
function roof(x:number){
 return x< -30?23.99+(x+30)*.013:x<40?23.99+(x+30)*.0861:30.02-(x-40)*.0348;
}

function rim(k:Kit,a:number,b:number,z:number){
 const x=(a+b)/2,y=(roof(a)+roof(b))/2;
 const angle=Math.atan2(roof(b)-roof(a),b-a);
 const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle);
 const length=(b-a)/Math.cos(angle);
 for(const [dy,h,w,color] of [[-.34,.76,.43,graphite],[.08,.16,.55,aluminium],[-.66,.1,.46,red]]){
  k.add(unitBox,[x,y+dy,z],color,'solid',[length,h,w],tilt);
 }
}

function envelope(k:Kit){
 for(const side of [-1,1]){
  const outer=side>0?56.56:-58;
  const inner=side>0?39.29:-40.75;
  for(const [a,b] of [[-77,-30],[-30,40],[40,109.25]]){
   rim(k,a,b,outer);
   rim(k,Math.max(-59.7,a),Math.min(60.4,b),inner);
  }
  for(let x=-75;x<109;x+=4){
   const top=roof(x)-.4;
   k.box([x,(top+10)/2,outer+side*.12],[.16,top-10,.46],aluminium);
   if(x< -59||x>60||(x-1)%8!==0)continue;
   // Cantilever ribs and the light strip just behind the lip.
   k.box([x,top-.08,inner+side*6],[.28,.82,12],aluminium);
   k.box([x,top-.54,inner+side*6],[.48,.13,12],graphite);
   k.box([x,top-.66,inner+side*.54],[1.9,.22,.57],0xfff2d8,'lamp');
  }
  for(const x of [side>0?109.25:-77,side>0?60.4:-59.7]){
   const inside=Math.abs(x)<70;
   const length=inside?80:114.6;
   const west=x===-77;
   const center=west?14:-.73;
   k.box([x,roof(x)-.34,center],[.5,.76,west?85:length],graphite);
   k.box([x,roof(x)+.08,center],[.56,.17,west?85:length],aluminium);
   if(west)k.at([-78.08,0,-43.3],.061,()=>{
    k.box([0,23.02,0],[.5,.76,29.6],graphite);
    k.box([0,23.44,0],[.56,.17,29.6],aluminium);
   });
   if(inside)for(let z=-37;z<39;z+=8){
    k.box([x+side*6,roof(x)-.65,z],[12,.72,.31],aluminium);
    k.box([x+side*.6,roof(x)-1.09,z],[.51,.19,2],0xfff2d8,'lamp');
   }
  }
 }
}

function lettering(k:Kit,text:string,width:number,y:number,z:number){
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=64;
 const c=canvas.getContext('2d')!;
 c.fillStyle='#fff9ed';c.font='bold 51px sans-serif';
 c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,33,498);
 const map=new T.CanvasTexture(canvas);
 map.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(width,width/8),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 k.attach(sign,[0,y,z]);
}

// Local +z points out of the doors. Carry the thresholds to the actual
// triangles of the 20 m terrain mesh, including the diagonal in each cell.
function entrance(k:Kit,x:number,z:number,yaw:number,title:string){
 const angle=Math.atan2(.4,.9165),c=Math.cos(angle),s=Math.sin(angle);
 const t=k.g.terrain;
 function grade(u:number,v:number){
  const a=x+u*Math.cos(yaw)+v*Math.sin(yaw),b=z-u*Math.sin(yaw)+v*Math.cos(yaw);
  const east=(1188.1+c*a+s*b-t.minX)*(t.columns-1)/t.width;
  const south=(-520.4-s*a+c*b-t.minZ)*(t.rows-1)/t.depth;
  const i=Math.floor(east),j=Math.floor(south),dx=east-i,dz=south-j;
  const n=j*t.columns+i,h=t.heights;
  return (dx+dz<1?h[n]*(1-dx-dz)+h[n+1]*dx+h[n+t.columns]*dz:
   h[n+t.columns+1]*(dx+dz-1)+h[n+1]*(1-dz)+h[n+t.columns]*(1-dx))-429;
 }
 k.at([x,0,z],yaw,()=>{
  const y=grade(0,1);
  function pave(left:number,right:number,start:number,end:number,color:number){
   const w=right-left,d=end-start;
   const paving=new T.PlaneGeometry(w,d,Math.ceil(w),Math.ceil(d)).rotateX(-Math.PI/2)
    .translate(left+w/2,0,start+d/2);
   const p=paving.attributes.position;
   for(let i=0;i<p.count;i++)p.setY(i,grade(p.getX(i),p.getZ(i))+.1);
   paving.computeVertexNormals();
   k.add(paving,[0,0,0],color);
  }
  // Keep the narrow south pavement clear of service road 32539309.
  const south=z>0,canopy=south?1.81:3.35;
  pave(-15,15,0,south?2:z<0?5.5:7,0xbab6aa);
  // Meet footway 948721160, wrap around the northeast corner and
  // continue along the east wall to the sports lobby.
  if(z<0)pave(-21,-15,2,5.5,0xaca99f);
  if(z===0){
   pave(15,60,1,3.75,0xaca99f);
   pave(-59,-15,1,3.75,0xaca99f);
  }
  if(south)pave(15,63,0,2,0xaca99f);
  for(const side of [-1,1]){
   if(!south)for(const u of [5,7,13]){
    const h=grade(u*side,4);
    k.post([u*side,h+.49,4],.105,.105,1,graphite,8);
    k.box([u*side,h+.88,4],[.2,.08,.2],aluminium);
   }
   if(!south){
    const h=grade(side*10,3);
    k.box([side*10,h+.11,3],[3.5,1,1.15],graphite);
    k.box([side*10,h+.67,3],[3.65,.12,1.25],0xa77850);
   }
   k.box([side*5.8,(y+4)/2,canopy/2],[.52,y+4,canopy-.24],red);
   k.box([side*5.8,(y+4)/2,canopy-.1],[.19,y+4,.1],aluminium);
  }
  k.box([0,y+4.55,canopy/2],[13.8,1.44,canopy],red);
  k.box([0,y+5.31,canopy/2],[14,.14,canopy+.11],aluminium);
  k.box([0,y+3.77,canopy-.51],[10.9,.13,.21],0xffecc9,'lamp');
  lettering(k,title,11.6,y+4.55,canopy+.025);
  for(let i=-3;i<=3;i++){
   const u=i*1.54;
   k.box([u,y+1.47,.62],[1.52,4.7,.12],0x426370,'glass');
   k.box([u,y+1.4,.74],[1.49,.09,.05],aluminium);
   k.box([u-.75,y+1.52,.75],[.09,4.65,.14],graphite);
   k.box([u+.57,y+1.09,.88],[.054,.88,.08],aluminium);
  }
  k.box([0,y+2.82,.79],[10.9,.19,.27],graphite);
 });
}

export function maladiere(k:Kit){
 envelope(k);
 k.fine(local=>{
  for(const side of [-1,1]){
   const z=side>0?56.56:-58;
   local.at([16,0,z],side>0?0:Math.PI,()=>{
    for(let i=-23;i<=23;i++){
     const x=i*3.94;
     local.box([x,6.15,.22],[3.92,7.68,.24],i%3?0x405461:0x4c6268,'glass');
     local.box([x-1.91,6,.41],[.14,8,.32],aluminium);
     local.box([x,6.1,.39],[.063,7.8,.12],graphite);
    }
    for(const h of [7.72,10.05])local.box([0,h,.4],[185.3,.24,.52],graphite);
   });
  }
  // High strip windows over the sports hall approach on the east return.
  local.at([109.25,0,-.7],Math.PI/2,()=>{
   for(let i=-13;i<=13;i++){
    local.box([4*i,17,.09],[3.85,6,.14],0x506373,'glass');
    local.box([4*i-1.97,15,.25],[.18,20,.57],aluminium);
   }
   for(const y of [14,17,20])local.box([0,y,.29],[108,.23,.66],graphite);
  });
  entrance(local,92,-58,Math.PI,'la maladière centre');
  // Recessed display panels either side of the shopping doors.
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=92+side*(8+3.8*i);
   local.box([x,6.3,-58.61],[3.58,3.78,.32],graphite);
   local.box([x,6.36,-58.79],[3.3,3.4,.06],0x77614c,'pane');
   local.box([x,7.93,-58.87],[3.25,.09,.11],0xffeedc,'lamp');
   for(let j=-1;j<=1;j++){
    const h=1.25+.37*((i+j+1)%3);
    local.box([x+j,4.66+h/2,-58.86],[.86,h,.12],[0xb85443,0xe0bc80,0x518387][j+1]);
   }
  }
  entrance(local,33,56.56,0,'NEUCHÂTEL XAMAX');
  entrance(local,109.25,0,Math.PI/2,'SALLES DE SPORT');
 });
}
