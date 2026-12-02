export const POLLUTANTS = ['pm2_5', 'pm10', 'nitrogen_dioxide', 'sulphur_dioxide', 'ozone', 'carbon_monoxide'] as const;
export type Pollutant = typeof POLLUTANTS[number];
export type Metric = Pollutant | 'us_aqi';
export const LABELS: Record<Metric, string> = { us_aqi: 'US AQI', pm2_5: 'PM2.5', pm10: 'PM10', nitrogen_dioxide: 'NO₂', sulphur_dioxide: 'SO₂', ozone: 'O₃', carbon_monoxide: 'CO' };
export interface City {
    id: string;
    name: string;
    state: string;
    lat: number;
    lon: number;
}
export interface Reading {
    time: number;
    values: Record<Metric, number | null>;
}
export interface AirData {
    version: 1;
    city: City;
    fetchedAt: number;
    source: 'Open-Meteo / CAMS';
    kind: 'modelled';
    current: Reading;
    hourly: Reading[];
    issues: string[];
}
export interface StoredAir {
    data: AirData;
    origin: 'static' | 'network' | 'cache';
    warning?: string;
}
export interface Snapshot extends Reading {
    collectedAt: number;
    cityId: string;
    kind: 'modelled';
    source: 'Open-Meteo / CAMS';
}
export interface Station {
    name: string;
    city: string;
    lat: number;
    lon: number;
    time: number | null;
    pollutants: Record<string, number | null>;
    aqi?: number | null;
    source?: string;
}
export const HOUR = 3600000;
export const DAY = 24 * HOUR;
export const STALE_AFTER = 12 * HOUR;
export const CACHE_TTL = HOUR;
export const cities: City[] = [
    ['srinagar', 'Srinagar', 'Jammu and Kashmir', 34.0837, 74.7973],
    ['baramulla', 'Baramulla', 'Jammu and Kashmir', 34.209, 74.343],
    ['jammu', 'Jammu', 'Jammu and Kashmir', 32.7266, 74.857],
    ['anantnag', 'Anantnag', 'Jammu and Kashmir', 33.7311, 75.1487],
    ['sopore', 'Sopore', 'Jammu and Kashmir', 34.298, 74.473],
    ['kupwara', 'Kupwara', 'Jammu and Kashmir', 34.526, 74.254],
    ['udhampur', 'Udhampur', 'Jammu and Kashmir', 32.916, 75.141],
    ['leh', 'Leh', 'Ladakh', 34.153, 77.577],
    ['delhi', 'Delhi', 'Delhi', 28.6139, 77.209],
    ['mumbai', 'Mumbai', 'Maharashtra', 19.076, 72.8777],
    ['bengaluru', 'Bengaluru', 'Karnataka', 12.9716, 77.5946],
    ['chennai', 'Chennai', 'Tamil Nadu', 13.0827, 80.2707],
    ['kolkata', 'Kolkata', 'West Bengal', 22.5726, 88.3639],
    ['hyderabad', 'Hyderabad', 'Telangana', 17.385, 78.4867],
    ['pune', 'Pune', 'Maharashtra', 18.5204, 73.8567],
    ['ahmedabad', 'Ahmedabad', 'Gujarat', 23.0225, 72.5714],
    ['jaipur', 'Jaipur', 'Rajasthan', 26.9124, 75.7873],
    ['lucknow', 'Lucknow', 'Uttar Pradesh', 26.8467, 80.9462],
    ['patna', 'Patna', 'Bihar', 25.5941, 85.1376],
    ['guwahati', 'Guwahati', 'Assam', 26.1445, 91.7362],
    ['bhopal', 'Bhopal', 'Madhya Pradesh', 23.2599, 77.4126],
    ['kochi', 'Kochi', 'Kerala', 9.9312, 76.2673],
    ['chandigarh', 'Chandigarh', 'Chandigarh', 30.7333, 76.7794],
    ['bhubaneswar', 'Bhubaneswar', 'Odisha', 20.2961, 85.8245],
].map(([id, name, state, lat, lon]) => ({ id: String(id), name: String(name), state: String(state), lat: Number(lat), lon: Number(lon) }));
export const METRICS: Metric[] = ['us_aqi', ...POLLUTANTS];
export function validNumber(n: unknown): n is number { return typeof n === 'number' && Number.isFinite(n) && n >= 0; }
export function validCity(c: unknown): c is City {
    if (!c || typeof c !== 'object')
        return false;
    const v = c as City;
    return typeof v.id === 'string' && /^[a-zA-Z0-9._-]{1,80}$/.test(v.id) && typeof v.name === 'string' && v.name.length > 0 && v.name.length <= 100 && typeof v.state === 'string' && v.state.length <= 100 && Number.isFinite(v.lat) && v.lat >= -90 && v.lat <= 90 && Number.isFinite(v.lon) && v.lon >= -180 && v.lon <= 180;
}
export function formatTime(time: number, short = false): string { return Number.isFinite(time) ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...(short ? {} : { day: 'numeric', month: 'short' }), hour: '2-digit', minute: '2-digit', hour12: false }).format(time) : 'Unknown time'; }
export function unit(metric: Metric): string { return metric === 'us_aqi' ? 'index' : 'µg/m³'; }
export function blankValues(): Record<Metric, number | null> { return Object.fromEntries(METRICS.map(k => [k, null])) as Record<Metric, number | null>; }
