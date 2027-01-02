import {findText} from './findLocale';
import {t} from './locale';
import {firstYear} from '../history/era';

type Pose = {position: number[]; target: number[]; fov: number};
type Snapshot = Pose & {date: string; hour: number; weather: string; year?: number};

export function viewLink({position, target, fov, date, hour, weather, year}: Snapshot) {
 const numbers = [...position, ...target, fov, hour].map(n => n.toFixed(8).replace(/\.?0+$/, ''));
 return (
  location.origin +
  location.pathname +
  (year && year !== 2023 ? '#year/' + year + '/' : '#') +
  'v1/' +
  [...numbers, date, weather].join(',')
 );
}

export function readView(hash: string): Snapshot | undefined {
 const period = /^#year\/(\d{4})\/v1\//.exec(hash);
 if (period) {
  const year = Number(period[1]);
  if (year < firstYear || year >= 2023) return;
  const view = readView(hash.replace(period[0], '#v1/'));
  return view && {...view, year};
 }
 if (!hash.startsWith('#v1/') || hash.length > 240) return;
 const parts = hash.slice(4).split(',');
 if (parts.length !== 10 || !parts.slice(0, 8).every(v => /^-?\d{1,6}(\.\d{1,10})?$/.test(v))) return;
 const [x, y, z, a, b, c, fov, hour] = parts.map(Number);
 const [date, weather] = parts.slice(8);
 const distance = Math.hypot(x - a, y - b, z - c);
 if (
  Math.max(...[x, y, z, a, b, c].map(Math.abs)) > 100000 ||
  distance < 7.99999 ||
  distance > 25000.00001 ||
  fov < 5 ||
  fov > 150 ||
  hour < 0 ||
  hour > 23.95 ||
  !['clear', 'haze', 'overcast'].includes(weather)
 )
  return;
 if (
  !/^[1-9]\d{3}-\d\d-\d\d$/.test(date) ||
  !Number.isFinite(Date.parse(date)) ||
  new Date(date).toISOString().slice(0, 10) !== date
 )
  return;
 return {position: [x, y, z], target: [a, b, c], fov, date, hour, weather};
}

export function shareView(snapshot: () => Snapshot, street: () => string | undefined = () => undefined) {
 function link() {
  const hash = street();
  return hash ? location.origin + location.pathname + hash : viewLink(snapshot());
 }
 const toggle = document.querySelector<HTMLButtonElement>('#more')!;
 const menu = document.querySelector<HTMLElement>('#more-menu')!;
 const settingsPanel = document.querySelector<HTMLElement>('#settings-panel')!;
 const share = document.createElement('button'),
  copy = document.createElement('button');
 const manual = document.createElement('textarea');
 manual.readOnly = true;
 manual.setAttribute('aria-label', findText('copy'));
 manual.hidden = true;
 const paths = {
  share: 'M12 15V3m-4 4 4-4 4 4M7 10H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2',
  copy: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19',
  copied: 'M4 12l5 5L20 6'
 };
 function icon(button: HTMLButtonElement, key: keyof typeof paths) {
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg><span>${findText(key)}</span>`;
 }
 share.id = 'share-view';
 copy.id = 'copy-link';
 icon(share, 'share');
 icon(copy, 'copy');
 copy.setAttribute('aria-live', 'polite');
 // Sharing first, then the rarer feedback and settings below the line.
 const line = menu.querySelector('hr')!;
 if (navigator.share !== undefined) line.before(share);
 line.before(copy, manual);
 function reset() {
  manual.hidden = true;
  icon(copy, 'copy');
 }
 // The menu under the More button. Copy link leaves it open to show the result.
 function show(open: boolean) {
  menu.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  reset();
 }
 // While Settings is open the More button shows a cross and closes it.
 toggle.onclick = () => {
  const settingsOpen = !settingsPanel.classList.contains('hidden');
  settingsPanel.classList.add('hidden');
  document.querySelector('#settings')!.setAttribute('aria-expanded', 'false');
  show(!settingsOpen && menu.hidden);
 };
 // Settings also closes from elsewhere, so the button's name follows the panel.
 const more = toggle.title;
 new MutationObserver(() => {
  toggle.title = toggle.classList.toggle('close', !settingsPanel.classList.contains('hidden')) ? t('Close') : more;
  toggle.setAttribute('aria-label', toggle.title);
 }).observe(settingsPanel, {attributeFilter: ['class']});
 for (const id of ['#capture', '#open-sources', '#open-buildings', '#feedback', '#settings'])
  document.querySelector(id)!.addEventListener('click', () => show(false));
 document.addEventListener('pointerdown', e => {
  if (!menu.hidden && !(e.target as Element).closest('#more,#more-menu')) show(false);
 });
 document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !menu.hidden) {
   show(false);
   toggle.focus();
  }
 });
 async function write(url: string) {
  reset();
  try {
   await navigator.clipboard.writeText(url);
   icon(copy, 'copied');
  } catch {
   manual.value = url;
   manual.hidden = false;
   manual.focus();
   manual.select();
  }
 }
 copy.onclick = () => write(link());
 share.onclick = async () => {
  const url = link();
  reset();
  try {
   await navigator.share({url});
   show(false);
  } catch (e) {
   if (!(e instanceof DOMException && e.name === 'AbortError')) copy.focus();
  }
 };
}
