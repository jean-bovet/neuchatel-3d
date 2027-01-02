// Where the timetable feed places a stop well away from its platform, call at
// the platform mapped in OpenStreetMap instead (© OpenStreetMap contributors,
// ODbL 1.0). Each entry was checked against SWISSIMAGE: a shelter, a raised
// kerb or a standing bus at the mapped node. See docs/transn.md.
// Feed stop ID: [OSM node, latitude, longitude, metres the bus centre stays
// short of the node]. At 5.5 m the front of the bus is level with the node:
// use it where the node marks the far end of the painted bay.
const mapped = {
 'ch:1:sloid:93574::1': [12169029745, 46.987947, 6.9177853], // Bas-de-la-Main, towards Serrières
 'ch:1:sloid:93574::2': [12169029744, 46.9880157, 6.9182435, 5.5], // Bas-de-la-Main, towards Place Pury
 'ch:1:sloid:93592::1': [561153334, 46.9915888, 6.9330681], // Poste
 'ch:1:sloid:93569::2': [1535325102, 46.9897478, 6.9161986], // St-Nicolas MEN, towards Place Pury
 'ch:1:sloid:93582::1': [731254698, 46.9944402, 6.9240551] // Rue de la Côte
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

// The point a bus should stand beside: the reviewed platform, else the feed's.
export const callPoint = (id, stop) => platforms[id] ?? stop;
