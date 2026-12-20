import * as T from 'three';

export function portRocks(capacity=3000){
 const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({roughness:.96}),capacity);
 rocks.name='Port riprap';rocks.receiveShadow=true;rocks.count=0;
 return rocks;
}
