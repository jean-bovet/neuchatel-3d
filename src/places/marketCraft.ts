import {type Kit,cream,iron,oak} from './shared/kit';

const brass=0xc49652;

// Work in the existing parasol frame so even rotated chairs keep their footprint.
export function terraceDetail(k:Kit,r:number,color:number){
 k.post([0,.08,0],.29,.25,.16,iron,8);
 k.post([0,1.82,0],.087,.087,.14,brass,8);
 for(let i=0;i<5;i++){
  const a=i*2*Math.PI/5;
  k.bar([0,1.86,0],[r*.86*Math.sin(a),2.14,r*.86*Math.cos(a)],.018,oak,4);
 }
 for(const side of [-1,1]){
  const x=side*r*.475;
  k.post([x,.065,0],.236,.143,.08,iron,8);
  k.post([x,.74,0],.43,.43,.04,brass,12);
  for(const s of [-1,1]){
   // Cane arms, woven centre and a coloured seat pad.
   k.box([x,.49,s*.775],[.41,.043,.41],color);
   k.box([x,.745,s*1.005],[.36,.24,.032],0xc59b69);
   for(const d of [-1,1]){
    const u=x+d*.205;
    k.bar([u,.48,s*.61],[u,.65,s*.68],.022,oak,5);
    k.bar([u,.65,s*.68],[u,.68,s*1.01],.022,oak,5);
   }
  }
 }
}

export function fanlight(k:Kit,x:number,y:number,z:number,w:number,wood:number){
 k.fine(d=>{
  for(let i=-2;i<=2;i++)d.box([x+i*w/6,y,z],[.037,.45,.065],wood);
  d.box([x,y+.22,z],[w,.046,.073],brass);
  for(const side of [-1,1]){
   const u=x+side*w*.32;
   d.bar([u,y-.22,z],[u,y-.56,z+.13],.014,iron,4);
   d.post([u,y-.61,z+.13],.13,.046,.115,brass,8);
   d.post([u,y-.69,z+.13],.081,.086,.071,cream,8,'lamp');
  }
 });
}
