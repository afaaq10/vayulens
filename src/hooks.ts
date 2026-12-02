import { useEffect, useRef, useState } from 'react';
import { type City, type StoredAir } from './domain.js';
import { loadAir } from './services/air.js';

export function useAir(city: City) {
    const [result, setResult] = useState<StoredAir | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [revision, setRevision] = useState(0);
    useEffect(() => {
        let cancelled = false;
        setResult(null);
        setError('');
        setLoading(true);
        loadAir(city, revision > 0)
            .then(value => { if (!cancelled) setResult(value); })
            .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load data.'); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [city.id, city.lat, city.lon, revision]);
    return { result, error, loading, refresh: () => setRevision(v => v + 1) };
}

export function useNow() {
    const [now, setNow] = useState(Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 60000);
        return () => clearInterval(timer);
    }, []);
    return now;
}

export function useAnimatedNumber(target: number | null, duration = 550): number | null {
    const [display, setDisplay] = useState<number | null>(target);
    const prevRef = useRef<number>(target ?? 0);

    useEffect(() => {
        if (target === null || !Number.isFinite(target)) {
            setDisplay(null);
            prevRef.current = 0;
            return;
        }
        const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced || duration <= 0) {
            setDisplay(Math.round(target));
            prevRef.current = target;
            return;
        }
        const from = prevRef.current;
        const start = performance.now();
        let raf = 0;
        const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
            const current = from + (target - from) * eased;
            setDisplay(Math.round(current));
            if (t < 1) {
                raf = requestAnimationFrame(tick);
            } else {
                prevRef.current = target;
            }
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, duration]);

    return display;
}
