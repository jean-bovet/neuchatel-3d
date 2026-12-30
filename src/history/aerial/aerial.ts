import {crop, height, tiles, width} from './grid.ts';
import './style.css';

const copy = {
 en: {
  story: 'From 1960 to 1970, Neuchâtel filled in part of the lake to create Jeunes-Rives, east of the port.',
  label: 'Share of the view showing 1946',
  loading: 'Loading aerial photos',
  error: 'The aerial photos could not be loaded.',
  retry: 'Try again'
 },
 fr: {
  story: 'De 1960 à 1970, Neuchâtel a remblayé une partie du lac pour créer les Jeunes-Rives, à l’est du port.',
  label: 'Part de la vue montrant 1946',
  loading: 'Chargement des vues aériennes',
  error: 'Les vues aériennes sont indisponibles.',
  retry: 'Réessayer'
 },
 de: {
  story: 'Von 1960 bis 1970 schüttete Neuenburg östlich des Hafens Land im See auf. So entstanden die Jeunes-Rives.',
  label: 'Bildanteil von 1946',
  loading: 'Luftbilder werden geladen',
  error: 'Die Luftbilder sind nicht verfügbar.',
  retry: 'Erneut versuchen'
 },
 it: {
  story: 'Dal 1960 al 1970 Neuchâtel ha colmato parte del lago per creare le Jeunes-Rives, a est del porto.',
  label: 'Parte della vista che mostra il 1946',
  loading: 'Caricamento delle foto aeree',
  error: 'Le foto aeree non sono disponibili.',
  retry: 'Riprova'
 }
};

async function draw(ctx: CanvasRenderingContext2D, url: string, signal: AbortSignal, x?: number, y?: number) {
 const response = await fetch(url, {signal, referrerPolicy: 'no-referrer'});
 if (!response.ok) throw Error('Aerial unavailable');
 const image = await createImageBitmap(await response.blob());
 try {
  signal.throwIfAborted();
  if (x === undefined || y === undefined) {
   ctx.drawImage(image, ...crop(image.width, image.height), 0, 0, width, height);
  } else {
   if (image.width !== 256 || image.height !== 256) throw Error('Unexpected tile size');
   ctx.drawImage(image, x, y);
  }
 } finally {
  image.close();
 }
}

export function mount(host: HTMLElement, lang: keyof typeof copy, signal: AbortSignal) {
 if (signal.aborted) return;
 const words = copy[lang];
 const root = document.createElement('div');
 root.className = 'history-aerial';
 root.lang = lang;
 root.innerHTML = `
  <div class="frame">
   <div class="photos" hidden>
    <canvas></canvas><canvas></canvas>
    <span>1946</span><span>2023</span>
    <div class="aerial-split" aria-hidden="true"></div>
    <input type="range" min="0" max="100" value="50">
   </div>
   <div class="notice"><div role="status"></div><button type="button" hidden></button></div>
  </div>
  <div class="caption"></div>
  <small>SWISSIMAGE © swisstopo</small>`;
 root.querySelector('.caption')!.textContent = words.story;
 const photos = root.querySelector<HTMLElement>('.photos')!;
 const status = root.querySelector<HTMLElement>('[role=status]')!;
 const retry = root.querySelector('button')!;
 const slider = root.querySelector('input')!;
 const [recent, historical] = Array.from(root.querySelectorAll('canvas'), canvas => {
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', {alpha: false});
  if (!context) throw Error('Canvas unavailable');
  return context;
 });
 retry.textContent = words.retry;
 slider.setAttribute('aria-label', words.label);
 function update() {
  const split = slider.valueAsNumber;
  photos.style.setProperty('--split', split + '%');
  slider.setAttribute('aria-valuetext', `1946 · ${split}%, 2023 · ${100 - split}%`);
  const labels = photos.querySelectorAll('span');
  labels[0].hidden = split < 30;
  labels[1].hidden = split > 70;
 }
 slider.addEventListener('input', update, {signal});
 update();
 host.append(root);

 async function load() {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener('abort', cancel, {once: true});
  const timeout = window.setTimeout(cancel, 20000);
  const again = retry === document.activeElement;
  retry.hidden = true;
  status.textContent = words.loading;
  const queue = tiles();
  async function next() {
   for (let tile = queue.shift(); tile; tile = queue.shift()) {
    await draw(historical, tile.url, controller.signal, tile.x, tile.y);
   }
  }
  try {
   await Promise.all([draw(recent, '/data/orthophoto-4k.jpg', controller.signal), ...Array.from({length: 4}, next)]);
   controller.signal.throwIfAborted();
   status.textContent = '';
   photos.hidden = false;
   if (again && document.activeElement === document.body) slider.focus();
  } catch {
   cancel();
   if (signal.aborted) return;
   status.textContent = words.error;
   retry.hidden = false;
  } finally {
   clearTimeout(timeout);
   signal.removeEventListener('abort', cancel);
  }
 }
 retry.addEventListener('click', load, {signal});
 signal.addEventListener(
  'abort',
  () => {
   recent.canvas.width = historical.canvas.width = 0;
   root.remove();
  },
  {once: true}
 );
 void load();
}
