import {language, t} from './locale';
import {feedbackIcon} from './page';

// The version of the What's new list built into this page: the number of
// entries, and the number the list had when its newest highlight was added.
const [latest, latestHighlight]: [number, number] = import.meta.env.NEWS;
// Visitors who closed the first welcome note, before versions were stored,
// have '1' in storage: they saw the list as it was at the end of 2026.
const beforeVersions = 286;
const key = 'city-welcome';
const shown = 4;

interface Entry {
 view: string;
 en: string;
 fr?: string;
 de?: string;
 it?: string;
 highlight?: boolean;
}

// The first visit opens with a short note: what the viewer can do, and that
// help is welcome. The browser then remembers the version of the What's new
// list. A visitor who comes back after a new highlight is told once what is
// new. Automated browsers (the tests, crawlers) see neither note.
export function welcome() {
 let seen: number | null;
 try {
  if (navigator.webdriver) return;
  const stored = localStorage.getItem(key);
  seen = stored === null ? null : stored === '1' ? beforeVersions : Number(stored) || 0;
 } catch {
  // Without storage the note would come back on every visit.
  return;
 }
 if (seen === null) about(latest);
 else if (seen < latestHighlight) void whatsNew(seen);
}

// The More menu opens both notes again. Read there, a note leaves what the
// browser remembers alone: the visitor is still told once what is new.
export function welcomeMenu() {
 document.querySelector<HTMLElement>('#open-news')!.onclick = () => void whatsNew(null);
 document.querySelector<HTMLElement>('#open-about')!.onclick = () => about(null);
}

function about(version: number | null) {
 const features = [
  ['Travel in time', 'The town from 1769 to today'],
  ['Fly over', 'The city in one minute'],
  ['Live traffic', 'Trains and buses on the real timetable'],
  ['Sun and seasons', 'Any hour, any time of year']
 ];
 open(
  version,
  `<span class="tag">${t('Work in progress')}</span>
<h2 id="welcome-title">${t('Welcome to Neuchâtel 3D')}</h2>
<ul>${features.map(([name, text]) => `<li><b>${t(name)}</b><span>${t(text)}</span></li>`).join('')}</ul>
<p>${t('Spotted a mistake? Press ⋯, then # Send feedback.').replace('#', feedbackIcon)}</p>
<form method="dialog"><button autofocus>${t('Explore the city')}</button></form>`
 );
}

const everything = () => document.querySelector<HTMLAnchorElement>('.credits a[href="/whats-new.html"]')!.click();

// What changed since the version the visitor saw, or, from the More menu
// (null), the latest highlights of the whole list.
async function whatsNew(seen: number | null) {
 let entries: Entry[] | undefined;
 try {
  const response = await fetch('/whats-new.json');
  if (response.ok) entries = await response.json();
 } catch {
  // Offline, or the list is being published: the next visit asks again.
 }
 // The visitor may have opened something else while the list loaded.
 if (document.querySelector('dialog[open]')) return;
 const fresh = entries?.slice(0, Math.max(0, entries.length - (seen ?? 0))) ?? [];
 const highlights = fresh.filter(entry => entry.highlight).slice(0, shown);
 // Asked from the menu, the visitor gets the full page rather than nothing.
 if (!highlights.length) return seen === null ? everything() : undefined;
 const more = seen === null ? 0 : fresh.length - highlights.length;
 const dialog = open(
  seen === null ? null : entries!.length,
  `<span class="tag">${t(seen === null ? 'Latest' : 'Since your last visit')}</span>
<h2 id="welcome-title">${t('What’s new')}</h2>
<ul></ul>
${more ? `<p>${more === 1 ? t('And one more improvement') : t('And # more improvements').replace('#', String(more))}</p>` : ''}
<form method="dialog"><button autofocus>${t('Explore the city')}</button><button type="button" class="more">${t('See everything')}</button></form>`
 );
 for (const entry of highlights) {
  const item = document.createElement('li'),
   link = document.createElement('a');
  link.textContent = entry[language as 'en'] ?? entry.en;
  link.href = '/#' + entry.view;
  // The place opens behind the note, which then closes.
  link.onclick = event => {
   if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
   event.preventDefault();
   if (location.hash === link.hash) dispatchEvent(new HashChangeEvent('hashchange'));
   else location.hash = link.hash;
   dialog.close();
  };
  item.append(link);
  dialog.querySelector('ul')!.append(item);
 }
 dialog.querySelector<HTMLButtonElement>('.more')!.onclick = () => {
  dialog.close();
  everything();
 };
}

function open(version: number | null, html: string) {
 const dialog = document.createElement('dialog');
 dialog.id = 'welcome';
 dialog.setAttribute('aria-labelledby', 'welcome-title');
 dialog.innerHTML = html;
 document.body.append(dialog);
 dialog.addEventListener('keydown', e => e.stopPropagation());
 dialog.onclick = e => {
  if (e.target === dialog) dialog.close();
 };
 dialog.onclose = () => {
  try {
   if (version !== null) localStorage.setItem(key, String(version));
  } catch {
   /* Storage is optional. */
  }
  dialog.remove();
 };
 dialog.showModal();
 return dialog;
}
