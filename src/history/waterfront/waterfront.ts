import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {model} from './model.ts';

const words = {
 en: [
  'Approximate reconstruction · Heights and colours estimated',
  'Drag or use arrow keys to rotate. Scroll, pinch or use + and − to zoom.',
  'Reset',
  'Dusk',
  'Zoom in',
  'Zoom out',
  'Port of Neuchâtel'
 ],
 fr: [
  'Reconstitution approximative · Hauteurs et couleurs estimées',
  'Faites glisser ou utilisez les flèches pour tourner. Zoom avec la molette, deux doigts ou + et −.',
  'Recentrer',
  'Crépuscule',
  'Zoom avant',
  'Zoom arrière',
  'Port de Neuchâtel'
 ],
 de: [
  'Annäherung · Höhen und Farben geschätzt',
  'Zum Drehen ziehen oder Pfeiltasten nutzen. Zoom mit Mausrad, zwei Fingern oder + und −.',
  'Zurücksetzen',
  'Abendlicht',
  'Vergrössern',
  'Verkleinern',
  'Hafen von Neuenburg'
 ],
 it: [
  'Ricostruzione indicativa · Altezze e colori stimati',
  'Trascina o usa le frecce per ruotare. Zoom con la rotella, due dita o + e −.',
  'Ripristina',
  'Crepuscolo',
  'Ingrandisci',
  'Riduci',
  'Porto di Neuchâtel'
 ]
};

const css = `
.port1946{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;overflow:auto;background:radial-gradient(ellipse at 50% 42%,#faf6e8,#d6e3de);color:#193e43;font:500 14px/1.35 system-ui;text-align:center;color-scheme:light}
.port1946 .port1946-view{position:relative;width:100%;min-height:145px;flex:1}
.port1946 canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
.port1946 canvas:active{cursor:grabbing}
.port1946 .port1946-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;padding:4px;border-radius:26px;background:#ffffffba;box-shadow:0 2px 12px #071e2517;max-width:96%;box-sizing:border-box}
.port1946 button{border:0;border-radius:24px;color:#163d43;background:transparent;min-width:44px;min-height:44px;padding:6px 10px;cursor:pointer;font:600 14px/1.2 system-ui;white-space:normal;height:auto}
.port1946 button:nth-child(-n+2){font-size:22px;padding:4px}
.port1946 button:hover{background:#87aea855}
.port1946 button[aria-pressed=true]{background:#ffe0ab;color:#4d372c}
.port1946 :focus-visible{outline:3px solid #ce7426;outline-offset:-3px}
.port1946 footer{font:inherit;position:static;padding:9px 8px 12px}
.port1946 small{display:block;font-size:12px;margin-top:4px}
.port1946:lang(de) .port1946-bar{column-gap:0}
.port1946:lang(de) button{padding-inline:5px}
@media(prefers-color-scheme:dark){
.port1946{background:radial-gradient(ellipse at 50% 40%,#435954,#172932);color:#f9f5e6}
}
.port1946.evening{background:radial-gradient(ellipse at 50% 42%,#865b54,#263245 75%);color:#fff1d8}
`;

