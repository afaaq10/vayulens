import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import vm from 'node:vm';
const worker=await readFile('dist/sw.js','utf8');
function harness(base='/') {
  const events={}, stores=new Map(), deleted=[],installed=[];
  const caches={
    open:async name=>{if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);return {addAll:async urls=>installed.push(...urls),put:async(request,response)=>store.set(request.url??request,response),match:async request=>store.get(request.url??request)};},
    keys:async()=>[...stores.keys()],delete:async key=>{deleted.push(key);return stores.delete(key);},match:async request=>{for(const store of stores.values()){const r=store.get(request.url??request);if(r)return r;}}
  };
  const context={self:{location:{href:`https://example.test${base}sw.js`},addEventListener:(name,fn)=>events[name]=fn,clients:{claim:async()=>{}}},URL,Response,AbortSignal,caches,fetch:async()=>{throw Error('offline');}};
  vm.runInNewContext(worker,context);
  async function life(name){let pending;events[name]({waitUntil:p=>pending=p});await pending;}
  function request(url,mode='cors'){let response;events.fetch({request:{url,method:'GET',mode},respondWith:p=>response=p});return response;}
  return {context,events,stores,deleted,installed,life,request,caches};
}
test('manifest icons have correct PNG sizes and safe relative scope',async()=>{const manifest=JSON.parse(await readFile('dist/manifest.webmanifest','utf8'));assert.equal(manifest.scope,'./');assert.equal(manifest.start_url.startsWith('./'),true);for(const size of [192,512]){const png=await readFile(`dist/icon-${size}.png`);assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);}});
test('offline installation includes all real shell assets within project scope',async()=>{const h=harness('/vayulens/');await h.life('install');assert.ok(h.installed.length>=10);assert.ok(h.installed.every(url=>url.startsWith('https://example.test/vayulens/')));for(const url of h.installed){const relative=new URL(url).pathname.replace('/vayulens/','')||'index.html';await access(`dist/${relative}`);}});
test('activation removes only old caches for its own scope',async()=>{const h=harness('/vayulens/');h.stores.set('vayulens-%2Fvayulens%2F-shell-old',new Map());h.stores.set('vayulens-%2F-shell-other',new Map());await h.life('activate');assert.deepEqual(h.deleted,['vayulens-%2Fvayulens%2F-shell-old']);});
test('external APIs, map tiles and arbitrary data URLs are never intercepted',()=>{const h=harness();assert.equal(h.request('https://tile.openstreetmap.org/3/4/5.png'),undefined);assert.equal(h.request('https://air-quality-api.open-meteo.com/v1/air-quality'),undefined);assert.equal(h.request('https://example.test/data/unknown.json'),undefined);});
test('same-origin data failures fall back without altering timestamps',async()=>{const h=harness();const cached=new Response(JSON.stringify({fetchedAt:123}),{headers:{'Content-Type':'application/json'}});const cache=await h.caches.open('vayulens-%2F-data-v1');await cache.put('https://example.test/data/latest.json',cached);assert.deepEqual(await (await h.request('https://example.test/data/latest.json')).json(),{fetchedAt:123});});
test('uncached offline data returns explicit 503 and navigation returns shell',async()=>{const h=harness('/vayulens/');assert.equal((await h.request('https://example.test/vayulens/data/latest.json')).status,503);const cache=await h.caches.open('test-shell');await cache.put('https://example.test/vayulens/index.html',new Response('offline shell'));assert.equal(await (await h.request('https://example.test/vayulens/','navigate')).text(),'offline shell');});
