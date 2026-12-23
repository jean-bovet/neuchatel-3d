import {cityJson} from './cityData';
import {gradeLine} from './rail';
import {channelBed,channelInset} from './places/serrieresGrade';
export const ORIGIN = [2561200,1204500,429] as const;
export interface Geography {hill?:TerrainGrid}
export interface Geography {districts?:(TerrainGrid & {name:string})[]}
export interface Geography {streetApproaches?:Set<number>}
const troncs=[[-2061.75,787.97,0],[-2033.43,769.92,0],[-2012,790.54,0]];
export const districtNames=['roulant','serrieres','vauseyon','bellevaux'];
export function inside(t:Pick<TerrainGrid,'minX'|'minZ'|'width'|'depth'>,x:number,z:number,margin=0){
 return Math.min(x-t.minX,t.minX+t.width-x,z-t.minZ,t.minZ+t.depth-z)>margin;
}
export async function loadDistricts(g:Geography,read=(name:string)=>cityJson<TerrainGrid>('/data/'+name+'.json')){
 channelBed(g.terrain);
 g.districts=await Promise.all(districtNames.map(async name=>{
  const tile=await read(name);
  if(name==='serrieres')channelInset(tile);
  tile.heights.forEach((h,i)=>{
   const x=tile.minX+i%tile.columns*2,z=tile.minZ+Math.floor(i/tile.columns)*2;
   if(inside(tile,x,z,20))return;
   let weight=Math.min(x-tile.minX,tile.minX+tile.width-x,z-tile.minZ,tile.minZ+tile.depth-z)/20;
   // Keep the survey under Rue des Troncs and Rue des Battieux where they
   // meet at the edge. The insert in rail.ts continues it to the north.
   if(name==='serrieres')weight=Math.max(weight,Math.min(1,(12-gradeLine(troncs,x,z,12)[0])/6));
   tile.heights[i]=h*weight+(429+sampleGrid(g.terrain,x,z,true))*(1-weight);
  });
  return {...tile,name};
 }));
}
export interface TerrainGrid {minX:number;minZ:number;width:number;depth:number;columns:number;rows:number;heights:number[];waterMask?:boolean[]}
export interface Geography {origin:number[];terrain:TerrainGrid;coreTerrain?:TerrainGrid;water:number[][][];roads:{id?:number;points:number[][];rim?:number[];kind:string;bridge?:string;tunnel?:string}[];parks?:number[][][];surfaceAreaIds?:Set<number>}
export function sampleGrid(t:TerrainGrid,x:number,z:number,rendered=false):number{const u=Math.max(0,Math.min(t.columns-1.001,(x-t.minX)/t.width*(t.columns-1))),v=Math.max(0,Math.min(t.rows-1.001,(z-t.minZ)/t.depth*(t.rows-1))),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;const h=(ix:number,iz:number)=>{const index=iz*t.columns+ix;return rendered&&t.waterMask?.[index]?Math.min(t.heights[index],428.3):t.heights[index];};return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b-ORIGIN[2]}
export function sampleHeight(g:Geography,x:number,z:number,rendered=false):number{
 const local=g.hill;
 if(rendered&&local&&x>=local.minX&&x<=local.minX+local.width&&z>=local.minZ&&z<=local.minZ+local.depth)return sampleGrid(local,x,z);
 const c=g.coreTerrain;
 if(c&&x>=c.minX&&x<=c.minX+c.width&&z>=c.minZ&&z<=c.minZ+c.depth){const edge=Math.min(x-c.minX,c.minX+c.width-x,z-c.minZ,c.minZ+c.depth-z);const blend=Math.min(1,edge/20);return sampleGrid(g.terrain,x,z,rendered)*(1-blend)+sampleGrid(c,x,z,rendered)*blend;}
 // The north edge of Serrières follows the survey under two streets.
 if(g.districts)for(const tile of g.districts)if(inside(tile,x,z===770&&tile.name==='serrieres'?771:z))return sampleGrid(tile,x,z);
 return sampleGrid(g.terrain,x,z,rendered);
}
