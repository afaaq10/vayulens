import { DAY, HOUR, cities } from '../.compiled/domain.js';
import { airUrl } from '../.compiled/services/air.js';
import { parseAir, parseStored, validReading } from '../.compiled/services/parser.js';

export function mergeHistory(previous, additions, now) {
  const records = new Map();
  for (const row of [...previous,...additions]) {
    if (!validReading(row) || row.kind !== 'modelled' || row.source !== 'Open-Meteo / CAMS' || !cities.some(c => c.id === row.cityId) || !Number.isFinite(row.collectedAt) || row.collectedAt > now || row.time > now || row.time < now - 90*DAY) continue;
    // Preserve the first snapshot for a model time, not a revised forecast.
    const key = `${row.cityId}:${row.time}`;
    if (!records.has(key)) records.set(key,row);
  }
  return [...records.values()].sort((a,b) => a.time-b.time).slice(-24000);
}
export async function collectBatch({ previous = [], history = [], now = Date.now(), fetcher = fetch, locations = cities }) {
  const latest = new Map(previous.flatMap(v => { try { const d = parseStored(v); return [[d.city.id,d]]; } catch { return []; } }));
  const additions = [], failures = []; let successes = 0;
  for (const city of locations) {
    try {
      const response = await fetcher(airUrl(city), { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      const data = parseAir(await response.json(),city,now);
      if (data.current.time > now + HOUR || now - data.current.time > 12*HOUR) throw Error('Provider current timestamp is stale or future.');
      if (Object.values(data.current.values).every(v => v === null)) throw Error('No valid current values.');
      latest.set(city.id,data); successes++;
      if (data.current.time <= now) additions.push({ ...data.current, cityId:city.id, collectedAt:now, source:data.source, kind:data.kind });
    } catch (error) {
      // Never print request URLs (official provider keys may be URL parameters).
      failures.push({ cityId:city.id, message:error instanceof Error && /^HTTP \d+$/.test(error.message) ? error.message : 'Collection or validation failed.' });
    }
  }
  return { latest:{ version:1, cities:[...latest.values()] }, history:{ version:1, rows:mergeHistory(history,additions,now) }, status:{ version:1, attemptedAt:now, successes, failures, lastSuccessfulCollection:successes ? now : Math.max(0,...[...latest.values()].map(d => d.fetchedAt)) || null } };
}
