import {t} from './locale';

// Trains and pedestrians load from their own files on first use. A publish
// renames them and removes the old ones, so a page left open across one can
// no longer load them. Call this when such a load fails: if the published
// page no longer starts this script, it offers to reload.
let asked = false;
export async function newVersion() {
 if (asked) return;
 asked = true;
 try {
  const script = document.querySelector('script[type=module][src]')!.getAttribute('src')!;
  const reply = await fetch(location.pathname, {cache: 'no-store'});
  if (reply.ok && !(await reply.text()).includes(script)) {
   const note = document.createElement('div');
   note.id = 'new-version';
   note.setAttribute('role', 'status');
   note.innerHTML = `<span>${t('New version')}</span><button type="button">${t('Reload')}</button>`;
   note.querySelector('button')!.onclick = () => location.reload();
   document.body.append(note);
   return;
  }
 } catch {
  /* Offline: the next failed load asks again. */
 }
 asked = false;
}
