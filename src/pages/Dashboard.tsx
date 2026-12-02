import { useEffect, useState, type CSSProperties } from 'react';
import { DAY, LABELS, METRICS, POLLUTANTS, formatTime, validNumber, type AirData, type Metric, type Pollutant } from '../domain.js';
import { indianAqi, category, subIndex } from '../lib/aqi.js';
import { planHours, selectWindows } from '../lib/planner.js';
import { freshness } from '../lib/quality.js';
import { loadOfficialFeed, nearestStation, type OfficialFeed } from '../lib/stations.js';
import { loadWeather, weatherLabel, type WeatherCurrent } from '../services/weather.js';
import { route } from '../lib/location.js';
import { AqiGauge } from '../components/AqiGauge.js';
import { AqiScale } from '../components/AqiScale.js';
import { Chart } from '../components/Chart.js';
import { Report } from '../components/Report.js';
import {
    CalendarIcon,
    DropletIcon,
    HeartPulseIcon,
    HomeWindowIcon,
    RefreshIcon,
    ShieldIcon,
    SunIcon,
    ThermometerIcon,
    TrendArrowIcon,
    WindIcon,
} from '../components/Icons.js';

const POLLUTANT_META: Record<Pollutant, { name: string; ceiling: number }> = {
    pm2_5: { name: 'Fine particles', ceiling: 250 },
    pm10: { name: 'Inhalable dust', ceiling: 430 },
    nitrogen_dioxide: { name: 'Traffic gas', ceiling: 400 },
    sulphur_dioxide: { name: 'Industrial gas', ceiling: 1600 },
    ozone: { name: 'Ground ozone', ceiling: 748 },
    carbon_monoxide: { name: 'Carbon monoxide', ceiling: 34000 },
};

interface AdviceItem {
    title: string;
    detail: string;
}

function healthChecklist(index: number): {
    outdoor: AdviceItem;
    mask: AdviceItem;
    windows: AdviceItem;
    sensitive: AdviceItem;
} {
    if (index <= 0) {
        return {
            outdoor: { title: 'Outdoor Activity', detail: 'Ideal for running, cycling, and outdoor play.' },
            mask: { title: 'Mask Guidance', detail: 'No mask needed for general outdoor time.' },
            windows: { title: 'Ventilation', detail: 'Open windows to bring in fresh air.' },
            sensitive: { title: 'Sensitive Groups', detail: 'Safe for children, elders, and asthma care.' },
        };
    }
    if (index === 1) {
        return {
            outdoor: { title: 'Outdoor Activity', detail: 'Safe for most; unusually sensitive people pace workouts.' },
            mask: { title: 'Mask Guidance', detail: 'Optional for sensitive commuters in traffic.' },
            windows: { title: 'Ventilation', detail: 'Fine to keep windows open during breezy hours.' },
            sensitive: { title: 'Sensitive Groups', detail: 'Watch for mild irritation during long exertion.' },
        };
    }
    if (index === 2) {
        return {
            outdoor: { title: 'Outdoor Activity', detail: 'Shorten intense outdoor workouts and take breaks.' },
            mask: { title: 'Mask Guidance', detail: 'Consider a mask near heavy traffic or dust.' },
            windows: { title: 'Ventilation', detail: 'Ventilate briefly when midday air is clearer.' },
            sensitive: { title: 'Sensitive Groups', detail: 'Children & respiratory patients should limit exertion.' },
        };
    }
    if (index === 3) {
        return {
            outdoor: { title: 'Outdoor Activity', detail: 'Move heavy exercise indoors if possible.' },
            mask: { title: 'Mask Guidance', detail: 'Wear an N95/KN95 mask outdoors.' },
            windows: { title: 'Ventilation', detail: 'Keep windows closed during peak pollution hours.' },
            sensitive: { title: 'Sensitive Groups', detail: 'Avoid prolonged outdoor exposure; keep inhalers handy.' },
        };
    }
    if (index >= 4) {
        return {
            outdoor: { title: 'Outdoor Activity', detail: 'Avoid outdoor exercise and stay indoors.' },
            mask: { title: 'Mask Guidance', detail: 'Wear a well-fitted N95 mask whenever outside.' },
            windows: { title: 'Ventilation', detail: 'Seal windows; run indoor air filtration if available.' },
            sensitive: { title: 'Sensitive Groups', detail: 'High risk: remain indoors and follow medical advice.' },
        };
    }
    return {
        outdoor: { title: 'Outdoor Activity', detail: 'Check official advisories before planning.' },
        mask: { title: 'Mask Guidance', detail: 'Use local guidance when readings are unavailable.' },
        windows: { title: 'Ventilation', detail: 'Monitor local conditions throughout the day.' },
        sensitive: { title: 'Sensitive Groups', detail: 'Take extra care if symptoms appear.' },
    };
}

