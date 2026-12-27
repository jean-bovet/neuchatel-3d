import * as T from 'three';
import {packColors} from '../rendering/vertexStorage.ts';

// The lining is lit by its baked vertex colours. Exposed returns still
// use the city's shaded material, so only the interior can omit normals.
export function tunnelMesh(name: string, positions: number[], colors: number[], indices: number[]) {
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geo.setAttribute('color', new T.BufferAttribute(packColors(new Float32Array(colors)), 3, true));
 geo.setIndex(indices);
 const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}));
 mesh.name = name;
 return mesh;
}
