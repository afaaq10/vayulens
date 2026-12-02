import { useState } from 'react';
import { AQI_LIMITS, COLORS, INDIAN_CATEGORIES, US_CATEGORIES } from '../lib/aqi.js';

const POLLUTANT_CARDS = [
    {
        symbol: 'PM2.5',
        title: 'Fine Particulate Matter',
        desc: 'Microscopic particles smaller than 2.5 µm from vehicle exhaust, biomass burning, and industry. Can enter deep into lungs and bloodstream.',
    },
    {
        symbol: 'PM10',
        title: 'Coarse Inhalable Dust',
        desc: 'Dust, construction debris, pollen, and road particles up to 10 µm. Irritates airways, nose, and throat.',
    },
    {
        symbol: 'NO₂',
        title: 'Nitrogen Dioxide',
        desc: 'Traffic and fuel-combustion gas that inflames airways and contributes to urban smog.',
    },
    {
        symbol: 'O₃',
        title: 'Ground-Level Ozone',
        desc: 'Formed when sunlight reacts with traffic pollutants. Peaks in warm afternoon hours and triggers asthma.',
    },
    {
        symbol: 'SO₂',
        title: 'Sulphur Dioxide',
        desc: 'Emitted from coal power plants and industrial boilers; irritates eyes and respiratory tracts.',
    },
    {
        symbol: 'CO',
        title: 'Carbon Monoxide',
        desc: 'Colourless gas from incomplete fuel combustion that reduces oxygen delivery in the bloodstream.',
    },
];

export function Guide() {
    const [tab, setTab] = useState<'scales' | 'pollutants' | 'about'>('scales');

    return (
        <div className="guide-stack">
            <section className="panel guide-header-panel">
                <p className="eyebrow">Air quality literacy</p>
                <h1>Understanding AQI &amp; VayuLens</h1>
                <p className="muted">
                    Plain-language explanations of pollution scales, health effects, modelled data transparency, and privacy.
                </p>

                <div className="segmented-control" role="tablist" aria-label="Guide sections">
                    <button type="button" role="tab" aria-selected={tab === 'scales'} className={tab === 'scales' ? 'is-active' : ''} onClick={() => setTab('scales')}>
                        AQI Scales
                    </button>
                    <button type="button" role="tab" aria-selected={tab === 'pollutants'} className={tab === 'pollutants' ? 'is-active' : ''} onClick={() => setTab('pollutants')}>
                        6 Pollutants
                    </button>
                    <button type="button" role="tab" aria-selected={tab === 'about'} className={tab === 'about' ? 'is-active' : ''} onClick={() => setTab('about')}>
                        Methodology &amp; Privacy
                    </button>
                </div>
            </section>

            {tab === 'scales' && (
                <section className="panel" role="tabpanel">
                    <h2>Indian CPCB AQI vs US AQI</h2>
                    <p className="muted">
                        India’s National AQI (CPCB) and the US EPA AQI use different breakpoints and averaging windows. A score of 100 means something different in each system—VayuLens always labels which scale you’re viewing.
                    </p>

                    <div className="scale-compare-grid">
                        <div>
                            <h3>Indian National AQI (CPCB)</h3>
                            <ul className="scale-ref-list">
                                {INDIAN_CATEGORIES.map((name, i) => (
                                    <li key={name}>
                                        <span className="scale-swatch" style={{ background: COLORS[i] }} />
                                        <strong>{name}</strong>
                                        <span>{i ? AQI_LIMITS.IN[i - 1] + 1 : 0}{i < AQI_LIMITS.IN.length ? `–${AQI_LIMITS.IN[i]}` : '+'}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <h3>US AQI</h3>
                            <ul className="scale-ref-list">
                                {US_CATEGORIES.map((name, i) => (
                                    <li key={name}>
                                        <span className="scale-swatch" style={{ background: COLORS[i] }} />
                                        <strong>{name}</strong>
                                        <span>{i ? AQI_LIMITS.US[i - 1] + 1 : 0}{i < AQI_LIMITS.US.length ? `–${AQI_LIMITS.US[i]}` : '+'}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>
            )}

            {tab === 'pollutants' && (
                <section className="panel" role="tabpanel">
                    <h2>What’s in the air?</h2>
                    <div className="guide-pollutant-grid">
                        {POLLUTANT_CARDS.map(p => (
                            <article key={p.symbol} className="guide-pollutant-card">
                                <span className="badge">{p.symbol}</span>
                                <h3>{p.title}</h3>
                                <p>{p.desc}</p>
                            </article>
                        ))}
                    </div>
                </section>
            )}

            {tab === 'about' && (
                <section className="panel prose" role="tabpanel">
                    <h2>How VayuLens works</h2>
                    <p>
                        VayuLens is a free, open-source air quality intelligence platform built with special attention to Jammu and Kashmir and cities across India, by <a href="https://afaaqmajeed.com">Afaaq Majeed</a>.
                    </p>

                    <h3>Modelled data vs physical monitors</h3>
                    <p>
                        Air quality readings come from the <a href="https://open-meteo.com/en/docs/air-quality-api">Open-Meteo Air Quality API</a> powered by the Copernicus Atmosphere Monitoring Service (CAMS, ~45 km global model) under CC BY 4.0. Regional models capture broad atmospheric trends and forecasts, not street-level roadside spikes.
                    </p>

                    <h3>How the National AQI estimate is computed</h3>
                    <p>
                        We compute CPCB sub-indices from trailing hourly concentrations: 24-hour averages (minimum 16 hourly samples) for PM2.5, PM10, NO₂ and SO₂, and 8-hour averages for CO and O₃. At least three pollutants including PM2.5 or PM10 are required; otherwise VayuLens automatically falls back to US AQI.
                    </p>

                    <h3>Zero-tracking privacy</h3>
                    <p>
                        No accounts, analytics, cookies, or hosted tracking databases. Your favourite cities, recent searches, theme preference, and offline cache stay strictly inside your browser’s local storage. Location permission is optional and coordinates are rounded to ~1 km precision before lookup.
                    </p>

                    <p className="meta">
                        <a href="https://airquality.cpcb.gov.in/ccr_docs/About_AQI.pdf">CPCB AQI Documentation</a> ·{' '}
                        <a href="https://www.airnow.gov/aqi/aqi-basics/">AirNow US AQI Basics</a> ·{' '}
                        <a href="https://open-meteo.com/en/terms">Open-Meteo Terms</a>
                    </p>
                </section>
            )}
        </div>
    );
}