export function mount(host: HTMLElement, lang: keyof typeof words, signal: AbortSignal) {
 if (signal.aborted) return;
 const [note, hint, home, dusk, more, less, title] = words[lang];
 const root = document.createElement('div');
 root.className = 'port1946';
 root.lang = lang;
 function element<K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement, text = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
 }
 element('style', root, css);
 const view = element('div', root);
 view.className = 'port1946-view';
 const bar = element('div', root);
 bar.className = 'port1946-bar';
 const footer = element('footer', root, note);
 element('small', footer, 'SWISSIMAGE HIST 1946 · © swisstopo');
 const canvas = element('canvas', view);
 canvas.tabIndex = 0;
 canvas.setAttribute('aria-label', title + ' · 1946. ' + hint);
 canvas.title = hint;
 const renderer = new T.WebGLRenderer({canvas, alpha: true, antialias: true});
 const scene = new T.Scene();
 const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2200);
 const controls = new OrbitControls(camera, canvas);
 const sun = new T.DirectionalLight();
 const sky = new T.HemisphereLight();
 let mesh: T.Mesh<T.BufferGeometry, T.MeshLambertMaterial> | undefined;
 let frame = 0;
 function render() {
  frame = 0;
  if (!signal.aborted) renderer.render(scene, camera);
 }
 function schedule() {
  if (!frame) frame = requestAnimationFrame(render);
 }
 let portrait = false;
 function reset() {
  controls.target.set(0, 0, 0);
  if (portrait) camera.position.set(-740, 1030, 138);
  else camera.position.set(-225, 620, 760);
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  controls.update();
  schedule();
 }
 function resize() {
  const w = view.clientWidth,
   h = view.clientHeight;
  if (!w || !h) return;
  if (portrait !== h > w) {
   portrait = h > w;
   reset();
  }
  const scale = portrait ? Math.max(420 / w, 550 / h) : Math.max(660 / w, 340 / h);
  camera.right = (w * scale) / 2;
  camera.left = -camera.right;
  camera.top = (h * scale) / 2;
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(2400000 / (w * h))));
  renderer.setSize(w, h, false);
  schedule();
 }
 const observer = new ResizeObserver(resize);
 function dispose() {
  cancelAnimationFrame(frame);
  observer.disconnect();
  controls.removeEventListener('change', schedule);
  // OrbitControls registered its key listener on the detached root.
  root.remove();
  controls.dispose();
  mesh?.geometry.dispose();
  mesh?.material.dispose();
  sun.shadow.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
 }
 signal.addEventListener('abort', dispose, {once: true});
 try {
  host.append(root);
  controls.minPolarAngle = 0.05;
  controls.maxPolarAngle = 1.36;
  controls.minZoom = 0.75;
  controls.maxZoom = 7;
  controls.maxTargetRadius = 235;
  controls.screenSpacePanning = false;
  controls.addEventListener('change', schedule);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -330, right: 330, top: 330, bottom: -330, near: 1, far: 1500});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.setScalar(2048);
  sun.shadow.normalBias = 0.38;
  sun.shadow.bias = -0.00016;
  mesh = new T.Mesh(model(), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}));
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh, sun, sky);
  function light(evening: boolean) {
   root.classList.toggle('evening', evening);
   toggle.setAttribute('aria-pressed', String(evening));
   sun.position.set(-450, evening ? 184 : 575, 340);
   sun.color.setHex(evening ? 0xff9b58 : 0xffedcf);
   sun.intensity = evening ? 2.6 : 2.2;
   sky.color.setHex(evening ? 0xb3bced : 0xe7f4ff);
   sky.groundColor.setHex(evening ? 0xef9877 : 0xe3c098);
   sky.intensity = evening ? 1.28 : 1.95;
   renderer.shadowMap.needsUpdate = true;
   schedule();
  }
  function button(label: string, action: () => void, name = label) {
   const b = element('button', bar, label);
   b.type = 'button';
   b.setAttribute('aria-label', name);
   b.title = name;
   b.addEventListener('click', action, {signal});
   return b;
  }
  function zoom(factor: number) {
   camera.zoom = T.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
   camera.updateProjectionMatrix();
   controls.update();
   schedule();
  }
  button('−', () => zoom(0.8), less);
  button('+', () => zoom(1.25), more);
  button(home, reset);
  const toggle = button(dusk, () => light(!root.classList.contains('evening')));
  canvas.addEventListener(
   'keydown',
   e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const angle = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    switch (e.key) {
     case 'ArrowLeft':
      angle.theta -= 0.15;
      break;
     case 'ArrowRight':
      angle.theta += 0.15;
      break;
     case 'ArrowUp':
      angle.phi -= 0.12;
      break;
     case 'ArrowDown':
      angle.phi += 0.12;
      break;
     case '+':
     case '=':
      zoom(1.25);
      break;
     case '-':
      zoom(0.8);
      break;
     case 'Home':
      reset();
      break;
     default:
      return;
    }
    if (e.key.startsWith('Arrow')) {
     camera.position.setFromSpherical(angle).add(controls.target);
     controls.update();
    }
    e.preventDefault();
    e.stopPropagation();
   },
   {signal}
  );
  observer.observe(view);
  resize();
  reset();
  light(false);
 } catch (error) {
  signal.removeEventListener('abort', dispose);
  dispose();
  throw error;
 }
}
