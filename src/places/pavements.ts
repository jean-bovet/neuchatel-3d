import * as T from 'three';
import {streetMesh} from '../terrain';

// One cross-section at either end of the segment. Duplicate the corners
// where the horizontal paving meets the vertical stone faces.
function profile(){
 const geometry=new T.InstancedBufferGeometry();
 const positions:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[];
 for(const end of [0,1]){
  function vertex(side:number,height:number,face:number,tone:number){
   positions.push(side,height,end);
   normals.push(face,face===0?1:0,0);
   colors.push(tone,tone*.92,tone*.79);
  }
  vertex(0,-1,-1,.075);vertex(0,1,-1,.26);
  vertex(0,1,0,.32);vertex(.24,1,0,.32);vertex(1,1,0,.32);
  vertex(1,1,1,.22);vertex(1,-1,1,.07);
 }
 for(const i of [0,2,3,5])indices.push(i,i+7,i+1,i+7,i+8,i+1);
 geometry.setIndex(indices);
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return geometry;
}

// Reconstruct each end independently so neighbours meet on curves and
// driveway ramps. Use the same positions for colour and contact shadows.
function deform(source:string){
 return 'attribute vec4 startPoint,endPoint,startShape,endShape;\n'+source
  .replace('attribute vec2 edgeMetres;','')
  .replace('#include <beginnormal_vertex>',`
   vec4 point=mix(startPoint,endPoint,position.z);
   vec4 shape=mix(startShape,endShape,position.z)*.001;
   vec2 outward=normalize(shape.xy);
   float dist=position.x==1.?length(shape.xy):position.x;
   float height=position.y>0.?shape.z:(position.x==0.?-.05:shape.w);
   vec2 edgeMetres=vec2(normal.y*(dist+.001),point.w);
   vec3 across=vec3(outward.x,0.,outward.y);
   vec3 tangent=endPoint.xyz-startPoint.xyz;
   tangent.y+=(endShape.z-startShape.z)*.001;
   vec3 objectNormal=normal.y>0.?normalize(cross(tangent,across)):normal.x*across;
  `)
  .replace('#include <begin_vertex>','vec3 transformed=point.xyz+across*dist+vec3(0.,height,0.);');
}

export class Pavements {
 private points:number[][]=[[],[]];
 private shapes:number[][]=[[],[]];
 private bounds=new T.Box3();
 private last?:{point:number[],shape:number[]};

 breakPath(){this.last=undefined;}

 add(x:number,y:number,z:number,along:number,dx:number,dz:number,rise:number,back:number){
  const point=[x,y,z,along];
  // Keep survey coordinates in floats. Local dimensions fit signed
  // millimetres, including the skirt down to the hillside.
  const shape=[dx,dz,rise,back].map(v=>Math.round(v*1000));
  if(this.last){
   this.points[0].push(...this.last.point);this.points[1].push(...point);
   this.shapes[0].push(...this.last.shape);this.shapes[1].push(...shape);
  }
  this.last={point,shape};
  this.bounds.expandByPoint(new T.Vector3(x,y-.05,z));
  this.bounds.expandByPoint(new T.Vector3(x,y+rise,z));
  this.bounds.expandByPoint(new T.Vector3(x+dx,y+rise,z+dz));
  this.bounds.expandByPoint(new T.Vector3(x+dx,y+back,z+dz));
 }

 mesh(){
  const geometry=profile();
  geometry.instanceCount=this.points[0].length/4;
  for(const [i,name] of ['start','end'].entries()){
   geometry.setAttribute(name+'Point',new T.InstancedBufferAttribute(new Float32Array(this.points[i]),4));
   geometry.setAttribute(name+'Shape',new T.InstancedBufferAttribute(new Int16Array(this.shapes[i]),4));
  }
  geometry.boundingBox=this.bounds.expandByScalar(.002);
  geometry.boundingSphere=this.bounds.getBoundingSphere(new T.Sphere());
  const mesh=streetMesh(geometry);
  const compile=mesh.material.onBeforeCompile.bind(mesh.material);
  mesh.material.customProgramCacheKey=()=>'pavements';
  mesh.material.onBeforeCompile=(shader,renderer)=>{
   compile(shader,renderer);
   shader.vertexShader=deform(shader.vertexShader);
  };
  const normals=new T.MeshNormalMaterial({blending:T.NoBlending});
  normals.allowOverride=false;
  normals.onBeforeCompile=shader=>{shader.vertexShader=deform(shader.vertexShader);};
  mesh.userData.contactNormals=normals;
  return mesh;
 }
}
