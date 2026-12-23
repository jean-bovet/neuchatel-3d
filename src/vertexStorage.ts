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

// Same arithmetic and rounding as computeVertexNormals followed by
// packNormals, without an accessor call for each of a million corners.
export function smoothNormals(p:Float32Array,index:ArrayLike<number>){
 const n=new Float32Array(p.length);
 for(let i=0;i<index.length;i+=3){
  const a=3*index[i],b=3*index[i+1],c=3*index[i+2];
  const x=p[b],y=p[b+1],z=p[b+2];
  const cx=p[c]-x,cy=p[c+1]-y,cz=p[c+2]-z,ax=p[a]-x,ay=p[a+1]-y,az=p[a+2]-z;
  const u=cy*az-cz*ay,v=cz*ax-cx*az,w=cx*ay-cy*ax;
  n[a]+=u;n[a+1]+=v;n[a+2]+=w;
  n[b]+=u;n[b+1]+=v;n[b+2]+=w;
  n[c]+=u;n[c+1]+=v;n[c+2]+=w;
 }
 const packed=new Int16Array(n.length);
 for(let i=0;i<n.length;i+=3){
  const x=n[i],y=n[i+1],z=n[i+2],scale=1/(Math.sqrt(x*x+y*y+z*z)||1);
  packed[i]=normalComponent(x*scale);
  packed[i+1]=normalComponent(y*scale);
  packed[i+2]=normalComponent(z*scale);
 }
 return packed;
}
