// Use Swiss wall-clock labels like the sun controls. Only Live advances
// between edits, so a suspended tab never fast-forwards the vehicles.
export function streetClock() {
 let selected = '',
  hour = -1;
 const local = {date: '', seconds: 0};
 return (date: string, time: number, dt: number) => {
  if (date !== selected || time !== hour) {
   selected = local.date = date;
   hour = time;
   local.seconds = time * 3600;
  }
  local.seconds += dt;
  if (local.seconds >= 86400) {
   const days = Math.floor(local.seconds / 86400);
   local.seconds %= 86400;
   local.date = new Date(Date.parse(local.date) + days * 86400000).toISOString().slice(0, 10);
  }
  return local;
 };
}
