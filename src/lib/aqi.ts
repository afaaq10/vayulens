import { HOUR, POLLUTANTS, validNumber, type Reading, type Pollutant } from '../domain.js';
export const INDIAN_CATEGORIES = ['Good', 'Satisfactory', 'Moderately Polluted', 'Poor', 'Very Poor', 'Severe'];
export const US_CATEGORIES = ['Good', 'Moderate', 'Unhealthy for sensitive groups', 'Unhealthy', 'Very unhealthy', 'Hazardous'];
export const COLORS = ['#227541', '#866100', '#a64d0a', '#b32e36', '#7f3c99', '#822741'];
export const AQI_LIMITS = { US: [50, 100, 150, 200, 300], IN: [50, 100, 200, 300, 400] };
export function category(value: number | null, standard: 'US' | 'IN' = 'US') {
    if (!validNumber(value))
        return { label: 'Unavailable', color: '#66756f', index: -1 };
    const bounds = AQI_LIMITS[standard];
    const index = bounds.findIndex(b => Math.round(value) <= b);
    const i = index < 0 ? 5 : index;
    return { label: (standard === 'US' ? US_CATEGORIES : INDIAN_CATEGORIES)[i], color: COLORS[i], index: i };
}
// CPCB public table: interpolate within the published concentration interval.
// Open-ended severe band has no published upper concentration in that table.
export const BREAKPOINTS: Record<Pollutant | 'ammonia' | 'lead', number[]> = {
    pm2_5: [30, 60, 90, 120, 250], pm10: [50, 100, 250, 350, 430],
    nitrogen_dioxide: [40, 80, 180, 280, 400], sulphur_dioxide: [40, 80, 380, 800, 1600],
    ozone: [50, 100, 168, 208, 748], carbon_monoxide: [1, 2, 10, 17, 34],
    ammonia: [200, 400, 800, 1200, 1800], lead: [0.5, 1, 2, 3, 3.5],
};
const LOWER: Record<keyof typeof BREAKPOINTS, number[]> = {
    pm2_5: [0, 31, 61, 91, 121], pm10: [0, 51, 101, 251, 351], nitrogen_dioxide: [0, 41, 81, 181, 281],
    sulphur_dioxide: [0, 41, 81, 381, 801], ozone: [0, 51, 101, 169, 209],
    carbon_monoxide: [0, 1.1, 2.1, 10, 17], ammonia: [0, 201, 401, 801, 1200], lead: [0, 0.5, 1.1, 2.1, 3.1],
};
export interface SubIndex {
    value: number | null;
    severe: boolean;
    concentration: number;
}
export function subIndex(pollutant: keyof typeof BREAKPOINTS, concentration: number | null, units: 'µg/m³' | 'mg/m³' = 'µg/m³'): SubIndex | null {
    if (!validNumber(concentration))
        return null;
    const converted = pollutant === 'carbon_monoxide' && units === 'µg/m³' ? concentration / 1000 : pollutant !== 'carbon_monoxide' && units === 'mg/m³' ? concentration * 1000 : concentration;
    // Explicit application convention: round averages to the table precision.
    const precision = pollutant === 'carbon_monoxide' || pollutant === 'lead' ? 10 : 1;
    const c = Math.round((converted + Number.EPSILON) * precision) / precision;
    const breaks = BREAKPOINTS[pollutant];
    const i = breaks.findIndex(b => c <= b);
    if (i < 0)
        return { value: null, severe: true, concentration: c };
    const indexLow = [0, 51, 101, 201, 301], indexHigh = [50, 100, 200, 300, 400];
    const low = LOWER[pollutant][i];
    return { value: Math.round(indexLow[i] + (c - low) / (breaks[i] - low) * (indexHigh[i] - indexLow[i])), severe: false, concentration: c };
}
export function averageWindow(rows: Reading[], pollutant: Pollutant, end: number, hours: number, minSamples: number): number | null {
    const samples = new Map<number, number>();
    for (const row of rows) {
        if (row.time > end || row.time <= end - hours * HOUR || !validNumber(row.values[pollutant]))
            continue;
        samples.set(Math.floor(row.time / HOUR), row.values[pollutant]);
    }
    if (samples.size < minSamples)
        return null;
    return [...samples.values()].reduce((sum, n) => sum + n, 0) / samples.size;
}
export function indianAqi(rows: Reading[], end: number) {
    const indices: Partial<Record<Pollutant, SubIndex>> = {};
    for (const p of POLLUTANTS) {
        const short = p === 'ozone' || p === 'carbon_monoxide';
        // Additional conservative completeness gate for short-period gases: 16/24
        // plus all 8 hourly samples in the averaging window.
        if (short && averageWindow(rows, p, end, 24, 16) === null)
            continue;
        const avg = averageWindow(rows, p, end, short ? 8 : 24, short ? 8 : 16);
        const index = subIndex(p, avg);
        // CPCB flags high ozone bands as 1-hour. Do not infer them from an 8-hour mean.
        if (p === 'ozone' && avg !== null && avg > 208)
            continue;
        if (index)
            indices[p] = index;
    }
    const qualified = Object.entries(indices) as [
        Pollutant,
        SubIndex
    ][];
    const eligible = qualified.length >= 3 && (!!indices.pm2_5 || !!indices.pm10);
    const dominant = qualified.sort((a, b) => (b[1].severe ? Infinity : b[1].value ?? 0) - (a[1].severe ? Infinity : a[1].value ?? 0))[0];
    return { eligible, indices, value: eligible ? dominant?.[1].value ?? null : null, severe: eligible && !!dominant?.[1].severe, dominant: eligible ? dominant?.[0] : undefined, count: qualified.length };
}
