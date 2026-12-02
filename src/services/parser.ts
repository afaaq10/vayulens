import { METRICS, blankValues, validNumber, validCity, type AirData, type City, type Reading, type Station, type Snapshot } from '../domain.js';
function record(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v))
    throw Error('Expected an object in data response.'); return v as Record<string, unknown>; }
function epoch(v: unknown): number { if (typeof v !== 'number' || !Number.isFinite(v) || v < 946684800 || v > 7258118400)
    throw Error('Missing or invalid timestamp.'); return v * 1000; }
export function parseAir(input: unknown, city: City, fetchedAt = Date.now()): AirData {
    const raw = record(input), current = record(raw.current), hourly = record(raw.hourly);
    const currentUnits = record(raw.current_units), hourlyUnits = record(raw.hourly_units);
    if (currentUnits.time !== 'unixtime' || hourlyUnits.time !== 'unixtime')
        throw Error('Provider timestamp units are not Unix seconds.');
    const times = hourly.time;
    if (!Array.isArray(times) || times.length > 240)
        throw Error('Invalid hourly time series.');
    const issues: string[] = [];
    const currentValues = blankValues();
    const hourlyValues = times.map(() => blankValues());
    for (const key of METRICS) {
        const validUnit = (u: unknown) => key === 'us_aqi' ? u === 'USAQI' : u === 'μg/m³' || u === 'µg/m³';
        const c = current[key];
        if (validUnit(currentUnits[key]) && validNumber(c))
            currentValues[key] = c;
        else
            issues.push(`${key}: missing/invalid current value or unit.`);
        const series = hourly[key];
        if (!validUnit(hourlyUnits[key]) || !Array.isArray(series) || series.length !== times.length) {
            issues.push(`${key}: missing or malformed hourly series.`);
            continue;
        }
        series.forEach((v, i) => { hourlyValues[i][key] = validNumber(v) ? v : null; if (v !== null && !validNumber(v))
            issues.push(`${key}: invalid hourly concentration rejected.`); });
    }
    const rows: Reading[] = times.map((t, i) => ({ time: epoch(t), values: hourlyValues[i] }));
    if (rows.some((r, i) => i > 0 && r.time <= rows[i - 1].time))
        throw Error('Hourly timestamps must be unique and increasing.');
    return { version: 1, city, fetchedAt, source: 'Open-Meteo / CAMS', kind: 'modelled', current: { time: epoch(current.time), values: currentValues }, hourly: rows, issues: [...new Set(issues)] };
}
export function validReading(input: unknown): input is Reading {
    if (!input || typeof input !== 'object')
        return false;
    const r = input as Reading;
    return Number.isFinite(r.time) && r.time > 946684800000 && r.time < 7258118400000 && !!r.values && METRICS.every(k => r.values[k] === null || validNumber(r.values[k]));
}
export function parseStored(input: unknown): AirData {
    const v = record(input) as unknown as AirData;
    if (v.version !== 1 || v.kind !== 'modelled' || v.source !== 'Open-Meteo / CAMS' || !validCity(v.city) || !Number.isFinite(v.fetchedAt) || v.fetchedAt < 946684800000 || !validReading(v.current) || !Array.isArray(v.hourly) || v.hourly.length > 240 || !v.hourly.every(validReading) || !Array.isArray(v.issues) || !v.issues.every(x => typeof x === 'string'))
        throw Error('Invalid stored air quality data.');
    if (v.hourly.some((r, i) => i > 0 && r.time <= v.hourly[i - 1].time))
        throw Error('Invalid stored timeline.');
    return v;
}
export function parseHistory(input: unknown, cityId: string): Snapshot[] {
    const v = record(input);
    if (v.version !== 1 || !Array.isArray(v.rows) || v.rows.length > 25000)
        throw Error('Invalid history file.');
    return v.rows.filter((input): input is Snapshot => { const r = input as Snapshot; return validReading(r) && r.cityId === cityId && r.kind === 'modelled' && r.source === 'Open-Meteo / CAMS' && Number.isFinite(r.collectedAt); }).sort((a, b) => a.time - b.time);
}
export function parseStations(input: unknown): Station[] {
    const v = record(input);
    if (!Array.isArray(v.records))
        throw Error('Invalid official feed.');
    const stations = new Map<string, Station>();
    for (const raw of v.records) {
        const r = record(raw);
        if (typeof r.station !== 'string' || typeof r.city !== 'string')
            continue;
        const lat = Number(r.latitude), lon = Number(r.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180)
            continue;
        const key = `${r.city}:${r.station}`;
        const station = stations.get(key) ?? { name: r.station.slice(0, 200), city: r.city.slice(0, 100), lat, lon, time: null, pollutants: {} };
        const match = typeof r.last_update === 'string' ? /^(\d{2})-(\d{2})-(\d{4}) (\d{2}:\d{2}:\d{2})$/.exec(r.last_update) : null;
        const time = match ? Date.parse(`${match[3]}-${match[2]}-${match[1]}T${match[4]}+05:30`) : NaN;
        if (Number.isFinite(time))
            station.time = station.time === null ? time : Math.min(time, station.time);
        if (typeof r.pollutant_id === 'string' && /^[A-Za-z0-9._ -]{1,30}$/.test(r.pollutant_id)) {
            const value = typeof r.pollutant_avg === 'string' && r.pollutant_avg.trim() !== '' ? Number(r.pollutant_avg) : r.pollutant_avg;
            station.pollutants[r.pollutant_id] = validNumber(value) ? value : null;
        }
        station.source = 'CPCB';
        stations.set(key, station);
    }
    return [...stations.values()];
}

