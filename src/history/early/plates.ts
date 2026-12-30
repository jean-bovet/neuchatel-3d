// Original diagrams in arbitrary page units. No measured outlines or modern map inputs.
function repeat(n: number, draw: (i: number) => string) {
 return Array.from({length: n}, (_, i) => draw(i)).join('');
}

function roofs(y: number, count: number, scale: number) {
 const row = repeat(count, i => {
  const x = i * 44;
  const dy = 13 * Math.sin(i * 7 + y) + 6 * Math.cos(i * 9);
  return `<g transform="translate(${x} ${dy})">
 <path fill="#f7e7bd" d="M0 49V0l12 -17 12 17v49"/>
 <path fill="#ccb892" d="M24 0h30v49H24z"/>
 <path fill="${['#aa5840', '#b67854', '#825648', '#cf8252'][i % 4]}" d="M10 -17h32L57 1H24Z"/>
 <path d="M12 -16L-2 2M8 9v7m6 -7v7m-6 9v7m6 -7v7m17 -23v8m9 -8v8m-9 9v8m9 -8v8" stroke-width="3"/>
 <path d="M18 -13h23m-20 4h23m-19 4h21" opacity=".42"/></g>`;
 });
 return `<g transform="translate(-16 ${y}) scale(${scale})">${row}</g>`;
}

export const east = `<svg viewBox="0 0 720 392" aria-hidden="true">
<defs>
 <pattern id="early-hatch" width="6" height="8" patternUnits="userSpaceOnUse">
 <path stroke="#384f4a" opacity=".42" d="M0 8L6 0"/></pattern>
 <g id="early-tree" stroke="#344d45" stroke-width="2">
 <path d="M0 0v-44"/><path fill="#728464" d="M0 -12Q-16 -13 -10 -29Q-13 -43 -4 -45Q2 -60 8 -38Q18 -15 0 -12Z"/>
 <path d="M0 -11v-26m0 17l6 -9m-6 3l-5 -7" fill="none"/></g>
</defs>
<rect width="720" height="392" fill="#f8edcf"/>
<circle cx="111" cy="88" r="45" fill="#ebca88"/>
<path fill="#ced6be" d="M0 141Q82 102 174 139T394 120Q491 78 555 90T720 36V320H0Z"/>
<path fill="#98ae97" d="M0 178Q146 133 242 167T475 148Q581 144 720 82V293H0Z"/>
<path fill="url(#early-hatch)" d="M398 177Q620 157 720 88V165Z"/>
<g fill="none" stroke="#67573f" stroke-linecap="round">
<path d="M19 75h60m-38 -6h49m43 31h78m-46 -7h33m332 -48h82m-49 -6h96" opacity=".5"/>
<path stroke-width="2" d="M481 74q9 -2 15 6q1 -7 10 -8m10 -13q6 0 10 5q2 -6 9 -6"/>
</g>
<g stroke="#403e32" stroke-width="2" stroke-linejoin="round">
<path fill="#98a372" d="M93 242L258 161L413 163L586 251Z"/>
<path fill="url(#early-hatch)" d="M154 229L259 164L408 165L510 222Z"/>
<path fill="#ebd395" d="M227 175V124H342V174Z"/>
<path fill="#635750" d="M217 126l24 -29h74l32 29Z"/>
<path fill="#f1dcac" d="M252 168V76H278V168M227 128l14 -14 15 14v42h-29Z"/>
<path fill="#435551" d="M249 77l16 -54 17 54ZM265 24V12m-6 6h12"/>
<path stroke-width="4" d="M261 86v13m8 -13v13m-28 36v17m26 -17v17m17 -17v17m17 -17v17m17 -17v17"/>
<path fill="#e4c58e" d="M333 179V118H439V181Z"/>
<path fill="#a7563b" d="M327 119l23 -30h68l27 30Z"/>
<path fill="#f3dca7" d="M331 175V109H353V175M415 180V110H439V180"/>
<path fill="#90503c" d="M327 110l15 -34 15 34ZM411 111l16 -39 16 39Z"/>
<path stroke-width="4" d="M342 119v9m85 -9v9M365 130v8m12 -8v8m12 -8v8m12 -8v8m-36 13v8m12 -8v8m12 -8v8m12 -8v8"/>
<path fill="#878b60" d="M152 222Q259 140 395 173L520 221Z"/>
${roofs(208, 25, 0.72)}${roofs(239, 18, 1)}${roofs(273, 14, 1.25)}
<path fill="#c9c68d" d="M0 312Q274 282 720 311V395H0Z"/>
<path fill="#dbc396" d="M89 280L481 266V309L90 325ZM505 267L648 283V319L505 309Z"/>
<path fill="url(#early-hatch)" d="M88 292L481 280V309L90 325ZM505 278L648 294V319L505 309Z"/>
<path fill="#ecd5a6" d="M452 311V212H505V311Z"/>
<path fill="#b26a46" d="M444 213L478 170L514 213Z"/>
<path fill="#514637" d="M466 311V286Q478 264 491 286V311Z"/>
<path stroke-width="5" d="M467 226v11m20 -11v11"/>
<path fill="#f2dca9" stroke="none" d="M467 312Q401 345 268 392H478Q415 361 491 312Z"/>
<path fill="none" opacity=".6" d="M448 329Q403 352 336 372m129 -44q-53 31 -18 56m-28 -18l10 18"/>
${repeat(7, i => `<path d="M${523 + i * 21} ${344 + (i % 3) * 11}v-14m-5 5h10"/>`)}
${[11, 48, 87, 122, 201, 248, 665, 701].map((x, i) => `<use href="#early-tree" transform="translate(${x} ${330 + 24 * Math.sin(i * 4)}) scale(${1.2 + Math.cos(i) * 0.6})"/>`).join('')}
<path fill="#78835b" d="M0 338Q111 321 271 392H0ZM720 321Q692 350 560 392H720Z"/>
<path fill="url(#early-hatch)" d="M0 350Q111 327 221 392H0ZM720 332L590 392H720Z"/>
</g></svg>`;

