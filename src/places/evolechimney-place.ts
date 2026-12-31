import type {Kit, Place} from './shared/kit';

// The white chimney below Rue de l'Évole, above the lake. Survey D1686C5A is a
// round shaft 2.9 m across with its top 42.8 m above the lake; it stays inside
// this one. The author's photographs give the pale shaft, its joints, the
// rust-brown head and the aerials; the wider foot is read off SWISSIMAGE.
// See docs/places/evole-chimney.md.
export const axis = [-919.2, 357.27],
 top = 42.78,
 foot = 3.5;
const white = 0xe6e4dc,
 rust = 0x8b6a55;
// The radius of the shaft at a height: 2.1 m at the foot, 1.52 m under the head.
export const radius = (y: number) => 2.1 - (0.58 * (y - foot)) / (top - 1.4 - foot);

function shaft(k: Kit) {
 const [x, z] = axis;
 k.post([x, (foot + top - 1.4) / 2, z], radius(foot), radius(top - 1.4), top - 1.4 - foot, white, 16);
 k.post([x, top - 0.7, z], 1.62, 1.62, 1.45, rust, 16);
}

function draw(k: Kit) {
 const [x, z] = axis;
 shaft(k);
 k.fine(near => {
  near.post([x, top + 0.04, z], 1.25, 1.25, 0.04, 0x2e2b29, 16);
  // The joints of the shaft, the cable run and three aerials: sizes are estimates.
  for (let y = 6.6; y < 41; y += 3.1) near.post([x, y, z], radius(y) + 0.02, radius(y) + 0.02, 0.07, 0xc4c2ba, 16);
  near.bar([x + radius(foot) + 0.05, foot, z], [x + 1.57, top - 1.4, z], 0.05, 0x8d8f8c, 5);
  for (const a of [0.6, 2.7, 4.8])
   near.box([x + Math.cos(a) * 1.85, 39, z + Math.sin(a) * 1.85], [0.3, 1.9, 0.3], 0xd0d2cf);
 });
}

export const place: Place = {draw};
