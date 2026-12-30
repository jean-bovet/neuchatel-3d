import {t} from './locale';

/** Where the first draw of the city spends its time. Every call into the
 * graphics context is timed from the start of that step to the end of the
 * first frame; the context is then left exactly as it was. A browser may
 * finish earlier work inside a later call, so a figure names the call that
 * waited, which is not always the work that was slow. */
const kinds = ['Shaders', 'Textures', 'Geometry', 'Drawing', 'Other calls'];
const shaders =
 /^(create|delete|compile|attach|detach|link|validate|use)(Shader|Program)|^shaderSource|^get(Shader|Program|Active|Uniform|Attrib|FragData)|^uniformBlockBinding|^bindAttribLocation/;
const textures = /^(compressed|copy)?Tex(Sub)?Image|^texStorage|^generateMipmap|^createTexture/;
const geometry = /^buffer(Sub)?Data|^createBuffer/;
const drawing = /^draw(Arrays|Elements|RangeElements)|^clear$|^clearBuffer|^blitFramebuffer/;
const counted = /^(createProgram|createTexture|createBuffer|draw)/;
const kindOf = (name: string) =>
 shaders.test(name) ? 0 : textures.test(name) ? 1 : geometry.test(name) ? 2 : drawing.test(name) ? 3 : 4;

const spent = kinds.map(() => 0),
 made = kinds.map(() => 0);
let began = 0,
 frame = 0,
 ended = 0,
 early = 0,
 longest = 0,
 longestKind = 0;
let restore: (() => void) | undefined;

/** A test link, `?shaders=fresh`: every shader differs a little on each
 * load, so no cache holds it and the device prepares it from scratch, as
 * on its very first visit. The picture stays the same: a vertex moves by
 * a billionth of the view, and no pixel meets the added test. */
export const freshShaders = new URLSearchParams(location.search).get('shaders') === 'fresh';
export function prepareShadersFromScratch(gl: WebGLRenderingContext | WebGL2RenderingContext) {
 const salt = 1 + Math.floor(Math.random() * 9e5),
  source = gl.shaderSource,
  create = gl.createShader;
 // Asking the context for a shader's kind would make it wait for the
 // shaders before it, so the kind is noted when the shader is created.
 const vertices = new WeakSet<WebGLShader>();
 gl.createShader = function (type: GLenum) {
  const shader = create.call(gl, type);
  if (shader && type === gl.VERTEX_SHADER) vertices.add(shader);
  return shader;
 };
 gl.shaderSource = function (shader: WebGLShader, text: string) {
  const vertex = vertices.has(shader);
  // The shader's own main runs first, under another name.
  const at = text.startsWith('#version') ? text.indexOf('\n') + 1 : 0;
  const ending = vertex
   ? `gl_Position.x+=gl_Position.w*${(salt * 1e-12).toExponential(6)};`
   : `if(gl_FragCoord.x<-${1e6 + salt}.0)discard;`;
  source.call(
   gl,
   shader,
   text.slice(0, at) +
    '#define main freshMain\n' +
    text.slice(at) +
    `\n#undef main\nvoid main(){freshMain();${ending}}\n`
  );
 };
}

export function watchFirstDraw(gl: WebGLRenderingContext | WebGL2RenderingContext) {
 const target = gl as unknown as Record<string, unknown>,
  wrapped: (() => void)[] = [];
 for (const name in gl) {
  const call = target[name];
  if (typeof call !== 'function') continue;
  // The test link has already replaced one call: that one is put back.
  const replaced = Object.hasOwn(target, name);
  const kind = kindOf(name),
   counts = counted.test(name);
  try {
   target[name] = function (...values: unknown[]) {
    const start = performance.now();
    try {
     return call.apply(gl, values);
    } finally {
     const time = performance.now() - start;
     spent[kind] += time;
     if (counts) made[kind]++;
     if (time > longest) {
      longest = time;
      longestKind = kind;
     }
    }
   };
   wrapped.push(() => {
    if (replaced) target[name] = call;
    else delete target[name];
   });
  } catch {
   /* A context that refuses the wrapper is drawn unmeasured. */
  }
 }
 began = performance.now();
 restore = () => {
  for (const undo of wrapped) undo();
 };
}
/** Wait until the shader programs already asked for are ready, reporting
 * the share that is, from 0 to 1. Most browsers prepare them in the
 * background and can say so without waiting. Elsewhere every program reports
 * ready at once and the first frame prepares them, as it also does when none
 * has come ready for a while. */
export async function shadersReady(
 renderer: {info: {programs: unknown[] | null}; getContext(): {isContextLost(): boolean}},
 nextFrame: () => Promise<void>,
 report: (ready: number) => void
) {
 const programs = (renderer.info.programs ?? []) as {isReady(): boolean}[];
 let last = -1,
  since = performance.now();
 while (programs.length && !renderer.getContext().isContextLost()) {
  const ready = programs.filter(program => program.isReady()).length;
  report(ready / programs.length);
  if (ready === programs.length) break;
  if (ready !== last) {
   last = ready;
   since = performance.now();
  } else if (performance.now() - since > 8000) break;
  await nextFrame();
 }
}
/** The first frame starts: what came before was preparation and waiting. */
export function firstDrawFrame() {
 if (!restore || frame) return;
 frame = performance.now();
 early = spent.reduce((sum, time) => sum + time, 0);
}
export function firstDrawDone() {
 if (!restore) return;
 ended = performance.now();
 restore();
 restore = undefined;
}
export function firstDrawRows(duration: (ms: number) => string) {
 if (!ended || !frame) return [];
 const calls = spent.reduce((sum, time) => sum + time, 0);
 return [
  ['Before the frame', duration(Math.max(0, frame - began - early))],
  ...kinds.map((name, i) => [name, duration(spent[i]) + (i < 4 ? ' · ' + made[i].toLocaleString() : '')]),
  ['Scene work', duration(Math.max(0, ended - frame - (calls - early)))],
  ['Longest call', t(kinds[longestKind]) + ' · ' + duration(longest)],
  ...(freshShaders ? [['Shaders from scratch', 'On']] : [])
 ];
}
