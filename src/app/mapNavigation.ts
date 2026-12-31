import {t} from './locale';
import {MathUtils, PerspectiveCamera, Raycaster, Spherical, Vector2, Vector3} from 'three';
import type {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {CameraGround} from '../ground/cameraGround';
import './mapNavigation.css';

type Point = Vector2;
const point = (e: MouseEvent) => new Vector2(e.clientX, e.clientY);
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const center = () => new Vector2(innerWidth / 2, innerHeight / 2);
const clamp = MathUtils.clamp;
// Closest approach of a zoom to the ground under the pointer, in metres.
const nearest = 2;
// Touch response. A fingertip cannot hold still, so each gesture starts from
// zero once it is recognised and small slips are ignored.
// Radians per pixel of a two-finger tilt: the whole range takes half a phone screen.
const touchTilt = 0.0035;
// Zoom per pixel of a double-tap drag, as an exponent: doubles every 115 px.
const quickZoomRate = 0.006;
// Slowest release, in px/s, that still glides. Below it the map stops with the finger.
const glideSpeed = 120;
// Movement, in px, before the finger left on the glass after a pinch moves the map.
const resumeSlop = 12;
// Farthest point a touch zoom holds, as a multiple of the camera's height above
// the ground, and its floor in metres. The ground is all a zoom can aim at: at
// eye level a finger on a façade points through it at a hillside 300 m away,
// and a tenth of a pinch then crosses the building.
const touchReach = 20,
 streetReach = 40;

export function mapNavigation(
 canvas: HTMLCanvasElement,
 camera: PerspectiveCamera,
 controls: OrbitControls,
 ground: CameraGround,
 groundDistance: (origin: Vector3, direction: Vector3, buildings?: boolean) => number | undefined,
 interrupt: () => void,
 wake: () => void,
 streetZoom: (heading: number) => void
) {
 const {position} = camera,
  {target, minDistance, maxDistance} = controls;
 // A zoom stops exactly at these limits, and rounding can leave the pivot a
 // hair beyond one. The controls would then pull it back on every frame and
 // the viewer would never rest. Give them room past the limits kept here.
 controls.minDistance = minDistance - 1e-6;
 controls.maxDistance = maxDistance + 1e-6;
 const panel = document.createElement('div');
 panel.id = 'map-tools';
 panel.setAttribute('role', 'group');
 panel.setAttribute('aria-label', t('Map navigation'));
 document.querySelector('#app')!.append(panel);
 function tool(label: string, text: string, run: () => void) {
  const button = document.createElement('button');
  button.title = label;
  button.setAttribute('aria-label', label);
  button.textContent = text;
  button.onclick = () => {
   if (controls.enabled) {
    begin();
    run();
   }
  };
  panel.append(button);
  return button;
 }
 // A click on the compass faces north. A drag on it turns and tilts the map,
 // like Option-drag on the map itself, and must not end as a click.
 let compass: Point | undefined,
  turned = false;
 const north = tool(t('Face north'), '', () => {
  if (!turned) animateTo(0, pose().phi);
 });
 north.style.touchAction = 'none';
 north.addEventListener('pointerdown', e => {
  if (!controls.enabled || e.button) return;
  north.setPointerCapture(e.pointerId);
  compass = point(e);
  turned = false;
 });
 north.addEventListener('pointermove', e => {
  if (!compass) return;
  const p = point(e),
   delta = p.clone().sub(compass);
  if (!turned && delta.length() < 4) return;
  if (!turned) begin();
  turned = true;
  compass = p;
  rotate(-delta.x * 0.006, -delta.y * 0.005);
 });
 for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
  north.addEventListener(type, () => {
   compass = undefined;
  });
 north.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><text x="16" y="10" text-anchor="middle">N</text><path fill="#ff927b" d="M16 11 10 22 16 19 22 22Z"/><path fill="#f6f2e8" d="M16 20 10 23 16 30 22 23Z"/></svg>`;
 const dial = north.querySelector('svg')!;
 let lastTilt = Math.PI / 3;
 const dimension = tool(t('View from above'), '2D', () => {
  const {theta, phi} = pose();
  if (phi > 0.025) {
   lastTilt = clamp(phi, 0.35, 1.48);
   animateTo(theta, 0.0001);
  } else animateTo(theta, lastTilt);
 });
 tool(t('Zoom in'), '+', () => zoom(center(), 0.65));
 tool(t('Zoom out'), '−', () => zoom(center(), 1 / 0.65));
 const pose = () => new Spherical().setFromVector3(position.clone().sub(target));
 function sync() {
  panel.hidden = !controls.enabled;
  if (panel.hidden) return;
  const {theta, phi} = pose();
  const transform = 'rotate(' + theta.toFixed(4) + 'rad)';
  if (dial.style.transform !== transform) dial.style.transform = transform;
  const label = phi > 0.025 ? '2D' : '3D';
  if (dimension.textContent !== label) {
   dimension.textContent = label;
   dimension.title = label === '2D' ? t('View from above') : t('Tilt the map');
   dimension.setAttribute('aria-label', dimension.title);
  }
 }
 const ray = new Raycaster();
 function direction(p: Point) {
  camera.updateMatrixWorld();
  ray.setFromCamera(new Vector2((2 * p.x) / innerWidth - 1, 1 - (2 * p.y) / innerHeight), camera);
  return ray.ray.direction.clone();
 }
 const range = () => position.distanceTo(target);
 function shift(delta: Vector3) {
  // A wall can stop the camera or turn it aside. The pivot goes where it went.
  const from = position.clone();
  position.add(delta);
  ground.constrain(position, false);
  target.add(from.sub(position).negate());
  wake();
 }
 // Intersect successive pointer rays with the horizontal plane through the
 // grabbed point. Blend into a heading-relative pan near or above the horizon.
 function pan(from: Point, to: Point) {
  const a = direction(from),
   b = direction(to),
   depth = range();
  const hit = groundDistance(position, a);
  const metres = (2 * depth * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight;
  const delta = new Vector3(from.x - to.x, 0, from.y - to.y)
   .multiplyScalar(metres)
   .applyAxisAngle(camera.up, pose().theta);
  if (hit !== undefined && b.y < -0.03) {
   const projected = a
    .clone()
    .multiplyScalar(hit)
    .addScaledVector(b, (-hit * a.y) / b.y);
   const weight = MathUtils.smoothstep(Math.min(-a.y, -b.y), 0.04, 0.23);
   delta.lerp(projected.clampLength(0, Math.max(1, delta.length() * 8)), weight);
  }
  shift(delta);
 }
 // Scale the distance to the ground under the pointer, so that point stays
 // under the pointer and the camera can always come down to it. The pivot is
 // then put back on the ground at the centre of the view: left where a zoom
 // off-centre carries it, it drifts into the air and holds the camera there.
 function zoom(at: Point, factor: number, touch = false) {
  const axis = camera.getWorldDirection(new Vector3()),
   depth = range();
  // A zoom aims at the wall or roof under the pointer and stops in front of it.
  let dir = direction(at),
   distance = groundDistance(position, dir, true);
  // Over the sky there is nothing to hold: zoom on the centre of the view,
  // lowered to the ground ahead when it looks above the horizon too. On the
  // way out, lower a shallow ray as well. Followed exactly, it would drag the
  // camera backwards along the street instead of raising it.
  const sky = distance === undefined,
   out = factor > 1;
  if (sky) dir = axis.clone();
  const slope = (out ? 0.25 : 0.1) * Math.hypot(dir.x, dir.z);
  if (sky || (out && dir.y > -slope)) {
   dir.y = Math.min(dir.y, -slope);
   dir.normalize();
   distance = groundDistance(position, dir, true);
  }
  distance ??= depth;
  if (touch)
   distance = Math.min(
    distance,
    Math.max(streetReach, touchReach * (position.y - ground.height(position.x, position.z)))
   );
  // Facing a bank at eye height, the ground ahead is a step away. Leave it
  // at a useful pace all the same.
  if (out) distance = Math.max(distance, 10);
  // Stop just above that ground on the way in and at the ceiling on the way
  // out. Neither limit depends on the pivot, which a level view leaves far away.
  // A ray that rises to a hillside has no ceiling to reach. Without this its
  // negative limit left only the lower one, and any zoom in landed on the hill.
  const climb = dir.y < 0 ? Math.max(0, maxDistance - position.y) / (-dir.y * distance) : Infinity;
  const scale = clamp(factor, Math.min(1, nearest / distance), 1 + climb);
  const step = distance * (1 - scale);
  if (!step) return;
  const goal = position.clone().addScaledVector(dir, step);
  position.copy(goal);
  ground.constrain(position, false);
  // A shallow zoom along a façade moves horizontally. Enter a walk only
  // when descending towards open ground, not when inspecting a wall.
  if (!out && dir.y < -0.1 && position.y - ground.height(position.x, position.z) <= 2.3 && !ground.blocked)
   streetZoom(Math.atan2(axis.x, -axis.z));
  // Backing into a wall, rise along it instead: the way out is over the roof.
  if (out && ground.blocked) {
   position.y += Math.hypot(goal.x - position.x, goal.z - position.z);
   ground.constrain(position, false);
  }
  const seat = groundDistance(position, axis) ?? depth * scale;
  target.copy(position).addScaledVector(axis, clamp(seat, minDistance, maxDistance));
  wake();
 }
 function orient(theta: number, phi: number) {
  const offset = new Spherical(range(), phi, theta);
  position.setFromSpherical(offset).add(target);
  // On the ground, carry the pivot up with the camera so the view pitches in
  // place. Lifting the camera alone lengthens the range on every step, and a
  // tilt at street level then slides backwards instead of looking up.
  target.y += ground.constrain(position, false);
  camera.lookAt(target);
  wake();
 }
 function rotate(turn: number, tilt: number) {
  const {theta, phi} = pose();
  const level = Math.max(phi, Math.PI / 2 - 0.01),
   past = phi + tilt - level;
  orient(theta + turn, clamp(phi + tilt, 0.0001, level));
  // Level with the pivot is not the ground when the pivot is far away or on
  // higher ground. Once the view is level, the rest of the gesture lowers the
  // camera and its pivot together until it stands on the ground.
  const room = position.y - ground.rest;
  if (past > 0 && room > 0) {
   const drop = Math.min(room, past * (2 * room + 5));
   position.y -= drop;
   target.y -= drop;
  }
 }
 let motion: {start: number; theta: number; phi: number; turn: number; tilt: number} | undefined;
 const speed = new Vector2();
 function begin() {
  speed.set(0, 0);
  motion = undefined;
  interrupt();
 }
 function animateTo(heading: number, pitch: number) {
  const {theta, phi} = pose();
  motion = {start: performance.now(), theta, phi, turn: wrap(heading - theta), tilt: pitch - phi};
  wake();
 }
 function update(now: number, dt: number) {
  if (motion) {
   const f = matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 1
    : MathUtils.smoothstep(now - motion.start, 0, 420);
   orient(motion.theta + motion.turn * f, motion.phi + motion.tilt * f);
   if (f === 1) motion = undefined;
  } else if (!points.size && speed.length() > 12) {
   const start = center();
   pan(start, start.clone().addScaledVector(speed, dt));
   speed.multiplyScalar(Math.exp(-9 * dt));
  }
 }
 const points = new Map<number, Point>();
 let origin = new Vector2(),
  startTime = 0,
  lastMove = 0;
 let mode: 'pending' | 'pan' | 'orbit' | 'quickZoom' | 'pair' | 'tilt' | 'pinch' | 'resume' | 'ignore' = 'pending';
 // A pan picked up after a pinch never glides: lifting two fingers is not a flick.
 let glide = true;
 let tap: {time: number; at: Point} | undefined;
 let lastTouch = -Infinity,
  quickDragged = false;
 let pendingPair = 0;
 let initial: ReturnType<typeof pair>, previous: ReturnType<typeof pair>, twistPivot: Vector3 | undefined;
 function pair() {
  const [a, b] = points.values(),
   span = b.clone().sub(a);
  return {mid: a.clone().lerp(b, 0.5), distance: Math.max(1, span.length()), angle: span.angle()};
 }
 function twoFingers() {
  pendingPair = 0;
  const next = pair();
  const dy = next.mid.y - initial.mid.y;
  const angle = wrap(next.angle - initial.angle);
  const spread = Math.abs(next.distance - initial.distance);
  // Fingers close together turn through a large angle for a small slip, and a
  // pinch always turns a little. Ask for a clearer twist in both cases.
  const twistThreshold =
   Math.max(mode === 'pair' ? 0.14 : 0.12, 12 / Math.min(initial.distance, next.distance)) +
   0.4 * Math.abs(Math.log(next.distance / initial.distance));
  // Wait for a clear intent before applying tilt, twist or pinch. Pointer
  // events arrive separately even when both fingers move in parallel.
  if (mode === 'pair') {
   if (
    Math.abs(dy) > 8 &&
    Math.abs(dy) > Math.abs(next.mid.x - initial.mid.x) * 1.5 &&
    spread < Math.abs(dy) &&
    Math.abs(angle) < twistThreshold
   )
    mode = 'tilt';
   else if (spread > 10 || Math.abs(angle) > twistThreshold || Math.abs(next.mid.x - initial.mid.x) > 10)
    mode = 'pinch';
   else return;
   // Consume the movement that revealed the intent, as for a twist. Applied
   // at once it jumps: a tenth of the zoom in one frame for fingers 100 px
   // apart. Keep what a large first move carries past it.
   const past = (from: number, to: number, slop: number) => from + clamp(to - from, -slop, slop);
   previous = {
    mid: new Vector2(past(initial.mid.x, next.mid.x, 10), past(initial.mid.y, next.mid.y, mode === 'tilt' ? 8 : 10)),
    distance: past(initial.distance, next.distance, 10),
    angle: next.angle
   };
  }
  if (mode === 'tilt') rotate(0, (previous.mid.y - next.mid.y) * touchTilt);
  else {
   let turn = wrap(next.angle - previous.angle);
   if (!twistPivot && Math.abs(angle) > twistThreshold) {
    // Consume the recognition angle once. Keep only motion past the
    // threshold, even if the browser delivered a large first move.
    turn = angle - Math.sign(angle) * twistThreshold;
    // Grab once so a twist over a slope never switches to another surface.
    // In the sky, use the current viewing distance as a virtual surface.
    const dir = direction(previous.mid);
    twistPivot = position.clone().addScaledVector(dir, groundDistance(position, dir) ?? range());
   }
   if (twistPivot) {
    // Rotate the entire camera rig around the grabbed point. Moving just
    // the camera would keep the centre of the screen fixed instead.
    position.sub(twistPivot).applyAxisAngle(camera.up, turn).add(twistPivot);
    target.sub(twistPivot).applyAxisAngle(camera.up, turn).add(twistPivot);
    target.y += ground.constrain(position, false);
    camera.lookAt(target);
    wake();
   }
   if (previous.distance !== next.distance) zoom(previous.mid, previous.distance / next.distance, true);
   if (!previous.mid.equals(next.mid)) pan(previous.mid, next.mid);
  }
  previous = next;
 }
 function reset() {
  cancelAnimationFrame(pendingPair);
  pendingPair = 0;
  points.clear();
  speed.set(0, 0);
  motion = undefined;
  tap = undefined;
  mode = 'pending';
 }
 canvas.style.touchAction = 'none';
 canvas.addEventListener('contextmenu', e => e.preventDefault());
 canvas.addEventListener('pointerdown', e => {
  if (!controls.enabled || points.size >= 2 || ![0, 2].includes(e.button)) return;
  begin();
  canvas.setPointerCapture(e.pointerId);
  const p = point(e);
  points.set(e.pointerId, p);
  if (points.size === 2) {
   initial = previous = pair();
   twistPivot = undefined;
   mode = 'pair';
   tap = undefined;
   return;
  }
  startTime = lastMove = e.timeStamp;
  origin = p;
  quickDragged = false;
  glide = true;
  const orbit = e.button === 2 || (e.pointerType === 'mouse' && e.altKey);
  mode = orbit
   ? 'orbit'
   : e.pointerType === 'touch' && tap && startTime - tap.time < 330 && tap.at.distanceTo(p) < 30
     ? 'quickZoom'
     : 'pending';
  tap = undefined;
 });
 canvas.addEventListener('pointermove', e => {
  const old = points.get(e.pointerId);
  if (!old || !controls.enabled || mode === 'ignore') return;
  const p = point(e);
  if (points.size === 1 && mode === 'pending') {
   if (origin.distanceTo(p) < (e.pointerType === 'touch' ? 5 : 2)) return;
   mode = 'pan';
  }
  if (mode === 'resume') {
   if (origin.distanceTo(p) < resumeSlop) return;
   // Start the drag from here, so the slop is not applied in one step.
   mode = 'pan';
   glide = false;
   lastMove = e.timeStamp;
   points.set(e.pointerId, p);
   return;
  }
  points.set(e.pointerId, p);
  if (points.size === 2) {
   if (!pendingPair) pendingPair = requestAnimationFrame(twoFingers);
   return;
  }
  const delta = p.clone().sub(old);
  if (mode === 'orbit') rotate(-delta.x * 0.006, -delta.y * 0.005);
  if (mode === 'quickZoom') {
   if (origin.distanceTo(p) > 5) quickDragged = true;
   if (quickDragged) zoom(origin, Math.exp(-delta.y * quickZoomRate), true);
  }
  if (mode === 'pan') {
   pan(old, p);
   if (glide) speed.lerp(delta.multiplyScalar(1000 / Math.max(8, e.timeStamp - lastMove)), 0.45).clampLength(0, 1500);
   lastMove = e.timeStamp;
  }
 });
 canvas.addEventListener('pointerup', e => {
  if (pendingPair) {
   cancelAnimationFrame(pendingPair);
   twoFingers();
  }
  if (!points.delete(e.pointerId)) return;
  if (e.pointerType === 'touch') lastTouch = e.timeStamp;
  const short = e.timeStamp - startTime < 350;
  if (points.size) {
   if (mode === 'pair' && short) {
    zoom(initial.mid, 2, true);
    mode = 'ignore';
    return;
   }
   // The other finger carries on as a drag once it clearly moves again.
   mode = 'resume';
   [origin] = points.values();
   speed.set(0, 0);
   return;
  }
  if (mode === 'pending' && short && e.pointerType === 'touch') tap = {time: e.timeStamp, at: origin};
  if (mode === 'quickZoom' && short && !quickDragged) zoom(origin, 0.5, true);
  if (mode === 'pan') {
   if (
    e.timeStamp - lastMove > 75 ||
    (e.pointerType === 'touch' && speed.length() < glideSpeed) ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
   )
    speed.set(0, 0);
   wake();
  }
 });
 for (const type of ['lostpointercapture', 'pointercancel'] as const)
  canvas.addEventListener(type, e => {
   if (points.has(e.pointerId)) reset();
  });
 window.addEventListener('blur', reset);
 canvas.addEventListener('dblclick', e => {
  if (!controls.enabled || e.timeStamp - lastTouch < 600) return;
  begin();
  zoom(point(e), e.altKey ? 2 : 0.5);
 });
 // Trackpad swipes and mouse wheels share the wheel API, and no browser says
 // which device sent an event. Keep the choice stable through a burst,
 // including its small momentum events.
 // macOS reports a notched wheel in pixels, like a trackpad. Its slowest notch
 // is always this exact value and faster ones are fractions, where a trackpad
 // sends whole pixels and usually some sideways movement.
 const notch = 4.000244140625;
 let lastWheel = -Infinity,
  swipe = false,
  mouse = false;
 canvas.addEventListener(
  'wheel',
  e => {
   if (!controls.enabled) return;
   e.preventDefault();
   begin();
   const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
   if (e.deltaMode === 0 && !e.deltaX && (Math.abs(delta) === notch || (mouse && !Number.isInteger(delta)))) {
    mouse = true;
    swipe = false;
   } else if (e.timeStamp - lastWheel > 180) {
    mouse = false;
    swipe = e.deltaMode === 0 && (!!e.deltaX || Math.abs(delta) < 50 || !Number.isInteger(delta));
   }
   lastWheel = e.timeStamp;
   if (e.shiftKey) rotate(0, (delta || e.deltaX) * 0.004);
   else if (e.ctrlKey || mouse) zoom(point(e), Math.exp(clamp(delta * 0.01, -1, 1)));
   else if (swipe) pan(center(), center().sub(new Vector2(e.deltaX, delta)));
   else zoom(point(e), Math.exp(clamp(delta * 0.0018, -1, 1)));
  },
  {passive: false}
 );
 let rotation = 0,
  scale = 1;
 for (const type of ['gesturestart', 'gesturechange'] as const) {
  canvas.addEventListener(
   type,
   event => {
    if (!controls.enabled || points.size) return;
    const e = event as MouseEvent & {rotation: number; scale: number};
    e.preventDefault();
    begin();
    if (type === 'gesturechange') {
     rotate(((e.rotation - rotation) * Math.PI) / 180, 0);
     zoom(point(e), scale / e.scale);
    }
    rotation = e.rotation;
    scale = e.scale;
   },
   {passive: false}
  );
 }
 window.addEventListener('keydown', e => {
  if (!controls.enabled || e.ctrlKey || e.metaKey || (e.target as Element).closest('input,select,textarea,dialog'))
   return;
  const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
  const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
  // Option with the left and right arrows turns the map, as in Apple Maps.
  if (e.altKey ? !dx : !dx && !dy && !['+', '=', '-'].includes(e.key)) return;
  e.preventDefault();
  begin();
  if (e.altKey) rotate(dx * 0.12, 0);
  else if (!dx && !dy) zoom(center(), e.key === '-' ? 1.25 : 0.8);
  else if (e.shiftKey) rotate(dx * 0.12, -dy * 0.1);
  else pan(center(), center().sub(new Vector2(dx * 60, dy * 60)));
 });
 return {
  update,
  sync,
  reset,
  get quickZoom() {
   return mode === 'quickZoom';
  }
 };
}
