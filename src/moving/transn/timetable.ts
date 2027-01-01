export type Stop = {name: string; platform: string; x: number; z: number; inside: boolean};
export type Pattern = {
 line: string;
 direction: 0 | 1;
 destination: string;
 calls: [stopId: string, arrivalOffset: number, departureOffset: number][];
 runs: [start: number, serviceId: string, tripId: string][];
};
export type Timetable = {
 first: string;
 last: string;
 stops: Record<string, Stop>;
 calendars: Record<string, string>;
 patterns: Pattern[];
};

export type ScheduledBus = {
 pattern: Pattern;
 tripId: string;
 serviceDate: string;
 // Local seconds from midnight of the queried date. Can be negative for night service.
 start: number;
 end: number;
};

const day = 86400;

function midnight(date: string) {
 const value = Date.parse(date + 'T00:00:00Z');
 if (!Number.isFinite(value) || new Date(value).toISOString().slice(0, 10) !== date) throw RangeError('Invalid date');
 return value;
}

// Outside the published year, use a representative service on the same
// weekday, shifted by whole 52-week periods. Never change an in-feed date.
export function serviceDay(data: Pick<Timetable, 'first' | 'last'>, date: string) {
 if (date >= data.first && date <= data.last) return date;
 const period = 364 * day * 1000;
 const first = midnight(data.first);
 const offset = (((midnight(date) - first) % period) + period) % period;
 return new Date(first + offset).toISOString().slice(0, 10);
}

// Calendar arithmetic only. The caller supplies Swiss civil time, independent of the device zone.
// Compile once per simulated date. Seeking and pausing never advance internal state.
export function scheduleFor(data: Timetable, date: string) {
 const today = midnight(date);
 const index = (today - midnight(data.first)) / (day * 1000);
 const previous = new Date(today - day * 1000).toISOString().slice(0, 10);
 const runs: ScheduledBus[] = [];
 let longest = 0;
 for (const pattern of data.patterns) {
  // A shared exterior stop belongs to the next segment from arrival onward.
  // Counting its dwell twice would duplicate the same bus on re-entry.
  const [stop, arrival, departure] = pattern.calls[pattern.calls.length - 1];
  const duration = data.stops[stop].inside ? departure : arrival;
  longest = Math.max(longest, duration);
  for (const [base, service, tripId] of pattern.runs) {
   const mask = data.calendars[service];
   for (let back = 0; back <= 1; back++) {
    const start = base - back * day;
    const end = start + duration;
    if (start >= day || end <= 0 || mask[index - back] !== '1') continue;
    runs.push({pattern, tripId, serviceDate: back ? previous : date, start, end});
   }
  }
 }
 runs.sort((a, b) => a.start - b.start);

 // Candidate intervals include the exterior anchors. Street matching must clip
 // the interpolated position before drawing. End is exclusive at shared anchors.
 function activeAt(seconds: number) {
  if (!(seconds >= 0 && seconds < day)) throw RangeError('Expected local seconds within one day');
  let lo = 0;
  let hi = runs.length;
  while (lo < hi) {
   const mid = (lo + hi) >>> 1;
   if (runs[mid].start <= seconds - longest) lo = mid + 1;
   else hi = mid;
  }
  const result: ScheduledBus[] = [];
  for (let i = lo; i < runs.length && runs[i].start <= seconds; i++) {
   if (seconds < runs[i].end) result.push(runs[i]);
  }
  return result;
 }
 return {runs, activeAt};
}
