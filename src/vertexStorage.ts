// Convert only final, static attributes. Positions, procedural wall normals
// and editable survey colours stay in their original formats.
export function packColors<T extends Float32Array>(values:T){
 const packed=new Uint16Array(values.length);
 for(let i=0;i<values.length;i++){
  const v=values[i];
  // Some highlights exceed white. Preserve the entire attribute in that case.
  if(!(v>=0&&v<=1))return values;
  packed[i]=Math.round(v*65535);
 }
 return packed;
}

// Keep the same Float32 rounding boundary for generated and baked normals.
export function normalComponent(v:number){
 return Math.round(Math.fround(v)*32767);
}

export function packNormals(values:Float32Array){
 const packed=new Int16Array(values.length);
 for(let i=0;i<values.length;i++)packed[i]=normalComponent(values[i]);
 return packed;
}
