import {language, t} from '../app/locale';
import './history.css';

// The historical sources and the map of finished buildings are pages of their
// own, shown here over the city. Most keys are older links to sections of the sources.
const pages = {
 sources: 'sources.html#sources',
 aerial: 'sources.html#aerials',
 ages: 'sources.html#ages',
 maps: 'sources.html#maps',
 early: 'sources.html#before-1776',
 buildings: 'buildings.html'
};
const port = () => import('./waterfront/waterfront');

const dialog = document.createElement('dialog');
dialog.id = 'city-history';
dialog.setAttribute('aria-labelledby', 'history-title');
dialog.innerHTML = `<div class="history-head"><h2 id="history-title"></h2>
<button type="button" aria-label="${t('Close')}">×</button></div><div class="history-view"></div>`;
const view = dialog.querySelector<HTMLElement>('.history-view')!;
let current: AbortController | undefined;

async function showPort() {
 current = new AbortController();
 const {signal} = current;
 const host = document.createElement('div');
 host.className = 'history-host';
 const status = document.createElement('p');
 status.setAttribute('role', 'status');
 status.textContent = t('Loading view');
 view.replaceChildren(status, host);
 try {
  const {mount} = await port();
  if (signal.aborted) return;
  mount(host, language === 'fr' || language === 'de' || language === 'it' ? language : 'en', signal);
  status.remove();
 } catch {
  if (signal.aborted) return;
  current.abort();
  host.remove();
  status.textContent = t('View unavailable');
  const retry = document.createElement('button');
  retry.textContent = t('Try again');
  retry.onclick = () => void showPort();
  status.append(' ', retry);
 }
}

export function historyOpen() {
 return dialog.open;
}

export function openHistory(key = 'sources') {
 const page = pages[key as keyof typeof pages];
 const title = t(!page ? 'Port 1946' : key === 'buildings' ? 'Building progress' : 'Historical sources');
 if (!page && key !== 'waterfront') return false;
 // Preserve the standalone reconstruction for existing links and What's new.
 dialog.classList.toggle('port', !page);
 dialog.querySelector('h2')!.textContent = title;
 current?.abort();
 if (page) {
  const frame = document.createElement('iframe');
  frame.className = 'history-host';
  frame.title = title;
  frame.src = '/' + page;
  view.replaceChildren(frame);
 }
 if (!dialog.isConnected) document.body.append(dialog);
 dialog.showModal();
 if (!page) void showPort();
 dialog.querySelector<HTMLButtonElement>('.history-head > button')!.focus();
 return true;
}

export function onHistoryClose(wake: () => void) {
 dialog.querySelector<HTMLButtonElement>('.history-head > button')!.onclick = () => dialog.close();
 dialog.onkeydown = event => event.stopPropagation();
 // A click on the dimmed city around the window closes it.
 dialog.onclick = event => {
  const {offsetX: x, offsetY: y} = event;
  if (event.target === dialog && (x < 0 || y < 0 || x > dialog.clientWidth || y > dialog.clientHeight)) dialog.close();
 };
 dialog.onclose = () => {
  if (dialog.open) return;
  current?.abort();
  view.replaceChildren();
  wake();
 };
}
