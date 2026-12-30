// LV95, north up. Pixel edges, including the outer bounds. See docs/history-aerial.md.
export const width = 1524;
export const height = 1016;
const west = 2561064;
const north = 1205101;

export function crop(w: number, h: number) {
 return [
  ((west - 2558200) * w) / 6000,
  ((1207000 - north) * h) / 5000,
  (width * w) / 6000,
  (height * h) / 5000
 ] as const;
}

export function tiles() {
 const result = [];
 // Local display registration estimate, 8 m east and 3 m south for the 1946 mosaic.
 const left = west - 8;
 const top = north + 3;
 for (let y = 0; y < height; y += 256) {
  for (let x = 0; x < width; x += 256) {
   const col = (left + x - 2420000) / 256;
   const row = (1350000 - top + y) / 256;
   const url = `https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage-product_1946/default/1946/2056/25/${col}/${row}.jpeg`;
   result.push({x, y, url});
  }
 }
 return result;
}
