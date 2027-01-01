import {language, t} from '../app/locale';
import './history.css';

// The historical sources are a page of their own, sources.html, shown here
// full screen over the city. These keys are the older links to its sections.
const sections = {sources: 'sources', aerial: 'aerials', ages: 'ages', maps: 'maps', early: 'before-1776'};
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
 const section = sections[key as keyof typeof sections];
 if (!section && key !== 'waterfront') return false;
 // Preserve the standalone reconstruction for existing links and What's new.
 dialog.classList.toggle('port', !section);
 dialog.querySelector('h2')!.textContent = section ? t('Historical sources') : t('Port 1946');
 current?.abort();
 if (section) {
  const frame = document.createElement('iframe');
  frame.className = 'history-host';
  frame.title = t('Historical sources');
  frame.src = '/sources.html#' + section;
  view.replaceChildren(frame);
 }
 if (!dialog.isConnected) document.body.append(dialog);
 dialog.showModal();
 if (!section) void showPort();
 dialog.querySelector<HTMLButtonElement>('.history-head > button')!.focus();
 return true;
}

export function onHistoryClose(wake: () => void) {
 dialog.querySelector<HTMLButtonElement>('.history-head > button')!.onclick = () => dialog.close();
 dialog.onkeydown = event => event.stopPropagation();
 // A click on the dimmed city around the window closes it.
 dialog.onclick = event => {
  const box = dialog.getBoundingClientRect();
  if (
   event.target === dialog &&
   (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
  )
   dialog.close();
 };
 dialog.onclose = () => {
  if (dialog.open) return;
  current?.abort();
  view.replaceChildren();
  wake();
 };
}
