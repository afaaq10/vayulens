import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
// Dependency-free PNG icons; code-native branding, no external image or font.
function crc32(buffer) { let crc=0xffffffff; for (const byte of buffer) { crc^=byte; for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0); } return (crc^0xffffffff)>>>0; }
function chunk(type,data) { const name=Buffer.from(type), size=Buffer.alloc(4), crc=Buffer.alloc(4); size.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([name,data]))); return Buffer.concat([size,name,data,crc]); }
function icon(size) {
  const pixels=Buffer.alloc((size*3+1)*size);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) { const dx=x/size-.5,dy=y/size-.5,rad=Math.hypot(dx,dy); const ring=rad>.267&&rad<.313; const v=Math.abs(dy-(.15-Math.abs(dx)*1.33))<.03&&Math.abs(dx)<.19; const color=ring||v?[189,232,205]:[25,60,53]; const offset=y*(size*3+1)+1+x*3; color.forEach((c,i)=>pixels[offset+i]=c); }
  const header=Buffer.alloc(13); header.writeUInt32BE(size); header.writeUInt32BE(size,4); header[8]=8;header[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
for (const size of [192,512]) await writeFile(`dist/icon-${size}.png`,icon(size));
const assets=(await readdir('dist/assets')).filter(f=>/\.(js|css)$/.test(f)).map(f=>`assets/${f}`);
const shell=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png',...assets];
const digest=createHash('sha256'); for(const path of shell.filter(p=>p!=='./')) digest.update(await readFile(`dist/${path}`));
const version=digest.digest('hex').slice(0,12);
const sw=`const BASE=new URL('./',self.location.href);
const PREFIX='vayulens-'+encodeURIComponent(BASE.pathname)+'-';
const SHELL=PREFIX+'shell-${version}';
const DATA=PREFIX+'data-v1';
const DATA_FILES=['latest.json','history.json','official.json','status.json'].map(p=>new URL('data/'+p,BASE).href);
const FILES=${JSON.stringify(shell)}.map(p=>new URL(p,BASE).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX+'shell-')&&key!==SHELL)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const url=new URL(e.request.url);if(e.request.method!=='GET'||url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname))return;
if(DATA_FILES.includes(url.href)){e.respondWith((async()=>{const cache=await caches.open(DATA);try{const response=await fetch(e.request,{signal:AbortSignal.timeout(5000)});if(!response.ok)throw new Error('Static data unavailable');if(response.headers.get('content-type')?.includes('json'))await cache.put(e.request,response.clone());return response;}catch{return await cache.match(e.request)||new Response('{"error":"offline"}',{status:503,headers:{'Content-Type':'application/json'}});}})());return;}
if(e.request.mode==='navigate'){e.respondWith((async()=>{try{return await fetch(e.request);}catch{return await caches.match(new URL('index.html',BASE).href)||Response.error();}})());return;}
if(FILES.includes(url.href))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
`;
await writeFile('dist/sw.js',sw);
console.log(`Offline shell ${version}: ${shell.length} files. External APIs and map tiles excluded.`);
