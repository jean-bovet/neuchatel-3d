import './ages.css';

export type Roof = {color: number; path: Path2D; x: number; y: number; multipart: boolean};
type Point = {x: number; y: number};
type RoofMap = {
 /** Outlines in local decimetres, north up, from history-ages.json. */
 lake: string;
 roofs: string[];
 /** Each roof's place in the key. The colours are the `--palette` of the stylesheet, in the same order. */
 colors: number[];
 key: string[];
 describe(index: number): string | Node;
 words: {title: string; keys: string; hint: string; controls: string[]};
 /** Notes and sources under the key, as HTML. */
 notes: string;
 className?: string;
 /** Outlines that show() adds on top, dashed in the `--gone` colour of the stylesheet. */
 gone?: {paths: string[]; describe(index: number): string | Node};
};

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

/** A map of every surveyed roof to pan, zoom and inspect. The caller chooses what the colours mean. */
export function roofMap(host: HTMLElement, lang: string, signal: AbortSignal, map: RoofMap) {
 const {words} = map;
 const lake = new Path2D(map.lake);
 const roofs = map.roofs.map((path, i): Roof => {
  const [x, y] = path.split('l', 1)[0].match(/-?\d+/g)!.map(Number);
  return {color: map.colors[i], path: new Path2D(path), x, y, multipart: path.includes('ZM')};
 });
 const gone = (map.gone?.paths ?? []).map(path => ({path: new Path2D(path)}));
 let goneShown = false;
 const root = document.createElement('div');
 root.className = 'neu-ages ' + (map.className ?? '');
 root.lang = lang;
 root.innerHTML = `<div class="age-view">
 <canvas tabindex="0" role="application" aria-label="${words.title}. ${words.keys}"></canvas>
 <div class="age-target"></div><div class="age-scale"></div>
 <div class="age-controls"></div></div>
 <output>${words.hint}</output>
 <div class="age-key"></div>
 ${map.notes}`;
 const canvas = root.querySelector('canvas')!;
 const output = root.querySelector('output')!;
 const ruler = root.querySelector<HTMLElement>('.age-scale')!;
 const context = canvas.getContext('2d', {alpha: false})!;
 const key = root.querySelector('.age-key')!;
 const swatches = map.key.map(label => {
  const item = document.createElement('span');
  const chip = document.createElement('i');
  item.append(chip, label);
  key.append(item);
  return chip;
 });
 host.append(root);

 // Coordinates are local decimetres, north up. Keep the whole survey in the opening view.
 let width = 0,
  height = 0,
  ratio = 1,
  base = 1,
  zoom = 1,
  cx = -2750,
  cy = -1150;
 let selected: {path: Path2D}[] = [];
 let frame = 0;
 function draw() {
  frame = 0;
  const style = getComputedStyle(root);
  const color = (name: string) => style.getPropertyValue('--' + name).trim();
  const palette = color('palette').split(/\s+/);
  swatches.forEach((s, i) => {
   s.style.backgroundColor = palette[i];
  });
  const scale = base * zoom;
  const metres = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1].find(m => m * 10 * scale <= 110) ?? 1;
  ruler.style.width = metres * 10 * scale + 'px';
  ruler.textContent = metres === 1000 ? '1 km' : metres + ' m';
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillStyle = color('ground');
  context.fillRect(0, 0, width, height);
  context.translate(width / 2, height / 2);
  context.scale(scale, scale);
  context.translate(-cx, -cy);
  context.fillStyle = color('water');
  context.fill(lake, 'evenodd');
  context.strokeStyle = color('edge');
  context.lineWidth = 0.65 / scale;
  context.lineJoin = 'round';
  for (const roof of roofs) {
   // Single rings span at most 268 m here. Multipart records can span kilometres.
   if (
    !roof.multipart &&
    (Math.abs(roof.x - cx) > width / 2 / scale + 4000 || Math.abs(roof.y - cy) > height / 2 / scale + 4000)
   )
    continue;
   context.fillStyle = palette[roof.color];
   context.fill(roof.path, 'evenodd');
   if (scale > 0.025) context.stroke(roof.path);
  }
  if (goneShown) {
   context.fillStyle = color('gone') + '40';
   context.strokeStyle = color('gone');
   context.lineWidth = 2 / scale;
   context.setLineDash([5 / scale, 3 / scale]);
   for (const {path} of gone) {
    context.fill(path);
    context.stroke(path);
   }
   context.setLineDash([]);
  }
  for (const [line, name] of [
   [4, 'paper'],
   [2, 'ink']
  ] as const) {
   context.lineWidth = line / scale;
   context.strokeStyle = color(name);
   for (const roof of selected) context.stroke(roof.path);
  }
  const lakeX = width / 2 + (6000 - cx) * scale;
  const lakeY = height / 2 + (7500 - cy) * scale;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (lakeX > 82 && lakeX < width - 82 && lakeY > 24 && lakeY < height - 66) {
   context.font = 'italic 16px Georgia, serif';
   context.textAlign = 'center';
   context.fillStyle = color('ink');
   context.fillText('Lac de Neuchâtel', lakeX, lakeY);
  }
  context.resetTransform();
 }
 function schedule() {
  if (signal.aborted) return;
  cx = clamp(cx, -24800, 19300);
  cy = clamp(cy, -15060, 12780);
  frame ||= requestAnimationFrame(draw);
 }
 function resize() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  base = Math.max(0.0001, Math.min((width - 20) / 44100, (height - 20) / 27840));
  schedule();
 }
 function say(content: string | Node) {
  output.replaceChildren(content);
 }
 function inspect(x: number, y: number) {
  const px = cx + (x - width / 2) / (base * zoom);
  const py = cy + (y - height / 2) / (base * zoom);
  // A building that is gone lies over the one that replaced it.
  const lost = goneShown ? gone.findIndex(r => context.isPointInPath(r.path, px, py)) : -1;
  if (lost >= 0) {
   selected = [gone[lost]];
   say(map.gone!.describe(lost));
   schedule();
   return;
  }
  let hit = roofs.length - 1;
  while (hit >= 0 && !context.isPointInPath(roofs[hit].path, px, py, 'evenodd')) hit--;
  selected = hit < 0 ? [] : [roofs[hit]];
  say(hit < 0 ? words.hint : map.describe(hit));
  schedule();
 }
 function reset() {
  cx = -2750;
  cy = -1150;
  zoom = 1;
  selected = [];
  say(words.hint);
  schedule();
 }
 function magnify(factor: number, x = width / 2, y = height / 2) {
  const next = clamp(zoom * factor, 1, 64);
  const shift = (1 / zoom - 1 / next) / base;
  cx += (x - width / 2) * shift;
  cy += (y - height / 2) * shift;
  zoom = next;
  schedule();
 }
 ['+', '−', '⤢'].forEach((icon, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = icon;
  button.title = words.controls[i];
  button.setAttribute('aria-label', button.title);
  button.addEventListener('click', i === 2 ? reset : () => magnify(i ? 0.5 : 2), {signal});
  root.querySelector('.age-controls')!.append(button);
 });
 canvas.addEventListener(
  'keydown',
  e => {
   const step = (e.shiftKey ? 5 : 40) / (base * zoom);
   switch (e.key) {
    case 'ArrowRight':
     cx += step;
     break;
    case 'ArrowLeft':
     cx -= step;
     break;
    case 'ArrowUp':
     cy -= step;
     break;
    case 'ArrowDown':
     cy += step;
     break;
    case '+':
    case '=':
     magnify(2);
     break;
    case '-':
     magnify(0.5);
     break;
    case 'Enter':
     inspect(width / 2, height / 2);
     break;
    case 'Home':
     reset();
     break;
    default:
     return;
   }
   e.preventDefault();
   e.stopPropagation();
   schedule();
  },
  {signal}
 );
 canvas.addEventListener(
  'wheel',
  e => {
   e.preventDefault();
   magnify(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -200, 200) * 0.004), e.offsetX, e.offsetY);
  },
  {signal, passive: false}
 );

 const pointers = new Map<number, Point>();
 let tap: Point | undefined;
 function gesture() {
  const [a, b = a] = pointers.values();
  return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))};
 }
 canvas.addEventListener(
  'pointerdown',
  e => {
   if (e.button !== 0) return;
   canvas.setPointerCapture(e.pointerId);
   const p = {x: e.offsetX, y: e.offsetY};
   pointers.set(e.pointerId, p);
   tap = pointers.size === 1 ? p : undefined;
  },
  {signal}
 );
 canvas.addEventListener(
  'pointermove',
  e => {
   if (!pointers.has(e.pointerId)) return;
   const prev = gesture();
   pointers.set(e.pointerId, {x: e.offsetX, y: e.offsetY});
   const now = gesture();
   if (tap && Math.hypot(tap.x - now.x, tap.y - now.y) > 4) tap = undefined;
   cx -= (now.x - prev.x) / (base * zoom);
   cy -= (now.y - prev.y) / (base * zoom);
   magnify(now.distance / prev.distance, now.x, now.y);
  },
  {signal}
 );
 canvas.addEventListener(
  'pointerup',
  e => {
   if (pointers.delete(e.pointerId) && tap) inspect(e.offsetX, e.offsetY);
   tap = undefined;
  },
  {signal}
 );
 canvas.addEventListener(
  'lostpointercapture',
  e => {
   if (pointers.delete(e.pointerId)) tap = undefined;
  },
  {signal}
 );
 const observer = new ResizeObserver(resize);
 observer.observe(canvas);
 matchMedia('(prefers-color-scheme:dark)').addEventListener('change', schedule, {signal});
 signal.addEventListener(
  'abort',
  () => {
   observer.disconnect();
   cancelAnimationFrame(frame);
   canvas.width = canvas.height = 0;
   root.remove();
  },
  {once: true}
 );
 resize();
 return {
  /** Frame these roofs, outline them and say something about them. */
  show(indices: number[], text: string | Node) {
   const chosen = indices.map(i => roofs[i]);
   if (!chosen.length) return;
   selected = chosen;
   const xs = chosen.map(r => r.x);
   const ys = chosen.map(r => r.y);
   const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
   cx = (left + right) / 2;
   cy = (top + bottom) / 2;
   // Each point is one corner of a roof, so leave 40 m around them.
   zoom = clamp(Math.min(width / (right - left + 800), height / (bottom - top + 800)) / base, 1, 64);
   say(text);
   schedule();
  },
  reset,
  showGone(shown: boolean) {
   goneShown = shown;
   selected = [];
   say(words.hint);
   schedule();
  }
 };
}
