import * as THREE from 'three';
import type {Geography} from '../data/geography';
import {createBlocks} from './blocks/blocks';
import {createShore} from './shore/shore';
import {createStreets} from './streets/streets';
import {releaseArraysAfterUpload} from '../rendering/releaseCopies';

export async function pastCity(g: Geography, phone: boolean, signal: AbortSignal) {
 const shore = createShore(g, phone);
 // The city's reflector starts in the XY plane and rotates into XZ.
 // Extend its surface under the former shore instead of drawing a second lake.
 const lake = (shore.water.children[0] as THREE.Mesh).geometry.rotateX(Math.PI / 2);
 let streets: Awaited<ReturnType<typeof createStreets>> | undefined;
 let blocks: Awaited<ReturnType<typeof createBlocks>> | undefined;
 const group = new THREE.Group();
 group.name = 'Neuchâtel 1776–2023';
 function dispose() {
  group.removeFromParent();
  shore.dispose();
  streets?.dispose();
  blocks?.dispose();
  group.clear();
 }
 try {
  streets = await createStreets(g, shore.height, shore.formed, phone, signal, undefined, shore.ground);
  blocks = await createBlocks(g, shore.height, shore.formed, phone, signal);
  signal.throwIfAborted();
  const parts = {
   terrain: shore.terrain,
   roads: streets.roads,
   vegetation: streets.vegetation,
   buildings: blocks.buildings
  };
  group.add(...Object.values(parts));
  releaseArraysAfterUpload(group);
  return {
   group,
   lake,
   dispose,
   layer(name: string, visible: boolean) {
    if (Object.hasOwn(parts, name)) parts[name as keyof typeof parts].visible = visible;
   },
   update(year: number, evidence: boolean) {
    shore.update(year);
    blocks?.update(year, evidence);
    streets?.update(year, evidence);
   }
  };
 } catch (error) {
  dispose();
  throw error;
 }
}
