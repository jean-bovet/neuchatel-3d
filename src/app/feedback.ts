import {language, t} from './locale';
import {touch} from './page';

// The relay in feedback-server/ adds the message to a private bucket. It needs
// no key, so none is in this file.
const relay = 'https://feedback-1006428293128.europe-west6.run.app';

type Stroke = [x: number, y: number][];

// Open the form over the city: a picture of the view to draw on, a message
// and Send. picture() draws the view and returns its canvas, read at once.
// located: the view was reached with "Go to my location", and the form says
// that its link may show where the visitor is.
export function openFeedback(picture: () => HTMLCanvasElement, view: string, located = false, year?: number) {
 const dialog = document.createElement('dialog');
 dialog.id = 'feedback-dialog';
 dialog.setAttribute('aria-labelledby', 'feedback-title');
 dialog.innerHTML = `<div class="head"><h2 id="feedback-title">${t('Send feedback')}</h2>
<button type="button" class="close" aria-label="${t('Close')}" title="${t('Close')}">×</button></div>
<p>${t('Draw on the picture to show the place, then describe what should be better.')}</p>
<canvas></canvas>
<textarea rows="3" maxlength="2000" aria-label="${t('Your message')}" placeholder="${t('For example: the steps are missing here')}"></textarea>
<input class="extra" name="feedback-extra" tabindex="-1" autocomplete="off" aria-hidden="true">
<details><summary><span>${t('Sent to the author · No account')}</span><u>${t('Details')}</u></summary>
<div>${t('Your message, this picture and the link to this view go to the project’s author. They are stored on Google Cloud in Zurich and deleted after six months. Your network address is not saved with them.')}${located ? ' ' + t('The link to this view may show your position.') : ''}</div></details>
<span role="status"></span>
<footer><button type="button" class="undo" disabled>${t('Undo')}</button><button type="button" class="next">${t('Next')}</button><button type="button" class="send" disabled>${t('Send')}</button></footer>`;
 document.body.append(dialog);
 // A phone has no room for a picture to draw on beside the message: it
 // shows the picture first, large, then the message under a small copy.
 const steps = touch && Math.min(innerWidth, innerHeight) <= 610;
 if (steps) dialog.className = 'drawing';
 const find = <T extends HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
 const canvas = find<HTMLCanvasElement>('canvas'),
  undo = find<HTMLButtonElement>('.undo'),
  message = find<HTMLTextAreaElement>('textarea'),
  send = find<HTMLButtonElement>('.send'),
  status = find('[role=status]');

 // Keep a copy of the view, 1280 px at most on its long side.
 const source = picture();
 const scale = Math.min(1, 1280 / Math.max(source.width, source.height));
 const base = document.createElement('canvas');
 base.width = canvas.width = Math.round(source.width * scale);
 base.height = canvas.height = Math.round(source.height * scale);
 const image = base.getContext('2d')!;
 image.drawImage(source, 0, 0, base.width, base.height);
 if (year) {
  image.font = 'bold 16px sans-serif';
  image.fillStyle = '#13262b';
  image.fillRect(8, 8, 58, 32);
  image.fillStyle = 'white';
  image.fillText(String(year), 18, 30);
 }
 const ctx = canvas.getContext('2d')!;
 const strokes: Stroke[] = [];
 const width = Math.max(base.width, base.height) / 190;
 function draw() {
  ctx.drawImage(base, 0, 0);
  ctx.lineCap = ctx.lineJoin = 'round';
  // White under red, so that a line shows on roofs and on the lake alike.
  for (const [colour, size] of [
   ['#ffffff', width * 1.9],
   ['#e5281e', width]
  ] as const) {
   ctx.strokeStyle = colour;
   ctx.lineWidth = size;
   for (const stroke of strokes) {
    ctx.beginPath();
    ctx.moveTo(...stroke[0]);
    for (const point of stroke) ctx.lineTo(...point);
    ctx.stroke();
   }
  }
  undo.disabled = !strokes.length;
 }
 draw();
 let current: Stroke | undefined;
 const point = (e: PointerEvent): [number, number] => {
  const box = canvas.getBoundingClientRect();
  return [((e.clientX - box.left) * canvas.width) / box.width, ((e.clientY - box.top) * canvas.height) / box.height];
 };
 find<HTMLButtonElement>('.next').onclick = () => {
  dialog.className = 'writing';
 };
 canvas.onpointerdown = e => {
  if (!e.isPrimary || e.button) return;
  // On a phone, touching the small copy goes back to the large picture.
  if (dialog.className === 'writing') {
   dialog.className = 'drawing';
   return;
  }
  canvas.setPointerCapture(e.pointerId);
  current = [point(e)];
  strokes.push(current);
  draw();
 };
 canvas.onpointermove = e => {
  if (!current || !e.isPrimary) return;
  current.push(point(e));
  draw();
 };
 canvas.onpointerup = canvas.onpointercancel = () => {
  current = undefined;
 };
 undo.onclick = () => {
  strokes.pop();
  draw();
 };
 message.oninput = () => {
  send.disabled = message.value.trim().length < 3;
 };

 const jpeg = (quality: number) => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
 const base64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
   const reader = new FileReader();
   reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
   reader.onerror = () => reject(reader.error);
   reader.readAsDataURL(blob);
  });
 send.onclick = async () => {
  send.disabled = true;
  status.textContent = t('Sending');
  let failure = 'Sending failed. Check your connection and try again.';
  try {
   let blob = await jpeg(0.82);
   if (blob && blob.size > 900000) blob = await jpeg(0.55);
   const reply = await fetch(relay, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({
     message: message.value,
     view,
     picture: blob && blob.size <= 900000 ? await base64(blob) : '',
     language,
     device: touch ? 'phone' : 'desktop',
     // A field no person sees: only whether a program filled it is sent.
     filled: !!find<HTMLInputElement>('.extra').value
    })
   });
   if (reply.status === 429) failure = 'Too many messages for now. Try again in a few minutes.';
   if (!reply.ok) throw new Error(String(reply.status));
  } catch {
   status.textContent = t(failure);
   send.disabled = false;
   return;
  }
  dialog.className = 'sent';
  dialog.innerHTML = `<h2 id="feedback-title">${t('Thank you')}</h2>
<p role="status">${t('Your feedback was sent. It helps to improve the city.')}</p>
<footer><button type="button" class="send" autofocus>${t('Back to the city')}</button></footer>`;
  find<HTMLButtonElement>('.send').onclick = () => dialog.close();
  find<HTMLButtonElement>('.send').focus();
 };

 find<HTMLButtonElement>('.close').onclick = () => dialog.close();
 dialog.addEventListener('keydown', e => e.stopPropagation());
 dialog.onclose = () => dialog.remove();
 dialog.showModal();
 if (!touch) message.focus();
}