export function locator(year: number) {
 const market = year === 1650;
 const charter = year === 1214;
 const river = market ? 'M149 -6Q120 48 164 99T182 199' : 'M94 45Q180 5 265 59T315 194';
 return `<svg viewBox="0 0 360 240" aria-hidden="true">
 <rect width="360" height="240" fill="#f8edcf"/>
 <g fill="none" stroke="#937744" stroke-width="1.3" opacity=".55">
 ${repeat(8, i => `<path transform="translate(${i * -5} 0)" d="M0 ${83 - i * 4} C${market ? 114 : 232} ${74 - i * 8} ${market ? 170 : 335} ${149 + i * 6} 0 ${138 + i * 6}"/>`)}
 </g>
 <g fill="none" stroke="#367783">
 <path d="${river}" stroke-width="13" opacity=".28"/><path d="${river}" stroke-width="2" stroke-dasharray="6 5"/>
 ${repeat(4, i => `<path transform="translate(0 ${i * 6})" d="M-4 214q20 -6 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t45 0"/>`)}
 </g>
 <path fill="#244844" d="M28 10L19 37L28 30L37 37Z"/>
 <text x="28" y="53" font-size="16" text-anchor="middle" fill="#244844" stroke="#f8edcf" stroke-width="4" paint-order="stroke">N</text>
 ${
  market
   ? `<g stroke="#7a3a29" stroke-width="2" fill="#d8975f">
 <circle cx="116" cy="116" r="10"/><circle cx="234" cy="88" r="10"/><circle cx="99" cy="184" r="10"/></g>`
   : `
 <path stroke="#825838" stroke-width="12" opacity=".64" d="M78 61L63 162"/>
 ${
  charter
   ? `<path fill="#b55737" opacity=".28" d="M120 166Q289 161 270 105Q331 217 120 190Z"/>
 <path fill="#a45232" opacity=".78" d="M90 80Q221 58 258 119Q266 152 88 146Z"/>
 <g fill="none" stroke="#fff5d6" stroke-width="5"><path d="M123 96v29m-12 -19h24" stroke-dasharray="6 2"/>
 <path d="M184 102h20v20h-20Z"/></g>`
   : `
 <circle cx="164" cy="110" r="24" fill="#a04b31"/>
 <path fill="#fff0c9" d="M149 103l8 6 7 -11 7 11 8 -6 -5 15h-20Zm5 18h20v3h-20Z"/>`
 }
 `
 }
 </svg>`;
}