export function parseWaqiStations(input: unknown): Station[] {
    const v = record(input);
    if (v.status !== 'ok')
        throw Error('Invalid WAQI response.');
    const list = Array.isArray(v.data) ? v.data : [v.data];
    const stations: Station[] = [];
    for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const r = item as Record<string, unknown>;
        const stationMeta = r.station && typeof r.station === 'object' ? r.station as Record<string, unknown> : null;
        const cityObj = r.city && typeof r.city === 'object' ? r.city as Record<string, unknown> : null;
        const geo = Array.isArray(cityObj?.geo) ? cityObj.geo : null;
        const lat = Number(r.lat ?? geo?.[0]);
        const lon = Number(r.lon ?? geo?.[1]);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180)
            continue;
        const rawName = typeof stationMeta?.name === 'string' ? stationMeta.name
            : typeof cityObj?.name === 'string' ? cityObj.name : '';
        if (!rawName) continue;
        const rawAqi = typeof r.aqi === 'string' && r.aqi.trim() !== '' && r.aqi !== '-' ? Number(r.aqi) : r.aqi;
        const aqi = validNumber(rawAqi) ? Math.round(rawAqi) : null;
        const timeObj = r.time && typeof r.time === 'object' ? r.time as Record<string, unknown> : null;
        const rawTime = typeof stationMeta?.time === 'string' ? stationMeta.time
            : typeof timeObj?.iso === 'string' ? timeObj.iso : null;
        const parsedTime = rawTime ? Date.parse(rawTime) : NaN;
        const pollutants: Record<string, number | null> = {};
        const pollutantKeys = new Set(['pm25', 'pm10', 'no2', 'so2', 'o3', 'co']);
        if (r.iaqi && typeof r.iaqi === 'object') {
            for (const [k, obj] of Object.entries(r.iaqi as Record<string, unknown>)) {
                if (!pollutantKeys.has(k.toLowerCase())) continue;
                if (obj && typeof obj === 'object' && 'v' in obj) {
                    const val = Number((obj as { v: unknown }).v);
                    if (validNumber(val)) pollutants[k.toUpperCase()] = val;
                }
            }
        }
        const cityPart = rawName.split(',')[0]?.trim() || rawName;
        stations.push({
            name: rawName.slice(0, 200),
            city: cityPart.slice(0, 100),
            lat,
            lon,
            time: Number.isFinite(parsedTime) ? parsedTime : null,
            pollutants,
            aqi,
            source: 'WAQI',
        });
    }
    return stations;
}

export function parseOpenAqStations(input: unknown): Station[] {
    const v = record(input);
    if (!Array.isArray(v.results))
        throw Error('Invalid OpenAQ response.');
    const stations: Station[] = [];
    for (const raw of v.results) {
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as Record<string, unknown>;
        const coords = r.coordinates && typeof r.coordinates === 'object' ? r.coordinates as Record<string, unknown> : null;
        const lat = Number(coords?.latitude);
        const lon = Number(coords?.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180)
            continue;
        const name = typeof r.name === 'string' && r.name.trim() ? r.name.trim() : null;
        if (!name) continue;
        const locality = typeof r.locality === 'string' && r.locality.trim() ? r.locality.trim() : name;
        const dtLast = r.datetimeLast && typeof r.datetimeLast === 'object' ? r.datetimeLast as Record<string, unknown> : null;
        const parsedTime = typeof dtLast?.utc === 'string' ? Date.parse(dtLast.utc) : NaN;
        const pollutants: Record<string, number | null> = {};
        if (Array.isArray(r.sensors)) {
            for (const s of r.sensors) {
                if (!s || typeof s !== 'object') continue;
                const sr = s as Record<string, unknown>;
                const param = sr.parameter && typeof sr.parameter === 'object' ? sr.parameter as Record<string, unknown> : null;
                const paramName = typeof param?.name === 'string' ? param.name.toUpperCase() : null;
                if (!paramName) continue;
                const latest = sr.latest && typeof sr.latest === 'object' ? sr.latest as Record<string, unknown> : null;
                const val = latest ? Number(latest.value) : NaN;
                pollutants[paramName] = validNumber(val) ? val : null;
            }
        }
        stations.push({
            name: name.slice(0, 200),
            city: locality.slice(0, 100),
            lat,
            lon,
            time: Number.isFinite(parsedTime) ? parsedTime : null,
            pollutants,
            source: 'OpenAQ',
        });
    }
    return stations;
}

export function parseOfficialFeed(input: unknown): { status: string; collectedAt: number | null; stations: Station[] } {
    if (!input || typeof input !== 'object')
        return { status: 'unavailable', collectedAt: null, stations: [] };
    const v = input as { stations?: unknown; status?: unknown; collectedAt?: unknown };
    const status = typeof v.status === 'string' ? v.status : 'unknown';
    const collectedAt = typeof v.collectedAt === 'number' && Number.isFinite(v.collectedAt) ? v.collectedAt : null;
    if (!Array.isArray(v.stations))
        return { status, collectedAt, stations: [] };
    const stations = v.stations.filter((raw): raw is Station => {
        if (!raw || typeof raw !== 'object') return false;
        const s = raw as Station;
        return typeof s.name === 'string'
            && typeof s.city === 'string'
            && Number.isFinite(s.lat) && Math.abs(s.lat) <= 90
            && Number.isFinite(s.lon) && Math.abs(s.lon) <= 180
            && (s.time === null || Number.isFinite(s.time))
            && !!s.pollutants && typeof s.pollutants === 'object'
            && (s.aqi === undefined || s.aqi === null || validNumber(s.aqi));
    });
    return { status, collectedAt, stations };
}
