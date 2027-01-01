import {spawnSync} from 'node:child_process';
import {homedir} from 'node:os';
import {dissolve, landscape, short, shots as film} from './film-shots.mjs';

// Dissolve the clips of `record-flight.mjs --film` into one video:
//   node scripts/join-film.mjs ~/Movies/clips ~/Movies/neuchatel-film.mp4
// The folder holds one clip per shot, named after it (bird-spring.mp4, bird-summer.mp4, …).
// Add --short to join the clips of the tall Short instead, or --landscape for
// the film of seven shots (lake.mp4, quay.mp4, …).
const [folder, out] = process.argv
 .slice(2)
 .filter(path => !path.startsWith('--'))
 .map(path => path.replace(/^~(?=\/)/, homedir()));
const shots = process.argv.includes('--short') ? short : process.argv.includes('--landscape') ? landscape : film;
if (!folder || !out) {
 console.error('Give the folder of clips and the video to write');
 process.exit(1);
}
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const filters = [];
let last = '0:v',
 start = 0;
for (let i = 1; i < shots.length; i++) {
 const fade = shots[i - 1].fade ?? dissolve;
 start += shots[i - 1].seconds - fade;
 filters.push(`[${last}][${i}:v]xfade=transition=fade:duration=${fade}:offset=${start.toFixed(3)}[v${i}]`);
 last = 'v' + i;
}
filters.push(`[${last}]fade=t=in:st=0:d=0.6[film]`);
const {status, error} = spawnSync(
 ffmpeg,
 [
  ...['-y', '-loglevel', 'error'],
  ...shots.flatMap(s => ['-i', `${folder}/${s.id}.mp4`]),
  ...['-filter_complex', filters.join(';'), '-map', '[film]'],
  ...[
   '-c:v',
   'libx264',
   '-preset',
   'medium',
   '-crf',
   '18',
   '-pix_fmt',
   'yuv420p',
   '-movflags',
   '+faststart',
   '-an',
   out
  ]
 ],
 {stdio: 'inherit'}
);
if (error) throw error;
process.exit(status ?? 1);
