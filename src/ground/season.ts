import * as T from 'three';

const original=new WeakMap<T.InstancedMesh,Float32Array>();
export function setSeason(group:T.Object3D|undefined,date:string){
 if(!group||!date||date===group.userData.leafDate)return;
 group.userData.leafDate=date;
 const m=Number(date.slice(5,7))+Number(date.slice(8,10))/31;
 const fall=T.MathUtils.smoothstep(m,9,10.6);
 const bare=m<4?1-T.MathUtils.smoothstep(m,3,4):T.MathUtils.smoothstep(m,10.7,12);
 const spring=T.MathUtils.smoothstep(m,3,4)*(1-T.MathUtils.smoothstep(m,4,6));
 const color=new T.Color(),target=new T.Color(),matrix=new T.Matrix4();
 group.traverse(mesh=>{
  if(!(mesh instanceof T.InstancedMesh)||!mesh.instanceColor)return;
  if(mesh.name==='Garden flowers')mesh.visible=bare<.4;
  if(mesh.name==='Vine foliage')mesh.visible=bare<.7;
  if(!['Terrace foliage','Deciduous trees','Vine foliage'].includes(mesh.name))return;
  const base=original.get(mesh)??new Float32Array(mesh.instanceColor.array);
  original.set(mesh,base);
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);
   const v=.5+.5*Math.sin(matrix.elements[12]*.49+matrix.elements[14]*.37);
   color.fromArray(base,i*3);
   const lum=.12+color.g*.66;
   color.lerp(target.setHSL(.215+v*.045,.54,lum+.05),spring);
   color.lerp(target.setHSL(.025+.11*v,.68,lum+.062),fall*(.77+.23*v));
   color.lerp(target.setHSL(.07,.19,lum*.62),bare);
   mesh.setColorAt(i,color);
  }
  mesh.instanceColor.needsUpdate=true;
 });
}
