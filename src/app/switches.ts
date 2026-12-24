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