export function Dashboard({ data, now, onRefresh, stale, focusForecast = false }: {
    data: AirData;
    now: number;
    onRefresh: () => void;
    stale: boolean;
    focusForecast?: boolean;
}) {
    const indian = indianAqi(data.hourly, data.current.time);
    const [standard, setStandard] = useState<'IN' | 'US'>('IN');
    const [metric, setMetric] = useState<Metric>('us_aqi');
    const [days, setDays] = useState(2);
    const [official, setOfficial] = useState<OfficialFeed | null>(null);
    const [weather, setWeather] = useState<WeatherCurrent | null>(null);

    useEffect(() => {
        let cancelled = false;
        loadOfficialFeed().then(feed => {
            if (!cancelled) setOfficial(feed);
        });
        loadWeather(data.city).then(w => {
            if (!cancelled) setWeather(w);
        });
        return () => { cancelled = true; };
    }, [data.city]);

    useEffect(() => {
        if (focusForecast) {
            document.getElementById('forecast-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, [focusForecast]);

    const useIndian = standard === 'IN' && indian.eligible;
    const value = useIndian ? indian.value : data.current.values.us_aqi;
    const severe = useIndian && indian.severe;
    const cat = category(severe ? 401 : value, useIndian ? 'IN' : 'US');

    const usValue = data.current.values.us_aqi;
    const secondaryBadge = useIndian && validNumber(usValue)
        ? `US AQI: ${Math.round(usValue)}`
        : !useIndian && indian.eligible && (indian.severe || validNumber(indian.value))
            ? `IN AQI: ${indian.severe ? '>400' : Math.round(indian.value!)}`
            : null;

    const future24 = data.hourly.filter(r => r.time >= now && r.time < now + DAY);
    const first = future24[0]?.values.us_aqi;
    const last = future24[future24.length - 1]?.values.us_aqi;
    const delta = typeof first === 'number' && typeof last === 'number' ? Math.round(last - first) : null;
    const trendDir: 'up' | 'down' | 'flat' = delta === null || delta === 0 ? 'flat' : delta > 0 ? 'up' : 'down';
    const trendText = delta === null
        ? '24h trend unavailable'
        : delta === 0
            ? 'Steady air quality over next 24h'
            : `Expected to ${delta > 0 ? 'worsen' : 'improve'} by ${Math.abs(delta)} AQI pts`;

    const bestWindow = freshness(data.fetchedAt, now) === 'recent'
        ? selectWindows(planHours(data.hourly, now, 6, 21, 1), 1)[0]
        : undefined;

    const checklist = healthChecklist(cat.index);
    const forecastRows = data.hourly.filter(r => r.time >= now && r.time < now + days * DAY);

    const nearbyCandidate = official ? nearestStation(data.city, official.stations, 150) : null;
    const stationRefTime = nearbyCandidate ? (nearbyCandidate.station.time ?? official?.collectedAt ?? null) : null;
    const nearby = nearbyCandidate && (stationRefTime === null || now - stationRefTime <= 2 * DAY)
        ? nearbyCandidate
        : null;
    const stationFresh = nearby ? freshness(stationRefTime, now) : 'missing';
    const stationPollutants = nearby
        ? Object.entries(nearby.station.pollutants).filter(([, v]) => validNumber(v)).slice(0, 6)
        : [];
    const maxSubIndex = stationPollutants.reduce(
        (max, [, v]) => (typeof v === 'number' && v > max ? Math.round(v) : max),
        0
    );
    const stationAqi = nearby
        ? (nearby.station.source === 'WAQI' && maxSubIndex > (nearby.station.aqi ?? 0)
            ? maxSubIndex
            : nearby.station.aqi ?? null)
        : null;

    return (
        <div className="dashboard-stack">
            {/* Compact Status & Share Toolbar */}
            <div className="dashboard-toolbar">
                <div className="status-pill-inline">
                    <span className={`status-indicator ${stale ? 'is-stale' : 'is-fresh'}`} aria-hidden="true" />
                    <span>Updated {formatTime(data.current.time)} IST</span>
                    <button
                        type="button"
                        className="icon-refresh-btn"
                        aria-label="Refresh data"
                        title="Refresh air quality and weather"
                        onClick={() => {
                            onRefresh();
                            loadWeather(data.city, true).then(setWeather);
                        }}
                    >
                        <RefreshIcon size={14} />
                    </button>
                </div>
                <Report data={data} standard={useIndian ? 'IN' : 'US'} />
            </div>

            {/* Hero AQI Showcase */}
            <section
                className="hero-aqi-card"
                style={{ '--aqi-color': cat.color } as CSSProperties}
                aria-label="Current air quality summary"
            >
                <div className="hero-top-row">
                    <div>
                        <span className="hero-eyebrow">
                            <span className="live-dot" aria-hidden="true" />
                            {useIndian ? 'Estimated National AQI (CPCB methodology)' : 'US AQI · provider estimate'}
                        </span>
                        {!indian.eligible && standard === 'IN' && (
                            <p className="fallback-note">Insufficient 24h coverage for CPCB estimate; showing US AQI.</p>
                        )}
                    </div>

                    <div className="hero-standard-controls">
                        {secondaryBadge && <span className="secondary-aqi-pill">{secondaryBadge}</span>}
                        <div className="segmented-control" role="group" aria-label="AQI Standard">
                            <button
                                type="button"
                                className={standard === 'IN' ? 'is-active' : ''}
                                aria-pressed={standard === 'IN'}
                                onClick={() => setStandard('IN')}
                            >
                                IN (CPCB)
                            </button>
                            <button
                                type="button"
                                className={standard === 'US' ? 'is-active' : ''}
                                aria-pressed={standard === 'US'}
                                onClick={() => setStandard('US')}
                            >
                                US AQI
                            </button>
                        </div>
                    </div>
                </div>

                <div className="hero-main-grid">
                    <div className="hero-gauge-col">
                        <AqiGauge
                            value={value}
                            severe={severe}
                            standard={useIndian ? 'IN' : 'US'}
                            color={cat.color}
                            label={cat.label}
                            index={cat.index}
                        />
                        {useIndian && indian.dominant && (
                            <span className="dominant-chip">Main pollutant: {LABELS[indian.dominant]}</span>
                        )}
                    </div>

                    <div className="hero-advice-col">
                        {/* Live Weather Context Strip */}
                        {weather && (
                            <div className="weather-strip" aria-label="Current weather">
                                <div className="weather-chip">
                                    <ThermometerIcon size={16} />
                                    <div>
                                        <strong>{weather.temperature !== null ? `${Math.round(weather.temperature)}°C` : '—'}</strong>
                                        <small>{weatherLabel(weather.code)}</small>
                                    </div>
                                </div>
                                <div className="weather-chip">
                                    <DropletIcon size={16} />
                                    <div>
                                        <strong>{weather.humidity !== null ? `${Math.round(weather.humidity)}%` : '—'}</strong>
                                        <small>Humidity</small>
                                    </div>
                                </div>
                                <div className="weather-chip">
                                    <WindIcon size={16} />
                                    <div>
                                        <strong>{weather.windSpeed !== null ? `${weather.windSpeed.toFixed(1)} km/h` : '—'}</strong>
                                        <small>Wind</small>
                                    </div>
                                </div>
                                <div className="weather-chip">
                                    <SunIcon size={16} />
                                    <div>
                                        <strong>{weather.uvIndex !== null ? weather.uvIndex.toFixed(0) : '—'}</strong>
                                        <small>UV Index</small>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="trend-banner">
                            <span className={`trend-icon-box is-${trendDir}`}>
                                <TrendArrowIcon direction={trendDir} size={18} />
                            </span>
                            <div>
                                <small>Next 24 hours outlook</small>
                                <strong>{trendText}</strong>
                            </div>
                        </div>

                        <div className="advice-grid">
                            <div className="advice-card">
                                <WindIcon size={18} />
                                <div>
                                    <strong>{checklist.outdoor.title}</strong>
                                    <p>{checklist.outdoor.detail}</p>
                                </div>
                            </div>
                            <div className="advice-card">
                                <ShieldIcon size={18} />
                                <div>
                                    <strong>{checklist.mask.title}</strong>
                                    <p>{checklist.mask.detail}</p>
                                </div>
                            </div>
                            <div className="advice-card">
                                <HomeWindowIcon size={18} />
                                <div>
                                    <strong>{checklist.windows.title}</strong>
                                    <p>{checklist.windows.detail}</p>
                                </div>
                            </div>
                            <div className="advice-card">
                                <HeartPulseIcon size={18} />
                                <div>
                                    <strong>{checklist.sensitive.title}</strong>
                                    <p>{checklist.sensitive.detail}</p>
                                </div>
                            </div>
                        </div>

                        <div className="hero-cta-row">
                            <a className="button primary" href={route('planner', data.city)}>
                                <CalendarIcon size={16} />
                                <span>
                                    {bestWindow
                                        ? `Best outdoor hour: ${formatTime(bestWindow.time, true)} IST`
                                        : 'Plan outdoor activities'}
                                </span>
                            </a>
                        </div>
                    </div>
                </div>

                <AqiScale standard={useIndian ? 'IN' : 'US'} active={cat.index} />
            </section>

            {/* Nearest Physical Monitor Card (only shown when station data exists) */}
            {nearby && (
                <section className="panel station-card" aria-label="Nearest physical monitoring station">
                    <div className="station-card-head">
                        <div>
                            <span className="measured-badge">
                                Measured · Physical Monitor{nearby.station.source ? ` (${nearby.station.source})` : ''}
                            </span>
                            <h2>{nearby.station.name}</h2>
                            <p className="muted">
                                {nearby.distanceKm < 1
                                    ? 'Less than 1 km from city centre'
                                    : `${nearby.distanceKm.toFixed(1)} km from ${data.city.name}`}
                                {nearby.station.time
                                    ? ` · Reported ${formatTime(nearby.station.time)} IST${stationFresh !== 'recent' ? ` (${stationFresh})` : ''}`
                                    : ''}
                            </p>
                        </div>

                        {validNumber(stationAqi) && (
                            <div
                                className="station-aqi-box"
                                style={{ '--st-color': category(stationAqi).color } as CSSProperties}
                            >
                                <small>Station US AQI</small>
                                <strong>{Math.round(stationAqi)}</strong>
                                <span>{category(stationAqi).label}</span>
                            </div>
                        )}
                    </div>

                    {stationPollutants.length > 0 && (
                        <div className="station-pollutants">
                            {stationPollutants.map(([k, v]) => (
                                <div key={k} className="station-pollutant-pill">
                                    <span>{k}{nearby.station.source === 'WAQI' ? ' sub-index' : ''}</span>
                                    <strong>{typeof v === 'number' ? v.toFixed(1) : '—'}</strong>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* 6 Major Pollutants Interactive Grid */}
            <section className="panel pollutant-section" aria-label="Major air pollutants">
                <div className="section-heading">
                    <div>
                        <p className="eyebrow">Instant breakdown</p>
                        <h2>Major Air Pollutants</h2>
                    </div>
                    <p className="section-hint">Click any pollutant to inspect its hourly forecast below</p>
                </div>

                <div className="pollutants-grid">
                    {POLLUTANTS.map(p => {
                        const val = data.current.values[p];
                        const sub = subIndex(p, val);
                        const subCat = sub ? category(sub.severe ? 401 : sub.value, 'IN') : category(null, 'IN');
                        const pct = val === null
                            ? 0
                            : sub?.severe
                                ? 100
                                : sub?.value !== null && sub?.value !== undefined
                                    ? Math.max(6, Math.min(100, (sub.value / 400) * 100))
                                    : Math.max(6, Math.min(100, (val / POLLUTANT_META[p].ceiling) * 100));
                        const selected = metric === p;

                        return (
                            <button
                                key={p}
                                type="button"
                                className={`pollutant-card ${selected ? 'is-selected' : ''}`}
                                aria-pressed={selected}
                                style={{ '--p-color': subCat.color } as CSSProperties}
                                onClick={() => {
                                    setMetric(p);
                                    document.getElementById('forecast-section')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                                }}
                            >
                                <div className="pollutant-card-top">
                                    <div>
                                        <span className="pollutant-symbol">{LABELS[p]}</span>
                                        <small className="pollutant-name">{POLLUTANT_META[p].name}</small>
                                    </div>
                                    <span className="pollutant-level-tag" style={{ color: subCat.color }}>
                                        {val === null ? 'N/A' : subCat.label}
                                    </span>
                                </div>
                                <div className="pollutant-card-value">
                                    <strong>{val === null ? '—' : val.toFixed(1)}</strong>
                                    <small>µg/m³</small>
                                </div>
                                <div className="pollutant-bar-track" aria-hidden="true">
                                    <span className="pollutant-bar-fill" style={{ width: `${pct}%`, background: subCat.color }} />
                                </div>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* Integrated Hourly & 5-Day Forecast Chart */}
            <section id="forecast-section" className="panel forecast-section" aria-label="Hourly pollution forecast">
                <div className="section-heading">
                    <div>
                        <p className="eyebrow">Modelled timeline</p>
                        <h2>Hourly pollution forecast</h2>
                    </div>
                    <div className="horizon-pills" role="group" aria-label="Forecast horizon">
                        {[
                            { d: 1, label: '24 Hours' },
                            { d: 2, label: '48 Hours' },
                            { d: 5, label: '5 Days' },
                        ].map(item => (
                            <button
                                key={item.d}
                                type="button"
                                className={days === item.d ? 'is-active' : ''}
                                aria-pressed={days === item.d}
                                onClick={() => setDays(item.d)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="metric-pills" role="group" aria-label="Select forecast metric">
                    {METRICS.map(m => (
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

                <Chart rows={forecastRows} metric={metric} title={`${data.city.name} · ${LABELS[metric]}`} />

                <p className="meta chart-footnote">
                    All times are IST. Regional CAMS model estimates (~45 km grid), not street-level sensors.
                </p>
            </section>
        </div>
    );
}
