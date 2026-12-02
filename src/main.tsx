import React, { Component, Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { type City } from './domain.js';
import { useAir, useNow } from './hooks.js';
import { parseRoute, route, type Page } from './lib/location.js';
import { freshness } from './lib/quality.js';
import { readLocal, writeLocal } from './services/air.js';
import { Search } from './components/Search.js';
import { Dashboard } from './pages/Dashboard.js';
import { Planner } from './pages/Planner.js';
import { Guide } from './pages/Guide.js';
import { Navbar, titles } from './components/Navbar.js';
import { RefreshIcon } from './components/Icons.js';
import './style.css';

const MapPage = lazy(() => import('./pages/Map.js'));
const Compare = lazy(() => import('./pages/Compare.js'));

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() {
        return this.state.failed
            ? (
                <main className="panel error-card">
                    <h1>Something went wrong.</h1>
                    <p>Your saved preferences remain safe in this browser.</p>
                    <button type="button" className="primary" onClick={() => location.reload()}>Reload VayuLens</button>
                </main>
            )
            : this.props.children;
    }
}

function AirView({ city, page, now }: { city: City; page: Page; now: number }) {
    const { result, error, loading, refresh } = useAir(city);

    if (loading) {
        return (
            <div className="skeleton-stack" role="status" aria-label={`Loading air quality for ${city.name}`}>
                <div className="panel skeleton-hero">
                    <div className="skeleton-line short" />
                    <div className="skeleton-gauge" />
                    <div className="skeleton-grid">
                        <div className="skeleton-box" />
                        <div className="skeleton-box" />
                        <div className="skeleton-box" />
                        <div className="skeleton-box" />
                    </div>
                </div>
                <div className="panel skeleton-pollutants">
                    {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton-box" />)}
                </div>
            </div>
        );
    }

    if (error || !result) {
        return (
            <section className="panel error-card" role="alert">
                <h2>Air quality is unavailable</h2>
                <p>{error}</p>
                <p className="muted">Try selecting another city or retry loading from Open-Meteo.</p>
                <button type="button" className="primary" onClick={refresh}>
                    <RefreshIcon size={16} />
                    <span>Retry</span>
                </button>
            </section>
        );
    }

    const { data } = result;
    const stale = freshness(data.current.time, now) !== 'recent' || freshness(data.fetchedAt, now) !== 'recent';

    return (
        <>
            {(result.warning || stale) && (
                <p role="status" className="notice">
                    {result.warning ?? 'This data is stale or has an invalid timestamp. Refresh before making outdoor plans.'}
                </p>
            )}

            {page === 'planner'
                ? <Planner data={data} now={now} />
                : <Dashboard data={data} now={now} onRefresh={refresh} stale={stale} focusForecast={page === 'forecast'} />}
        </>
    );
}

function App() {
    const [current, setCurrent] = useState(() => parseRoute(location.hash));
    const [theme, setTheme] = useState(() => {
        const saved = readLocal<unknown>('theme', 'system');
        return typeof saved === 'string' && ['light', 'dark', 'system'].includes(saved) ? saved : 'system';
    });
    const [offline, setOffline] = useState(!navigator.onLine);
    const [swStatus, setSwStatus] = useState('');
    const now = useNow();

    useEffect(() => {
        const change = () => {
            if (location.hash === '#main-content') return;
            setCurrent(parseRoute(location.hash));
            document.getElementById('main-content')?.focus({ preventScroll: true });
            window.scrollTo({ top: 0 });
        };
        window.addEventListener('hashchange', change);
        return () => window.removeEventListener('hashchange', change);
    }, []);

    useEffect(() => {
        const change = () => setOffline(!navigator.onLine);
        window.addEventListener('online', change);
        window.addEventListener('offline', change);
        return () => {
            window.removeEventListener('online', change);
            window.removeEventListener('offline', change);
        };
    }, []);

    useEffect(() => {
        const query = matchMedia('(prefers-color-scheme: dark)');
        const apply = () => {
            document.documentElement.dataset.theme = theme === 'system' ? (query.matches ? 'dark' : 'light') : theme;
        };
        apply();
        query.addEventListener('change', apply);
        writeLocal('theme', theme);
        return () => query.removeEventListener('change', apply);
    }, [theme]);

    useEffect(() => {
        document.title = `${current.city.name} · ${titles[current.page]} | VayuLens`;
    }, [current]);

    useEffect(() => {
        if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
        navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then(reg => {
            if (reg.waiting) setSwStatus('An update is ready. Close VayuLens tabs and reopen to apply it.');
            reg.addEventListener('updatefound', () => {
                reg.installing?.addEventListener('statechange', () => {
                    if (reg.waiting && navigator.serviceWorker.controller) {
                        setSwStatus('An update is ready. Close VayuLens tabs and reopen to apply it.');
                    }
                });
            });
        }).catch(() => { });
    }, []);

    const select = useCallback((city: City) => {
        location.hash = route('overview', city);
    }, []);

    const showCityBar = !['learn', 'map'].includes(current.page);
    const isCityAirView = ['overview', 'forecast', 'planner'].includes(current.page);

    return (
        <>
            <a
                className="skip-link"
                href="#main-content"
                onClick={e => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}
            >
                Skip to main content
            </a>

            <Navbar city={current.city} page={current.page} theme={theme} changeTheme={setTheme} />

            <div className="workspace">
                <main id="main-content" tabIndex={-1}>
                    {showCityBar && (
                        <>
                            <Search
                                city={current.city}
                                select={city => { location.hash = route(current.page, city); }}
                            />
                            <header className="city-heading" key={current.city.id}>
                                <div>
                                    <h1>{current.city.name}</h1>
                                    {current.city.state && <p className="city-state">{current.city.state}, India</p>}
                                </div>
                                {current.page === 'planner' && <span className="page-pill">Outdoor Activity Planner</span>}
                            </header>
                        </>
                    )}

                    {offline && (
                        <p role="status" className="notice">
                            You’re offline. Showing cached data and pages only.
                        </p>
                    )}
                    {swStatus && <p role="status" className="notice">{swStatus}</p>}

                    <div className="view-transition" key={`${current.page}:${current.city.id}`}>
                        <Suspense fallback={<section className="panel skeleton-box" role="status">Loading view…</section>}>
                            {isCityAirView
                                ? <AirView city={current.city} page={current.page} now={now} />
                                : current.page === 'map'
                                    ? <MapPage select={select} now={now} />
                                    : current.page === 'compare'
                                        ? <Compare key={current.city.id} city={current.city} now={now} />
                                        : <Guide />}
                        </Suspense>
                    </div>

                    <footer className="site-footer">
                        <div className="footer-brand">
                            <a className="brand" href={route('overview', current.city)}>◉ VayuLens</a>
                            <span>Open-source India air quality intelligence</span>
                        </div>
                        <p>
                            Modelled data: <a href="https://open-meteo.com/">Open-Meteo</a> /{' '}
                            <a href="https://atmosphere.copernicus.eu/">CAMS</a> ·{' '}
                            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Not an official CPCB service.
                        </p>
                        <p>
                            <a href={route('learn', current.city)}>AQI Guide &amp; Privacy</a> · Built by{' '}
                            <a href="https://afaaqmajeed.com">Afaaq Majeed</a>
                        </p>
                    </footer>
                </main>
            </div>
        </>
    );
}

createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <Boundary>
            <App />
        </Boundary>
    </React.StrictMode>
);
