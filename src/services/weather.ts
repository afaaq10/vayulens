import type { City } from '../domain.js';
import { fetchJson, readLocal, writeLocal } from './air.js';

export interface WeatherCurrent {
    temperature: number | null;
    humidity: number | null;
    windSpeed: number | null;
    uvIndex: number | null;
    code: number | null;
    fetchedAt: number;
}

const WEATHER_TTL = 30 * 60 * 1000;
const cache = new Map<string, WeatherCurrent>();

export function weatherLabel(code: number | null): string {
    if (code === null) return 'Conditions';
    if (code === 0) return 'Clear sky';
    if (code <= 3) return 'Partly cloudy';
    if (code === 45 || code === 48) return 'Foggy / mist';
    if (code >= 51 && code <= 57) return 'Drizzle';
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'Rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Snow';
    if (code >= 95) return 'Thunderstorm';
    return 'Cloudy';
}

export async function loadWeather(city: City, force = false): Promise<WeatherCurrent | null> {
    const key = `${city.lat.toFixed(2)},${city.lon.toFixed(2)}`;
    const mem = cache.get(key);
    if (!force && mem && Date.now() - mem.fetchedAt < WEATHER_TTL) return mem;

    const stored = readLocal<WeatherCurrent | null>(`weather:${key}`, null);
    if (!force && stored && Number.isFinite(stored.fetchedAt) && Date.now() - stored.fetchedAt < WEATHER_TTL) {
        cache.set(key, stored);
        return stored;
    }

    try {
        const url = `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
            latitude: String(city.lat),
            longitude: String(city.lon),
            current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,uv_index,weather_code',
            timezone: 'auto',
            timeformat: 'unixtime',
        })}`;
        const raw = await fetchJson(url) as { current?: Record<string, unknown> };
        const c = raw?.current;
        if (!c || typeof c !== 'object') return stored ?? null;

        const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
        const weather: WeatherCurrent = {
            temperature: num(c.temperature_2m),
            humidity: num(c.relative_humidity_2m),
            windSpeed: num(c.wind_speed_10m),
            uvIndex: num(c.uv_index),
            code: num(c.weather_code),
            fetchedAt: Date.now(),
        };
        cache.set(key, weather);
        writeLocal(`weather:${key}`, weather);
        return weather;
    } catch {
        return stored ?? mem ?? null;
    }
}

