import { DAY, HOUR, validNumber, type Reading } from '../domain.js';
export const ACTIVITIES = ['Walking', 'Running', 'Cycling', 'Outdoor workout', 'General outdoor activity'] as const;
export type Activity = typeof ACTIVITIES[number];
export function planHours(rows: Reading[], now: number, start: number, end: number, duration = 1) {
    const byTime = new Map(rows.map(r => [r.time, r]));
    const inWindow = (time: number) => { const h = new Date(time + 5.5 * HOUR).getUTCHours(); return start === end || (start < end ? h >= start && h < end : h >= start || h < end); };
    return rows.filter(r => r.time >= now && r.time < now + 2 * DAY).flatMap(r => {
        const window = Array.from({ length: duration }, (_, i) => byTime.get(r.time + i * HOUR));
        if (window.some(v => !v || !validNumber(v.values.us_aqi) || !inWindow(v.time) || !inWindow(v.time + HOUR - 1) || v.time + HOUR > now + 2 * DAY))
            return [];
        const values = window.map(v => v!.values.us_aqi!);
        return [{ time: r.time, end: r.time + duration * HOUR, average: values.reduce((a, b) => a + b, 0) / duration, peak: Math.max(...values) }];
    }).sort((a, b) => a.peak - b.peak || a.average - b.average || a.time - b.time);
}
export function selectWindows<T extends {
    time: number;
    end: number;
}>(ranked: T[], limit = 3): T[] {
    const selected: T[] = [];
    for (const plan of ranked) {
        if (!selected.some(p => p.time < plan.end && p.end > plan.time))
            selected.push(plan);
        if (selected.length >= limit)
            break;
    }
    return selected;
}
export function activityGuidance(aqi: number, sensitive: boolean, activity: Activity) {
    const strenuous = ['Running', 'Cycling', 'Outdoor workout'].includes(activity);
    if (aqi > 300)
        return 'Avoid outdoor physical activity. Sensitive groups should keep activity low indoors.';
    if (aqi > 200)
        return sensitive ? 'Move physical activity indoors or reschedule.' : 'Avoid long or intense outdoor activity; consider moving indoors.';
    if (aqi > 150)
        return sensitive ? 'Avoid long or intense outdoor activity; consider an indoor alternative.' : 'Reduce long or intense activity and take more breaks.';
    if (aqi > 100)
        return sensitive ? 'Choose shorter, less intense activity and take more breaks.' : strenuous ? 'Consider a shorter, less intense session; watch for symptoms.' : 'Watch for symptoms and adjust your activity.';
    if (aqi > 50)
        return sensitive ? 'If unusually sensitive to pollution, consider reducing prolonged or intense activity.' : 'Adjust your plans if you experience symptoms.';
    return 'Pollution is comparatively low. Check local conditions and your individual health needs.';
}
