import {BoxGeometry, PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {front} from './craft';
import {withoutSides} from './light';
import {glass, iron, type Kit, type P, type Place, type XY} from './kit';

// A front written as a list of what is on it, with no drawing code of its
// own. Each wall is read facing it, from its left end, in metres. Heights are
// metres above the model lake. docs/front-sheets.md explains every entry.
export const paintOffset = 0.02;

export interface Row {
 /** Middle of the glass, and its size. An arched head adds `rise` on top. */
 y: number;
 w: number;
 h: number;
 rise?: number;
 /** Stone ornament above the opening. */
 crown?: 'gable' | 'curve' | 'crest';
 /** Low iron railing across the foot of each window. */
 guard?: boolean;
 /** Glazing bars across each window. 2 when left out. */
 bars?: number;
 /** Width of each open shutter leaf. 0.48 when left out, 0 for no shutters. */
 leaf?: number;
 /** Extend these bays down to the balcony floor. */
 french?: {bays: number[]; from: number};
}
export function windowAt(row: Row, bay: number): Row {
 const {french, y, h} = row;
 if (!french?.bays.includes(bay)) return row;
 const top = y + h / 2;
 return {...row, y: (top + french.from) / 2, h: top - french.from};
}
export interface Shop {
 at: number;
 w: number;
 from: number;
 to: number;
 /** Panes across the glass. */
 panes?: number;
 frame?: number;
 /** Colour of the sign board over the glass. */
 sign?: number;
 lit?: boolean;
}
export interface Dormer {
 at: number;
 head?: 'gable' | 'curve';
 blind?: boolean;
}
export interface Wall {
 left: XY;
 right: XY;
 /** Painted wall, bottom and top. */
 wall: [from: number, to: number];
 colour?: number;
 /** Stone ground floor under the painted wall, and the darker foot under that. */
 ground?: [from: number, to: number];
 foot?: [from: number, to: number];
 /** Heights of the stone bands. */
 bands?: number[];
 /** Middle of the eaves moulding. `brackets` is the distance between them. */
 eaves?: {y: number; out: number; brackets?: number};
 /** Dressed corner stones. */
 corners?: {ends: ('left' | 'right')[]; from: number; to: number; w: number; step: number; strip?: boolean}[];
 bays?: number[];
 rows?: Row[];
 /** Windows with closed shutters, as [bay, row], both from 0. */
 shut?: [bay: number, row: number][];
 shops?: Shop[];
 /** `out` is how far the face stands in front of the wall. */
 dormers?: {
  y: number;
  w: number;
  h: number;
  out: number;
  depth: number;
  list: Dormer[];
  colours?: {body: number; front: number; blind?: number};
 };
 stacks?: {at: number; back: number; from: number; to: number}[];
 pipes?: number[];
 awning?: {y: number; from: number; to: number};
}
export interface Sheet {
 /** First eight characters of the survey identifier, after ID_. */
 survey: string;
 /** Middle of the front, for a house without a view in src/stages.json. */
 target?: P;
 colours: {wall: number; stone: number; shutter: number; roof: number; frame: number; foot?: number};
 walls: Wall[];
 /** The rare piece no entry covers, in the same wall coordinates. Anything small goes through `near`. */
 extra?: (k: Kit, wall: number, near: (fn: (d: Kit) => void) => void) => void;
}

const plane = new PlaneGeometry();
// A box without some of its faces. Nothing ever shows the back of a piece that
// stands on a wall. Faces come in the order right, left, top, foot, front, back.
function faces(...keep: number[]) {
 const box = new BoxGeometry(),
  all = Array.from(box.index!.array);
 box.setIndex(keep.flatMap(f => all.slice(f * 6, f * 6 + 6)));
 return box;
}
const slab = faces(0, 1, 2, 3, 4),
 edges = faces(0, 1, 2, 3),
 ledge = faces(2, 4),
 hood = faces(0, 1, 2),
 shaft = faces(0, 1, 4, 5);
function outline(draw: (s: Shape) => void, steps = 1) {
 const s = new Shape();
 s.moveTo(-0.5, 0);
 draw(s);
 return new ShapeGeometry(s, steps);
}
// Both are one metre wide and one metre high, on their base line.
const curve = outline(s => s.quadraticCurveTo(0, 2, 0.5, 0), 6),
 gable = outline(s => {
  s.lineTo(0.5, 0);
  s.lineTo(0, 1);
 });

/** Draw a sheet. `lite` is the version phones show from afar. */
export function drawSheet(k: Kit, {colours: c, walls, extra}: Sheet, lite = false) {
 const near = (fn: (d: Kit) => void) => {
  if (!lite) k.fine(fn);
 };

 const put = (p: P, size: P, colour: number) => k.add(slab, p, colour, 'solid', size);

 function window(x: number, r: Row, shut: boolean, lit: boolean) {
  const {y, w, h, rise = 0, leaf = 0.48, bars = 2} = r,
   top = y + h / 2,
   fill = shut ? c.shutter : glass,
   finish = shut ? 'solid' : lit ? 'pane' : 'glass';
  put([x, y, 0.14], [w + 0.34, h + 0.28, 0.13], c.stone);
  k.add(plane, [x, y, 0.225], fill, finish, [w, h, 1]);
  if (rise) {
   k.add(curve, [x, top + 0.13, 0.205], c.stone, 'solid', [w + 0.34, rise + 0.04, 1]);
   k.add(curve, [x, top, 0.225], fill, finish, [w, rise, 1]);
  }
  if (leaf && !shut)
   for (const s of [-1, 1]) k.add(plane, [x + s * (w + leaf + 0.1) * 0.5, y, 0.275], c.shutter, 'solid', [leaf, h, 1]);
  const over = top + 0.14 + rise;
  if (r.crown === 'crest') k.add(curve, [x, over, 0.25], c.stone, 'solid', [w * 0.8, 0.34, 1]);
  else if (r.crown) {
   put([x, over + 0.04, 0.27], [w + 0.72, 0.13, 0.3], c.stone);
   k.add(r.crown === 'gable' ? gable : curve, [x, over + 0.1, 0.33], c.stone, 'solid', [w + 0.72, 0.5, 1]);
  }
  near(d => {
   d.box([x, y - h / 2 - 0.1, 0.24], [w + 0.42, 0.12, 0.18], c.stone);
   if (r.crown) {
    d.box([x, over + 0.16, 0.37], [0.24, 0.34, 0.1], c.stone);
    if (r.crown !== 'crest')
     for (const s of [-1, 1]) d.box([x + s * (w / 2 + 0.16), over - 0.14, 0.27], [0.16, 0.26, 0.2], c.stone);
   }
   d.box([x, y + rise / 4, 0.24], [0.06, h + rise / 2, 0.03], shut ? iron : c.frame);
   if (shut) return;
   for (const s of [-1, 1]) d.box([x + s * (w / 2 - 0.03), y, 0.24], [0.06, h, 0.03], c.frame);
   for (let i = 1; i <= bars; i++)
    d.add(plane, [x, y + (i / (bars + 1) - 0.5) * h, 0.25], c.frame, 'solid', [w, 0.04, 1]);
   if (leaf)
    for (const s of [-1, 1]) {
     const at = x + s * (w + leaf + 0.1) * 0.5;
     d.add(edges, [at, y, 0.235], c.shutter, 'solid', [leaf, h, 0.08]);
     for (const dy of [-0.3, 0.3]) d.add(plane, [at, y + dy * h, 0.29], iron, 'solid', [leaf * 0.8, 0.04, 1]);
    }
   if (!r.guard) return;
   for (const dy of [0.06, 0.5]) d.box([x, y - h / 2 + dy, 0.36], [w + 0.1, 0.045, 0.045], iron);
   const n = Math.round(w / 0.14);
   for (let i = 0; i <= n; i++)
    d.add(plane, [x + (i / n - 0.5) * w, y - h / 2 + 0.28, 0.36], iron, 'solid', [0.025, 0.44, 1]);
  });
 }

 function dormer({at: x, head = 'gable', blind}: Dormer, {y, w, h, out, depth, colours}: NonNullable<Wall['dormers']>) {
  const top = y + h / 2,
   face = colours?.front ?? c.stone;
  k.box([x, y, out - depth / 2 - 0.1], [w, h, depth], colours?.body ?? c.roof);
  k.box([x, y, out - 0.08], [w + 0.02, h, 0.16], face);
  k.add(plane, [x, y - 0.03, out + 0.02], blind ? (colours?.blind ?? c.frame) : glass, blind ? 'solid' : 'glass', [
   w - 0.36,
   h - 0.34,
   1
  ]);
  k.box([x, top + 0.05, out - depth / 4], [w + 0.22, 0.12, depth / 2 + 0.24], face);
  k.add(head === 'gable' ? gable : curve, [x, top + 0.11, out + 0.05], face, 'solid', [w + 0.22, 0.36, 1]);
  near(d => {
   if (!blind) {
    d.box([x, y - 0.03, out + 0.04], [0.06, h - 0.34, 0.04], c.frame);
    d.add(plane, [x, y + h * 0.16, out + 0.05], c.frame, 'solid', [w - 0.36, 0.04, 1]);
   }
   d.box([x, y - h / 2 + 0.08, out + 0.06], [w + 0.14, 0.11, 0.16], face);
  });
 }

 function shop({at: x, w, from, to, panes = 1, frame = c.stone, sign, lit}: Shop) {
  const h = to - from,
   y = from + h / 2;
  put([x, y, 0.19], [w, h, 0.14], frame);
  k.add(plane, [x, y, 0.27], glass, lit ? 'pane' : 'glass', [w - 0.16, h - 0.16, 1]);
  if (sign !== undefined) put([x, to - 0.24, 0.28], [w - 0.14, 0.4, 0.05], sign);
  near(d => {
   d.box([x, to - 0.5, 0.29], [w - 0.1, 0.07, 0.06], frame);
   // The panes stop under the sign board.
   const top = sign === undefined ? to - 0.05 : to - 0.46;
   for (let i = 1; i < panes; i++)
    d.box([x + w * (i / panes - 0.5), (from + top) / 2, 0.29], [0.07, top - from, 0.06], frame);
  });
 }

 for (const [n, w] of walls.entries())
  front(k, w.right, w.left, L => {
   const mid = L / 2;
   // Overlap neighbouring runs a little, so no gap opens at a bend.
   const course = ([from, to]: [number, number], out: number, colour: number) =>
    put([mid, (from + to) / 2, out / 2 - 0.1], [L + 0.1, to - from, 0.2 + out], colour);
   course(w.wall, paintOffset, w.colour ?? c.wall);
   if (w.ground) course(w.ground, 0.06, c.stone);
   if (w.foot) course(w.foot, 0.12, c.foot ?? 0xaaa59d);
   for (const y of w.bands ?? []) put([mid, y, 0.1], [L + 0.18, 0.16, 0.32], c.stone);
   if (w.eaves) {
    const {y, out, brackets} = w.eaves;
    k.box([mid, y - 0.12, 0.14], [L + 0.12, 0.3, 0.4], c.stone);
    k.box([mid, y + 0.13, out / 2], [L + out, 0.16, out], c.roof);
    if (brackets)
     near(d => {
      const count = Math.round(L / brackets);
      for (let i = 0; i < count; i++) d.box([((i + 0.5) * L) / count, y - 0.13, 0.44], [0.16, 0.34, 0.36], c.stone);
     });
   }
   for (const {ends, from, to, w: wide, step, strip} of w.corners ?? [])
    for (const end of ends) {
     const at = (inset: number) => (end === 'left' ? inset : L - inset);
     if (strip) k.box([at(wide / 2), (from + to) / 2, 0.11], [wide, to - from, 0.12], c.stone);
     near(d => {
      // Stones with the wall showing between them, or raised panels on a strip.
      for (let y = from + step / 2; y < to; y += step)
       d.box(
        [at(wide / 2), y, strip ? 0.19 : 0.07],
        [strip ? wide - 0.12 : wide, step * (strip ? 0.84 : 0.52), strip ? 0.08 : 0.16],
        c.stone
       );
     });
    }
   for (const [b, x] of (w.bays ?? []).entries())
    for (const [r, row] of (w.rows ?? []).entries())
     window(x, windowAt(row, b), !!w.shut?.some(([i, j]) => i === b && j === r), (b * 3 + r * 2 + n) % 5 === 0);
   for (const s of w.shops ?? []) shop(s);
   if (w.dormers) for (const one of w.dormers.list) dormer(one, w.dormers);
   for (const {at, back, from, to} of w.stacks ?? []) {
    k.box([at, (from + to) / 2, -back], [0.52, to - from, 0.6], 0xbeb9aa);
    k.box([at, to, -back], [0.7, 0.16, 0.76], c.roof);
   }
   if (w.awning) {
    const {y, from, to} = w.awning;
    k.box([(from + to) / 2, y, 0.35], [to - from, 0.14, 0.5], c.frame);
   }
   const low = Math.min(w.wall[0], w.ground?.[0] ?? Infinity, w.foot?.[0] ?? Infinity);
   near(d => {
    for (const x of w.pipes ?? []) d.box([x, (low + w.wall[1]) / 2, 0.25], [0.1, w.wall[1] - low, 0.12], iron);
   });
   extra?.(k, n, near);
  });
}

/** The same sheet for computers to show from beyond 430 m: flat pieces in the
 * same places and colours, with one shutter panel behind each open window. */
function drawLight(k: Kit, {colours: c, walls, extra}: Sheet) {
 const flat = (p: P, w: number, h: number, colour: number, finish?: 'pane' | 'glass') =>
  k.add(plane, p, colour, finish, [w, h, 1]);
 for (const [n, w] of walls.entries())
  front(k, w.right, w.left, L => {
   const mid = L / 2;
   const course = ([from, to]: [number, number], out: number, colour: number) =>
    flat([mid, (from + to) / 2, out], L + 0.1, to - from, colour);
   course(w.wall, paintOffset, w.colour ?? c.wall);
   if (w.ground) course(w.ground, 0.06, c.stone);
   if (w.foot) course(w.foot, 0.12, c.foot ?? 0xaaa59d);
   for (const y of w.bands ?? []) flat([mid, y, 0.26], L + 0.18, 0.16, c.stone);
   if (w.eaves) {
    const {y, out} = w.eaves;
    flat([mid, y - 0.12, 0.34], L + 0.12, 0.3, c.stone);
    k.add(ledge, [mid, y + 0.13, out / 2], c.roof, 'solid', [L + out, 0.16, out]);
   }
   for (const {ends, from, to, w: wide, strip} of w.corners ?? [])
    if (strip)
     for (const end of ends)
      flat([end === 'left' ? wide / 2 : L - wide / 2, (from + to) / 2, 0.17], wide, to - from, c.stone);
   for (const [b, x] of (w.bays ?? []).entries())
    for (const [r, row] of (w.rows ?? []).entries()) {
     const {y, w: wide, h, rise = 0, leaf = 0.48, crown} = windowAt(row, b);
     const shut = !!w.shut?.some(([i, j]) => i === b && j === r),
      open = leaf && !shut,
      // An arched head covers two thirds of the height it adds.
      head = (rise * 2) / 3,
      over = y + h / 2 + 0.14 + rise;
     if (open) flat([x, y, 0.16], wide + 2 * leaf + 0.1, h, c.shutter);
     flat([x, y + head / 2, 0.205], wide + (open ? 0.1 : 0.34), h + 0.28 + head, c.stone);
     const lit = (b * 3 + r * 2 + n) % 5 === 0;
     flat(
      [x, y + head / 2, 0.225],
      wide,
      h + head,
      shut ? c.shutter : glass,
      shut ? undefined : lit ? 'pane' : 'glass'
     );
     if (crown === 'crest') flat([x, over + 0.11, 0.25], wide * 0.8, 0.22, c.stone);
     else if (crown) flat([x, over + 0.2, 0.42], wide + 0.72, 0.45, c.stone);
    }
   for (const {at, w: wide, from, to, frame = c.stone, sign, lit} of w.shops ?? []) {
    const y = (from + to) / 2;
    flat([at, y, 0.26], wide, to - from, frame);
    flat([at, y, 0.28], wide - 0.16, to - from - 0.16, glass, lit ? 'pane' : 'glass');
    if (sign !== undefined) flat([at, to - 0.24, 0.305], wide - 0.14, 0.4, sign);
   }
   if (w.dormers) {
    const {y, w: wide, h, out, depth, list, colours} = w.dormers,
     face = colours?.front ?? c.stone,
     top = y + h / 2;
    for (const {at, blind} of list) {
     k.add(hood, [at, y, out - depth / 2 - 0.1], colours?.body ?? c.roof, 'solid', [wide, h, depth]);
     flat([at, y, out], wide + 0.02, h, face);
     flat(
      [at, y - 0.03, out + 0.02],
      wide - 0.36,
      h - 0.34,
      blind ? (colours?.blind ?? c.frame) : glass,
      blind ? undefined : 'glass'
     );
     k.add(ledge, [at, top + 0.05, out - depth / 4], face, 'solid', [wide + 0.22, 0.12, depth / 2 + 0.24]);
     flat([at, top + 0.22, out + 0.05], wide + 0.22, 0.22, face);
    }
   }
   for (const {at, back, from, to} of w.stacks ?? []) {
    k.add(shaft, [at, (from + to) / 2, -back], 0xbeb9aa, 'solid', [0.52, to - from, 0.6]);
    k.add(slab, [at, to, -back], c.roof, 'solid', [0.7, 0.16, 0.76]);
   }
   if (w.awning) {
    const {y, from, to} = w.awning;
    k.add(ledge, [(from + to) / 2, y, 0.35], c.frame, 'solid', [to - from, 0.14, 0.5]);
   }
   extra?.(k, n, () => {});
  });
}

/** A place made from a sheet alone. */
export const sheetPlace = (sheet: Sheet): Place => ({
 facade: true,
 target: sheet.target,
 draw: k => drawSheet(k, sheet),
 far: k => drawSheet(k, sheet, true),
 light: withoutSides(k => drawLight(k, sheet))
});
