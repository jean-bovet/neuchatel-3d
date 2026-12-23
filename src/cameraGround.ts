import type {TerrainGrid} from './geography';
import {keepArray} from './releaseCopies';

type Grid=Pick<TerrainGrid,'minX'|'minZ'|'width'|'depth'|'columns'|'rows'>;
type Point={x:number;y:number;z:number};
type Surface=Grid&{xyz:ArrayLike<number>;shiftedRows:boolean};

// Side of the squares that remember their grids, and how many fit on each
// side of the city centre. Together they span the city and its near shore.
const square=64,reach=64;

// Castle Hill pulls rows sideways by less than one cell along the retaining
// wall. Intersect the column at fraction a with the actual triangle edges.
function hillHeight(xyz:ArrayLike<number>,g:Grid,col:number,row:number,a:number,z:number){
 for(let r=Math.max(0,row-1);r<=Math.min(g.rows-2,row+1);r++){
  const top=(r*g.columns+col)*3+1,bottom=top+3*g.columns;
  const north=xyz[top+1]*(1-a)+xyz[top+4]*a;
  const south=xyz[bottom+1]*(1-a)+xyz[bottom+4]*a;
  if(z<north||z>south||north===south)continue;
  const diagonal=xyz[bottom+1]*(1-a)+xyz[top+4]*a;
  const middle=xyz[bottom]*(1-a)+xyz[top+3]*a;
  if(z===diagonal)return middle;
  if(z<diagonal){
   const start=xyz[top]*(1-a)+xyz[top+3]*a;
   return start+(middle-start)*(z-north)/(diagonal-north);
  }
  const end=xyz[bottom]*(1-a)+xyz[bottom+3]*a;
  return middle+(end-middle)*(z-diagonal)/(south-diagonal);
 }
}

// Reuse the rendered XYZ buffers. The regional mesh also starts with a
// regular grid, followed by extra vertices for the seam around the city.
export class CameraGround {
 private grids:Surface[]=[];
 // Building the city asks for hundreds of thousands of heights. Look only at
 // the grids near each one, so a small local cut costs nothing elsewhere.
 private squares:(Surface[]|undefined)[]=[];
 private x=NaN;
 private z=NaN;
 private floor=0;
 private lastY=NaN;

 add(grid:Grid,xyz:ArrayLike<number>,shiftedRows=false){
  keepArray(xyz);
  const {minX,minZ,width,depth,columns,rows}=grid;
  this.grids.push({minX,minZ,width,depth,columns,rows,xyz,shiftedRows});
  this.grids.sort((a,b)=>a.width/(a.columns-1)-b.width/(b.columns-1));
  this.squares=new Array(4*reach*reach).fill(undefined);
  this.x=NaN;
 }

 // Grids that can cover a point, finest first. The metre of margin keeps
 // rounding at a shared edge from hiding a grid.
 private near(x:number,z:number){
  const i=Math.floor(x/square),j=Math.floor(z/square);
  if(!(i>=-reach&&i<reach&&j>=-reach&&j<reach))return this.grids;
  return this.squares[(j+reach)*2*reach+i+reach]??=this.grids.filter(g=>
   g.minX<=(i+1)*square+1&&g.minX+g.width>=i*square-1&&
   g.minZ<=(j+1)*square+1&&g.minZ+g.depth>=j*square-1);
 }

 height(x:number,z:number){
  const grids=this.near(x,z);
  for(let i=0;i<grids.length;i++){
   const g=grids[i],xyz=g.xyz;
   const dx=x-g.minX,dz=z-g.minZ;
   if(dx<0||dx>g.width||dz<0||dz>g.depth)continue;
   const u=dx*(g.columns-1)/g.width,v=dz*(g.rows-1)/g.depth;
   const col=Math.min(Math.floor(u),g.columns-2),row=Math.min(Math.floor(v),g.rows-2);
   const a=u-col,b=v-row,top=3*(row*g.columns+col)+1,bottom=top+3*g.columns;
   if(g.shiftedRows){
    const y=hillHeight(xyz,g,col,row,a,z);
    if(y!==undefined)return y;
   }
   // Match PlaneGeometry's diagonal instead of averaging across a ridge.
   return a+b<=1
    ?xyz[top]*(1-a-b)+xyz[top+3]*a+xyz[bottom]*b
    :xyz[bottom+3]*(a+b-1)+xyz[top+3]*(1-b)+xyz[bottom]*(1-a);
  }
  return 0;
 }

 // Lowest camera height allowed over this spot.
 minimum(x:number,z:number){
  return Math.max(2,this.height(x,z)+1.8);
 }

 // Once per destination, bend an obstructed path over the ridge instead of
 // bouncing along every contour. The per-frame floor still catches thin walls.
 arc(from:Point,to:Point){
  const dx=to.x-from.x,dz=to.z-from.z;
  const distance=Math.hypot(dx,dz);
  let lift=0;
  for(let i=1;i<32;i++){
   const t=i/32;
   const floor=this.minimum(from.x+t*dx,from.z+t*dz);
   const rise=floor-(from.y+t*(to.y-from.y));
   lift=Math.max(lift,rise/(4*t*(1-t)));
  }
  return Math.min(lift,distance*.2);
 }

 // Return the lift so flight can translate the aim by the same amount.
 constrain(p:Point,scripted:boolean){
  if(this.x!==p.x||this.z!==p.z){
   this.x=p.x;this.z=p.z;
   this.floor=this.minimum(p.x,p.z);
  }
  const requested=p.y,gap=requested-this.floor;
  if(scripted&&Math.abs(gap)<1){
   // Round off entry and exit over a metre on either side of contact.
   // Tours and transitions supply an absolute position on every frame.
   p.y=this.floor+(gap+1)**2*.25;
  }else if(!scripted&&this.lastY>requested&&this.lastY<this.floor+1&&this.lastY>this.floor){
   // Ease the last metre of manual descent. Never integrate a correction
   // while stationary or resist a movement away from the surface.
   const room=this.lastY-this.floor;
   p.y=this.lastY-Math.min(room,(this.lastY-requested)*Math.max(.12,room));
  }else if(gap<0)p.y=this.floor;
  this.lastY=p.y;
  return p.y-requested;
 }
}
