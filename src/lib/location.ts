import { cities, validCity, type City } from '../domain.js';

export const PAGES = ['overview', 'forecast', 'map', 'compare', 'planner', 'learn'] as const;
export type Page = typeof PAGES[number];

export function parseRoute(hash: string): {
    page: Page;
    city: City;
} {
    const [path, query] = hash.replace(/^#\/?/, '').split('?');
    const params = new URLSearchParams(query);
    const known = cities.find(c => c.id === params.get('city'));
    const lat = params.get('lat'), lon = params.get('lon');
    const custom = {
        id: params.get('city') ?? 'custom',
        name: params.get('name') ?? 'Selected location',
        state: params.get('state') ?? '',
        lat: lat === null ? NaN : Number(lat),
        lon: lon === null ? NaN : Number(lon),
    };
    const normalized = path === 'about' ? 'learn' : path;
    const page: Page = !path && !query
        ? 'overview'
        : PAGES.includes(normalized as Page)
            ? normalized as Page
            : 'overview';
    return { page, city: known ?? (validCity(custom) ? custom : cities[0]) };
}

export function route(page: Page, city: City): string {
    const params = new URLSearchParams({ city: city.id });
    if (!cities.some(c => c.id === city.id)) {
        params.set('name', city.name);
        params.set('state', city.state);
        params.set('lat', String(city.lat));
        params.set('lon', String(city.lon));
    }
    return `#/${page}?${params}`;
}
