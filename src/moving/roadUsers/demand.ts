import type {Fleet} from './path.ts';

// How much traffic is on the road at each hour, as a share of the busiest
// hour. Estimates in the usual shape of a town's counts, not measurements:
// on a working day two peaks and a fuller midday, at the weekend one broad
// afternoon, and few cyclists at night.

export interface Clock {
 // Swiss time, in seconds from midnight.
 seconds: number;
 weekend: boolean;
 // The date as days since 1 January 1970, for what runs past midnight.
 day?: number;
}

// One value per hour, from midnight.
const shares = {
 car: {
  working: [
   0.1, 0.06, 0.05, 0.05, 0.07, 0.18, 0.5, 0.95, 0.9, 0.7, 0.65, 0.72, 0.8, 0.75, 0.72, 0.8, 0.95, 1, 0.85, 0.6, 0.42,
   0.32, 0.25, 0.16
  ],
  weekend: [
   0.16, 0.12, 0.09, 0.07, 0.06, 0.07, 0.12, 0.2, 0.32, 0.45, 0.58, 0.66, 0.68, 0.68, 0.72, 0.74, 0.74, 0.7, 0.6, 0.48,
   0.38, 0.3, 0.26, 0.2
  ]
 },
 bicycle: {
  working: [
   0.03, 0.02, 0.01, 0.01, 0.02, 0.08, 0.35, 0.9, 0.8, 0.5, 0.45, 0.55, 0.75, 0.65, 0.55, 0.65, 0.85, 1, 0.8, 0.5, 0.3,
   0.18, 0.1, 0.05
  ],
  weekend: [
   0.04, 0.03, 0.02, 0.01, 0.01, 0.02, 0.06, 0.12, 0.25, 0.45, 0.65, 0.8, 0.75, 0.75, 0.9, 1, 0.95, 0.8, 0.6, 0.4, 0.25,
   0.15, 0.1, 0.06
  ]
 }
} as const;

// The share at a time of day, between the values of the two hours around it.
export function demand(mode: Fleet, {seconds, weekend}: Clock) {
 const hours = shares[mode][weekend ? 'weekend' : 'working'];
 const hour = (((seconds / 3600) % 24) + 24) % 24,
  from = Math.floor(hour),
  part = hour - from;
 return hours[from] * (1 - part) + hours[(from + 1) % 24] * part;
}

// A date, as YYYY-MM-DD, in days since 1 January 1970, a Thursday.
export const dayOf = (date: string) => Math.round(Date.parse(date + 'T00:00:00Z') / 86400000);
// Whether such a day is a Saturday or a Sunday.
export function restDay(day: number) {
 const weekday = (((day + 4) % 7) + 7) % 7;
 return weekday === 0 || weekday === 6;
}
// Whether a date, as YYYY-MM-DD, is a Saturday or a Sunday.
export const weekend = (date: string) => restDay(dayOf(date));
