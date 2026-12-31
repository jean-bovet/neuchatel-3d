import {language, t} from '../app/locale';
import './history.css';

const modes = [
 ['aerial', 'Aerials', () => import('./aerial/aerial')],
 ['ages', 'Building ages', () => import('./ages/ages')],
 ['maps', 'Maps', () => import('./maps/gallery')],
 ['early', 'Before 1776', () => import('./early/early')]
] as const;
const port = () => import('./waterfront/waterfront');

const dialog = document.createElement('dialog');
dialog.id = 'city-history';
dialog.setAttribute('aria-labelledby', 'history-title');
dialog.innerHTML = `<div class="history-head"><h2 id="history-title">${t('Historical sources')}</h2>
<div role="group" aria-labelledby="history-title"></div>
<button type="button" aria-label="${t('Close')}">×</button></div><div class="history-view"></div>`;
const view = dialog.querySelector<HTMLElement>('.history-view')!;
const group = dialog.querySelector<HTMLElement>('div[role]')!;
const buttons = modes.map(([, name], index) => {
 const button = document.createElement('button');
 button.textContent = t(name);
 button.onclick = () => {
  if (button.getAttribute('aria-pressed') !== 'true') void show(index);
 };
 group.append(button);
 return button;
});
let current: AbortController | undefined;

async function show(index: number | 'waterfront') {
 current?.abort();
 current = new AbortController();
 const {signal} = current;
 buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
 const host = document.createElement('div');
 host.className = 'history-host';
 const status = document.createElement('p');
 status.setAttribute('role', 'status');
 status.textContent = t('Loading view');
 view.replaceChildren(status, host);
 try {
  const {mount} = await (index === 'waterfront' ? port() : modes[index][2]());
  if (signal.aborted) return;
  await mount(host, language === 'fr' || language === 'de' || language === 'it' ? language : 'en', signal);
  status.remove();
 } catch {
  if (signal.aborted) return;
  current.abort();
  host.remove();
  status.textContent = t('View unavailable');
  const retry = document.createElement('button');
  retry.textContent = t('Try again');
  retry.onclick = () => void show(index);
  status.append(' ', retry);
 }
}

export function historyOpen() {
 return dialog.open;
}

export function openHistory(key = 'aerial') {
 const index = key === 'waterfront' ? key : modes.findIndex(([id]) => id === key);
 if (index === -1) return false;
 // Preserve the standalone reconstruction for existing links and What's new.
 group.hidden = index === 'waterfront';
 dialog.querySelector('h2')!.textContent = group.hidden ? t('Port 1946') : t('Historical sources');
 if (!dialog.isConnected) document.body.append(dialog);
 dialog.showModal();
 void show(index);
 if (index === 'waterfront') dialog.querySelector<HTMLButtonElement>('.history-head > button')!.focus();
 else buttons[index].focus();
 return true;
}

export function onHistoryClose(wake: () => void) {
 dialog.querySelector<HTMLButtonElement>('.history-head > button')!.onclick = () => dialog.close();
 dialog.onkeydown = event => event.stopPropagation();
 dialog.onclose = () => {
  if (dialog.open) return;
  current?.abort();
  view.replaceChildren();
  wake();
 };
}
