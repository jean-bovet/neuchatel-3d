import * as T from 'three';

export function portRocks(){
 const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({roughness:.96}),3000);
 rocks.name='Port riprap';rocks.receiveShadow=true;rocks.count=0;
 return rocks;
}
