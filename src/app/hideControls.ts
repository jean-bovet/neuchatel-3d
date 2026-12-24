import {t} from './locale';

// Hide the controls by button, key H or while a finger moves the map.
export function hideControls(
 canvas: HTMLCanvasElement,
 settingsPanel: HTMLElement,
 settingsButton: HTMLButtonElement,
 sunButton: HTMLButtonElement
) {
 const hint = document.querySelector<HTMLElement>('#restore-hint')!;
 let hintTimer: number, tap: PointerEvent | undefined;
 function setHidden(hidden: boolean) {
  tap = undefined;
  document.body.classList.toggle('ui-hidden', hidden);
  clearTimeout(hintTimer);
  hint.hidden = !hidden;
  if (hidden) {
   hint.textContent = matchMedia('(pointer: coarse)').matches
    ? t('Tap anywhere to show controls')
    : t('Click anywhere or press H to show controls');
   hintTimer = window.setTimeout(() => {
    hint.hidden = true;
   }, 2600);
  }
 }
 const hideButton = document.createElement('button');
 hideButton.id = 'hide';
 hideButton.textContent = t('Hide controls');
 settingsPanel.querySelector('#fullscreen')!.closest('label')!.after(hideButton);
 hideButton.onclick = () => {
  settingsPanel.classList.add('hidden');
  settingsButton.setAttribute('aria-expanded', 'false');
  setHidden(true);
 };
 // A browser may synthesize a click after a drag. Track the entire gesture
 // without intercepting pointer capture or changing the camera controls.
 // Keep temporary gesture hiding independent of the explicit Hide command.
 const contacts = new Map<number, PointerEvent>();
 canvas.addEventListener('pointerdown', e => {
  if (sunButton.getClientRects().length) contacts.set(e.pointerId, e);
 });
 canvas.addEventListener('pointermove', e => {
  const start = contacts.get(e.pointerId);
  if (start && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 7)
   document.body.classList.add('navigating');
 });
 function finishGesture(e: PointerEvent) {
  if (contacts.delete(e.pointerId) && !contacts.size) document.body.classList.remove('navigating');
 }
 for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
  window.addEventListener(type, finishGesture);
 window.addEventListener('blur', () => {
  contacts.clear();
  document.body.classList.remove('navigating');
 });
 canvas.addEventListener('pointerdown', e => {
  tap = document.body.classList.contains('ui-hidden') && e.isPrimary && e.button === 0 ? e : undefined;
 });
 function checkTap(e: PointerEvent) {
  if (!tap) return;
  const tolerance = tap.pointerType === 'mouse' ? 3 : 7;
  if (tap.pointerId !== e.pointerId || Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > tolerance)
   tap = undefined;
 }
 canvas.addEventListener('pointermove', checkTap);
 canvas.addEventListener('pointerup', e => {
  checkTap(e);
  if (tap && e.timeStamp - tap.timeStamp < 600) setHidden(false);
  tap = undefined;
 });
 function cancelTap() {
  tap = undefined;
 }
 canvas.addEventListener('pointercancel', cancelTap);
 canvas.addEventListener('wheel', cancelTap, {passive: true});
 window.addEventListener('blur', cancelTap);
 return setHidden;
}
