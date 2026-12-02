import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { collectBatch } from './collection-core.mjs';
import { parseStations, parseWaqiStations, parseOpenAqStations } from '../.compiled/services/parser.js';

const directory = resolve('public/data');
await mkdir(directory, { recursive: true });

async function read(name, fallback) {
    try { return JSON.parse(await readFile(resolve(directory, name), 'utf8')); }
    catch { return fallback; }
}
async function atomic(name, value) {
    const path = resolve(directory, name);
    await writeFile(`${path}.tmp`, JSON.stringify(value));
    await rename(`${path}.tmp`, path);
}

const previous = await read('latest.json', { cities: [] });
const history = await read('history.json', { rows: [] });
const result = await collectBatch({ previous: previous.cities, history: history.rows });
await atomic('status.json', result.status);
if (result.status.successes) {
    await atomic('latest.json', result.latest);
    await atomic('history.json', result.history);
}

// Optional ground-station feeds (credentials stay strictly server/Actions-side).
const collectedStations = [];
const activeSources = [];
let stationPartial = false;
let stationFailure = false;
let configuredAny = false;

const key = process.env.DATA_GOV_API_KEY;
const resource = process.env.DATA_GOV_RESOURCE_ID;
if (key && resource && /^[a-f0-9-]{36}$/.test(resource) && process.env.DATA_GOV_TERMS_CONFIRMED === 'true') {
    configuredAny = true;
    try {
        const records = [];
        let total = Infinity;
        for (let page = 0; page < 4 && records.length < total; page++) {
            const url = new URL(`https://api.data.gov.in/resource/${resource}`);
            url.search = new URLSearchParams({ 'api-key': key, format: 'json', limit: '1000', offset: String(page * 1000) }).toString();
            const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
            if (!response.ok) throw Error('CPCB source unavailable.');
            const raw = await response.json();
            if (!Array.isArray(raw.records) || !Number.isFinite(Number(raw.total))) throw Error('Invalid CPCB response.');
            records.push(...raw.records);
            total = Number(raw.total);
            if (!raw.records.length) break;
        }
        const stations = parseStations({ records });
        if (!stations.length) throw Error('No valid CPCB stations.');
        if (records.length < total) stationPartial = true;
        collectedStations.push(...stations);
        activeSources.push('CPCB');
    } catch {
        stationFailure = true;
        console.warn('CPCB station collection failed.');
    }
}

const waqiToken = process.env.WAQI_TOKEN;
if (waqiToken && waqiToken.trim()) {
    configuredAny = true;
    try {
        const boundsUrl = `https://api.waqi.info/map/bounds/?${new URLSearchParams({ latlng: '6.5,68.0,37.2,97.5', token: waqiToken.trim() })}`;
        const response = await fetch(boundsUrl, { signal: AbortSignal.timeout(20000) });
        if (!response.ok) throw Error('WAQI unavailable.');
        const stations = parseWaqiStations(await response.json());
        // Fetch detailed nearest station feed for Srinagar & Baramulla when available.
        for (const [lat, lon] of [[34.0837, 74.7973], [34.209, 74.343]]) {
            try {
                const geoUrl = `https://api.waqi.info/feed/geo:${lat};${lon}/?${new URLSearchParams({ token: waqiToken.trim() })}`;
                const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(15000) });
                if (geoRes.ok) {
                    const detailed = parseWaqiStations(await geoRes.json());
                    for (const st of detailed) {
                        const existingIdx = stations.findIndex(s => Math.abs(s.lat - st.lat) < 0.01 && Math.abs(s.lon - st.lon) < 0.01);
                        if (existingIdx >= 0) {
                            stations[existingIdx] = {
                                ...stations[existingIdx],
                                ...st,
                                pollutants: { ...stations[existingIdx].pollutants, ...st.pollutants },
                            };
                        } else {
                            stations.push(st);
                        }
                    }
                }
            } catch { /* fallback to bounds stations */ }
        }
        if (stations.length) {
            collectedStations.push(...stations);
            activeSources.push('WAQI');
        }
    } catch {
        stationFailure = true;
        console.warn('WAQI station collection failed.');
    }
}

const openAqKey = process.env.OPENAQ_API_KEY;
if (openAqKey && openAqKey.trim()) {
    configuredAny = true;
    try {
        const url = 'https://api.openaq.org/v3/locations?iso=IN&limit=500';
        const response = await fetch(url, {
            headers: { 'X-API-Key': openAqKey.trim() },
            signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) throw Error('OpenAQ unavailable.');
        const stations = parseOpenAqStations(await response.json());
        if (stations.length) {
            collectedStations.push(...stations);
            activeSources.push('OpenAQ');
        }
    } catch {
        stationFailure = true;
        console.warn('OpenAQ station collection failed.');
    }
}

if (!configuredAny) {
    const old = await read('official.json', { version: 1, stations: [] });
    await atomic('official.json', { ...old, status: 'not-configured' });
} else if (collectedStations.length) {
    await atomic('official.json', {
        version: 1,
        collectedAt: Date.now(),
        status: stationPartial ? 'partial' : stationFailure ? 'partial' : 'available',
        sources: activeSources,
        stations: collectedStations,
    });
} else {
    const old = await read('official.json', { version: 1, stations: [] });
    await atomic('official.json', { ...old, status: 'refresh-failed' });
    console.warn('Ground-station collection failed; previous station data preserved.');
}

console.log(`Collected ${result.status.successes} cities; ${result.status.failures.length} failures; ${collectedStations.length} stations (${activeSources.join(', ') || 'none'}).`);
if (!result.status.successes) process.exitCode = 1;
