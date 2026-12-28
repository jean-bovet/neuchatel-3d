type Section = {x: number; z: number; d: number; level?: number; rim?: number; ease?: number};

const first = 86914149, // Service lane, straight on from Chemin des Ravières.
 turning = 43492372; // Service lane to the parking, turning off it.
// The Vauseyon sheet lies 1.7 cm above the ground, these three ways 18 cm.
// Distance along each way where the asphalt starts down to the sheet, and
// where it meets it. No other way changes.
export const joins: Record<number, [number, number]> = {
 [first]: [0, 5.7],
 [turning]: [2.5, 7.4],
 43967213: [31, 26.2] // Rue du Suchiez, mapped uphill. A footway joins at 29 m.
};

// Both lanes leave the end of Chemin des Ravières: its fall, and its rise
// towards the north side. The turning one starts in the plane of the first.
export function mouthLevel(x: number, z: number, fall: number) {
 const along = (x + 1772.44) * 0.924 - (z - 162.36) * 0.382,
  north = -(x + 1772.44) * 0.382 - (z - 162.36) * 0.924;
 return 103.285 - along * (along > 0 ? fall : 0.035) + 0.062 * Math.max(0, north);
}

// Bring the asphalt and its kerbs down to 3 cm above the ground, at the
// centre and at both edges, so that no step is left across the road.
export function easeVauseyon<P extends Section>(
 id: number,
 samples: P[],
 flank: (p: P, s: number) => P,
 surface: (p: P) => number,
 ground: {height(x: number, z: number): number},
 cuts: number[][][]
) {
 const join = joins[id];
 if (!join) return;
 const [from, to] = join,
  lane = id === first || id === turning;
 // No edging stones where the two lanes run into each other.
 if (lane) cuts[id === first ? 1 : 0].push([0, 4]);
 for (const p of samples) {
  const ease = Math.max(0, Math.min(1, (p.d - from) / (to - from)));
  if (!ease && !lane) continue;
  for (const q of [p, flank(p, 1), flank(p, -1)]) {
   const start = lane ? mouthLevel(q.x, q.z, id === first ? 0.04 : 0.105) : surface(q);
   q.level = start + (ground.height(q.x, q.z) - start) * ease;
   q.rim = q.level - 0.115;
   q.ease = ease;
   // Tuck the start under the end of Chemin des Ravières, so no light shows.
   if (id === first && !p.d) {
    q.level -= 0.01;
    q.x -= 0.139;
    q.z += 0.057;
   }
  }
 }
}
