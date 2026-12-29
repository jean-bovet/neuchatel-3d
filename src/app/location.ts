// A single position fix on request. Nothing here stores, logs or sends the
// coordinates: they are converted, checked against the model and handed to
// the camera. No DOM, so the conversion and the request can be tested alone.

// The city origin in LV95, as in geography.ts and every data file.
const originEast = 2561200,
 originNorth = 1204500;

// Editorial starting views on mapped paths. Bearings clockwise from north.
// Face the passenger boats, or look along the Collégiale from beside Farel.
export const port = {x: 364.42, z: -72.39, bearing: 123};
export const chateau = {x: -205.21, z: -144.77, bearing: 63};

// swisstopo's approximate WGS84 to LV95 formulas ("Approximate formulas for
// the transformation between Swiss projection coordinates and WGS84"). They
// stay within about a metre of the rigorous transformation across
// Switzerland, well inside the accuracy of a phone's position fix.
// Returns local metres: x east and z south of the city origin.
export function toLocal(latitude: number, longitude: number) {
 const p = (latitude * 3600 - 169028.66) / 10000,
  l = (longitude * 3600 - 26782.5) / 10000;
 const east = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l * l * l;
 const north = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p * p * p;
 return {x: east - originEast, z: originNorth - north};
}

// The city is built from swissBUILDINGS3D tile 1164-21: LV95 E 2558750 to
// 2563125 and N 1203000 to 1206000. Buildings that straddle its west, north
// or east edge are modelled whole, hence 50 m more on those sides; the south
// edge lies in the lake. Beyond, the terrain carries no buildings, so a
// position there has no neighbourhood to show.
export const modelled = {minX: -2500, maxX: 1975, minZ: -1550, maxZ: 1500};
export const inModel = (x: number, z: number) =>
 x >= modelled.minX && x <= modelled.maxX && z >= modelled.minZ && z <= modelled.maxZ;

export type LocationState = 'locating' | 'found' | 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'outside';
type Fix = {coords: {latitude: number; longitude: number; accuracy?: number}};
export type PositionSource = {
 getCurrentPosition(
  found: (position: Fix) => void,
  failed: (error: {code: number}) => void,
  options: {enableHighAccuracy: boolean; timeout: number; maximumAge: number}
 ): void;
};

// One fix per request, never a watch. `cancel` drops a request that is
// still waiting, so an answer that arrives after the visitor has moved the
// map, chosen a place or asked again cannot move the camera.
export function locator(
 source: PositionSource | undefined,
 show: (state: LocationState | undefined) => void,
 go: (x: number, z: number, accuracy?: number) => void,
 timeout = 10000
) {
 let request = 0,
  waiting = false;
 function cancel() {
  if (!waiting) return;
  waiting = false;
  request++;
  show(undefined);
 }
 function locate() {
  if (waiting) {
   cancel();
   return;
  }
  if (!source) {
   show('unsupported');
   return;
  }
  const id = ++request;
  const settle = (state: LocationState, x = 0, z = 0, accuracy?: number) => {
   if (id !== request || !waiting) return;
   waiting = false;
   show(state);
   if (state === 'found') go(x, z, accuracy);
  };
  waiting = true;
  show('locating');
  try {
   source.getCurrentPosition(
    ({coords}) => {
     const {x, z} = toLocal(coords.latitude, coords.longitude);
     if (!Number.isFinite(x) || !Number.isFinite(z)) settle('unavailable');
     else if (inModel(x, z)) settle('found', x, z, coords.accuracy);
     else settle('outside');
    },
    error => settle(error.code === 1 ? 'denied' : error.code === 3 ? 'timeout' : 'unavailable'),
    {enableHighAccuracy: true, timeout, maximumAge: 0}
   );
  } catch {
   settle('unavailable');
  }
 }
 return {locate, cancel};
}
