import {getPosition} from 'suncalc';
import {Vector3, MathUtils} from 'three';

/** The hour on the clocks of Neuchâtel at this instant, on the 0.05 h steps of the time slider. */
export function swissHour(now = new Date()) {
 const parts = new Intl.DateTimeFormat('en', {
  timeZone: 'Europe/Zurich',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23'
 }).formatToParts(now);
 const part = (type: string) => Number(parts.find(p => p.type === type)!.value);
 return Math.min(23.95, Math.round((part('hour') + part('minute') / 60) * 20) / 20);
}

/** Interpret the controls as Swiss local civil time, including daylight saving. */
export function swissInstant(date: string, hour: number) {
 const [y, m, d] = date.split('-').map(Number);
 const naive = Date.UTC(y, m - 1, d, Math.floor(hour), Math.round((hour % 1) * 60));
 const formatter = new Intl.DateTimeFormat('en', {timeZone: 'Europe/Zurich', timeZoneName: 'shortOffset'});
 const offsetAt = (utc: number) =>
  Number(
   formatter
    .formatToParts(new Date(utc))
    .find(p => p.type === 'timeZoneName')!
    .value.replace('GMT', '')
  ) || 0;
 const offsets = [...new Set([-86400000, 0, 86400000].map(delta => offsetAt(naive + delta)))];
 const candidates = offsets.map(offset => ({utc: naive - offset * 3600000, offset}));
 const valid = candidates.filter(c => offsetAt(c.utc) === c.offset).sort((a, b) => a.utc - b.utc);
 // Repeated autumn hour: first occurrence. Missing spring hour: advance through gap.
 return new Date(valid.length ? valid[0].utc : Math.max(...candidates.map(c => c.utc)));
}
export function solarDirection(date: string, hour: number) {
 const p = getPosition(swissInstant(date, hour), 46.99, 6.9293);
 const az = MathUtils.degToRad(p.azimuth),
  alt = MathUtils.degToRad(p.altitude);
 return new Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
}
