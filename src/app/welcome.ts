import {t} from './locale';
import {feedbackIcon} from './page';

// The first visit opens with a short note: the city is unfinished and help is
// welcome. The browser remembers that it was read. Automated browsers (the
// tests, crawlers) never see it.
export function welcome() {
 try {
  if (navigator.webdriver || localStorage.getItem('city-welcome')) return;
 } catch {
  // Without storage the note would come back on every visit.
  return;
 }
 const dialog = document.createElement('dialog');
 dialog.id = 'welcome';
 dialog.setAttribute('aria-labelledby', 'welcome-title');
 dialog.innerHTML = `<span class="tag">${t('Work in progress')}</span>
<h2 id="welcome-title">${t('Welcome to Neuchâtel 3D')}</h2>
<p>${t('This city is being rebuilt street by street from Swiss survey data. Some places are detailed, others are still rough.')}</p>
<p>${t('Have you spotted a mistake, or do you have an idea? Press ⋯ at the top, then # Send feedback, and draw on the picture. No account needed.').replace('#', feedbackIcon)}</p>
<form method="dialog"><button autofocus>${t('Explore the city')}</button></form>`;
 document.body.append(dialog);
 dialog.addEventListener('keydown', e => e.stopPropagation());
 dialog.onclick = e => {
  if (e.target === dialog) dialog.close();
 };
 dialog.onclose = () => {
  try {
   localStorage.setItem('city-welcome', '1');
  } catch {
   /* Storage is optional. */
  }
  dialog.remove();
 };
 dialog.showModal();
}
