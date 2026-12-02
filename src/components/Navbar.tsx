import type { ReactNode } from 'react';
import type { City } from '../domain.js';
import { route, type Page } from '../lib/location.js';
import { BookIcon, CalendarIcon, CompareIcon, DashboardIcon, MapIcon, MonitorIcon, MoonIcon, SunIcon } from './Icons.js';

export const titles: Record<Page, string> = {
    overview: 'Dashboard',
    forecast: 'Dashboard',
    map: 'Explore Map',
    planner: 'Plan Day',
    compare: 'Compare',
    learn: 'AQI Guide',
};

const NAV_ITEMS: { page: Page; label: string; shortLabel: string; icon: ReactNode }[] = [
    { page: 'overview', label: 'Dashboard', shortLabel: 'Today', icon: <DashboardIcon size={18} /> },
    { page: 'map', label: 'Explore Map', shortLabel: 'Map', icon: <MapIcon size={18} /> },
    { page: 'planner', label: 'Plan Day', shortLabel: 'Plan', icon: <CalendarIcon size={18} /> },
    { page: 'compare', label: 'Compare', shortLabel: 'Compare', icon: <CompareIcon size={18} /> },
    { page: 'learn', label: 'AQI Guide', shortLabel: 'Guide', icon: <BookIcon size={18} /> },
];

const THEME_CYCLE: Record<string, 'light' | 'dark' | 'system'> = {
    system: 'light',
    light: 'dark',
    dark: 'system',
};

const THEME_LABELS: Record<string, string> = {
    system: 'Auto theme (click to switch to Light)',
    light: 'Light theme (click to switch to Dark)',
    dark: 'Dark theme (click to switch to Auto)',
};

export function Navbar({ city, page, theme, changeTheme }: {
    city: City;
    page: Page;
    theme: string;
    changeTheme: (theme: string) => void;
}) {
    const activePage = page === 'forecast' ? 'overview' : page;
    const nextTheme = THEME_CYCLE[theme] ?? 'light';

    return (
        <>
            <header className="masthead">
                <div className="masthead-inner">
                    <a className="brand" href={route('overview', city)}>
                        <img src={import.meta.env.BASE_URL + 'icon.svg'} alt="" width="34" height="34" />
                        <span className="brand-text">
                            <strong>VayuLens</strong>
                            <small className="brand-tag">Air Intelligence</small>
                        </span>
                    </a>

                    <nav className="topnav" aria-label="Main navigation">
                        {NAV_ITEMS.map(item => (
                            <a
                                key={item.page}
                                href={route(item.page, city)}
                                aria-current={activePage === item.page ? 'page' : undefined}
                            >
                                {item.icon}
                                <span>{item.label}</span>
                            </a>
                        ))}
                    </nav>

                    <button
                        type="button"
                        className="theme-toggle"
                        aria-label={THEME_LABELS[theme] ?? 'Switch colour theme'}
                        title={THEME_LABELS[theme] ?? 'Switch colour theme'}
                        onClick={() => changeTheme(nextTheme)}
                    >
                        {theme === 'light' ? <SunIcon size={18} /> : theme === 'dark' ? <MoonIcon size={18} /> : <MonitorIcon size={18} />}
                        <span className="theme-toggle-label">
                            {theme === 'light' ? 'Light' : theme === 'dark' ? 'Dark' : 'Auto'}
                        </span>
                    </button>
                </div>
            </header>

            <nav className="mobile-tabbar" aria-label="Mobile navigation">
                {NAV_ITEMS.map(item => (
                    <a
                        key={item.page}
                        href={route(item.page, city)}
                        aria-current={activePage === item.page ? 'page' : undefined}
                    >
                        {item.icon}
                        <span>{item.shortLabel}</span>
                    </a>
                ))}
            </nav>
        </>
    );
}
