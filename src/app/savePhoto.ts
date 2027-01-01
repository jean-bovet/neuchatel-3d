import * as THREE from 'three';
import type {createRenderPipeline} from '../rendering/renderPipeline';
import type {createWater} from '../rendering/water';
import {t} from './locale';
import {busCredit, timetableSource, touch} from './page';

// Draw one large frame, write the credits on it and download it.
// before() prepares the full detail and returns the regional credits.
export function savePhoto(
 renderer: THREE.WebGLRenderer,
 pipeline: ReturnType<typeof createRenderPipeline>,
 water: ReturnType<typeof createWater>,
 before: () => string,
 after: () => void,
 year: () => number | undefined
) {
 document.querySelector<HTMLButtonElement>('#capture')!.onclick = () => {
  const regionalCredits = before();
  const size = renderer.getSize(new THREE.Vector2()),
   ratio = renderer.getPixelRatio(),
   reflectionSize = water.getRenderTarget().width;
  try {
   const edge = touch ? 2560 : 3840,
    pixels = touch ? 4000000 : 3840 * 2160;
   const scale = Math.min(edge / Math.max(size.x, size.y), Math.sqrt(pixels / (size.x * size.y)));
   const width = Math.floor(size.x * scale),
    height = Math.floor(size.y * scale);
   renderer.setDrawingBufferSize(width, height, 1);
   pipeline.resize(width, height, 1);
   const reflectionEdge = touch ? 1024 : 2048;
   water.getRenderTarget().setSize(reflectionEdge, reflectionEdge);
   pipeline.render();
   const image = document.createElement('canvas');
   image.width = renderer.domElement.width;
   image.height = renderer.domElement.height;
   const ctx = image.getContext('2d')!;
   ctx.drawImage(renderer.domElement, 0, 0);
   ctx.font = '18px sans-serif';
   ctx.fillStyle = '#ffffff';
   ctx.shadowColor = '#000000';
   ctx.shadowBlur = 5;
   let y = image.height - 24;
   const credit = (text: string, spacing: number) => {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
     const candidate = line ? `${line} ${word}` : word;
     if (line && ctx.measureText(candidate).width > image.width - 56) {
      lines.push(line);
      line = word;
     } else line = candidate;
    }
    lines.push(line);
    for (const row of lines.reverse()) {
     ctx.fillText(row, 28, y);
     y -= spacing;
    }
   };
   const historical = year();
   if (!historical) credit(`${busCredit} · ${timetableSource}`, 22);
   if (historical && historical < 1946)
    credit('Ostervald · © 2026 SITN – http://www.ne.ch/sitn · Wagner & Debes, Baedeker 1905', 22);
   if (historical)
    credit(
     `${historical} · ${t('Estimated reconstruction')} · Federal Statistical Office, Federal Register of Buildings and Dwellings · https://www.housing-stat.ch/fr/data/supply/public.html`,
     22
    );
   credit(
    `© swisstopo · Source: FOEN / BAFU, Forest mix rate NFI · ${t('© OpenStreetMap contributors')} (https://www.openstreetmap.org/copyright) · ${t('Sky: Poly Haven')} (CC0) · ${t('Château frieze adapted from Gabd')}, Wikimedia Commons, CC BY-SA 3.0 (creativecommons.org/licenses/by-sa/3.0/)`,
    22
   );
   ctx.font = '13px sans-serif';
   credit(regionalCredits.match(/Bundesamt[\s\S]*?(?=\n\nVertical|$)/)?.[0] || regionalCredits, 17);
   image.toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a');
    a.download = `neuchatel-${Date.now()}.png`;
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
   }, 'image/png');
  } finally {
   renderer.setDrawingBufferSize(size.x, size.y, ratio);
   pipeline.resize(size.x, size.y, ratio);
   water.getRenderTarget().setSize(reflectionSize, reflectionSize);
   after();
  }
 };
}
