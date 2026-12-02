import { useCallback, useEffect, useState } from 'react';
import { cities, formatTime, DAY, type City, type StoredAir } from '../domain.js';
import { loadAir } from '../services/air.js';
import { category } from '../lib/aqi.js';
import { freshness } from '../lib/quality.js';
import { Chart } from '../components/Chart.js';
import { CloseIcon } from '../components/Icons.js';

export default function Compare({ city, now }: { city: City; now: number }) {
    const [selected, setSelected] = useState<string[]>(() =>
        [city.id, 'delhi', 'mumbai'].filter((v, i, a) => a.indexOf(v) === i)
    );
    const [results, setResults] = useState<StoredAir[]>([]);
    const [errors, setErrors] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);

    const choices = [city, ...cities.filter(c => c.id !== city.id)];
    const availableToAdd = choices.filter(c => !selected.includes(c.id));

    const runCompare = useCallback(async (ids: string[]) => {
        if (ids.length < 2) {
            setResults([]);
            return;
        }
        setLoading(true);
        setErrors([]);
        const picked = [city, ...cities.filter(c => c.id !== city.id)].filter(c => ids.includes(c.id));
        const values = await Promise.allSettled(picked.map(c => loadAir(c)));
        setResults(values.flatMap(r => (r.status === 'fulfilled' ? [r.value] : [])));
        setErrors(
            values.flatMap((r, i) =>
                r.status === 'rejected'
                    ? [`${picked[i].name}: ${r.reason instanceof Error ? r.reason.message : 'unavailable'}`]
                    : []
            )
        );
        setLoading(false);
    }, [city]);

    useEffect(() => {
        runCompare(selected);
    }, [selected, runCompare]);

    const recent = results.filter(
        r => freshness(r.data.current.time, now) === 'recent' &&
            freshness(r.data.fetchedAt, now) === 'recent' &&
            r.data.current.values.us_aqi !== null
    );
    const sameTime = recent.length > 1 && Math.max(...recent.map(r => r.data.current.time)) - Math.min(...recent.map(r => r.data.current.time)) <= 3600000;
    const ranked = [...recent].sort((a, b) => a.data.current.values.us_aqi! - b.data.current.values.us_aqi!);
    const maxAqi = Math.max(100, ...results.map(r => r.data.current.values.us_aqi ?? 0));

    return (
        <div className="compare-stack">
            <section className="panel">
                <div className="section-heading">
                    <div>
                        <p className="eyebrow">Side by side</p>
                        <h2>Compare Cities</h2>
                        <p className="muted">Compare 2 to 4 cities by modelled US AQI, particulates, and 24-hour outlook.</p>
                    </div>
                </div>

                {/* Compact Selected City Pills + Add Selector */}
                <div className="compare-picker-bar">
                    <div className="selected-city-pills">
                        {selected.map(id => {
                            const c = choices.find(x => x.id === id);
                            if (!c) return null;
                            return (
                                <span key={id} className="selected-city-pill">
                                    <span>{c.name}</span>
                                    {selected.length > 1 && (
                                        <button
                                            type="button"
                                            aria-label={`Remove ${c.name}`}
                                            onClick={() => setSelected(v => v.filter(x => x !== id))}
                                        >
                                            <CloseIcon size={13} />
                                        </button>
                                    )}
                                </span>
                            );
                        })}
                    </div>

                    {selected.length < 4 && availableToAdd.length > 0 && (
                        <select
                            aria-label="Add a city to compare"
                            value=""
                            disabled={loading}
                            onChange={e => {
                                const val = e.target.value;
                                if (val && !selected.includes(val) && selected.length < 4) {
                                    setSelected(v => [...v, val]);
                                }
                            }}
                        >
                            <option value="">+ Add city ({4 - selected.length} left)…</option>
                            {availableToAdd.map(c => (
                                <option key={c.id} value={c.id}>{c.name} ({c.state})</option>
                            ))}
                        </select>
                    )}
                </div>

                {selected.length < 2 && <p className="notice">Add at least one more city above to compare.</p>}
                {errors.length > 0 && <div role="status">{errors.map(e => <p className="notice" key={e}>{e}</p>)}</div>}

                {results.length >= 2 && (
                    <div className="compare-bars" aria-label="AQI comparison bars">
                        {results.map(({ data }) => {
                            const val = data.current.values.us_aqi;
                            const cat = category(val);
                            const pct = val === null ? 0 : Math.max(8, Math.min(100, (val / maxAqi) * 100));
                            return (
                                <div key={data.city.id} className="compare-bar-row">
                                    <span className="compare-bar-city">{data.city.name}</span>
                                    <div className="compare-bar-track">
                                        <span className="compare-bar-fill" style={{ width: `${pct}%`, background: cat.color }} />
                                    </div>
                                    <strong className="compare-bar-val" style={{ color: cat.color }}>
                                        {val === null ? '—' : Math.round(val)}
                                    </strong>
                                </div>
                            );
                        })}
                    </div>
                )}

                {sameTime && ranked.length >= 2 && (
                    <p className="notice compare-summary-banner">
                        Cleanest right now: <strong>{ranked[0].data.city.name}</strong> ({Math.round(ranked[0].data.current.values.us_aqi!)} US AQI)
                        {' · '}
                        Highest: <strong>{ranked[ranked.length - 1].data.city.name}</strong> ({Math.round(ranked[ranked.length - 1].data.current.values.us_aqi!)} US AQI)
                    </p>
                )}
            </section>

            <div className="comparison-grid">
                {results.map(({ data, warning }) => {
                    const aqi = data.current.values.us_aqi;
                    const cat = category(aqi);
                    return (
                        <section className="panel compare-city-card" key={data.city.id}>
                            <div className="compare-card-head">
                                <div>
                                    <h2>{data.city.name}</h2>
                                    <small className="muted">{data.city.state}</small>
                                </div>
                                <div className="compare-score-pill" style={{ background: cat.color }}>
                                    {aqi === null ? '—' : Math.round(aqi)}
                                </div>
                            </div>

                            <div className="compare-metrics-row">
                                <div>
                                    <span>US AQI</span>
                                    <strong style={{ color: cat.color }}>{cat.label}</strong>
                                </div>
                                <div>
                                    <span>PM2.5</span>
                                    <strong>{data.current.values.pm2_5?.toFixed(1) ?? '—'} µg/m³</strong>
                                </div>
                                <div>
                                    <span>PM10</span>
                                    <strong>{data.current.values.pm10?.toFixed(1) ?? '—'} µg/m³</strong>
                                </div>
                            </div>

                            <p className="meta">
                                {formatTime(data.current.time)} IST · {freshness(data.current.time, now)} · Open-Meteo / CAMS
                            </p>
                            {warning && <p className="notice">{warning}</p>}

                            <Chart
                                rows={data.hourly.filter(r => r.time >= now && r.time < now + DAY)}
                                title="Next 24 hours · US AQI"
                            />
                        </section>
                    );
                })}
            </div>
        </div>
    );
}
