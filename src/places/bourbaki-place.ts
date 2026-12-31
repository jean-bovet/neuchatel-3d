import type {Kit, Place} from './shared/kit';

// The memorial to the internees of the Bourbaki army (1871) and to the dead
// of 1914-18, a rough granite stele under the trees between Avenue de
// Bellevaux and Avenue du Mail. Its place is the mapped point; sizes are read off the author's photographs and
// the top of the stele, which they do not show, is an estimate. The plaques
// are plain white slabs: no name is copied. See docs/places/bourbaki.md.
export const centre = [1638.9, -925.8];
const granite = 0xa7a69d,
 marble = 0xe7e5dc;

function draw(k: Kit) {
 const [x, z] = centre;
 // The plaques face south, +z here.
 k.at([x, k.height(x, z), z], 0, () => {
  k.box([0, -0.3, 0], [3.2, 1.5, 3.2], granite);
  k.box([0, 0.85, 0], [1.15, 0.8, 1.15], 0xb3b1a7);
  k.at([0, 0, 0], Math.PI / 4, () => {
   k.post([0, 2.75, 0], 0.6, 0.44, 3, 0x98a096, 4);
   k.post([0, 4.4, 0], 0.44, 0.16, 0.3, 0x98a096, 4);
  });
  k.box([0, 0.87, 0.585], [0.98, 0.62, 0.03], marble);
  k.box([0, 0.22, 1.61], [1.3, 0.32, 0.03], marble);
  // Interpreted: boundary stones at the corners, chained on three sides.
  const posts = [
   [-2.3, 2.3],
   [-2.3, -2.3],
   [2.3, -2.3],
   [2.3, 2.3]
  ];
  for (const [u, v] of posts) k.box([u, 0, v], [0.3, 1.5, 0.26], 0x8f8e86);
  k.fine(near => {
   // The verdigris palm on the west face of the stele.
   near.box([-0.44, 2.6, 0], [0.03, 1.5, 0.16], 0x4f8f8a);
   for (let i = 0; i < 3; i++) {
    const [a, b] = posts[i],
     [c, d] = posts[i + 1];
    const mid = [(a + c) / 2, 0.42, (b + d) / 2] as [number, number, number];
    near.bar([a, 0.62, b], mid, 0.02, 0x3d3f3c, 5);
    near.bar(mid, [c, 0.62, d], 0.02, 0x3d3f3c, 5);
   }
  });
 });
}

export const place: Place = {draw};
