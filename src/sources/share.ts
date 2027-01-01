// "Share a source": a short form that goes to the project's author through
// the feedback relay of the viewer (feedback-server/, src/app/feedback.ts).
// The relay takes a message without a view or a picture, so it needs no change.
// Its address is repeated here: this page shares no code with the viewer.
const relay = 'https://feedback-1006428293128.europe-west6.run.app';

type Language = 'en' | 'fr' | 'de' | 'it';
const copy = {
 en: {
  title: 'Share a source',
  intro:
   'Do you know a map, a plan, a photograph or a text that shows Neuchâtel in the past? Tell us what it is and where it can be found.',
  rights:
   'We can only show sources that are public or that their holder allows us to use. Tell us which applies, if you know.',
  source: 'The source',
  example: 'For example: a plan of the port from 1850, held at the city archives',
  contact: 'Your name and email, if you would like an answer',
  privacy: 'Sent to the author · No account',
  details: 'Details',
  stored:
   'Your message goes to the project’s author. It is stored on Google Cloud in Zurich and deleted after six months. Your network address is not saved with it.',
  send: 'Send',
  sending: 'Sending',
  failed: 'Sending failed. Check your connection and try again.',
  busy: 'Too many messages for now. Try again in a few minutes.',
  thanks: 'Thank you',
  sent: 'Your message was sent. It helps to improve the reconstruction.',
  close: 'Close'
 },
 fr: {
  title: 'Partager une source',
  intro:
   'Vous connaissez une carte, un plan, une photographie ou un texte qui montre Neuchâtel autrefois ? Dites-nous de quoi il s’agit et où le trouver.',
  rights:
   'Nous ne pouvons montrer que des sources publiques ou dont le détenteur autorise l’utilisation. Précisez ce qu’il en est, si vous le savez.',
  source: 'La source',
  example: 'Par exemple : un plan du port de 1850, conservé aux Archives de la Ville',
  contact: 'Votre nom et votre e-mail, si vous souhaitez une réponse',
  privacy: 'Envoyé à l’auteur · Sans compte',
  details: 'Détails',
  stored:
   'Votre message est envoyé à l’auteur du projet. Il est conservé sur Google Cloud à Zurich et supprimé après six mois. Votre adresse réseau n’est pas enregistrée avec lui.',
  send: 'Envoyer',
  sending: 'Envoi en cours',
  failed: 'L’envoi a échoué. Vérifiez votre connexion et réessayez.',
  busy: 'Trop de messages pour l’instant. Réessayez dans quelques minutes.',
  thanks: 'Merci',
  sent: 'Votre message est envoyé. Il aide à améliorer la reconstitution.',
  close: 'Fermer'
 },
 de: {
  title: 'Quelle teilen',
  intro:
   'Kennen Sie eine Karte, einen Plan, eine Fotografie oder einen Text zum früheren Neuenburg? Schreiben Sie uns, worum es sich handelt und wo es zu finden ist.',
  rights:
   'Wir können nur Quellen zeigen, die öffentlich sind oder deren Besitzer die Verwendung erlaubt. Schreiben Sie dazu, was zutrifft, falls Sie es wissen.',
  source: 'Die Quelle',
  example: 'Zum Beispiel: ein Hafenplan von 1850 im Stadtarchiv',
  contact: 'Ihr Name und Ihre E-Mail, falls Sie eine Antwort wünschen',
  privacy: 'Geht an den Autor · Ohne Konto',
  details: 'Details',
  stored:
   'Ihre Nachricht geht an den Autor des Projekts. Sie wird bei Google Cloud in Zürich gespeichert und nach sechs Monaten gelöscht. Ihre Netzwerkadresse wird nicht mitgespeichert.',
  send: 'Senden',
  sending: 'Wird gesendet',
  failed: 'Senden fehlgeschlagen. Prüfen Sie die Verbindung und versuchen Sie es erneut.',
  busy: 'Im Moment zu viele Nachrichten. Versuchen Sie es in einigen Minuten erneut.',
  thanks: 'Danke',
  sent: 'Ihre Nachricht wurde gesendet. Sie hilft, die Rekonstruktion zu verbessern.',
  close: 'Schliessen'
 },
 it: {
  title: 'Condividi una fonte',
  intro:
   'Conosci una mappa, una pianta, una fotografia o un testo che mostra la Neuchâtel di un tempo? Scrivici di che cosa si tratta e dove si trova.',
  rights:
   'Possiamo mostrare solo fonti pubbliche o il cui uso è autorizzato da chi le conserva. Indica quale caso si applica, se lo sai.',
  source: 'La fonte',
  example: 'Per esempio: una pianta del porto del 1850, conservata agli Archivi della Città',
  contact: 'Nome ed e-mail, se desideri una risposta',
  privacy: 'Inviato all’autore · Senza account',
  details: 'Dettagli',
  stored:
   'Il messaggio va all’autore del progetto. È conservato su Google Cloud a Zurigo ed eliminato dopo sei mesi. Il tuo indirizzo di rete non viene salvato con esso.',
  send: 'Invia',
  sending: 'Invio in corso',
  failed: 'Invio non riuscito. Controlla la connessione e riprova.',
  busy: 'Troppi messaggi per ora. Riprova tra qualche minuto.',
  thanks: 'Grazie',
  sent: 'Il messaggio è stato inviato. Aiuta a migliorare la ricostruzione.',
  close: 'Chiudi'
 }
};

