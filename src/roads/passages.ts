import type {Color, Group, Material, Mesh} from 'three';
import type {Geography, TerrainGrid} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import type {RoadCut, Section} from './rail';

type Road = Geography['roads'][number];
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint?: Color) => void;
type Cut = (x: number, z: number, w?: number, h?: number) => boolean;
type Deck = (x: number, z: number) => number | undefined;
type Keep = (
 p: {x: number; y: number; z: number},
 free: boolean,
 placed: boolean,
 handY?: number,
 goalX?: number,
 goalZ?: number
) => unknown;
type Structure = {
 group: Group;
 ground: CameraGround;
 face: Face;
 arch: (x: number, y: number, z: number, dx: number, dz: number, width: number) => void;
 iron: Color;
 lining: Color;
 stone: Color;
 folded: Face;
 shut: Face;
};

// A few parts of the shared materials and grids have a single provider.
type Bank = (xyz: Float32Array) => void;
type Level = (x: number, z: number, height: number) => number;
type Details = {
 mouths: number[][];
 outerBank: Bank;
 ribbon: (road: Road) => boolean;
 slip: Bank;
 glow: string;
 closed: (eye: {x: number; y: number; z: number}) => boolean;
 cycle: (id: number | undefined, x: number, h: number) => number;
 bridge: (x: number, z: number) => boolean;
 abutments: (a: Section, b: Section, face: Face) => void;
 narrow: Parts['floor'];
 extra: (material: Material, contact: Material) => Mesh;
 tail: (id: number | undefined, last: boolean) => number | undefined;
 viaduct: Level;
 lid: Level;
 quay: Bank;
 bed: (id: number | undefined, x: number, height: number, z: number) => number;
 channel: Cut;
 rock: string;
 stone: string;
 cliff: string;
 stairs: (id: number | undefined, a: number, b: number) => boolean;
 rim: Bank;
 crown: Level;
 exposed: Parts['skip'];
};

type Parts = {
 floor: (x: number, y: number, z: number) => number | undefined;
 keep: Keep | Keep[];
 deck: Deck;
 minimum: Deck;
 opening: string | (() => string);
 approach: (road: Road) => Road;
 grade: (grid: TerrainGrid) => void;
 cells: (add: (x: number, z: number) => void) => void;
 skip: (id?: number) => boolean;
 gap: (road: Road, i: number) => boolean;
 bank: (cut: RoadCut, points: Float32Array) => void;
 join: (id: number | undefined, x: number, z: number) => number | undefined;
 surface: number[];
 structure: (context: Structure) => void;
};

// Each list has its own order. In particular, drawing order is not floor priority.
export type Passage = {
 [K in keyof Parts]?: [order: number, value: Parts[K]];
} & {
 cut?: [order: number, grid: string, test: Cut];
 portal?: [order: number, applies: (cut: RoadCut) => boolean | undefined, test: Cut];
 draw?: [order: number, make: (ground: CameraGround, face: Face, g: Geography, near: Face) => Mesh, reach: number];
 details?: Partial<Details>;
};

// Older passages predate the *Pass.ts convention. Keep their import paths
// stable for the other city layers and the survey tests.
const files = import.meta.glob<Passage>(
 [
  './*Pass.ts',
  './{prebarreau,champCoco,tunnelEst,monruz,monruzSlip,champCocoRamps,immobiliere,prebarreauPath,favargePath,vauseyon,portRoulant}.ts',
  './{tunnelOuest,nidRamp,falaisesWest,serrieresTunnel,jeanrenaud,seyon,falaisesPassage,railBores,gibet,champreveyres,materHautPath}.ts'
 ],
 {eager: true, import: 'passage'}
);
const passages = Object.values(files);
export const details: Details = Object.assign({}, ...passages.map(p => p.details));
export function ordered<K extends Exclude<keyof Passage, 'details'>>(key: K) {
 return passages
  .map(p => p[key])
  .filter((v): v is NonNullable<Passage[K]> => !!v)
  .sort((a, b) => a[0] - b[0]);
}
export function parts<K extends keyof Parts>(key: K): Parts[K][] {
 return ordered(key).map(entry => entry[1] as Parts[K]);
}
