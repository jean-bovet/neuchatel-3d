export interface AttributeRange {
 offset: number;
 count: number;
}
export interface MeshRange {
 firstVertex: number;
 vertexCount: number;
}
export interface BuildingRecord {
 id: string;
 bounds: number[];
 meshes: Record<'walls' | 'roofs', MeshRange>;
}
export interface BuildingManifest {
 meshes: Record<'walls' | 'roofs', {positions: AttributeRange; colors: AttributeRange}>;
 count: number;
 buildings: BuildingRecord[];
}
export interface Facade {
 normal: number[];
 tangent: number[];
 p0: number[];
 minU: number;
 maxU: number;
 minY: number;
 maxY: number;
 area: number;
 triangles: number[][][];
}
export interface LandmarkRecord extends BuildingRecord {
 key: string;
 cameraTarget: number[];
 principalAxisXZ: number[];
 facades: Facade[];
}
