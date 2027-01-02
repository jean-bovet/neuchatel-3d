import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {defineConfig, parseAst} from 'vite';
import sharp from 'sharp';

// Preserve directive lines and the leading/trailing newlines used by Three's includes.
function compactShader(source) {
 return source
  .split('\n')
  .map(line => {
   const text = line.trim();
   if (text.startsWith('#') && !/^#(?:if|elif)\s/.test(text)) return text;
   return text
    .replace(/\/\/.*$/, '')
    .replace(/ *([(),;{}=<>*?:\[\]]) */g, '$1')
    .replace(/(?<=[\w.)\]]) +([+-]) +(?=[\w.(])/g, '$1')
    .replace(/\b(\d+)\.0\b/g, '$1.')
    .replace(/(?<=[\w.)\]]) *\/ *(?=[\w.(])/g, '/');
  })
  .join('\n')
  .replace(/^(?!#)([^\n]*[;{},(])\n+(?=[^#\n])/gm, '$1');
}

let phoneDetail = false;
let fronts;
// Three embeds the SMAA area lookup table in the pass. Keep it inline so
// antialiasing never needs another request. Every channel is shader data.
// The version of the What's new list, for the welcome note: the number of
// entries, and the number it had when its newest highlight was added.
const news = JSON.parse(readFileSync('public/whats-new.json', 'utf8'));
const newestHighlight = news.findIndex(entry => entry.highlight);
const newsVersion = [news.length, newestHighlight < 0 ? 0 : news.length - newestHighlight];
export default defineConfig({
 define: {'import.meta.env.NEWS': JSON.stringify(newsVersion)},
 build: {
  minify: 'terser',
  terserOptions: {ecma: 2022, module: true, compress: {passes: 3}},
  // The historical sources and the map of finished buildings are pages of
  // their own, opened without the 3D city.
  // With two pages the polyfill would be a shared file, one more request at
  // startup. It only serves <link rel="modulepreload"> in the HTML, which the
  // viewer does not use: lazy code finds its own fallback.
  modulePreload: {polyfill: false},
  rollupOptions: {input: ['index.html', 'sources.html', 'buildings.html']}
 },
 // Agent worktrees live inside the checkout. Without this, creating or
 // removing one reloads every open development page.
 server: {watch: {ignored: ['**/.claude/**']}},
 plugins: [
  {
   // Vite needs literal glob patterns. Derive both halves from one list,
   // leaving the full registry in development and in the archive builder.
   name: 'near-places',
   apply: 'build',
   enforce: 'pre',
   config() {
    fronts = JSON.parse(readFileSync('.generated/fronts.json', 'utf8'));
    return {define: {'import.meta.env.DEFERRED_FRONTS': JSON.stringify(fronts)}};
   },
   transform(code, id) {
    if (!/\/src\/places\/(index|nearPlaces)\.ts$/.test(id)) return;
    const near = JSON.parse(readFileSync(join(dirname(id), 'near.json'), 'utf8'));
    const paths = [...near, ...Object.keys(fronts)].map(name => './' + name + '-place.ts');
    const pattern = id.endsWith('/index.ts') ? ['./*-place.ts', ...paths.map(path => '!' + path)] : paths;
    const glob = "'./*-place.ts'";
    if (!code.includes(glob)) throw Error('Missing place registry glob in ' + id);
    return {code: code.replace(glob, JSON.stringify(pattern)), map: null};
   }
  },
  {
   // The viewer never imports or exports Three scenes as JSON. This includes
   // implicit toJSON calls during cloning. Recheck with instrumented methods
   // before extending this list or updating Three (issue #195).
   name: 'unused-three-json',
   apply: 'build',
   enforce: 'pre',
   buildEnd(error) {
    if (!error && !Array.from(this.getModuleIds()).some(id => id.endsWith('/three/build/three.core.js')))
     throw Error('Three JSON audit could not find three.core.js. Check the Three version and repeat the audit.');
   },
   transform(source, id) {
    if (!id.endsWith('/three/build/three.core.js')) return;
    const {version} = JSON.parse(readFileSync(join(dirname(id), '../package.json'), 'utf8'));
    if (version !== '0.182.0') throw Error(`Three JSON audit requires 0.182.0, found ${version}. Repeat the audit.`);
    const both = `Box3 Sphere Curve EllipseCurve CatmullRomCurve3 CubicBezierCurve CubicBezierCurve3
     LineCurve LineCurve3 QuadraticBezierCurve QuadraticBezierCurve3 SplineCurve CurvePath Path Shape`;
    const exports = `Quaternion Source Texture Object3D Color Material BufferAttribute BufferGeometry ShaderMaterial
     PerspectiveCamera FogExp2 Scene LOD InstancedBufferAttribute DepthTexture ExtrudeGeometry ShapeGeometry
     TubeGeometry Light HemisphereLight LightShadow OrthographicCamera DirectionalLight InstancedBufferGeometry`;
    const factories = `BoxGeometry CircleGeometry CylinderGeometry ConeGeometry PolyhedronGeometry DodecahedronGeometry
     ExtrudeGeometry IcosahedronGeometry LatheGeometry OctahedronGeometry PlaneGeometry RingGeometry ShapeGeometry
     SphereGeometry TorusGeometry TubeGeometry`;
    const audited = new Set([
     ...`${both} ${exports}`.split(/\s+/).map(name => name + '.toJSON'),
     ...both.split(/\s+/).map(name => name + '.fromJSON'),
     ...factories.split(/\s+/).map(name => name + '.static.fromJSON')
    ]);
    const cuts = [];
    let total = 0;
    for (const node of parseAst(source).body) {
     if (node.type !== 'ClassDeclaration') continue;
     for (const method of node.body.body) {
      if (method.type !== 'MethodDefinition' || !['toJSON', 'fromJSON'].includes(method.key.name)) continue;
      total++;
      const key = node.id.name + (method.static ? '.static.' : '.') + method.key.name;
      if (audited.delete(key)) cuts.push(method);
     }
    }
    if (total !== 86 || cuts.length !== 70 || audited.size)
     throw Error(`Three JSON audit expected 70 of 86 methods, matched ${cuts.length} of ${total}. Repeat the audit.`);
    for (const {start, end} of cuts.reverse()) source = source.slice(0, start) + source.slice(end);
    return source;
   }
  },
  {
   // No viewer path starts a WebXR session. Pin the entire module so both
   // the manager inventory and its renderer call sites must be re-audited.
   name: 'unused-three-xr',
   apply: 'build',
   enforce: 'pre',
   buildEnd(error) {
    if (!error && !Array.from(this.getModuleIds()).some(id => id.endsWith('/three/build/three.module.js')))
     throw Error('Three XR audit could not find three.module.js. Repeat the audit.');
   },
   transform(source, id) {
    if (!id.endsWith('/three/build/three.module.js')) return;
    const {version} = JSON.parse(readFileSync(join(dirname(id), '../package.json'), 'utf8'));
    if (version !== '0.182.0') throw Error(`Three XR audit requires 0.182.0, found ${version}. Repeat the audit.`);
    const digest = createHash('sha256').update(source.replaceAll('\r\n', '\n')).digest('hex');
    if (digest !== 'd835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f')
     throw Error('Three XR manager or renderer source changed. Repeat the audit.');
    const manager = parseAst(source).body.find(
     node => node.type === 'ClassDeclaration' && node.id.name === 'WebXRManager'
    );
    // Keep all three inactive cameras. Their UUIDs consume random numbers
    // before GTAO seeds its noise texture, even without an XR session.
    return (
     source.slice(0, manager.body.start) +
     `{
     constructor() {
      super();
      new PerspectiveCamera();
      new PerspectiveCamera();
      const camera = new ArrayCamera();
      this.getCamera = () => camera;
     }
     cameraAutoUpdate = true;
     enabled = false;
     isPresenting = false;
     getEnvironmentBlendMode() {}
     setAnimationLoop() {}
     dispose() {}
    }` +
     source.slice(manager.end)
    );
   }
  },
  {
   // Keep the survey and paint table readable in development. In the bundle
   // store hundredths in base 36, preserving each row's optional columns.
   name: 'compact-crossings',
   apply: 'build',
   enforce: 'pre',
   transform(source, id) {
    if (!id.endsWith('/src/roads/crossingData.ts')) return;
    const rows = JSON.parse(source.slice(source.indexOf('=') + 1).replace(/;\s*$/, ''));
    const encode = value => {
     const n = Math.round(value * 100);
     if (!Number.isSafeInteger(n) || !Object.is(value, n / 100))
      throw Error('Crossing value cannot be stored exactly: ' + value);
     return Object.is(n, -0) ? '-0' : n.toString(36);
    };
    const packed = rows.map(row => row.map(encode).join(',')).join(';');
    return `export const zebras = "${packed}".split(';').map(row => row.split(',').map(n => parseInt(n, 36) / 100));`;
   }
  },
  {
   // Group similar values for gzip. Empty stage and area index -1 mean absent.
   name: 'compact-camera-list',
   apply: 'build',
   enforce: 'post',
   transform(_, id) {
    if (!id.endsWith('/src/stages.json')) return;
    const views = JSON.parse(readFileSync(id, 'utf8'));
    const areas = [...new Set(views.map(v => v.area).filter(a => a != null))];
    const rows = views.map(v => {
     const row = [v.id, v.name, ...v.eye, ...v.target, v.fov, v.hour, areas.indexOf(v.area), v.stage ?? ''];
     if (row.length !== 12 || row.some(x => /[|;]/.test(x) || Object.is(x, -0)))
      throw Error('Cannot pack camera exactly: ' + v.id);
     return row;
    });
    const columns = rows[0].map((_, i) => rows.map(row => row[i]).join('|')).join(';');
    return `const areas = ${JSON.stringify(areas)};
     const columns = ${JSON.stringify(columns)}.split(';').map(column => column.split('|'));
     export default columns[0].map((id,k) => {
      const [,name,x,y,z,a,b,c,fov,hour,index,stage] = columns.map(column => column[k]);
      return {id,...(areas[index] ? {area:areas[index]} : {}),name,eye:[+x,+y,+z],target:[+a,+b,+c],
       fov:+fov,hour:+hour,...(stage ? {stage:+stage} : {})}
     })`;
   }
  },
  {
   // Pack literal translations by language after Vite strips the types.
   // Leave the imported neighbourhood messages and lookup logic in place.
   name: 'compact-messages',
   apply: 'build',
   enforce: 'post',
   transform(source, id) {
    if (!id.endsWith('/src/app/locale.ts')) return;
    const table = parseAst(source)
     .body.flatMap(node => node.declaration?.declarations ?? [])
     .find(node => node.id.name === 'messages')?.init;
    const [spread, ...entries] = table?.properties ?? [];
    if (spread?.type !== 'SpreadElement' || !entries.length) throw Error('Unexpected messages table');
    const rows = entries.map(entry => {
     const key = entry.key?.type === 'Identifier' ? entry.key.name : entry.key?.value;
     const row = [key, ...(entry.value?.elements ?? []).map(item => item?.value)];
     if (
      entry.computed ||
      key === '__proto__' ||
      row.length !== 4 ||
      row.some(value => typeof value !== 'string' || value.includes('|'))
     )
      throw Error('Cannot pack message exactly: ' + key);
     return row;
    });
    const columns = rows[0].map((_, i) => rows.map(row => row[i]).join('|'));
    return (
     source.slice(0, entries[0].start) +
     `...(() => {
      const [keys, fr, de, it] = ${JSON.stringify(columns)}.map(column => column.split('|'));
      return Object.fromEntries(keys.map((key,i) => [key,[fr[i],de[i],it[i]]]));
     })()` +
     source.slice(entries.at(-1).end)
    );
   }
  },
  {
   // Vite emits workers before tree shaking, even from a disabled branch.
   name: 'optional-phone-detail',
   apply: 'build',
   enforce: 'pre',
   configResolved(config) {
    phoneDetail = config.env.VITE_PHONE_DETAIL === '1';
   },
   load(id) {
    if (!phoneDetail && id.endsWith('/places/shared/phoneDetail.ts')) return 'export const phoneDetail=undefined';
   }
  },
  {
   name: 'three-shaders',
   apply: 'build',
   enforce: 'pre',
   async transform(code, id) {
    // Accept only simple shader substitutions. Leave nested templates,
    // escaped strings and exact-match replacement patterns untouched.
    if (id.includes('/src/') && id.endsWith('.ts')) {
     const literal =
      /(const (?:woodGrain|patinaNoise|patinaLeaf|patinaStone|fragmentDeclarations|wallColor|roofColor|glazing|groundCover|vegetatedGround|asphaltFinish|stoneFinish|courtFinish|crossingPaint|centreAsphalt|champOpening)\s*=\s*|\/\* glsl \*\/\s*|fragmentShader\s*[:=]\s*|\.replace\(\s*'#include <\w+>',\s*)`((?:[^`$\\]|\$\{(?:\w+|tint\(0x[\da-f]+\)|(?:roulant|ouest)Opening\(true\))\})*)`/g;
     return {
      code: code.replace(literal, (_, prefix, source) => prefix + '`' + compactShader(source) + '`'),
      map: null
     };
    }
    if (
     id.endsWith('/three/build/three.module.js') ||
     id.includes('/three/examples/jsm/shaders/') ||
     id.endsWith('/three/examples/jsm/objects/Sky.js') ||
     id.endsWith('/postprocessing/UnrealBloomPass.js')
    ) {
     // Three exports the complete shaders as const vertex$N / fragment$N.
     const chunks = code.replace(
      /^((?:var \w+|const (?:vertex|fragment)(?:\$\d+)?) = )(".*\\n.*");$/gm,
      (_, prefix, value) => prefix + JSON.stringify(compactShader(JSON.parse(value))) + ';'
     );
     return {
      code: chunks.replace(/\/\* glsl \*\/`([^`]*)`/g, (match, source) =>
       source.includes('${') ? match : '`' + compactShader(source) + '`'
      ),
      map: null
     };
    }
    if (!id.endsWith('/postprocessing/SMAAPass.js')) return;
    const png = code.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
    if (!png) return;
    try {
     const original = sharp(Buffer.from(png[1], 'base64'));
     const webp = await original.clone().webp({lossless: true, effort: 6}).toBuffer();
     const decoded = sharp(webp);
     const a = await original.raw().toBuffer({resolveWithObject: true});
     const b = await decoded.raw().toBuffer({resolveWithObject: true});
     if (a.info.width !== b.info.width || a.info.height !== b.info.height || !a.data.equals(b.data))
      throw Error('SMAA pixel mismatch');
     const uri = 'data:image/webp;base64,' + webp.toString('base64');
     if (uri.length < png[0].length) return {code: code.replace(png[0], uri), map: null};
    } catch (error) {
     this.warn('Keeping original SMAA texture: ' + error.message);
    }
   }
  }
 ]
});
