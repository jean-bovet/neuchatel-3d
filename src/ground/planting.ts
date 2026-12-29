export const berryShrub = 3;

export function randomSequence(seed: number) {
 return () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
 };
}

// Hash the complete planting record, including fractional metres. Coincident
// trees can differ in radius, form or an explicit, permanent variant number.
export function treeRandom(...key: number[]) {
 let seed = 2166136261;
 for (const c of key.join(',')) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
 return randomSequence(seed);
}
