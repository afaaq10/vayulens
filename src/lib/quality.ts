import { HOUR, STALE_AFTER, POLLUTANTS, METRICS, LABELS, validNumber, type AirData, type Snapshot } from '../domain.js';
export function freshness(time: number | null, now = Date.now()): 'missing' | 'future' | 'stale' | 'recent' {
    if (time === null || !Number.isFinite(time))
        return 'missing';
    if (time > now + HOUR)
        return 'future';
    return now - time > STALE_AFTER ? 'stale' : 'recent';
}
export function watchdog(data: AirData, now = Date.now()) {
    const flags = [...data.issues];
    const status = freshness(data.current.time, now);
    if (status !== 'recent')
        flags.push(`Model timestamp is ${status}.`);
    if (freshness(data.fetchedAt, now) !== 'recent')
        flags.push('Collection is old or has an invalid timestamp.');
    const available = POLLUTANTS.filter(p => validNumber(data.current.values[p]));
    for (const p of POLLUTANTS) {
        if (!available.includes(p))
            flags.push(`${LABELS[p]} is missing or invalid.`);
        const rows = data.hourly.filter(r => r.time <= now).slice(-12);
        const values = rows.map(r => r.values[p]);
        if (values.length >= 6 && values.every(v => validNumber(v) && v === values[0]))
            flags.push(`${LABELS[p]} is unchanged across ${values.length} hours; model smoothing may explain this.`);
        for (let i = 1; i < rows.length; i++) {
            const a = rows[i - 1].values[p], b = rows[i].values[p];
            if (rows[i].time - rows[i - 1].time === HOUR && validNumber(a) && validNumber(b) && b > Math.max(10, a * 3)) {
                flags.push(`${LABELS[p]} has a potential hourly spike (>3× and >10 µg/m³).`);
                break;
            }
        }
    }
    return { flags: [...new Set(flags)], completeness: Math.round(available.length / POLLUTANTS.length * 100), available: available.length, status };
}
export function historyStats(rows: Snapshot[]) {
    const metrics = Object.fromEntries(METRICS.map(metric => {
        const values = rows.map(r => r.values[metric]).filter(validNumber);
        return [metric, values.length ? { mean: values.reduce((a, b) => a + b, 0) / values.length, min: Math.min(...values), max: Math.max(...values), count: values.length } : null];
    }));
    return metrics as Record<typeof METRICS[number], {
        mean: number;
        min: number;
        max: number;
        count: number;
    } | null>;
}
