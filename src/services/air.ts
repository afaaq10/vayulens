import { CACHE_TTL, STALE_AFTER, METRICS, cities, validCity, type AirData, type City, type StoredAir } from '../domain.js';
import { parseAir, parseStored } from './parser.js';
export const AIR_ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';
export function airUrl(city: City): string {
    return `${AIR_ENDPOINT}?${new URLSearchParams({ latitude: String(city.lat), longitude: String(city.lon), current: METRICS.join(','), hourly: METRICS.join(','), timezone: 'GMT', timeformat: 'unixtime', past_days: '1', forecast_days: '5', domains: 'cams_global' })}`;
}
export async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
    const timeout = AbortSignal.timeout(15000);
    const response = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    if (!response.ok)
        throw Error(response.status === 429 ? 'Provider rate limit reached. Try again later.' : `Data request failed (${response.status}).`);
    return response.json();
}
export function readLocal<T>(key: string, fallback: T): T { try {
    const value = localStorage.getItem(`vayulens:${key}`);
    return value ? JSON.parse(value) as T : fallback;
}
catch {
    return fallback;
} }
export function writeLocal(key: string, value: unknown) { try {
    localStorage.setItem(`vayulens:${key}`, JSON.stringify(value));
}
catch { /* Private mode and quotas must not break live data. */ } }
export function savedCities(key: string): City[] { const value = readLocal<unknown>(key, []); return Array.isArray(value) ? value.filter(validCity).slice(0, 12) : []; }
const memory = new Map<string, AirData>();
const pending = new Map<string, Promise<StoredAir>>();
const BASE = import.meta.env?.BASE_URL ?? '/';
const keyFor = (city: City) => `${city.lat.toFixed(3)},${city.lon.toFixed(3)}`;
let staticRequest: Promise<Map<string, AirData>> | undefined;
let staticRequestedAt = 0;
async function staticData(): Promise<Map<string, AirData>> {
    if (!staticRequest || Date.now() - staticRequestedAt > CACHE_TTL) {
        staticRequestedAt = Date.now();
        staticRequest = fetchJson(`${BASE}data/latest.json`).then(raw => {
            const list = (raw as {
                cities?: unknown[];
            }).cities;
            if (!Array.isArray(list) || list.length > 100)
                return new Map<string, AirData>();
            return new Map(list.flatMap(v => { try {
                const data = parseStored(v);
                return [[keyFor(data.city), data] as const];
            }
            catch {
                return [];
            } }));
        }).catch(() => new Map());
    }
    return staticRequest;
}
export async function loadAir(city: City, refresh = false): Promise<StoredAir> {
    if (!validCity(city))
        throw Error('Invalid location.');
    const key = keyFor(city);
    let cached = memory.get(key);
    if (!cached) {
        try {
            const c = parseStored(readLocal(`air:${key}`, null));
            if (keyFor(c.city) === key)
                cached = c;
        }
        catch { /* no validated cache */ }
    }
    const recent = (d: AirData, ttl: number) => Date.now() >= d.fetchedAt && Date.now() - d.fetchedAt < ttl && d.current.time <= Date.now() + 3600000 && Date.now() - d.current.time < STALE_AFTER;
    if (!refresh && cached && recent(cached, CACHE_TTL))
        return { data: { ...cached, city }, origin: 'cache' };
    const active = pending.get(key);
    if (active)
        return active;
    const request = (async (): Promise<StoredAir> => {
        const snapshot = (await staticData()).get(key);
        if (!refresh && snapshot && recent(snapshot, STALE_AFTER)) {
            memory.set(key, snapshot);
            return { data: { ...snapshot, city }, origin: 'static' };
        }
        try {
            const data = parseAir(await fetchJson(airUrl(city)), city);
            memory.set(key, data);
            if (memory.size > 24)
                memory.delete(memory.keys().next().value!);
            writeLocal(`air:${key}`, data);
            const keys = readLocal<unknown>('cache-keys', []);
            const order = [key, ...(Array.isArray(keys) ? keys.filter((k): k is string => typeof k === 'string' && k !== key) : [])];
            for (const old of order.slice(12)) {
                try {
                    localStorage.removeItem(`vayulens:air:${old}`);
                }
                catch { /* unavailable */ }
            }
            writeLocal('cache-keys', order.slice(0, 12));
            return { data, origin: 'network' };
        }
        catch (error) {
            const fallback = [cached, snapshot].filter((v): v is AirData => !!v).sort((a, b) => b.fetchedAt - a.fetchedAt)[0];
            if (fallback)
                return { data: { ...fallback, city }, origin: 'cache', warning: 'Refresh failed. Showing last-known model data; check its timestamp.' };
            throw error;
        }
    })();
    pending.set(key, request);
    try {
        return await request;
    }
    finally {
        pending.delete(key);
    }
}
export async function searchCities(query: string, signal: AbortSignal): Promise<City[]> {
    const local = cities.filter(c => `${c.name} ${c.state}`.toLowerCase().includes(query.toLowerCase()));
    if (query.trim().length < 3)
        return local;
    const raw = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name: query.trim().slice(0, 100), count: '12', language: 'en', countryCode: 'IN' })}`, signal) as {
        results?: unknown[];
    };
    if (raw.results !== undefined && !Array.isArray(raw.results))
        throw Error('Invalid search response.');
    const remote = (raw.results ?? []).flatMap(value => {
        if (!value || typeof value !== 'object')
            return [];
        const v = value as Record<string, unknown>;
        const city = { id: `geo-${v.id}`, name: v.name, state: v.admin1 ?? '', lat: v.latitude, lon: v.longitude };
        return v.country_code === 'IN' && validCity(city) ? [city] : [];
    });
    return [...local, ...remote.filter(c => !local.some(l => Math.abs(l.lat - c.lat) < 0.05 && Math.abs(l.lon - c.lon) < 0.05))].slice(0, 15);
}
