import {t} from './locale';
import {labels, routes, stories, type Stop} from './stories';
import './walks.css';

export function guidedWalks(views: object, menu: HTMLSelectElement) {
 const walks = routes(views);
 const stops = walks.flat();
 const panel = document.createElement('section');
 panel.id = 'walks';
 panel.className = 'panel';
 panel.setAttribute('aria-label', labels.walks);
 document.querySelector('#app')!.append(panel);
 let active: Stop | undefined;
 function select(id: Stop) {
  menu.value = id;
  menu.dispatchEvent(new Event('change'));
 }
 function button(label: string, action: () => void, parent: HTMLElement = panel) {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = action;
  parent.append(b);
  return b;
 }
 function reset(open: boolean) {
  panel.hidden = import.meta.env.PROD && !open;
  panel.replaceChildren();
  panel.classList.toggle('open', open);
 }
 function collapse(focus = false) {
  reset(false);
  if (panel.hidden) return;
  const b = button(active ? labels.resume : labels.walks, () => (active ? select(active) : showMenu()));
  if (focus) b.focus();
 }
 function exit() {
  active = undefined;
  collapse(true);
 }
 function heading(name: string) {
  reset(true);
  const h = document.createElement('h2');
  h.textContent = name;
  h.tabIndex = -1;
  panel.append(h);
  h.focus();
 }
 function showMenu() {
  heading(labels.walks);
  const p = document.createElement('p');
  p.textContent = labels.tip;
  panel.append(p);
  walks.forEach((walk, i) => button((i ? labels.schools : t('Old town')) + ' · ' + walk.length, () => select(walk[0])));
  button(labels.exit, exit);
 }
 function show(id: Stop) {
  active = id;
  const walk = walks.find(route => route.includes(id))!,
   i = walk.indexOf(id);
  const {name, text, source} = stories[id];
  heading(name);
  const p = document.createElement('p');
  p.textContent = text + ' ';
  const link = document.createElement('a');
  link.href = source;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent =
   labels.source +
   ' · ' +
   (source.includes('INSA-') ? 'INSA' : source.includes('eoren.ch') ? 'Éorén' : 'Ville de Neuchâtel');
  p.append(link);
  panel.append(p);
  const row = document.createElement('div');
  panel.append(row);
  const arrow = (symbol: string, label: string, index: number) => {
   const b = button(symbol, () => select(walk[index]), row);
   b.title = label;
   b.setAttribute('aria-label', label);
   b.disabled = !walk[index];
  };
  arrow('←', labels.previous, i - 1);
  row.append(i + 1 + ' / ' + walk.length);
  arrow('→', labels.next, i + 1);
  const actions = document.createElement('span');
  row.append(actions);
  button(labels.explore, () => collapse(true), actions);
  button(labels.exit, exit, actions);
 }
 panel.addEventListener('keydown', e => {
  if (e.key === 'Escape' && panel.classList.contains('open')) exit();
 });
 collapse();
 return {
  stops,
  show,
  view(name: string) {
   const stop = stops.find(id => id === name);
   if (stop) show(stop);
   else collapse();
   return !!stop;
  },
  pause: () => collapse()
 };
}
