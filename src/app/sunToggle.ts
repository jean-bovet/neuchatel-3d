// On a phone the sun slider opens from a button that shows the time.
export function sunToggle(timeInput: HTMLInputElement) {
 const sunButton = document.createElement('button');
 sunButton.id = 'sun-toggle';
 sunButton.setAttribute('aria-expanded', 'false');
 sunButton.setAttribute('aria-controls', 'time');
 sunButton.innerHTML = '<span></span>';
 sunButton.setAttribute('aria-labelledby', 'sun-label sun-toggle');
 document.querySelector('label[for=time]')!.id = 'sun-label';
 timeInput.parentElement!.before(sunButton);
 const sunOpen = () => sunButton.getAttribute('aria-expanded') === 'true';
 const closeSun = () => sunButton.setAttribute('aria-expanded', 'false');
 sunButton.onclick = () => sunButton.setAttribute('aria-expanded', String(!sunOpen()));
 document.addEventListener('pointerdown', e => {
  if (sunOpen() && !(e.target as Element).closest('#sun-toggle,.time')) closeSun();
 });
 document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && sunOpen()) {
   closeSun();
   sunButton.focus();
  }
 });
 return sunButton;
}
