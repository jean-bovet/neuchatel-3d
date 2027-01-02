// Where the timetable feed places a stop well away from its platform, call at
// the platform mapped in OpenStreetMap instead (© OpenStreetMap contributors,
// ODbL 1.0). The first five were checked against SWISSIMAGE: a shelter, a
// raised kerb or a standing bus at the mapped node. See docs/transn.md.
// A rare trip matched to another street keeps the feed's point.
// Feed stop ID: [OSM node, latitude, longitude, metres the bus centre stays
// short of the node]. At 5.5 m the front of the bus is level with the node:
// use it where the node marks the far end of the painted bay.
const mapped = {
 'ch:1:sloid:93574::1': [12169029745, 46.987947, 6.9177853], // Bas-de-la-Main, towards Serrières
 'ch:1:sloid:93574::2': [12169029744, 46.9880157, 6.9182435, 5.5], // Bas-de-la-Main, towards Place Pury
 'ch:1:sloid:93592::1': [561153334, 46.9915888, 6.9330681], // Poste
 'ch:1:sloid:93569::2': [1535325102, 46.9897478, 6.9161986], // St-Nicolas MEN, towards Place Pury
 'ch:1:sloid:93582::1': [731254698, 46.9944402, 6.9240551], // Rue de la Côte
 // Confirmed by the maintainer on the aerial image, 2 January 2027.
 'ch:1:sloid:93584::3': [731252604, 46.9942471, 6.9264209], // Boine, towards the station
 'ch:1:sloid:93584::1': [14239539074, 46.9943013, 6.9263957], // Boine, other way: a point on the lane
 'ch:1:sloid:79628::2': [394574397, 46.9970237, 6.9271582], // Plan
 'ch:1:sloid:93591::2': [387508223, 46.9948764, 6.9326551], // Rochettes
 'ch:1:sloid:93586::1': [7082725614, 46.99146, 6.9289565], // Croix-du-Marché: a point on the lane
 'ch:1:sloid:4261::10': [6939365195, 46.9900247, 6.9282369], // Place Pury, bay F
 'ch:1:sloid:4261::9': [1812361943, 46.9900536, 6.9286875], // Place Pury, bay G
 'ch:1:sloid:4261::7': [10847196856, 46.9901373, 6.9287399], // Place Pury, bay H
 'ch:1:sloid:4261::4': [561147741, 46.9899895, 6.9297823], // Place Pury, bay C
 'ch:1:sloid:93580::1': [983859060, 46.9897343, 6.9215834], // Régional
 'ch:1:sloid:93598::2': [470994427, 46.9993963, 6.9413253], // Liserons
 'ch:1:sloid:93585::2': [983859057, 46.9907337, 6.9257082], // Oriette, towards Place Pury
 'ch:1:sloid:93585::1': [12169029725, 46.990829, 6.9261082] // Oriette, towards Serrières
};

// swisstopo's approximate WGS84 to LV95 formulas, good to about a metre,
// then scene metres (x = E − 2561200, z = 1204500 − N).
function scene(latitude, longitude) {
 const p = (latitude * 3600 - 169028.66) / 10000,
  l = (longitude * 3600 - 26782.5) / 10000;
 const east = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3;
 const north = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3;
 return {x: Math.round((east - 2561200) * 100) / 100, z: Math.round((1204500 - north) * 100) / 100};
}

export const platforms = Object.fromEntries(
 Object.entries(mapped).map(([id, [node, latitude, longitude, short = 0]]) => [
  id,
  {node, short, ...scene(latitude, longitude)}
 ])
);

// Metres from a call on the street to its stop: the reviewed platform or the
// feed's point, whichever is nearer.
export function callGap(id, stop, point) {
 const gap = p => Math.hypot(point.x - p.x, point.z - p.z);
 return Math.min(gap(stop), platforms[id] ? gap(platforms[id]) : Infinity);
}