export function shareSource(lang: Language) {
 const words = copy[lang];
 const dialog = document.createElement('dialog');
 dialog.id = 'share-source';
 dialog.setAttribute('aria-labelledby', 'share-title');
 dialog.innerHTML = `<div class="head"><h2 id="share-title">${words.title}</h2>
<button type="button" class="close" aria-label="${words.close}" title="${words.close}">×</button></div>
<p>${words.intro}</p>
<p>${words.rights}</p>
<label>${words.source}<textarea rows="4" maxlength="1700" placeholder="${words.example}"></textarea></label>
<label>${words.contact}<input type="text" class="contact" maxlength="160" autocomplete="email"></label>
<input class="extra" name="source-extra" tabindex="-1" autocomplete="off" aria-hidden="true">
<details><summary><span>${words.privacy}</span><u>${words.details}</u></summary><div>${words.stored}</div></details>
<span role="status"></span>
<footer><button type="button" class="send" disabled>${words.send}</button></footer>`;
 document.body.append(dialog);
 const find = <T extends HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
 const message = find<HTMLTextAreaElement>('textarea'),
  contact = find<HTMLInputElement>('.contact'),
  send = find<HTMLButtonElement>('.send'),
  status = find('[role=status]');
 message.oninput = () => {
  send.disabled = message.value.trim().length < 3;
 };
 send.onclick = async () => {
  send.disabled = true;
  status.textContent = words.sending;
  let failure = words.failed;
  try {
   const reply = await fetch(relay, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({
     // The first line tells the author's inbox this is a source, not a remark on a view.
     message:
      'Historical source\n\n' +
      message.value.trim() +
      (contact.value.trim() ? '\n\nContact: ' + contact.value.trim() : ''),
     language: lang,
     device: matchMedia('(pointer:coarse)').matches ? 'phone' : 'desktop',
     // A field no person sees: only whether a program filled it is sent.
     filled: !!find<HTMLInputElement>('.extra').value
    })
   });
   if (reply.status === 429) failure = words.busy;
   if (!reply.ok) throw new Error(String(reply.status));
  } catch {
   status.textContent = failure;
   send.disabled = false;
   return;
  }
  dialog.innerHTML = `<h2 id="share-title">${words.thanks}</h2>
<p role="status">${words.sent}</p>
<footer><button type="button" class="send" autofocus>${words.close}</button></footer>`;
  find<HTMLButtonElement>('.send').onclick = () => dialog.close();
  find<HTMLButtonElement>('.send').focus();
 };
 find<HTMLButtonElement>('.close').onclick = () => dialog.close();
 // Escape closes this form, not the viewer's dialog around the page.
 dialog.addEventListener('keydown', event => event.stopPropagation());
 dialog.onclose = () => dialog.remove();
 dialog.showModal();
 message.focus();
}
