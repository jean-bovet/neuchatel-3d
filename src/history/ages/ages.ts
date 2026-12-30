import './ages.css';
import {labels} from './labels';

type MapData = {lake: string; roofs: [number, string][]};
type Point = {x: number; y: number};

const periods = [
 '',
 '',
 '1919–1945',
 '1946–1960',
 '1961–1970',
 '1971–1980',
 '1981–1985',
 '1986–1990',
 '1991–1995',
 '1996–2000',
 '2001–2005',
 '2006–2010',
 '2011–2015',
 '2016+'
];
const group = [5, 0, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4];
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

export async function mount(host: HTMLElement, lang: keyof typeof labels, signal: AbortSignal) {
 if (signal.aborted) return;
 let data: MapData;
 try {
  const response = await fetch('/data/history-ages.json', {signal});
  if (!response.ok) throw Error('Age map unavailable');
  data = await response.json();
 } catch (error) {
  if (signal.aborted) return;
  throw error;
 }
 if (signal.aborted) return;
 const lake = new Path2D(data.lake);
 const roofs = data.roofs.map(([period, path]) => {
  const [x, y] = path.split('l', 1)[0].match(/-?\d+/g)!.map(Number);
  return {period, path: new Path2D(path), x, y, multipart: path.includes('ZM')};
 });
 const words = labels[lang];
 const root = document.createElement('div');
 root.className = 'neu-ages';
 root.lang = lang;
 root.innerHTML = `<div class="age-view">
 <canvas tabindex="0" role="application" aria-label="${words.title}. ${words.keys}"></canvas>
 <div class="age-target"></div><div class="age-scale"></div>
 <div class="age-controls"></div></div>
 <output>${words.hint}</output>
 <div class="age-key"></div>
 <p>${words.note}</p>
 <small><a href="https://www.housing-stat.ch/fr/data/supply/public.html" target="_blank" rel="noopener">${words.source}</a> · © swisstopo · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">©&nbsp;OpenStreetMap</a></small>`;
 const canvas = root.querySelector('canvas')!;
 const output = root.querySelector('output')!;
 const ruler = root.querySelector<HTMLElement>('.age-scale')!;
 const context = canvas.getContext('2d', {alpha: false})!;
 const key = root.querySelector('.age-key')!;
 const swatches = [words.before, periods[2], '1946–1980', '1981–2000', '2001+', words.unknown].map(label => {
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
 let selected: (typeof roofs)[number] | undefined;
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
   context.fillStyle = palette[group[roof.period]];
   context.fill(roof.path, 'evenodd');
   if (scale > 0.025) context.stroke(roof.path);
  }
  if (selected) {
   context.lineWidth = 4 / scale;
   context.strokeStyle = color('paper');
   context.stroke(selected.path);
   context.lineWidth = 2 / scale;
   context.strokeStyle = color('ink');
   context.stroke(selected.path);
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
 function inspect(x: number, y: number) {
  const px = cx + (x - width / 2) / (base * zoom);
  const py = cy + (y - height / 2) / (base * zoom);
  selected = [...roofs].reverse().find(r => context.isPointInPath(r.path, px, py, 'evenodd'));
  output.value = selected
   ? words.title + ' · ' + ([words.unknown, words.before][selected.period] ?? periods[selected.period])
   : words.hint;
  schedule();
 }
 function reset() {
  cx = -2750;
  cy = -1150;
  zoom = 1;
  selected = undefined;
  output.value = words.hint;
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
}
