import {language, t} from './locale';

// The address of each place's page: the slugs of scripts/place-pages.json, which
// tests/unit/place-pages.test.mjs compares with this list.
const slugs: Record<string, string> = {
 lake: 'bord-du-lac',
 roofs: 'vieille-ville',
 chateau: 'chateau',
 collegiale: 'collegiale',
 halles: 'place-des-halles',
 ville: 'hotel-de-ville',
 pury: 'place-pury',
 port: 'port',
 galets: 'jeunes-rives',
 mah: 'musee-art-histoire',
 dupeyrou: 'hotel-dupeyrou',
 gare: 'gare',
 stade: 'stade-de-la-maladiere',
 tourchaumont: 'tour-de-chaumont'
};

/** The first link under the city: the page of the place shown, or the list of places, in the visitor's language. */
export function guide(shown: () => string) {
 const link = document.createElement('a');
 link.id = 'guide';
 link.textContent = t('Guide');
 // Many paths change the view, so the link reads the place when it is about to be used.
 const point = () => {
  const slug = slugs[shown()];
  link.href = '/' + language + '/' + (slug ? slug + '/' : '');
 };
 point();
 for (const event of ['pointerenter', 'pointerdown', 'focus', 'contextmenu']) link.addEventListener(event, point);
 document.querySelector('.project-links')!.prepend(link, ' · ');
}
