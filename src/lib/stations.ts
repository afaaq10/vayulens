import type { City, Station } from '../domain.js';
import { fetchJson } from '../services/air.js';
import { parseOfficialFeed } from '../services/parser.js';

export interface OfficialFeed {
    status: string;
    collectedAt: number | null;
    stations: Station[];
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function nearestStation(
    city: City,
    stations: Station[],
    maxKm = 150
): { station: Station; distanceKm: number } | null {
    let best: { station: Station; distanceKm: number } | null = null;
    for (const station of stations) {
        const d = distanceKm(city.lat, city.lon, station.lat, station.lon);
        if (d > maxKm) continue;
        if (!best || d < best.distanceKm) {
            best = { station, distanceKm: d };
        }
    }
    return best;
}

let cachedFeed: Promise<OfficialFeed> | undefined;
let cachedAt = 0;

export async function loadOfficialFeed(): Promise<OfficialFeed> {
    if (!cachedFeed || Date.now() - cachedAt > 300000) {
        cachedAt = Date.now();
        const base = import.meta.env?.BASE_URL ?? '/';
        cachedFeed = fetchJson(`${base}data/official.json`)
            .then(parseOfficialFeed)
            .catch(() => ({ status: 'unavailable', collectedAt: null, stations: [] }));
    }
    return cachedFeed;
}

