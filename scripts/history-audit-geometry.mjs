// Mirrors network.ts and blocks.ts. Dates are interpolated like shader varyings.
function smooth(a, b, x) {
 const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
 return t * t * (3 - 2 * t);
}
export function span({half, edge, date, opened, kind}, year) {
 const transition = smooth(1946, 1975, year);
 let reach = kind === 'archive' ? 1 - transition : 1 - (1 - transition) * Math.max(0, edge);
 if (edge < 0) reach = 1 - smooth(-edge > 1946 ? 1946 : -edge - 1, -edge, year);
 let growth = smooth(date, date < 1946 ? Math.min(1946, date + 4) : date + 4, year);
 // 1769 is firstYear in src/history/era.ts. The year before it means no opening evidence.
 if (opened < 1769) growth *= smooth(1946, 2023, year);
 else if (opened > 1946) growth *= smooth(opened - 1, opened, year);
 else if (year < 1946) {
  growth *= smooth(opened > 1945.5 ? 1926 : opened - 1, opened, year);
  if (kind !== 'rail') growth *= 0.62 + 0.38 * smooth(1850, 1946, year);
 }
 return year >= 2023 ? 0 : half * reach * growth;
}
export function level({base, start, end, retire, y}, year) {
 let amount = start > end ? smooth(year < 1946 ? end : start, 1946, year) : smooth(start, end, year);
 if (retire > 1700) amount *= 1 - smooth(retire - 1, retire, year);
 return amount > 0 ? base + (y - base) * amount : -Infinity;
}

// Intersect each ribbon triangle with a line of constant fractional width.
// Sample half-open metre bins at their centres. Ignore a shared centre edge
// on the negative side of a two-column ribbon.
export function* probes(geometry, ranges) {
 const {position: p, surface: s, timing: t, opened: o} = geometry.attributes;
 const idx = geometry.index.array;
 let r = 0;
 for (let j = 0; j < idx.length; j += 3) {
  while (r + 1 < ranges.length && ranges[r + 1].first <= j) r++;
  const way = ranges[r];
  const tri = [idx[j], idx[j + 1], idx[j + 2]];
  for (const fraction of [0, -0.5, 0.5]) {
   const cuts = [];
   let a = tri[2];
   for (const b of tri) {
    const u = s.getX(a) - fraction * s.getZ(a),
     v = s.getX(b) - fraction * s.getZ(b);
    if (u > 0 !== v > 0) {
     const f = u / (u - v);
     const mix = (attr, k) => attr.getComponent(a, k) * (1 - f) + attr.getComponent(b, k) * f;
     cuts.push([mix(p, 0), mix(p, 1), mix(p, 2), mix(t, 0), mix(t, 1), mix(s, 2), mix(s, 1)]);
    }
    a = b;
   }
   if (cuts.length !== 2) continue;
   const [u, v] = cuts;
   const len = Math.hypot(u[0] - v[0], u[2] - v[2]);
   if (len < 0.001) continue;
   const n = Math.ceil(len);
   for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    const [x, y, z, date, edge, half, d] = u.map((value, k) => value + (v[k] - value) * f);
    yield {
     way,
     kind: way.kind,
     x,
     y,
     z,
     d,
     date,
     edge,
     half,
     opened: 1768 + o.getX(tri[0]),
     offset: Math.abs(fraction) * half,
     length: len / n
    };
   }
  }
 }
}

// Invert the usual spatial index. Each triangle visits only nearby probes.
// Retain barycentric weights for re-evaluating moving banks at every date.
export function grid(points) {
 const cells = new Map();
 const cell = x => Math.floor(x / 8);
 for (const p of points) {
  const key = cell(p.x) + 4096 * cell(p.z);
  if (!cells.has(key)) cells.set(key, []);
  cells.get(key).push(p);
 }
 return (geometry, visit) => {
  const p = geometry.attributes.position,
   idx = geometry.index?.array;
  for (let i = 0; i < (idx?.length ?? p.count); i += 3) {
   const a = idx ? idx[i] : i,
    b = idx ? idx[i + 1] : i + 1,
    c = idx ? idx[i + 2] : i + 2;
   const x = p.getX(a),
    z = p.getZ(a),
    u = p.getX(b),
    v = p.getZ(b),
    w = p.getX(c),
    h = p.getZ(c);
   const det = (u - x) * (h - z) - (v - z) * (w - x);
   if (Math.abs(det) < 1e-8) continue;
   for (let l = cell(Math.min(x, u, w)); l <= cell(Math.max(x, u, w)); l++)
    for (let m = cell(Math.min(z, v, h)); m <= cell(Math.max(z, v, h)); m++) {
     const list = cells.get(l + m * 4096);
     if (!list) continue;
     for (const point of list) {
      const f = ((point.x - x) * (h - z) - (point.z - z) * (w - x)) / det;
      if (f < -1e-7 || f > 1.0000001) continue;
      const g = ((point.z - z) * (u - x) - (point.x - x) * (v - z)) / det;
      if (g < -1e-7 || f + g > 1.0000001) continue;
      visit(point, a, () => p.getY(a) * (1 - f - g) + p.getY(b) * f + p.getY(c) * g, i);
     }
    }
  }
 };
}
