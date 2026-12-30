// On a phone the sun slider opens from a button that shows the time.
export function sunToggle(timeInput: HTMLInputElement) {
 const sunButton = document.createElement('button');
 sunButton.id = 'sun-toggle';
 sunButton.setAttribute('aria-expanded', 'false');
 timeInput.parentElement!.id = 'time-panel';
 sunButton.setAttribute('aria-controls', 'time-panel');
 sunButton.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><span></span>`;
 sunButton.setAttribute('aria-labelledby', 'sun-label sun-toggle');
 document.querySelector('label[for=time]')!.id = 'sun-label';
 timeInput.parentElement!.before(sunButton);
 const sunOpen = () => sunButton.getAttribute('aria-expanded') === 'true';
 const closeSun = () => sunButton.setAttribute('aria-expanded', 'false');
 sunButton.onclick = () => {
  document.querySelector<HTMLButtonElement>('#history-toggle[aria-expanded=true]')?.click();
  sunButton.setAttribute('aria-expanded', String(!sunOpen()));
 };
 document.addEventListener('pointerdown', e => {
  if (sunOpen() && !(e.target as Element).closest('#sun-toggle,#time-panel')) closeSun();
 });
 document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && sunOpen()) {
   closeSun();
   sunButton.focus();
  }
 });
 return sunButton;
}
