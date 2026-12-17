import {readFileSync,writeFileSync} from 'node:fs';

// One committed file holds every limit. A check fails above its limit and
// reports when a limit has become loose enough to tighten.
const path='perf-budgets.json';
export const update=process.argv.includes('--update');
export const budgets=JSON.parse(readFileSync(path,'utf8'));
export const save=()=>writeFileSync(path,JSON.stringify(budgets,null,1)+'\n');
export const withHeadroom=(value,share)=>Math.ceil(value*(1+share));

// Vite adds a content hash to the files it emits under assets/.
export const stable=name=>name.startsWith('assets/')?name.replace(/-[\w-]{8}(?=\.\w+$)/,''):name;

const failures=[],loose=[];
/** Compare measured values with their limits, or record new limits. */
export function gate(section,measured,headroom,limits={}){
 if(update)return Object.fromEntries(Object.entries(measured).map(([key,value])=>[key,withHeadroom(value,headroom)]));
 for(const [key,value] of Object.entries(measured)){
  const limit=limits[key];
  if(limit===undefined)failures.push(`${section} · ${key}: ${value} has no budget`);
  else if(value>limit)failures.push(`${section} · ${key}: ${value} exceeds ${limit} (+${(100*(value/limit-1)).toFixed(1)} %)`);
  else if(value<limit*.9)loose.push(`${section} · ${key}: ${value} is well under ${limit}`);
 }
 for(const key of Object.keys(limits))
  if(!(key in measured))loose.push(`${section} · ${key}: budgeted but no longer present`);
 return limits;
}
export const fail=message=>failures.push(message);
export function report(name){
 if(update){save();console.log(name,'budgets recorded in',path);return;}
 for(const line of loose)console.log('Can tighten ·',line);
 if(loose.length)console.log('Tighten with: node scripts/'+name+'.mjs --update');
 if(failures.length){
  console.error(failures.join('\n'));
  console.error(`${failures.length} budget failure(s). Fix the regression, or record a justified new limit with --update.`);
  process.exitCode=1;
 }else console.log(name,'within budget');
}
