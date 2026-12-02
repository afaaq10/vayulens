import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cities, LABELS, formatTime, unit, type City, type Metric, type AirData, type Station } from '../domain.js';
import { fetchJson, loadAir } from '../services/air.js';
import { loadLeaflet, type LeafletMap, type Layer } from '../services/leaflet.js';
import { parseStored } from '../services/parser.js';
import { category, COLORS, US_CATEGORIES } from '../lib/aqi.js';
import { freshness } from '../lib/quality.js';
import { loadOfficialFeed } from '../lib/stations.js';
import { RefreshIcon, SearchIcon } from '../components/Icons.js';

type SortMode = 'worst' | 'cleanest' | 'name';

export default function MapPage({ select, now }: {
    select: (city: City) => void;
    now: number;
}) {
    const element = useRef<HTMLDivElement>(null);
    const map = useRef<LeafletMap | null>(null);
    const [ready, setReady] = useState(false);
    const [error, setError] = useState('');
    const [data, setData] = useState<AirData[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadedCount, setLoadedCount] = useState(0);
    const [mapFailure, setMapFailure] = useState('');
    const [metric, setMetric] = useState<Metric>('us_aqi');
    const [stations, setStations] = useState<Station[]>([]);
    const [officialMessage, setOfficialMessage] = useState('Official monitoring data is not configured; modelled city markers are shown.');
    const [filter, setFilter] = useState('');
    const [sort, setSort] = useState<SortMode>('worst');

    const loadAllCities = useCallback(async (forceRefresh = false, cancelledRef?: { current: boolean }) => {
        setLoading(true);
        setError('');
        setLoadedCount(0);
        const results = new Map<string, AirData>();
        let failed = 0;

        // Fetch in small batches so markers light up progressively without hammering Open-Meteo.
        const batchSize = 6;
        for (let i = 0; i < cities.length; i += batchSize) {
            if (cancelledRef?.current) return;
            const chunk = cities.slice(i, i + batchSize);
            const settled = await Promise.allSettled(chunk.map(c => loadAir(c, forceRefresh)));
            settled.forEach((res, idx) => {
                if (res.status === 'fulfilled') {
                    results.set(chunk[idx].id, res.value.data);
                } else {
                    failed++;
                }
            });
            if (!cancelledRef?.current) {
                setLoadedCount(Math.min(cities.length, i + batchSize));
                setData(prev => {
                    const merged = new Map(prev.map(d => [d.city.id, d]));
                    results.forEach((v, k) => merged.set(k, v));
                    return [...merged.values()];
                });
            }
        }
        if (!cancelledRef?.current) {
            setLoading(false);
            if (failed) setError(`${failed} ${failed === 1 ? 'city' : 'cities'} could not be refreshed. Showing available cities.`);
        }
    }, []);

    useEffect(() => {
        const cancelled = { current: false };

        loadLeaflet().then(L => {
            if (cancelled.current || !element.current) return;
            const m = L.map(element.current).setView([23.8, 80.5], 4);
            map.current = m;
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 9,
                minZoom: 3,
                attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            }).addTo(m).on('tileerror', () => setMapFailure('Map tiles unavailable. Use the city ranking below.'));
            setReady(true);
        }).catch(() => {
            if (!cancelled.current) setMapFailure('Interactive map unavailable. All cities are listed below.');
        });

        fetchJson(`${import.meta.env.BASE_URL}data/latest.json`).then(raw => {
            const list = (raw as { cities?: unknown[] }).cities;
            if (!cancelled.current && Array.isArray(list) && list.length > 0) {
                const parsed = list.flatMap(v => {
                    try { return [parseStored(v)]; } catch { return []; }
                });
                setData(parsed);
                if (parsed.length >= cities.length) return;
            }
            if (!cancelled.current) {
                loadAllCities(false, cancelled);
            }
        }).catch(() => {
            if (!cancelled.current) loadAllCities(false, cancelled);
        });

        loadOfficialFeed().then(v => {
            if (cancelled.current) return;
            setStations(v.stations);
            if (v.stations.length) {
                setOfficialMessage(`Ground-station feed (${v.stations.length} stations) · collected ${formatTime(v.collectedAt ?? NaN)} IST (${v.status}).`);
            }
        }).catch(() => { });

        return () => {
            cancelled.current = true;
            map.current?.remove();
            map.current = null;
        };
    }, [loadAllCities]);

    useEffect(() => {
        if (!ready || !map.current || !window.L) return;
        const L = window.L;
        const layers: Layer[] = [];

        for (const city of cities) {
            const air = data.find(d => d.city.id === city.id);
            const value = air?.current.values[metric] ?? null;
            const color = metric === 'us_aqi' ? category(value).color : value === null ? '#66756f' : '#0f766e';
            const tip = document.createElement('span');
            tip.textContent = `${city.name}: ${value === null ? 'Unavailable' : Math.round(value)} ${LABELS[metric]} · modelled${air ? ` · ${formatTime(air.current.time)} IST` : ''}`;

            if (L.marker && L.divIcon && value !== null) {
                const badge = document.createElement('div');
                badge.className = 'map-aqi-pill';
                badge.style.background = color;
                badge.textContent = String(Math.round(value));
                const icon = L.divIcon({
                    className: 'map-aqi-icon-wrap',
                    html: badge,
                    iconSize: [38, 24],
                    iconAnchor: [19, 12],
                });
                layers.push(
                    L.marker([city.lat, city.lon], { icon })
                        .addTo(map.current)
                        .bindTooltip(tip)
                        .on('click', () => select(city))
                );
            } else {
                layers.push(
                    L.circleMarker([city.lat, city.lon], {
                        radius: 8,
                        color: '#fff',
                        weight: 2,
                        fillColor: color,
                        fillOpacity: 0.9,
                    }).addTo(map.current).bindTooltip(tip).on('click', () => select(city))
                );
            }
        }

        for (const station of stations) {
            const tip = document.createElement('span');
            tip.textContent = `${station.name}${typeof station.aqi === 'number' ? ` · AQI ${Math.round(station.aqi)}` : ''} · measured station · ${freshness(station.time, now)}`;
            layers.push(
                L.circleMarker([station.lat, station.lon], {
                    radius: 5,
                    color: typeof station.aqi === 'number' ? category(station.aqi).color : '#2949a5',
                    weight: 2.5,
                    fillColor: typeof station.aqi === 'number' ? category(station.aqi).color : '#2949a5',
                    fillOpacity: typeof station.aqi === 'number' ? 0.35 : 0,
                }).addTo(map.current).bindTooltip(tip)
            );
        }

        return () => layers.forEach(layer => layer.remove());
    }, [ready, data, metric, stations, select, now]);

    const rankedCities = useMemo(() => {
        const q = filter.trim().toLowerCase();
        const rows = cities
            .filter(c => !q || `${c.name} ${c.state}`.toLowerCase().includes(q))
            .map(c => {
                const air = data.find(d => d.city.id === c.id);
                const val = air?.current.values[metric] ?? null;
                return { city: c, air, val };
            });

        rows.sort((a, b) => {
            if (sort === 'name') return a.city.name.localeCompare(b.city.name);
            if (a.val === null && b.val === null) return a.city.name.localeCompare(b.city.name);
            if (a.val === null) return 1;
            if (b.val === null) return -1;
            return sort === 'worst' ? b.val - a.val : a.val - b.val;
        });
        return rows;
    }, [data, filter, metric, sort]);

    return (
        <section className="map-page">
            <div className="map-header">
                <div>
                    <p className="eyebrow">National view</p>
                    <h1>Air quality map &amp; rankings</h1>
                    <p className="muted">Tap any city marker or leaderboard row to open its full forecast and health guide.</p>
                </div>

                <div className="map-header-actions">
                    <div className="segmented-control" role="group" aria-label="Map metric">
                        {(['us_aqi', 'pm2_5', 'pm10'] as Metric[]).map(m => (
                            <button
                                key={m}
                                type="button"
                                className={metric === m ? 'is-active' : ''}
                                aria-pressed={metric === m}
                                onClick={() => setMetric(m)}
                            >
                                {LABELS[m]}
                            </button>
                        ))}
                    </div>
                    <button type="button" onClick={() => loadAllCities(true)} disabled={loading}>
                        <RefreshIcon size={16} className={loading ? 'spin' : ''} />
                        <span>{loading ? `Loading (${loadedCount}/${cities.length})…` : 'Refresh map'}</span>
                    </button>
                </div>
            </div>

            {error && <p className="notice" role="status">{error}</p>}

            <div className="map-split-layout">
                <div className="map-canvas-panel panel">
                    <div
                        ref={element}
                        className="map-container"
                        hidden={!!mapFailure && !ready}
                        role="region"
                        aria-label="Interactive air quality map"
                    />
                    {mapFailure && <p className="notice" role="status">{mapFailure}</p>}

                    <div className="legend">
                        {metric === 'us_aqi'
                            ? US_CATEGORIES.map((c, i) => (
                                <span key={c}><i style={{ background: COLORS[i] }} />{c}</span>
                            ))
                            : <span>Showing {LABELS[metric]} in {unit(metric)} · Modelled estimates</span>
                        }
                    </div>
                </div>

                <aside className="panel map-leaderboard" aria-label="City air quality rankings">
                    <div className="leaderboard-head">
                        <h2>City Rankings</h2>
                        <div className="pill-group" role="group" aria-label="Sort cities">
                            <button type="button" className={sort === 'worst' ? 'is-active' : ''} onClick={() => setSort('worst')}>Highest</button>
                            <button type="button" className={sort === 'cleanest' ? 'is-active' : ''} onClick={() => setSort('cleanest')}>Cleanest</button>
                            <button type="button" className={sort === 'name' ? 'is-active' : ''} onClick={() => setSort('name')}>A–Z</button>
                        </div>
                    </div>

                    <div className="leaderboard-filter">
                        <SearchIcon size={16} />
                        <input
                            type="search"
                            aria-label="Filter cities in ranking"
                            placeholder="Filter cities or states…"
                            value={filter}
                            onChange={e => setFilter(e.target.value)}
                        />
                    </div>

                    <div className="leaderboard-list">
                        {rankedCities.map(({ city, air, val }, idx) => {
                            const cat = metric === 'us_aqi' ? category(val) : { color: val === null ? '#66756f' : '#0f766e', label: `${unit(metric)}` };
                            return (
                                <button
                                    key={city.id}
                                    type="button"
                                    className="leaderboard-row"
                                    onClick={() => select(city)}
                                >
                                    <span className="rank-num">{idx + 1}</span>
                                    <span className="rank-city">
                                        <strong>{city.name}</strong>
                                        <small>{city.state}</small>
                                    </span>
                                    <span className="rank-score">
                                        <span className="rank-badge" style={{ background: cat.color }}>
                                            {val === null ? '—' : Math.round(val)}
                                        </span>
                                        <small>{air ? (metric === 'us_aqi' ? cat.label : unit(metric)) : 'Loading…'}</small>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </aside>
            </div>

            <details className="panel compact-details">
                <summary>Map sources &amp; station metadata</summary>
                <p>City estimates come from the regional CAMS model (~45 km grid). They cannot show street-level pollution.</p>
                <p>{officialMessage}</p>
                {stations.length > 0 && (
                    <p className="meta">
                        Central Pollution Control Board, Real time Air Quality Index,{' '}
                        <a href="https://data.gov.in/resource/real-time-air-quality-index-various-locations">Open Government Data Platform</a>.
                    </p>
                )}
            </details>
        </section>
    );
}
