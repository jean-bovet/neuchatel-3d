import {t} from '../app/locale';
import {openHistory} from './history';
import {historyButton} from './historyButton';
import './timeline.css';

const present = 2023;
const marks = [1776, 1830, 1850, 1905, 1946, 1960, 1970];
// The phone layout has no year buttons: its slider catches on the same years.
const phone = matchMedia('(max-width:610px),(pointer:coarse) and (max-height:500px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// A drag tracks the pointer. A jump travels through the intervening years
// after the model is ready, so first-use decoding never consumes the trip.
export function timeline(
 load: (signal: AbortSignal) => Promise<void> | void,
 idle: () => void,
 draw: (year: number, evidence: boolean) => void,
 stopFlight: () => void
) {
 const controls = document.createElement('div');
 controls.id = 'timeline';
 controls.className = 'time';
 controls.innerHTML = `<div id="history-preparing" role="status"></div>
 <div class="year-strip"><output for="year"></output>
 <span class="slider"><input id="year" aria-label="${t('Year')}" type="range" min="1776" max="${present}" value="${present}" step="1">${marks
  .map(y => `<i style="left:calc(8px + (100% - 16px)*${((y - 1776) / (present - 1776)).toFixed(4)})"></i>`)
  .join('')}</span>
 <button type="button" id="today">${t('Today')}</button>
 <button type="button" id="history-more" aria-label="${t('History options')}" aria-controls="history-options" aria-expanded="false"><svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="4" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="16" cy="10" r="1.7"/></svg></button></div>
 <div id="history-options" hidden>
 <div class="years">${marks.map(y => `<button type="button">${y}</button>`).join('')}</div>
 <small role="status"></small>
 <div class="era"><button type="button" class="today">${t('Today')}</button>
 <button type="button" id="evidence" aria-pressed="false" aria-controls="evidence-key" title="${t('Dating evidence for buildings, roads and rail')}">${t('Dating evidence')}</button>
 <div id="evidence-key" hidden><span>${t('Documented start')}</span><span>${t('Period or map')}</span><span>${t('Estimated or undated')}</span></div>
 <button type="button" id="browse-history" aria-haspopup="dialog">${t('Historical sources')}</button></div></div>`;
 controls.querySelector<HTMLButtonElement>('#browse-history')!.onclick = () => openHistory();
 const clock = historyButton(controls, opened, closed);
 function opened() {
  if (year === present && target === present && !pending) void prepare(false);
 }
 function closed() {
  if (year !== present || target !== present) return;
  pending?.abort();
  pending = undefined;
  labels();
  idle();
 }
 const more = controls.querySelector<HTMLButtonElement>('#history-more')!;
 const options = controls.querySelector<HTMLElement>('#history-options')!;
 function expand(open: boolean) {
  options.hidden = !open;
  more.setAttribute('aria-expanded', String(open));
 }
 more.onclick = () => expand(options.hidden);
 clock.addEventListener('click', () => expand(false));
 const input = controls.querySelector('input')!;
 const preparing = controls.querySelector<HTMLElement>('#history-preparing')!;
 const strip = controls.querySelector<HTMLElement>('.year-strip')!;
 const output = controls.querySelector('output')!;
 const status = controls.querySelector('small')!;
 const todays = Array.from(controls.querySelectorAll<HTMLButtonElement>('#today,.today'));
 const evidence = controls.querySelector<HTMLButtonElement>('#evidence')!;
 const key = controls.querySelector<HTMLElement>('#evidence-key')!;
 function shade(active: boolean) {
  key.hidden = !active;
  evidence.setAttribute('aria-pressed', String(active));
  if (active) evidence.setAttribute('aria-describedby', key.id);
  else evidence.removeAttribute('aria-describedby');
 }
 evidence.onclick = () => {
  shade(key.hidden);
  draw(year, !key.hidden);
 };
 const jumps = Array.from(controls.querySelectorAll<HTMLButtonElement>('.years button'));
 const badge = document.createElement('b');
 clock.append(badge);
 let year = present,
  target = present,
  previous = 0,
  elapsed = 0,
  from = present,
  duration = 0;
 let pending: AbortController | undefined;
 let frame = 0;
 let dragging = false;
 function labels() {
  const value = year === present ? present : Math.min(present - 1, Math.round(year));
  const modern = year === present;
  if (pending) preparing.textContent = t('Preparing history');
  else if (preparing.firstChild) preparing.textContent = '';
  for (const button of jumps) {
   if (Number(button.textContent) === value) button.setAttribute('aria-current', 'true');
   else button.removeAttribute('aria-current');
  }
  if (!dragging) input.value = String(pending ? target : value);
  const early = value < 1850;
  const estimate = early ? t('Very uncertain') : t('Estimated');
  output.textContent = modern ? String(value) : early ? value + '?' : '≈' + value;
  badge.textContent = modern ? '' : output.textContent;
  clock.setAttribute('aria-label', modern ? t('History') : t('History') + ' · ' + estimate + ' ' + value);
  input.setAttribute('aria-valuetext', modern ? t('Today') : String(value) + ' · ' + estimate);
  evidence.disabled = modern;
  for (const today of todays) today.disabled = modern && target === present;
  status.className = '';
  status.textContent = pending
   ? ''
   : modern
     ? t('Aerial surveys · 1946 and 2023')
     : early
       ? t('Before 1850 · Very uncertain')
       : value < 1946
         ? t('Estimated · Before the 1946 aerial')
         : value >= 1960 && value <= 1970
           ? t('Estimated · Jeunes-Rives landfill')
           : t('Estimated reconstruction');
 }
 function step(now: number) {
  // Shader compilation on first entry and background tabs must not skip decades.
  elapsed += Math.min(80, Math.max(0, now - previous));
  previous = now;
  const amount = duration ? Math.min(1, elapsed / duration) : 1;
  year = amount === 1 ? target : from + (target - from) * amount;
  if (year === present && !key.hidden) shade(false);
  draw(year, !key.hidden);
  labels();
  frame = amount < 1 ? requestAnimationFrame(step) : 0;
 }
 function begin(smooth: boolean) {
  from = year;
  previous = performance.now();
  elapsed = 0;
  duration = smooth && !reduced.matches ? Math.min(dragging ? 85 : 9000, Math.abs(target - from) * 58) : 0;
  if (duration) frame = requestAnimationFrame(step);
  else step(previous);
 }
 async function prepare(smooth: boolean) {
  const task = new AbortController();
  try {
   const loading = load(task.signal);
   if (loading) {
    pending = task;
    expand(false);
    labels();
    await loading;
   }
  } catch (error) {
   if (task.signal.aborted) return;
   console.error('Historical city unavailable', error);
   pending = undefined;
   target = present;
   labels();
   status.textContent = t('History unavailable. Try again.');
   status.className = 'error';
   expand(true);
   return;
  }
  if (task.signal.aborted) return;
  if (pending) {
   pending = undefined;
   labels();
   if (!reduced.matches) strip.animate({opacity: [0, 1]}, 180);
  }
  if (target !== present) return begin(smooth);
  idle();
 }
 async function seek(value: number, smooth = true) {
  if (!Number.isInteger(value) || value < 1776 || value > present) return;
  target = value;
  const interrupted = frame !== 0;
  cancelAnimationFrame(frame);
  frame = 0;
  if (target === present && year === present) {
   pending?.abort();
   pending = undefined;
   if (interrupted) draw(present, false);
   labels();
   return;
  }
  if (pending) return;
  if (year === present) return prepare(smooth);
  begin(smooth);
 }
 input.onpointerdown = () => {
  dragging = true;
 };
 controls.addEventListener('click', stopFlight, true);
 input.addEventListener('input', stopFlight, true);
 for (const event of ['pointerup', 'pointercancel'])
  window.addEventListener(event, () => {
   dragging = false;
  });
 input.oninput = () => {
  // Only a drag catches: the arrow keys still reach every year.
  const near = phone.matches && dragging ? marks.find(y => Math.abs(y - +input.value) <= 3) : undefined;
  if (near) input.value = String(near);
  void seek(+input.value);
 };
 for (const button of jumps) {
  button.onclick = () => void seek(Number(button.textContent));
 }
 for (const today of todays)
  today.onclick = () => {
   expand(false);
   void seek(present);
  };
 labels();
 return {
  seek,
  get open() {
   return clock.getAttribute('aria-expanded') === 'true';
  },
  get year() {
   return year;
  },
  get moving() {
   return frame !== 0;
  }
 };
}
