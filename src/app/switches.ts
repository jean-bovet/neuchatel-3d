// Two start-up choices that Settings → Performance can switch off, to compare
// a device with and without them. Both are on unless switched off, and both
// are read once: a change applies from the next load.
const read = (key: string) => {
 try {
  return localStorage.getItem(key) !== 'off';
 } catch {
  return true;
 }
};
// Free the page's copies of geometry and photos once the graphics chip has
// them, and draw aerial photos without mipmaps.
export const lessMemory = read('city-less-memory');
// Give the prepared building pack more time when its download is close.
export const patientPack = read('city-patient-pack');
export function setSwitch(key: 'city-less-memory' | 'city-patient-pack', on: boolean) {
 try {
  if (on) localStorage.removeItem(key);
  else localStorage.setItem(key, 'off');
 } catch {
  /* Storage is optional. */
 }
}

// How often this device took the graphics away from the page: the one memory
// signal a phone gives. Kept on the device, shown in the Performance report.
export function graphicsLost(add = false) {
 let count = 0,
  last = 0;
 try {
  ({count = 0, last = 0} = JSON.parse(localStorage.getItem('city-graphics-lost') || '{}'));
  if (add) localStorage.setItem('city-graphics-lost', JSON.stringify({count: ++count, last: (last = Date.now())}));
 } catch {
  /* Storage is optional. */
 }
 return {count, last};
}
