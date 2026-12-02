import test from 'node:test';
import assert from 'node:assert/strict';
import { cities, HOUR } from '../.compiled/domain.js';
import { payload } from './fixtures.mjs';
const storage=new Map();
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
test('service deduplicates requests, uses cache, and preserves fallback timestamps',async()=>{
  let calls=0, fail=false;
  const now=Math.floor(Date.now()/HOUR)*HOUR;
  globalThis.fetch=async url=>{if(String(url).includes('data/latest.json'))return {ok:true,json:async()=>({version:1,cities:[]})};calls++;if(fail)throw Error('offline');await new Promise(r=>setTimeout(r,10));return {ok:true,json:async()=>payload(now)};};
  const {loadAir}=await import('../.compiled/services/air.js');
  const [a,b]=await Promise.all([loadAir(cities[0]),loadAir(cities[0])]);
  assert.equal(calls,1);assert.deepEqual(a,b);
  const cached=await loadAir(cities[0]);assert.equal(cached.origin,'cache');assert.equal(calls,1);
  fail=true;const fallback=await loadAir(cities[0],true);assert.equal(fallback.origin,'cache');assert.ok(fallback.warning);assert.equal(fallback.data.fetchedAt,a.data.fetchedAt);
});
