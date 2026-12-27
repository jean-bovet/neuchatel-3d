import type {Geography} from '../data/geography';

// These exceptions apply only within the insets. Several ways continue
// outside them, where the ordinary strips must still meet the tile edge.
export const customWest = new Set<number>([
 // Clos-de-Serrières parking, paths and yellow crossing (west.ts), then
 // the channel-side lane and decks at different heights (serrieresWater.ts).
 157638320, 1150178131, 40704995, 1541264841
]);
export const protectedWest = new Set<number>([
 ...customWest,
 // Port-Roulant divided waterfront road and motorway portals.
 31799905,
 37323359,
 706206935,
 1150168677,
 1150175695,
 1125466657,
 37323361,
 1343526362,
 1343526363,
 1469473710,
 // Elevated Vauseyon decks, their ramps and the split carriageways below.
 // Merging all of these into a ground-level junction erases the medians.
 24515324,
 35431629,
 35431630,
 388287735,
 33102573,
 39751618,
 39752833,
 39752834,
 39752835,
 43094161,
 1343526347,
 865754556,
 1291294371,
 36289638,
 26093640,
 30571426,
 33102575,
 39267344,
 39753035,
 41993816,
 43094160,
 48049123,
 48050660,
 82550040,
 334751232,
 462387172,
 462387174,
 865754557,
 865754558,
 865754559,
 865754563,
 865754564,
 1312964410,
 1312964411,
 1314965780,
 1315001054,
 1583599725,
 48050659,
 462387170,
 865754561,
 865754562,
 1291294362,
 76912271,
 1291294372
]);

const origins: Record<string, [number, number]> = {
 roulant: [-1590, 470],
 serrieres: [-2330, 770],
 vauseyon: [-1770, -30]
};

// Seven metres into the long straight the bank levels out across the
// carriageway. Hand off to the raised upstream retaining slab there.
export const usinesJoint = [-2004.09, 729.64];
export function usinesApproach(r: Geography['roads'][number]) {
 const end = r.points.findIndex(([x, z]) => x === -2006.81 && z === 723.19);
 return end < 1 ? r : {...r, points: [...r.points.slice(0, end + 1), usinesJoint]};
}

// West of the Tivoli bridge the short link (40704990) carries on along the
// first metres of Rue du Clos-de-Serrières (157638320), past the mouths of
// Rue des Battieux and Rue Guillaume-Farel, in the section of the bridge.
// The network then rounds all four corners. The Clos sheet starts at the joint.
export const tivoliLink = 40704990;
export const tivoliSection = {width: 3.75, walk: 2.05};
export const tivoliJoint = [-1969.01, 867.98];
export function westApproach(r: Geography['roads'][number]) {
 if (r.id !== tivoliLink) return usinesApproach(r);
 if (r.points.length !== 2) return r;
 const points = [...r.points, [-1958.09, 863.52], [-1963.41, 865.84], tivoliJoint];
 // Without surveyed levels, as in an older copy of the map, it follows the ground.
 return r.rim?.length === 2 ? {...r, points, rim: [...r.rim, 27.34, 27.45, 27.6]} : {...r, points};
}

// The last metres beside the Pont Noir and Louis-Perrier decks cross
// steep triangles in the river banks. Follow them up to the deck edge.
export function sampleBridgeBank(id: number, length: number, breaks: Set<number>) {
 // At the south-east exit of the Falaises roundabout, the same diagonal
 // bank crosses the ring and the outbound lane. Distances follow each way.
 // The side approach to Prébarreau crosses a similar crest before the bridge.
 if (id === 147519419 || id === 866753919 || id === 65537902) {
  const centre = id === 147519419 ? 46 : id === 65537902 ? 19 : 6;
  const reach = id === 65537902 ? 6 : 4;
  for (let d = centre - reach; d <= centre + reach && d < length; d += 0.5) breaks.add(d);
  return centre;
 }
 // The road above the Vauseyon cutting also follows a steep bank.
 if (id === 36136125) {
  for (let d = 0.5; d < Math.min(60, length); d += 0.5) breaks.add(d);
  return 0;
 }
 const start = id === 43967775 || id === 43967777 || id === 43141409 || id === 32479119;
 if (!start && id !== 373755398 && id !== 77228241 && id !== 865754582 && id !== 32479115) return;
 for (let d = 0.5; d < Math.min(14, length); d += 0.5) breaks.add(start ? d : length - d);
 return start ? 0 : length;
}

export function westRoads(name: string, r: Geography['roads'][number]): boolean {
 const origin = origins[name];
 // The network alone draws the Tivoli link, on its abutment.
 if (!origin || r.id === undefined || r.id === 158080366 || r.id === tivoliLink || protectedWest.has(r.id))
  return false;
 if ((r.bridge && r.bridge !== 'no') || (r.tunnel && r.tunnel !== 'no')) return false;
 if (!/^(primary|secondary|tertiary|residential|living_street|unclassified|service)$/.test(r.kind)) return false;
 // A way can pass through both Roulant and Vauseyon. Test each segment,
 // including crossings with both endpoints outside the 380 × 280 m tile.
 const [x, z] = origin;
 return r.points.some(([a, b], i) => {
  if (!i) return false;
  const [c, d] = r.points[i - 1];
  if (Math.max(a, c) <= x || Math.min(a, c) >= x + 380 || Math.max(b, d) <= z || Math.min(b, d) >= z + 280)
   return false;
  if (a === c || b === d) return true;
  const u = (x - a) / (c - a),
   v = (x + 380 - a) / (c - a),
   s = (z - b) / (d - b),
   t = (z + 280 - b) / (d - b);
  return Math.max(0, Math.min(u, v), Math.min(s, t)) < Math.min(1, Math.max(u, v), Math.max(s, t));
 });
}
